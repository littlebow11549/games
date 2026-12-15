// Credentials may only travel to the verified player service. The public mailbox request carries no identity.
const mailboxUrl='https://raw.githubusercontent.com/littlebow11549/games/refs/heads/star-journey-gm/04_idle_party/ops/grants-v1.json';
const active=new WeakMap();
const registered=new Set();
const unavailableUntil=new Map();
const uidPattern=/^SJ-[A-F0-9]{16}$/;
const pagesHost=host=>host==='github.io' || host.endsWith('.github.io');

// A managed HTTPS player API can be enabled here in a reviewed release.
const trustedPlayerOrigin='';

function apiOrigin(serviceBase=trustedPlayerOrigin) {
  const here=globalThis.location;
  if (serviceBase) {
    const requested=new URL(serviceBase,here.origin);
    if (requested.origin!==here.origin && (!trustedPlayerOrigin || requested.origin!==trustedPlayerOrigin))
      throw new Error('尚未設定此星石服務。');
    if (requested.origin!==here.origin) return requested.origin;
  }
  if (pagesHost(here.hostname)) return null;
  if (here.protocol!=='https:' && !['localhost','127.0.0.1','[::1]'].includes(here.hostname)) return null;
  return here.origin;
}

function request(url,options={}) {
  return fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
    signal:AbortSignal.timeout(9000),...options});
}

export async function registerDevice({publicUid,deviceKey},{serviceBase}={}) {
  const origin=apiOrigin(serviceBase);
  if (!origin) return {available:false};
  if (!uidPattern.test(publicUid) || !/^[A-Za-z0-9_-]{43}$/.test(deviceKey)) throw new Error('裝置憑證無效。');
  if ((unavailableUntil.get(origin)||0)>Date.now()) return {available:false};
  const status=await request(origin+'/player/v1/status');
  if ([404,405].includes(status.status) || status.headers.get('Content-Type')?.includes('text/html')) {
    unavailableUntil.set(origin,Date.now()+60_000);
    return {available:false};
  }
  if (!status.ok) throw new Error('玩家服務暫時無法連線。');
  const capabilities=await status.json();
  if (capabilities.service!=='star-journey-player' || capabilities.version!==1) return {available:false};
  const response=await request(origin+'/player/v1/device/register',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({public_uid:publicUid,device_key:deviceKey})});
  if (!response.ok) throw new Error('玩家服務無法完成裝置登記。');
  const wallet=await response.json();
  if (wallet.public_uid!==publicUid) throw new Error('玩家服務回傳的遊玩編號不符。');
  registered.add(origin+'/'+publicUid);
  return {...wallet,available:true};
}

export async function archiveDeviceMemory(identity,record) {
  if (record.snapshot?.deviceUid!==identity.publicUid) throw Error('封存進度與遊玩編號不符。');
  // Only the game save belongs in the archive. Fail closed on a malformed legacy save.
  const secrets=new Set(['devicekey','authorization','credential','accesstoken','refreshtoken','password','proof']);
  const body=JSON.stringify(record,(key,value)=>{
    if (secrets.has(key.toLowerCase().replace(/[_-]/g,'')) || (typeof value==='string' && value.includes(identity.deviceKey)))
      throw Error('這份存檔含裝置憑證，無法封存。');
    return value;
  });
  let origin;
  if (pagesHost(location.hostname)) {
    const {syncPublicRegistry} = await import('./device-registration.js?v=20261215-R3.4');
    // An enrollment already started by this or another tab owns the retry window.
    // Await its stored acknowledgement without bypassing the registration backoff.
    const deadline = performance.now() + 7000;
    let registry = await syncPublicRegistry(identity);
    let delay = 100;
    while (!registry?.synced && navigator.onLine && performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve,Math.min(delay,deadline-performance.now())));
      registry = await syncPublicRegistry(identity);
      delay = Math.min(delay * 2,1000);
    }
    if (!registry?.synced) throw Error('此遊玩編號尚未完成登記冊同步。');
    origin = 'https://star-journey-device-registry.inwarddrive32.chatgpt.site';
  } else {
    origin = apiOrigin();
    if (!origin || !(await registerDevice(identity)).available) throw Error('記憶封存服務尚未連線。');
  }
  const response=await request(origin+'/player/v1/me/memory-archives',{method:'POST',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+identity.deviceKey},body});
  if (response.status===409 || response.status===410) {
    const error=Error(response.status===410 ? '這筆封存請求已逾期。' : '這筆封存與原先送出的內容不符。');
    error.archiveFinal=true;
    throw error;
  }
  if (response.status!==200 && response.status!==201) throw Error('記憶封存尚未成功。');
  const receipt=await response.json();
  if (receipt.public_uid!==identity.publicUid || receipt.request_id!==record.request_id ||
      receipt.duplicate!==(response.status===200) || !Number.isFinite(Date.parse(receipt.archived_at)) ||
      !(Date.parse(receipt.expires_at)>Date.parse(receipt.archived_at)))
    throw Error('封存回執與此裝置或這次請求不符。');
  return receipt;
}

async function publicMail(publicUid) {
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('star-journey:recipient:v1:'+publicUid));
  const key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  const url=new URL(mailboxUrl);
  url.searchParams.set('rev',String(Math.floor(Date.now()/60000)));
  const response=await request(url.href);
  if (response.status===404) return {available:false};
  if (!response.ok) throw new Error('暫時無法讀取 GM 派發。');
  const data=await response.json();
  if (data.schema!==1 || data.season!=='r3' || !data.recipients || typeof data.recipients!=='object' || Array.isArray(data.recipients))
    throw new Error('公開派發索引版本不符。');
  const rows=data.recipients[key]??[];
  if (!Array.isArray(rows)) throw new Error('派發名單格式有誤。');
  return {available:true, rows};
}

async function syncService(session,identity,options) {
  const {publicUid,deviceKey}=identity, origin=apiOrigin(options.serviceBase);
  if (!origin) return {available:false};
  const registrationKey=origin+'/'+publicUid;
  if (!registered.has(registrationKey) && !(await registerDevice(identity,options)).available) return {available:false};
  let appliedCount=0,appliedStones=0;
  for (;;) {
    const state=session.snapshot();
    const before=state.deviceCredits?.serviceVersion ?? state.creditFloor?.serviceVersion ?? 0;
    const res=await request(origin+'/player/v1/me/credits?after_version='+before,{headers:{Authorization:'Bearer '+deviceKey}});
    if (res.status===401) registered.delete(registrationKey);
    if (!res.ok) throw new Error('暫時無法讀取星石明細。');
    const page=await res.json();
    if (page.public_uid!==publicUid || !Array.isArray(page.credits) || typeof page.has_more!=='boolean' ||
        page.credits.length>100 || (page.has_more && !page.credits.length)) throw new Error('星石收件明細不符。');
    if (page.credits.length) {
      const receipt=session.command('applyDeviceCredits',{publicUid,credits:page.credits});
      if (!receipt.ok) throw new Error(receipt.message);
      appliedCount+=receipt.appliedCount;
      appliedStones+=receipt.appliedStones;
    }
    if (!page.has_more) break;
    if ((session.snapshot().deviceCredits?.serviceVersion || 0)<=before) throw new Error('星石明細未能持續同步。');
  }
  return {available:true,appliedCount,appliedStones};
}

async function syncAll(session,identity,options) {
  const state=session.snapshot(), publicUid=identity?.publicUid;
  if (state.readOnly || state.dev || !uidPattern.test(publicUid) || state.deviceUid!==publicUid)
    return {available:false,appliedCount:0,appliedStones:0};
  const results=await Promise.allSettled([
    syncService(session,identity,options),
    publicMail(publicUid).then(mail=>{
      if (!mail.available || !mail.rows.length) return {available:mail.available,appliedCount:0,appliedStones:0};
      const receipt=session.command('applyDeviceCredits',{publicUid,github:mail.rows});
      if (!receipt.ok) throw new Error(receipt.message);
      return {...receipt,available:true};
    })
  ]);
  const summary={available:false,appliedCount:0,appliedStones:0,errors:[]};
  for (const item of results) {
    if (item.status==='rejected') summary.errors.push(item.reason?.message||'同步暫停。');
    else if (item.value.available) {
      summary.available=true;
      summary.appliedCount+=item.value.appliedCount||0;
      summary.appliedStones+=item.value.appliedStones||0;
    }
  }
  if (!summary.available && summary.errors.length) throw new Error(summary.errors.join(' '));
  return summary;
}

export function syncDeviceCredits(session,identity,options={}) {
  if (!active.has(session)) {
    active.set(session,syncAll(session,identity,options).finally(()=>active.delete(session)));
  }
  return active.get(session);
}

const purchaseSyncs = new WeakMap();

async function purchaseOrigin(identity) {
  if (pagesHost(location.hostname)) {
    const {syncPublicRegistry} = await import('./device-registration.js?v=20261215-R3.4');
    if (!(await syncPublicRegistry(identity)).synced) throw Error('遊玩編號尚未完成登記，稍後會自動重試。');
    return 'https://star-journey-device-registry.inwarddrive32.chatgpt.site';
  }
  const origin = apiOrigin();
  if (!origin) throw Error('購石服務尚未連線。');
  if (!registered.has(origin+'/'+identity.publicUid) && !(await registerDevice(identity)).available)
    throw Error('購石服務尚未連線。');
  return origin;
}

async function reconcilePurchases(session,identity) {
  const {publicUid:uid,deviceKey} = identity;
  const writable = () => !session.snapshot().readOnly && session.snapshot().deviceUid === uid;
  const write = (type,payload) => {
    const result = session.command(type,{uid,...payload});
    if (!result.ok) throw Error(result.message);
  };
  if (!writable() || !navigator.onLine) return;
  const origin = await purchaseOrigin(identity);
  const headers = {Authorization:'Bearer '+deviceKey};
  const order = session.snapshot().purchaseLedger?.outbox;
  let sendError;
  if (writable() && order) {
    try {
      const response = await request(origin+'/player/v1/me/purchases',{method:'POST',
        headers:{...headers,'Content-Type':'application/json'},
        body:JSON.stringify({pack_id:order.pack,request_id:order.requestId})});
      if (!response.ok) throw Error('購買申請等待重新連線。');
      const {purchase} = await response.json();
      write('purchaseSent',{requestId:order.requestId,purchase});
    } catch (error) { sendError = error; }
  }
  while (writable()) {
    const after = session.snapshot().purchaseLedger?.after ?? 0;
    const response = await request(origin+'/player/v1/me/purchases/approved?after='+after,{headers});
    if (!response.ok) throw Error('購石核准紀錄尚未同步。');
    const page = await response.json();
    if (!Array.isArray(page.purchases) || typeof page.has_more !== 'boolean') throw Error('購石紀錄格式有誤。');
    if (page.purchases.length) write('purchaseApply',{rows:page.purchases});
    if (!page.has_more) break;
    if ((session.snapshot().purchaseLedger?.after ?? 0) <= after) throw Error('核准序號未向前推進。');
  }
  if (sendError) throw sendError;
}

// Share the current request between foreground polling and checkout.
export function syncPurchases(session,identity) {
  if (!purchaseSyncs.has(session)) {
    const work = reconcilePurchases(session,identity).finally(()=>purchaseSyncs.delete(session));
    purchaseSyncs.set(session,work);
  }
  return purchaseSyncs.get(session);
}
