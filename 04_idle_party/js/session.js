import {prepareCoinExchange} from './shop.js?v=20261231-R6.8-monsters1';
import {restoreWorldRoute} from './dungeons.js?v=20261215-R3.3';
import {ACCOUNT_SEASON,validOpeningReward,seasonKeys,removeRetiredMemories} from './season.js?v=20261221-R6';
import {tickMaterial, materialCommand} from './material-expeditions.js?v=20261231-R6.8-monsters1';
import {tickSide, sideCommand} from './side-expeditions.js?v=20261231-R6.8-monsters1';
import {enforceBag, refreshBagFull} from './bag.js?v=20261231-R6.8-monsters1';
import {createState, createAccountStart, resetAccountStart, reviewOwned, advance, act, settleOffline, offlineRates, normalizeTraining, prepareMaxTraining} from './model.js?v=20261231-R6.8-monsters1';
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

export async function openSession({dev = false, preview = false, deviceUid,account} = {}) {
  if (!dev && !preview && account && account.season !== ACCOUNT_SEASON) throw Error('此帳號屬於舊版本，請重新註冊。');
  const isCloud=!dev && !preview && account?.season===ACCOUNT_SEASON;
  const options = {dev,preview,accountUid:isCloud?account.publicUid:undefined};
  const shopSandbox = dev || preview;
  const keys = seasonKeys(options);
  const key = keys.save;
  const lockKey = key + '.writer';
  const lease = navigator.locks ? null : await leaseCoordinator();
  const request = lease ? lease.run : requestWebLock;
  let state, closed = false, writer = false, ready = false, lockRelease, aborter, lockTask;
  let persistTimer = 0, storageFailure = false, acquiredAt = null, syncing, cloud;
  function seed(stones) {
    return {...createAccountStart(deviceUid),deviceUid,season:ACCOUNT_SEASON,stones,savedAt:Date.now()};
  }
  const read = () => {
    const saved = cloud ? cloud.read() : JSON.parse(localStorage.getItem(key) || 'null');
    if (saved) {
      if (saved.version === 1 && saved.dev === dev && (!deviceUid || deviceUid === saved.deviceUid)) {
        // The original version-one saves predate the simulated star-stone wallet.
        saved.stones ??= 0;
        if (dev) saved.owned = reviewOwned(saved.owned);
        delete saved.preview;
        return refreshBagFull(normalizeTraining(restoreWorldRoute(saved)));
      }
      throw new Error('遠征存檔版本無法讀取');
    }
    if (isCloud) return seed(0); // A second local tab can wait while its writer creates the first save.
    if (deviceUid) throw new Error('找不到此裝置的遊戲存檔');
    return createState(dev);
  };
  const currentGeneration = () => (localStorage.getItem(keys.pointer) || '') === keys.generation;
  const hasLock = () => writer && !closed && (!lease || lease.valid());
  const ownsSession = () => hasLock() && currentGeneration();
  let pending = localStorage.getItem(keys.pending) !== null;
  let refilling=false;
  const writable = () => !refilling && ready && ownsSession() && !pending && (!cloud || cloud.writer);
  const canRefill=()=>isCloud && writable() && !storageFailure && !document.hidden &&
    validOpeningReward(account.reward) && account.reward.rank!==null;
  let takingOver = false, takeoverFailed = false;
  let setPairingFlush;
  if (isCloud) {
    if (deviceUid!==account.publicUid) throw Error('登入的帳號編號不符。');
    const module=await import('./cloud-save.js?v=20261231-R6.8-monsters1');
    setPairingFlush=module.setPairingFlush;
    cloud=module.createCloudStore({identity:account,key,seed,localOwner:ownsSession,onRestore:snapshot=>{
      state=refreshBagFull(normalizeTraining(restoreWorldRoute(snapshot)));
      acquiredAt=performance.now();
    }});
  }
  function syncCloud() {
    if (!cloud || !ready || !ownsSession() || pending || syncing || document.hidden) return syncing;
    syncing=cloud.sync().catch(()=>{}).finally(()=>{syncing=null;});
    return syncing;
  }
  function save(candidate = state) {
    if (!writable() || !currentGeneration()) return false;
    candidate.savedAt = Math.max(candidate.savedAt, Date.now());
    if (cloud) cloud.write(candidate);
    else localStorage.setItem(key, JSON.stringify(candidate));
    persistTimer = 0;
    return true;
  }
  function demote() {
    try {
      if (writer && !storageFailure && save() && cloud && !syncing && !takingOver) void cloud.sendOnHide();
    } catch { storageFailure=true; }
    writer = false;
    ready = false;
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
      writer = true;
      ready = false;
      let previous;
      try {
        if (cloud) await cloud.open();
        if (controller.signal.aborted || !ownsSession()) { resolveFirst(); return false; }
        previous = read();
        ready = true;
        if (keys.generation) removeRetiredMemories(options,keys);
        const candidate = structuredClone(previous);
        if (!pending && (!cloud || cloud.writer)) {
          settleOffline(candidate,Date.now());
          if (!save(candidate)) throw Error('離線收益尚未存入');
        }
        state = candidate;
        storageFailure = false;
        acquiredAt = performance.now();
        if (pending) window.dispatchEvent(new Event('journey-memory-recovery'));
      } catch (error) {
        if (previous) state=previous;
        writer=false;
        ready=false;
        storageFailure=true;
        if (cloud) rejectFirst(error);
        else resolveFirst();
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
  const heartbeat=cloud ? setInterval(syncCloud,8000) : null;
  function controlBlock() {
    if (!cloud || pending || storageFailure || closed) return null;
    if (!ownsSession()) return 'tab';
    if (!ready) return 'checking';
    return cloud.writer ? null : 'device';
  }
  async function takeover() {
    if (takingOver || document.hidden || controlBlock() !== 'device') return;
    takingOver = true;
    takeoverFailed = false;
    try {
      await cloud.takeover();
      if (!writable()) return false;
      window.dispatchEvent(new CustomEvent('journey-cloud-writer',{detail:{isWriter:cloud.writer,message:cloud.message}}));
      return true;
    } catch(error) {
      takeoverFailed = !cloud.writer;
      window.dispatchEvent(new CustomEvent('journey-cloud-writer',{detail:{isWriter:cloud.writer,message:error.message}}));
    } finally {
      takingOver = false;
    }
  }
  if (cloud) {
    setPairingFlush(async()=>{
      if (!writable() || !save()) throw Error('請在持有寫入權的遊戲分頁產生配對碼。');
      await cloud.flush();
      if (!writable()) throw Error('本機已交出寫入權。');
    });
    window.addEventListener('online',syncCloud);
    window.addEventListener('journey-cloud-takeover',takeover);
  }

  return {
    snapshot() {
      return {...state, shopSandbox, controlBlock:controlBlock(), takingOver, takeoverFailed, cloudMessage:cloud?.message,cloudWriter:cloud?.writer, storageFailure, readOnly:!writable(), rates:offlineRates(state), nextMilestone:state.stage * 100};
    },
    takeover,
    canRefill,
    async refill(balance) {
      if (!canRefill() || state.stones!==balance) return false;
      try {
        if (!save()) return false;
        refilling=true;
        await cloud.refill(balance);
        return true;
      } catch {
        return false;
      } finally {
        refilling=false;
      }
    },
    memoryStatus() { return {pending, owner:ready && ownsSession() && (!cloud || cloud.writer)}; },
    prepareMemoryArchive() {
      if (!ready || !ownsSession() || (cloud && !cloud.writer) || storageFailure || dev || preview || !deviceUid)
        throw Error('請在可寫入的正式遊戲分頁操作。');
      if (pending) return JSON.parse(localStorage.getItem(keys.pending));
      if (!save()) throw Error('無法儲存目前進度。');
      function stage() {
        const record={request_id:crypto.randomUUID(),snapshot:cloud ? cloud.read() : JSON.parse(localStorage.getItem(key))};
        if (cloud) record.checkpoint=cloud.checkpoint();
        localStorage.setItem(keys.pending,JSON.stringify(record));
        pending=true;
        return record;
      }
      if (!cloud) return stage();
      pending=true;
      return cloud.flush().then(stage).catch(error=>{pending=false;throw error;});
    },
    cancelMemoryArchive() {
      if (!ownsSession()) throw Error('請回到目前可寫入的分頁。');
      const record=JSON.parse(localStorage.getItem(keys.pending) || 'null');
      if (cloud && record?.applying) throw Error('清除雲端存檔的請求已送出，請重試並確認完成。');
      let staged;
      try { staged = record?.request_id; } catch {}
      if (typeof staged==='string' && /^[0-9a-f-]{36}$/.test(staged) && staged!==keys.generation)
        localStorage.removeItem(seasonKeys(options,staged).save);
      localStorage.removeItem(keys.pending);
      pending = false;
    },
    finishMemoryArchive(requestId) {
      const record = JSON.parse(localStorage.getItem(keys.pending));
      if (!ownsSession() || !record || requestId !== record.request_id || record.snapshot.deviceUid !== deviceUid)
        throw Error('請回到目前可寫入的分頁，再次核對封存回執。');
      const fresh = cloud ? resetAccountStart(record.snapshot) : createState(false);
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
      if (cloud) {
        fresh.season=ACCOUNT_SEASON;
        localStorage.setItem(keys.pending,JSON.stringify({...record,applying:true}));
        return cloud.reset(fresh,requestId,record.checkpoint).then(snapshot=>{
          state=snapshot;
          for (const oldKey of [keys.guide,keys.hint,keys.roster,keys.target,keys.pending]) localStorage.removeItem(oldKey);
          pending=false;
        }).catch(error=>{
          if (error.code==='reset_conflict') localStorage.setItem(keys.pending,JSON.stringify({...record,applying:false}));
          throw error;
        });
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
      // A full bag (auto-sell off or nothing sellable) halts the march.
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
      if (type === 'claimDaily' || type === 'trainMax' || type === 'exchangeCoins') {
        const action = type === 'exchangeCoins' ? prepareCoinExchange(state, payload)
          : type === 'claimDaily' ? prepareDailyClaim(state) : prepareMaxTraining(state, payload);
        if (!action.ok) return action;
        // Publish all balance, progression and receipt changes together after a successful write.
        try {
          if (!save(action.next)) return {ok:false, message:'另一個分頁正在遠征'};
        } catch {
          return {ok:false, message:'存檔失敗，請稍後再試。'};
        }
        storageFailure=false;
        state = action.next;
        void syncCloud();
        return {ok:true, message:action.message};
      }
      const next=structuredClone(state);
      const dispatch = type.startsWith('material') ? materialCommand : type.startsWith('side') ? sideCommand : act;
      const action=dispatch(next,type,payload);
      if (!action.ok) return action;
      enforceBag(next);
      try { if (!save(next)) return {ok:false,message:'目前無法寫入存檔'}; }
      catch { return {ok:false,message:'存檔失敗，請再試一次'}; }
      storageFailure=false;
      state=next;
      void syncCloud();
      return action;
    },
    async close() {
      if (closed) return;
      if (cloud) {
        clearInterval(heartbeat);
        window.removeEventListener('online',syncCloud);
        window.removeEventListener('journey-cloud-takeover',takeover);
        setPairingFlush(null);
      }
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
