import {restoreWorldRoute} from './dungeons.js?v=20261215-R3.3';
import {seasonKeys,removeRetiredMemories} from './season.js?v=20261215-R3.4';
import {tickMaterial, materialCommand} from './material-expeditions.js?v=20261216-dungeon-reset10';
import {tickSide, sideCommand} from './side-expeditions.js?v=20261216-dungeon-reset10';
import {enforceBag} from './bag.js?v=20261216-rainbow-pool1';
import {createState, reviewOwned, advance, act, settleOffline, offlineRates, normalizeTraining, prepareMaxTraining} from './model.js?v=20261216-dungeon-reset10';
import {prepareDailyClaim} from './daily-rewards.js?v=20261215-R3.3';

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

export async function openSession({dev = false, preview = false, deviceUid} = {}) {
  const options = {dev,preview};
  const shopSandbox = dev || preview;
  const keys = seasonKeys(options);
  const key = keys.save;
  const lockKey = key + '.writer';
  const lease = navigator.locks ? null : await leaseCoordinator();
  const request = lease ? lease.run : requestWebLock;
  let state, closed = false, writer = false, lockRelease, aborter, lockTask;
  let persistTimer = 0, storageFailure = false, acquiredAt = null;
  const read = () => {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.version === 1 && saved.dev === dev && (!deviceUid || deviceUid === saved.deviceUid)) {
        // The original version-one saves predate the simulated star-stone wallet.
        saved.stones ??= 0;
        if (dev) saved.owned = reviewOwned(saved.owned);
        delete saved.preview;
        return normalizeTraining(restoreWorldRoute(saved));
      }
      throw new Error('遠征存檔版本無法讀取');
    }
    if (deviceUid) throw new Error('找不到此裝置的本季存檔');
    return createState(dev);
  };
  const currentGeneration = () => (localStorage.getItem(keys.pointer) || '') === keys.generation;
  const hasLock = () => writer && !closed && (!lease || lease.valid());
  const ownsSession = () => hasLock() && currentGeneration();
  let pending = localStorage.getItem(keys.pending) !== null;
  const writable = () => hasLock() && !pending;
  function save(candidate = state) {
    if (!writable() || !currentGeneration()) return false;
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
      if (controller.signal.aborted || closed || document.hidden || !currentGeneration()) return false;
      pending = localStorage.getItem(keys.pending) !== null;
      const previous = read();
      if (keys.generation) removeRetiredMemories(options,keys);
      const candidate = structuredClone(previous);
      if (!pending) settleOffline(candidate, Date.now());
      writer = true;
      try {
        if (!pending && !save(candidate)) throw new Error('離線收益尚未存入');
        state = candidate;
        storageFailure = false;
        acquiredAt = performance.now();
        if (pending) window.dispatchEvent(new Event('journey-memory-recovery'));
      } catch {
        state = previous;
        writer = false;
        storageFailure = true;
        resolveFirst();
        return true;
      }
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
    if (event.key === keys.pointer && !currentGeneration()) {
      demote();
      location.reload();
      return;
    }
    if (event.key === keys.pending) pending = localStorage.getItem(keys.pending) !== null;
    if (!writer && currentGeneration() && event.key === key && event.newValue) state = read();
  }
  function resume() {
    if (!currentGeneration()) { demote(); location.reload(); return; }
    if (!document.hidden && !writer && (!aborter || aborter.signal.aborted)) void activate();
  }
  state = read();
  await activate();
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('storage', handleStorage);
  window.addEventListener('pagehide', demote);
  window.addEventListener('pageshow', resume);

  return {
    snapshot() {
      return {...state, shopSandbox, storageFailure, readOnly:!writable(), rates:offlineRates(state), nextMilestone:state.stage * 100};
    },
    memoryStatus() { return {pending, owner:ownsSession()}; },
    prepareMemoryArchive() {
      if (!ownsSession() || storageFailure || dev || preview || !deviceUid)
        throw Error('請在可寫入的正式遊戲分頁操作。');
      if (pending) return JSON.parse(localStorage.getItem(keys.pending));
      if (!save()) throw Error('無法儲存目前進度。');
      const record = {request_id:crypto.randomUUID(),snapshot:JSON.parse(localStorage.getItem(key))};
      localStorage.setItem(keys.pending,JSON.stringify(record));
      pending = true;
      return record;
    },
    cancelMemoryArchive() {
      if (!ownsSession()) throw Error('請回到目前可寫入的分頁。');
      let staged;
      try { staged = JSON.parse(localStorage.getItem(keys.pending))?.request_id; } catch {}
      if (typeof staged==='string' && /^[0-9a-f-]{36}$/.test(staged) && staged!==keys.generation)
        localStorage.removeItem(seasonKeys(options,staged).save);
      localStorage.removeItem(keys.pending);
      pending = false;
    },
    finishMemoryArchive(requestId) {
      const record = JSON.parse(localStorage.getItem(keys.pending));
      if (!ownsSession() || !record || requestId !== record.request_id || record.snapshot.deviceUid !== deviceUid)
        throw Error('請回到目前可寫入的分頁，再次核對封存回執。');
      const fresh = createState(false);
      fresh.deviceUid = deviceUid;
      fresh.savedAt = Date.now();
      // The old paid grants must not be credited again to the new playthrough.
      const {deviceCredits,creditFloor} = record.snapshot;
      if (deviceCredits || creditFloor) {
        fresh.creditFloor = {
          serviceVersion:Math.max(creditFloor?.serviceVersion || 0,deviceCredits?.serviceVersion || 0),
          githubIds:[...new Set([...(creditFloor?.githubIds || []),...(deviceCredits?.githubIds || [])])]
        };
      }
      const next = seasonKeys(options,requestId);
      localStorage.setItem(next.save,JSON.stringify(fresh));
      // The pointer is the commit. Before it changes the entire old save is intact.
      localStorage.setItem(keys.pointer,requestId);
      state = fresh;
      demote();
      try { removeRetiredMemories(options,next); } catch { /* The new owner retries cleanup on boot. */ }
    },
    tick(seconds, {field = true} = {}) {
      if (!writable() || document.hidden || !Number.isFinite(seconds) || seconds <= 0) return;
      if (storageFailure) return;
      // The first animation interval can straddle a lock transfer or a return from background.
      if (acquiredAt !== null) {
        seconds = Math.min(seconds, Math.max(0, (performance.now() - acquiredAt) / 1000));
        acquiredAt = null;
      }
      const previousWins = state.victories;
      const previousNode = state.mainNodeIndex;
      const previousStatus = state.sideRun?.status;
      const previousMaterial = state.materialRun?.status;
      // A full bag (300 free copies, auto-sell off or nothing sellable) halts the march.
      if (field && !state.bagFull) {
        if (state.sideRun) tickSide(state,seconds);
        else advance(state,seconds);
      }
      if (previousMaterial === 'battle') tickMaterial(state,seconds);
      const wasFull = Boolean(state.bagFull);
      enforceBag(state);
      if (wasFull !== Boolean(state.bagFull)) persistTimer = 1;
      persistTimer += Math.min(seconds, 2);
      if (persistTimer >= 1 || (previousNode != null && state.mainNodeIndex !== previousNode) || state.victories !== previousWins || state.sideRun?.status !== previousStatus ||
          state.materialRun?.status !== previousMaterial) {
        try { save(); }
        catch {
          state=read();
          storageFailure=true;
        }
      }
    },
    command(type, payload = {}) {
      if (!writable()) return {ok:false, message:'另一個分頁正在遠征'};
      if (type === 'topUp' && !shopSandbox) return {ok:false, message:'正式版目前不開放自行領取星石。'};
      if (type === 'claimDaily' || type === 'trainMax') {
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
      const next=structuredClone(state);
      const dispatch = type.startsWith('material') ? materialCommand : type.startsWith('side') ? sideCommand : act;
      let action;
      if (type === 'draw' && payload.count !== undefined) {
        const count=payload.count;
        if (count !== 1 && count !== 10) return {ok:false,message:'請選擇里程券單抽或十連。'};
        if ((next.tickets ?? 0)<count) return {ok:false,message:'里程券不足。'};
        const results=[];
        for (let i=0;i<count;i++) {
          const result=dispatch(next,type,{});
          if (!result.ok) return result;
          results.push(result);
        }
        action=count===1 ? {...results[0],results} :
          {ok:true,results,message:'里程券十連招募完成，結果已記入名冊。'};
      } else action=dispatch(next,type,payload);
      if (!action.ok) return action;
      enforceBag(next);
      try { if (!save(next)) return {ok:false,message:'目前無法寫入存檔'}; }
      catch { return {ok:false,message:'存檔失敗，請再試一次'}; }
      storageFailure=false;
      state=next;
      return action;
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
