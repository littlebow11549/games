import {tickSide, sideCommand} from './side-expeditions.js';
import {createState, reviewOwned, advance, act, settleOffline, offlineRates, normalizeTraining, prepareMaxTraining} from './model.js?v=atlas-1';
import {prepareDailyClaim} from './daily-rewards.js';

// On secure origins the browser immediately releases this lock when a tab closes.
function requestWebLock(key, waiting, signal, execute) {
  const options = waiting ? {mode:'exclusive', signal} : {mode:'exclusive', ifAvailable:true};
  return navigator.locks.request(key, options, lock =>
    lock ? execute() : false);
}

// Some LAN previews lack Web Locks. An IndexedDB read/write transaction serializes
// lease acquisition there. A stopped tab must renew before it may save or simulate.
async function leaseCoordinator() {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('idle-party-coordinator', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('owners');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const token = Math.random().toString(36) + Date.now();
  let validUntil = 0;
  function change(key, release = false) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('owners', 'readwrite');
      const store = tx.objectStore('owners');
      const get = store.get(key);
      let acquired = false;
      get.onsuccess = () => {
        const current = get.result;
        const now = Date.now();
        if (release) {
          if (current?.token === token) store.delete(key);
        } else if (!current || current.token === token || current.until <= now || current.until > now + 10000) {
          validUntil = now + 5000;
          store.put({token, until:validUntil}, key);
          acquired = true;
        }
      };
      tx.oncomplete = () => resolve(acquired);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  return {
    valid: () => Date.now() < validUntil && Date.now() >= validUntil - 5000,
    async run(key, waiting, signal, execute) {
      while (!signal.aborted) {
        if (await change(key)) {
          if (signal.aborted) { await change(key, true); return false; }
          const heartbeat = setInterval(() => change(key).catch(() => { validUntil = 0; }), 1000);
          try { return await execute(); }
          finally { clearInterval(heartbeat); await change(key, true); }
        }
        if (!waiting) break;
        await new Promise(resolve => setTimeout(resolve, 350));
      }
      return false;
    }
  };
}

export async function openSession({dev = false, preview = false} = {}) {
  const key = dev ? 'idle_party.save.dev.v1' : preview ? 'idle_party.save.preview.v1' : 'idle_party.save.v1';
  const lockKey = key + '.writer';
  const lease = navigator.locks ? null : await leaseCoordinator();
  const request = lease ? lease.run : requestWebLock;
  let state, closed = false, writer = false, lockRelease, aborter, lockTask;
  let persistTimer = 0, storageFailure = false;
  const read = () => {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.version === 1 && saved.dev === dev) {
        // The original version-one saves predate the simulated star-stone wallet.
        saved.stones ??= 0;
        if (dev) saved.owned = reviewOwned(saved.owned);
        if (preview || dev) saved.preview = true;
        else delete saved.preview;
        return normalizeTraining(saved);
      }
      throw new Error('遠征存檔版本無法讀取');
    }
    const initial = createState(dev);
    if (preview || dev) initial.preview = true;
    return initial;
  };
  const writable = () => writer && !closed && (!lease || lease.valid());
  function save(candidate = state) {
    if (!writable()) return false;
    candidate.savedAt = Math.max(candidate.savedAt, Date.now());
    localStorage.setItem(key, JSON.stringify(candidate));
    persistTimer = 0;
    return true;
  }
  function demote() {
    try { if (writer && !storageFailure) save(); } catch { storageFailure=true; }
    writer = false;
    aborter?.abort();
    lockRelease?.();
    lockRelease = null;
  }
  async function activate() {
    if (closed || document.hidden) return;
    const controller = new AbortController();
    aborter = controller;
    let resolveFirst, rejectFirst;
    const first = new Promise((resolve, reject) => { resolveFirst = resolve; rejectFirst = reject; });
    async function useLock() {
      if (controller.signal.aborted || closed || document.hidden) return false;
      state = read();
      settleOffline(state, Date.now());
      writer = true;
      save();
      resolveFirst();
      await new Promise(resolve => { lockRelease = resolve; });
      return true;
    }
    async function work() {
      try {
        const acquired = await request(lockKey, false, controller.signal, useLock);
        if (acquired || controller.signal.aborted) return;
        state = read();
        resolveFirst();
        await request(lockKey, true, controller.signal, useLock);
      } catch (error) {
        if (error.name !== 'AbortError') rejectFirst(error);
      } finally { resolveFirst(); }
    }
    lockTask = work();
    await first;
  }
  function visibility() {
    if (document.hidden) demote();
    else if (!writer && (!aborter || aborter.signal.aborted)) void activate();
  }
  function handleStorage(event) {
    if (!writer && event.key === key && event.newValue) state = read();
  }
  function resume() { if (!document.hidden && !writer && (!aborter || aborter.signal.aborted)) void activate(); }
  state = read();
  await activate();
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('storage', handleStorage);
  window.addEventListener('pagehide', demote);
  window.addEventListener('pageshow', resume);

  return {
    snapshot() {
      return {...state, storageFailure, previewFeatures:preview || dev, readOnly:!writable(), rates:offlineRates(state), nextMilestone:state.stage * 100};
    },
    tick(seconds) {
      if (!writable() || document.hidden || !Number.isFinite(seconds) || seconds <= 0) return;
      if (storageFailure) return;
      const previousWins = state.victories;
      const previousStatus=state.sideRun?.status;
      if (state.sideRun) tickSide(state,seconds);
      else advance(state, seconds);
      persistTimer += Math.min(seconds, 2);
      if (persistTimer >= 1 || state.victories !== previousWins || state.sideRun?.status !== previousStatus) {
        try { save(); }
        catch {
          state=read();
          storageFailure=true;
        }
      }
    },
    command(type, payload = {}) {
      if (!writable()) return {ok:false, message:'另一個分頁正在遠征'};
      if (type === 'claimDaily' || type === 'trainMax') {
        if (!dev && !preview) return {ok:false, message:'此功能尚在試玩中'};
        const action = type === 'claimDaily' ? prepareDailyClaim(state) : prepareMaxTraining(state, payload);
        if (!action.ok) return action;
        // Publish all balance, progression and receipt changes together after a successful write.
        try {
          if (!save(action.next)) return {ok:false, message:'另一個分頁正在遠征'};
        } catch {
          return {ok:false, message:'存檔失敗，請稍後再試。'};
        }
        storageFailure=false;
        state = action.next;
        return {ok:true, message:action.message};
      }
      if (preview || dev || type.startsWith('side')) {
        const next=structuredClone(state);
        const action=type.startsWith('side')?sideCommand(next,type,payload):act(next,type,payload);
        if (!action.ok) return action;
        try { if (!save(next)) return {ok:false,message:'目前無法寫入存檔'}; }
        catch { return {ok:false,message:'存檔失敗，請再試一次'}; }
        storageFailure=false;
        state=next;
        return action;
      }
      const result = act(state, type, payload);
      if (result.ok) save();
      return result;
    },
    async close() {
      if (closed) return;
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('pagehide', demote);
      window.removeEventListener('pageshow', resume);
      demote();
      closed = true;
      await lockTask;
    }
  };
}
