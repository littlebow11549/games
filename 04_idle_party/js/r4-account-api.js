import {ACCOUNT_SEASON} from './season.js?v=20261221-R6';

const registryOrigin = 'https://star-journey-device-registry.inwarddrive32.chatgpt.site';
const gameOrigin = 'https://littlebow11549.github.io';

export function r4Origin() {
  const {origin,hostname,protocol} = window.location;
  if (origin === gameOrigin || origin === registryOrigin) return registryOrigin;
  if (['localhost','127.0.0.1','[::1]'].includes(hostname) && ['http:','https:'].includes(protocol)) return origin;
  throw Error('此網址未開放正式帳號服務。');
}

export async function r4Request(path, {deviceKey,method='GET',body,signal,keepalive=false}={}) {
  const origin = r4Origin();
  const url = new URL('/player/v1' + path, origin);
  if (!path.startsWith('/') || url.origin !== origin || !url.pathname.startsWith('/player/v1/')) {
    throw Error('帳號服務路徑不正確。');
  }
  const headers = {Accept:'application/json'};
  if (path !== '/season') headers['X-Journey-Season'] = ACCOUNT_SEASON;
  if (deviceKey) headers.Authorization = 'Bearer ' + deviceKey;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, {
    method,headers,keepalive,body:body === undefined ? undefined : JSON.stringify(body),
    signal:signal || AbortSignal.timeout(12000),credentials:'omit',redirect:'error',
    referrerPolicy:'no-referrer',cache:'no-store'
  });
  let data;
  try { data = await response.json(); } catch { /* Missing route or interrupted response. */ }
  if (!response.ok || !data || typeof data !== 'object') {
    const error = Error('帳號服務未完成這次請求。');
    error.status = response.status;
    error.code = data?.error_code;
    // The enrollment check handles replacement credentials. An active game must
    // go back through that check as soon as the service confirms eviction.
    if (error.status===401 && error.code==='device_signed_out' && path!=='/me/account') {
      window.location.reload();
    }
    throw error;
  }
  return data;
}
