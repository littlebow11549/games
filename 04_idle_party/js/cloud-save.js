// The browser holds an account-scoped cache. D1's version and writer epoch arbitrate devices.
import {r4Request} from './r4-account-api.js?v=20261231-R6.8-monsters1';

import {ACCOUNT_SEASON, validOpeningReward, PIONEER_REFILL} from './season.js?v=20261231-R6.8-monsters1';

let flushForPairing;
export function setPairingFlush(flush) { flushForPairing=flush; }
export async function flushAccountBeforePairing() {
  if (!flushForPairing) throw Error('請先進入目前持有寫入權的遊戲分頁。');
  await flushForPairing();
}

function validVersion(value) { return Number.isSafeInteger(value) && value >= 0; }
function validateAccount(row, uid) {
  if (row?.public_uid!==uid || row.season!==ACCOUNT_SEASON || !validVersion(row.version) ||
      !validVersion(row.writer_epoch) || typeof row.is_writer!=='boolean')
    throw Error('雲存檔回執與帳號不符。');
}
function validSnapshot(snapshot, uid) {
  return snapshot?.deviceUid===uid && snapshot.season===ACCOUNT_SEASON && snapshot.version===1 && snapshot.dev===false &&
    Array.isArray(snapshot.party) && snapshot.party.length===4 && validVersion(snapshot.stones);
}
function cleanSnapshot(snapshot) {
  const copy={...snapshot};
  delete copy.cloudWriteId;
  return copy;
}
function offline(error) {
  return error instanceof TypeError || ['TimeoutError','AbortError'].includes(error.name) ||
    error.status===0 || error.status>=500 || error.status===429;
}

export function createCloudStore({identity,key,seed,localOwner,onRestore=()=>{},request=r4Request}) {
  const uid=identity.publicUid;
  const journalKey=key+'.outbox';
  let owner=identity.is_writer, epoch=identity.writer_epoch, message='', queued=Promise.resolve();
  const options={deviceKey:identity.deviceKey};
  const fetchSave=()=>request('/me/save',options);
  function readRecord(storageKey) {
    const value=localStorage.getItem(storageKey);
    if (!value) return null;
    try {return JSON.parse(value);} catch {return null;}
  }
  const read=()=>readRecord(key);
  const journal=()=>readRecord(journalKey);
  const write=cache=>localStorage.setItem(key,JSON.stringify(cache));
  function requireLock() {
    if (!localOwner()) throw Error('此分頁已交出存檔權。');
  }
  function report(writable,note='') {
    if (owner===writable && message===note) return;
    owner=writable;message=note;
    window.dispatchEvent(new CustomEvent('journey-cloud-writer',{detail:{isWriter:owner,message}}));
  }
  function sequential(work) {
    const job=queued.then(work);
    queued=job.catch(()=>{});
    return job;
  }
  function localWrite(snapshot) {
    requireLock();
    if (!validSnapshot(snapshot,uid)) throw Error('進度與目前帳號不符。');
    const previous=read();
    if (!owner || !previous) throw Error('另一個裝置持有雲端存檔權。');
    write({...previous,serial:previous.serial+1,dirty:true,snapshot});
  }
  function acknowledge(out,version) {
    const latest=read();
    if (latest.epoch!==out.epoch || latest.version!==out.version) return;
    write({...latest,version,dirty:latest.serial!==out.serial});
    localStorage.removeItem(journalKey);
  }
  function accept(remote,{replace=false}={}) {
    validateAccount(remote,uid);requireLock();
    const cached=read(), out=journal();
    const hasSave=remote.version>0;
    if ((hasSave && !validSnapshot(remote.snapshot,uid)) || (!hasSave && remote.snapshot!==null))
      throw Error('伺服器傳回了無法讀取的旅途進度。');
    if (!hasSave && !validOpeningReward(remote.reward)) throw Error('無法確認開局補給。');
    if (out && hasSave && remote.snapshot.cloudWriteId===out.id && remote.version===out.version+1 &&
        remote.writer_epoch===out.epoch && remote.is_writer) acknowledge(out,remote.version);
    const latest=read();
    const retained=latest?.epoch===remote.writer_epoch && latest?.version===remote.version &&
      validSnapshot(latest.snapshot,uid) && (hasSave || latest.snapshot.stones === remote.reward.stones) && (remote.is_writer || !latest.dirty);
    epoch=remote.writer_epoch;
    report(remote.is_writer,remote.is_writer?'':'此裝置已暫停，可隨時繼續遠征。');
    if (retained) return;
    const snapshot=hasSave ? cleanSnapshot(remote.snapshot) : seed(remote.reward.stones);
    write({epoch,version:remote.version,serial:0,dirty:!hasSave && remote.is_writer,snapshot});
    localStorage.removeItem(journalKey);
    if (replace && (cached || hasSave)) onRestore(snapshot);
  }
  async function push(keepalive=false) {
    requireLock();
    if (!owner) throw Error('此裝置目前為唯讀。');
    const cache=read();
    let out=journal();
    if (!cache?.dirty && !out) return;
    if (!out || !validSnapshot(out.snapshot,uid) || out.epoch!==cache.epoch || out.version!==cache.version) {
      const id=crypto.randomUUID();
      out={id,epoch:cache.epoch,version:cache.version,serial:cache.serial,snapshot:{...cache.snapshot,cloudWriteId:id}};
      localStorage.setItem(journalKey,JSON.stringify(out));
    }
    const response=await request('/me/save',{...options,method:'PUT',keepalive,body:{
      version:out.version,writer_epoch:out.epoch,request_id:out.id,snapshot:out.snapshot
    }});
    requireLock();validateAccount(response,uid);
    if (!response.is_writer || response.writer_epoch!==out.epoch || response.version!==out.version+1)
      throw Object.assign(Error('雲端版本已更新。'),{status:409});
    acknowledge(out,response.version);
    report(true);
  }
  async function refresh({initial=false,strict=false,drain=false}={}) {
    requireLock();
    try {
      if (initial || !owner || !read()?.dirty) {
        const remote=await fetchSave();
        accept(remote,{replace:!initial});
      }
      if (owner) {
        await push();
        // A paired-device invitation or memory reset must flush any newer local changes, too.
        if (drain && read()?.dirty) await push();
      }
    } catch(error) {
      if (!localOwner()) throw error;
      if (error.status===409 || error.status===401 || error.status===403) {
        report(false,'雲端寫入權已變更，正在重新讀取進度。');
        const remote=await fetchSave();
        accept(remote,{replace:!initial});
        if (strict) throw Error('雲端進度已更新，請重新確認。');
      } else {
        const cache=read();
        if (initial && offline(error) && cache?.version===0 && journal()) {
          // An interrupted first PUT can have committed. Only its verified GET permits admission.
          const confirmed=await fetchSave();
          if (confirmed.version>0) {accept(confirmed);return;}
        }
        if (offline(error) && cache?.version>0) {
          report(owner,'連線暫停，等待同步雲端進度。');
          if (!strict) return;
        }
        throw error;
      }
    }
  }
  return {
    read:()=>{
      const snapshot=read()?.snapshot;
      return validSnapshot(snapshot,uid) ? snapshot : undefined;
    },
    write:localWrite,
    // Start the request before releasing the tab lock. An unconfirmed reply is
    // reconciled through the same journal and writer epoch on the next open.
    sendOnHide:()=>push(true).catch(()=>{}),
    get writer(){return owner;}, get message(){return message;},
    checkpoint:()=>({version:read().version,epoch:read().epoch}),
    open:()=>sequential(()=>refresh({initial:true})),
    sync:()=>sequential(()=>refresh()),
    flush:()=>sequential(()=>refresh({strict:true,drain:true})),
    // Send no wallet values. Only publish a server-owned save after the
    // ordinary outbox is drained and this device's write lease is current.
    refill:balance=>sequential(async()=>{
      await refresh({strict:true,drain:true});
      requireLock();
      const cache=read();
      if (!owner || cache.dirty || !cache.version || cache.snapshot.stones!==balance)
        throw Error('請重新核對進度。');
      const id=crypto.randomUUID();
      let remote;
      try {
        remote=await request('/me/save',{...options,method:'PUT',body:{
          action:'pioneer_refill',request_id:id,version:cache.version,writer_epoch:cache.epoch
        }});
      } catch (error) {
        // A lost response must never lead to a second grant.
        requireLock();
        remote=await fetchSave();
      }
      accept(remote,{replace:true});
      if (!remote.is_writer || remote.writer_epoch!==cache.epoch || remote.version!==cache.version+1 ||
          remote.snapshot?.cloudWriteId!==id || remote.snapshot.stones!==balance+PIONEER_REFILL)
        throw Error('未能確認星石補充。');
    }),
    takeover:()=>sequential(async()=>{
      requireLock();
      const remote=await fetchSave();accept(remote,{replace:true});
      if (!remote.is_writer) {
        const accepted=await request('/me/writer',{...options,method:'POST',body:{writer_epoch:remote.writer_epoch}});
        validateAccount(accepted,uid);
        accept(await fetchSave(),{replace:true});
      }
      if (!owner) throw Error('尚未取得此帳號的寫入權。');
      await push();
    }),
    reset:(fresh,id,expected)=>sequential(async()=>{
      requireLock();
      const remote=await fetchSave();accept(remote,{replace:false});
      // Covers a refresh after the reset committed but before the browser received its reply.
      if (remote.snapshot?.memoryResetId!==id) {
        if (!owner || !expected || expected.epoch!==remote.writer_epoch || expected.version!==remote.version)
          throw Object.assign(Error('封存後的雲端進度已變更，請保留進度並重新確認。'),{code:'reset_conflict'});
        localWrite({...fresh,memoryResetId:id});
        await refresh({strict:true,drain:true});
        if (read()?.dirty || read()?.snapshot.memoryResetId!==id) throw Error('清除進度尚未同步。');
      }
      return read().snapshot;
    })
  };
}
