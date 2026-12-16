import {createState} from './model.js?v=20261216-frostbear1';
import {seasonKeys} from './season.js?v=20261215-R3.4';

async function proofFor(deviceKey) {
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode('star-journey:device:v1:' + deviceKey));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
}

async function candidate() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const deviceKey = btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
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
    if (identity.season === 'r3') throw Error('這個瀏覽器的本季存檔無法讀取，請確認網站資料仍可使用。');
    const fresh = createState(dev);
    fresh.deviceUid = identity.publicUid;
    const value = JSON.stringify(fresh);
    localStorage.setItem(keys.save,value);
    if (localStorage.getItem(keys.save) !== value) throw Error('遊戲進度未能儲存在此裝置。');
  } else {
    const saved = JSON.parse(raw);
    if (saved.deviceUid !== identity.publicUid || saved.version !== 1 || saved.dev !== dev) {
      throw Error('本季存檔與裝置編號不符，請核對目前使用的瀏覽器。');
    }
  }
  // Old R2 tabs may still write their retired key. They cannot touch this season's save.
  for (const key of keys.legacy) localStorage.removeItem(key);
  return identity.registered && identity.season === 'r3' ? identity : {...identity,registered:true,season:'r3'};
}

export async function requireDevice(options) {
  const keys = seasonKeys(options);
  const box = document.querySelector('#device-enrollment');
  const title = document.querySelector('#entry-content');
  const button = box.querySelector('#device-register');
  const status = box.querySelector('[role="status"]');
  if (keys.mode !== 'normal') box.querySelector('.device-explainer').textContent = '此為獨立評測裝置。登記後可進入評測存檔。';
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
        status.textContent = error?.message?.startsWith('本季') || error?.message?.startsWith('這個瀏覽器')
          ? error.message : '登記尚未完成。請確認網站儲存、網路連線後再試，同一裝置會沿用原編號。';
        button.disabled = false;
        button.focus();
      }
    };
  });
}

const publicRegistryEndpoint = 'https://star-journey-device-registry.inwarddrive32.chatgpt.site/v1/devices';

export async function syncPublicRegistry(identity) {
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
  if(location.origin!=='https://littlebow11549.github.io' || !identity?.deviceKey || !/^[a-f0-9]{32}$/.test(event))return false;
  const url=new URL('/player/v1/me/visits',publicRegistryEndpoint);
  const result=await fetch(url,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+identity.deviceKey},
    body:JSON.stringify({event})});
  return result.ok && (await result.json()).recorded===true;
}
