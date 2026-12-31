import {createState} from './model.js?v=20261231-R6.8-monsters1';
import {r4Request} from './r4-account-api.js?v=20261231-R6.8-monsters1';
import {mountR4Station} from './r4-station.js?v=20261231-R6.8-monsters1';
import {ACCOUNT_SEASON, PIONEER_REWARD, seasonKeys, validOpeningReward} from './season.js?v=20261221-R6';

async function proofFor(deviceKey) {
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode('star-journey:device:v1:' + deviceKey));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
}

function createDeviceKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

async function candidate() {
  const deviceKey = createDeviceKey();
  const proof = await proofFor(deviceKey);
  return {deviceKey, publicUid:'SJ-' + proof.slice(0,16).toUpperCase(), registered:false};
}

// Participating tabs use the same identity. The secret is durable before the first
// network request; a failed registration reuses it on the next attempt.
function deviceRecord(mode, update) {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open('idle_party.device-identities',1);
    request.onupgradeneeded = () => request.result.createObjectStore('devices');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('devices', update ? 'readwrite' : 'readonly');
      const store = tx.objectStore('devices');
      const read = store.get(mode);
      let result, error;
      read.onsuccess = () => {
        try {
          result = read.result;
          if (!update) return;
          const next = update(result);
          if (next !== result) store.put(next,mode);
          result = next;
        } catch (caught) { error = caught; tx.abort(); }
      };
      tx.oncomplete = () => { db.close(); resolve(result); };
      tx.onabort = () => { db.close(); reject(error || tx.error); };
    };
  });
}

function prepareSeason(identity, keys, dev) {
  const raw = localStorage.getItem(keys.save);
  if (raw === null) {
    if (identity.season === 'r3') throw Error('這個瀏覽器的遊戲存檔無法讀取，請確認網站資料仍可使用。');
    const fresh = createState(dev);
    fresh.deviceUid = identity.publicUid;
    const value = JSON.stringify(fresh);
    localStorage.setItem(keys.save,value);
    if (localStorage.getItem(keys.save) !== value) throw Error('遊戲進度未能儲存在此裝置。');
  } else {
    const saved = JSON.parse(raw);
    if (saved.deviceUid !== identity.publicUid || saved.version !== 1 || saved.dev !== dev) {
      throw Error('遊戲存檔與裝置編號不符，請核對目前使用的瀏覽器。');
    }
  }
  // Old R2 tabs may still write their retired key. They cannot touch this season's save.
  for (const key of keys.legacy) localStorage.removeItem(key);
  return identity.registered && identity.season === 'r3' ? identity : {...identity,registered:true,season:'r3'};
}

async function requireLocalDevice(options) {
  const keys = seasonKeys(options);
  const box = document.querySelector('#device-enrollment');
  const title = document.querySelector('#entry-content');
  const button = box.querySelector('#device-register');
  const status = box.querySelector('[role="status"]');
  document.getElementById('account-season-label').textContent = '星之旅途 · 評測';
  document.getElementById('device-title').textContent = '開啟評測存檔';
  box.querySelector('.device-explainer').textContent = '登記這個瀏覽器即可進入獨立評測存檔。';
  button.textContent = '登記評測裝置';
  document.getElementById('account-create-pane').hidden = false;
  document.getElementById('account-use-existing').hidden = true;
  async function finish() {
    return deviceRecord(keys.mode, record => prepareSeason(record,seasonKeys(options),Boolean(options.dev)));
  }
  function allow(identity) {
    box.hidden = true;
    title.hidden = false;
    return identity;
  }
  try {
    const known = await deviceRecord(keys.mode);
    if (known?.registered) {
      if ('SJ-' + (await proofFor(known.deviceKey)).slice(0,16).toUpperCase() !== known.publicUid) {
        throw Error('裝置身分資料不一致。');
      }
      return allow(await finish());
    }
  } catch {
    status.textContent = '無法讀取本機資料，請確認瀏覽器允許網站儲存後重試。';
  }
  box.hidden = false;
  box.querySelector("#device-title").focus({preventScroll:true});
  return new Promise(resolve => {
    button.onclick = async () => {
      button.disabled = true;
      status.textContent = '正在登記…';
      try {
        const next = await candidate();
        const id=await deviceRecord(keys.mode, previous => previous || next);
        if ('SJ-' + (await proofFor(id.deviceKey)).slice(0,16).toUpperCase() !== id.publicUid) {
          throw Error('裝置身分資料不一致。');
        }
        const enrolled = await finish();
        button.onclick = null;
        resolve(allow(enrolled));
      } catch (error) {
        status.textContent = error?.message?.startsWith('遊戲存檔') || error?.message?.startsWith('這個瀏覽器')
          ? error.message : '登記尚未完成。請確認網站儲存、網路連線後再試，同一裝置會沿用原編號。';
        button.disabled = false;
        button.focus();
      }
    };
  });
}

const publicRegistryEndpoint = 'https://star-journey-device-registry.inwarddrive32.chatgpt.site/v1/devices';

export async function syncPublicRegistry(identity) {
  if (identity?.season === ACCOUNT_SEASON) return {synced:true};
  if (identity?.season && identity.season !== 'r3') return {synced:false};
  if (!navigator.onLine) {
    const current=await deviceRecord('normal');
    return {synced:Boolean(current?.registrySyncedAt)};
  }
  const now = Date.now();
  let send = false;
  const record = await deviceRecord('normal', current => {
    if (!current?.registered || current.publicUid !== identity.publicUid) return current;
    if (current.registrySyncedAt || (current.registryRetryAt > now && current.registryRetryAt < now + 600000)) return current;
    send = true;
    const attempts = (current.registryAttempts || 0) + 1;
    return {...current,registryAttempts:attempts,registryRetryAt:now + Math.min(300000,15000 * 2 ** Math.min(5,attempts-1))};
  });
  if (!send) return {synced:Boolean(record?.registrySyncedAt)};
  const proof = await proofFor(identity.deviceKey);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(),6500);
  try {
    const response = await fetch(publicRegistryEndpoint,{method:'POST',credentials:'omit',redirect:'error',
      referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({uid:identity.publicUid,proof})});
    if (!response.ok) return {synced:false};
    const receipt = await response.json();
    if (receipt.uid !== identity.publicUid || receipt.registered !== true) return {synced:false};
    await deviceRecord('normal', current => current?.publicUid === identity.publicUid
      ? {...current,registrySyncedAt:Date.now(),registryRetryAt:0} : current);
    return {synced:true};
  } finally { clearTimeout(timeout); }
}

// Records admission only; the device key stays in this HTTPS Authorization header.
export async function logPlayArrival(identity,event) {
  if (identity?.season === ACCOUNT_SEASON && /^[a-f0-9]{32}$/.test(event)) {
    const result = await r4Request('/me/visits',{method:'POST',deviceKey:identity.deviceKey,body:{event}});
    return result.recorded === true;
  }
  if(identity?.season && identity.season!=='r3')return false;
  if(location.origin!=='https://littlebow11549.github.io' || !identity?.deviceKey || !/^[a-f0-9]{32}$/.test(event))return false;
  const url=new URL('/player/v1/me/visits',publicRegistryEndpoint);
  const result=await fetch(url,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+identity.deviceKey},
    body:JSON.stringify({event})});
  return result.ok && (await result.json()).recorded===true;
}

const publicIdPattern = /^SJ-[0-9A-F]{16}$/;
const recordKey = 'normal.'+ACCOUNT_SEASON;

function identityFrom(account, key) {
  const reward = account?.reward;
  if (!publicIdPattern.test(account?.public_uid) || account.season !== ACCOUNT_SEASON || !validOpeningReward(reward) ||
      !Number.isSafeInteger(account.version) || account.version < 0 ||
      !Number.isSafeInteger(account.writer_epoch) || account.writer_epoch < 0 || typeof account.is_writer !== 'boolean') {
    throw Error('無法確認完整帳號與開局補給回執，請重新連線。');
  }
  return {deviceKey:key,publicUid:account.public_uid,season:ACCOUNT_SEASON,reward,version:account.version,
    writer_epoch:account.writer_epoch,is_writer:account.is_writer,registered:true};
}

function requireR4Device() {
  const el = id => document.getElementById(id);
  const box = el('device-enrollment'), status = el('account-status'), title = el('device-title');
  const panes = {create:el('account-create-pane'),pair:el('account-login-pane'),receipt:el('account-receipt'),retry:el('account-retry')};
  const explainer = box.querySelector('.device-explainer');
  const copy = {
    check:['旅人登記','正在核對這個裝置的登入紀錄。'],
    create:['開啟新旅程','R6.8 沿用 R6 進度。\n換裝置時，請用原編號與配對碼登入。'],
    pair:['登入已有編號','請到原裝置的驛站取得配對碼。最多登入兩台，第三台登入會登出最早登入的裝置。'],
    receipt:['旅人帳號已確認','這個瀏覽器已記住你的登入。請保留網站資料，下次可直接返回旅途。'],
    retry:['正在等待星門開放','正式旅程需要帳號服務確認。可保留此頁，稍後重新連線。']
  };
  let identity, credential, busy = false, current;
  const setPage = (page,message='') => {
    current = page;
    for (const [name,pane] of Object.entries(panes)) pane.hidden = page !== name;
    [title.textContent,explainer.textContent] = copy[page];
    status.textContent = message;
  };
  const controls = Array.from(box.querySelectorAll('button,input'));
  const setBusy = value => {
    busy = value;
    for (const control of controls) control.disabled = value;
    box.setAttribute('aria-busy',String(value));
  };
  box.hidden = false;
  el('entry-content').hidden = true;
  title.focus({preventScroll:true});

  return new Promise(resolve => {
    function admit() {
      window.removeEventListener('online',retryOnline);
      box.hidden = true;
      el('entry-content').hidden = false;
      mountR4Station(identity);
      resolve(identity);
    }
    async function bindAccount(data,{returning=false,paired=false}={}) {
      const next = identityFrom(data,credential.deviceKey);
      if (credential.publicUid && next.publicUid !== credential.publicUid) throw Error('連線回傳了不同的遊玩編號。');
      await deviceRecord(recordKey,previous => {
        if (!previous || previous.deviceKey !== next.deviceKey || (previous.publicUid && previous.publicUid !== next.publicUid)) {
          throw Error('這個裝置的登入狀態已變更，請重新整理。');
        }
        return {...previous,publicUid:next.publicUid,registered:true,season:ACCOUNT_SEASON};
      });
      identity = next;
      el('account-code').value = '';
      if (returning) { admit(); return; }
      el('account-result-uid').textContent = next.publicUid;
      const bonus = next.reward.rank === null ? '本帳號採一般開局，開局贈額為 0 星石。' :
        '第 ' + next.reward.rank + ' 位註冊旅人，開局贈額為 ' + PIONEER_REWARD.toLocaleString('zh-TW') + ' 星石。';
      el('account-reward').textContent = (paired ? '已接手原帳號進度。' : '') + bonus;
      setPage('receipt');
      title.focus();
    }
    async function check() {
      if (busy) return;
      setBusy(true);
      setPage('check');
      try {
        const season = await r4Request('/season');
        if (season.season !== ACCOUNT_SEASON || season.active !== true) {
          setPage('retry','R6 更新中。更新完成後即可註冊或登入。');
          return;
        }
        const key = createDeviceKey();
        credential = await deviceRecord(recordKey,record => record || {deviceKey:key,registered:false});
        if (!/^[A-Za-z0-9_-]{43}$/.test(credential.deviceKey)) throw Error('無法讀取這個瀏覽器的裝置身分。');
        try {
          const account = await r4Request('/me/account',{deviceKey:credential.deviceKey});
          await bindAccount(account,{returning:credential.admitted === true});
        } catch (error) {
          if (error.status === 401 && error.code === 'device_signed_out') {
            // A retired credential must never be reused. Do not clear game saves or
            // overwrite a newer credential another tab may have just established.
            const oldKey = credential.deviceKey;
            credential = await deviceRecord(recordKey,record => record?.deviceKey === oldKey
              ? {deviceKey:createDeviceKey(),registered:false,previousUid:record.publicUid} : record);
            if (credential?.registered) { location.reload(); return; }
          } else if (error.status !== 401 || error.code !== 'registered_device_required') throw error;
          if (credential.previousUid) {
            el('account-uid').value = credential.previousUid;
            setPage('pair','已有兩台較晚登入的裝置，這台已登出。請使用新配對碼重新登入。');
            return;
          }
          if (credential.registered) throw Error('原先的裝置登入尚未獲伺服器確認。');
          setPage('create');
        }
      } catch (error) {
        setPage('retry',error.code === 'season_inactive' ? 'R6 更新中。' : '帳號服務或裝置資料暫時無法讀取。請確認網路與網站儲存後重試。');
      } finally { setBusy(false); }
    }
    async function submit(pair) {
      if (busy || current !== (pair ? 'pair' : 'create')) return;
      let payload = {season:ACCOUNT_SEASON};
      if (pair) {
        const uid = el('account-uid').value.trim().toUpperCase();
        const code = el('account-code').value.replace(/[\s-]/g,'').toUpperCase();
        if (!publicIdPattern.test(uid) || !/^[0-9A-F]{12}$/.test(code)) {
          status.textContent = '遊玩編號格式為 SJ- 加 16 位英數字，配對碼為 12 位 0–9、A–F。';
          el(!publicIdPattern.test(uid) ? 'account-uid' : 'account-code').focus();
          return;
        }
        payload = {public_uid:uid,code};
      }
      setBusy(true);
      status.textContent = pair ? '正在配對裝置…' : '正在確認註冊與開局補給…';
      try {
        const data = await r4Request(pair ? '/accounts/pair' : '/accounts/register',{
          method:'POST',deviceKey:credential.deviceKey,body:payload
        });
        if (pair && data?.public_uid !== payload.public_uid) throw Error('配對回執與輸入編號不符。');
        await bindAccount(data,{paired:pair});
      } catch (error) {
        if (pair && error.code === 'invalid_pair_code') status.textContent = '編號或配對碼有誤，或已過期、使用。請至原裝置重新取碼。';
        else if (error.code === 'season_inactive') setPage('retry','R6 更新中。');
        else if (error.code === 'device_already_linked') setPage('retry','這台裝置已綁定帳號，請重新連線核對。');
        else setPage('retry','尚未收到完整回執。重新連線會先查詢原請求的帳號結果。');
      } finally { setBusy(false); }
    }
    function retryOnline() { if (current === 'retry') void check(); }
    el('device-register').onclick = () => submit(false);
    el('account-use-existing').onclick = () => { setPage('pair'); el('account-uid').focus(); };
    el('account-back').onclick = () => { el('account-code').value=''; setPage('create'); el('account-use-existing').focus(); };
    el('account-login-pane').onsubmit = event => { event.preventDefault(); void submit(true); };
    el('account-continue').onclick = async () => {
      if (!identity || busy) return;
      setBusy(true);
      try {
        await deviceRecord(recordKey,previous => {
          if (previous?.publicUid !== identity.publicUid || previous.deviceKey !== identity.deviceKey) {
            throw Error('遊玩編號未能保存。');
          }
          return {...previous,admitted:true};
        });
        admit();
      } catch { setPage('retry','此裝置未能保存登入資料，請確認瀏覽器允許網站儲存。'); }
      finally { setBusy(false); }
    };
    el('account-retry').onclick = check;
    window.addEventListener('online',retryOnline);
    void check();
  });
}

export function requireDevice(options={}) {
  return seasonKeys(options).mode === 'normal' ? requireR4Device() : requireLocalDevice(options);
}
