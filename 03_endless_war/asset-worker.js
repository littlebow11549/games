// Only serve immutable copies of this game's listed assets. Never cache navigation or code.
importScripts('./data/asset-list.js' + self.location.search);
const scope = self.registration.scope;
const store = 'ew-assets:' + scope;
const pending = new Map();
const keyFor = path => scope + path + '?sha=' + self.EW_ASSETS[path];
const pathFor = url => decodeURI(url.pathname.slice(new URL(scope).pathname.length));

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  try {
    const cache = await caches.open(store);
    const valid = new Set(Object.keys(self.EW_ASSETS).map(keyFor));
    for (const req of await cache.keys()) if (!valid.has(req.url)) await cache.delete(req);
  } catch { /* Private browsing can disable Cache Storage. */ }
})()));

// Safari requests the first bytes of a video before it begins playback.
async function partial(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return null;
  const blob = await response.blob(), size = blob.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + size}});
  return new Response(blob.slice(start, end + 1), {status:206, headers:{
    'Accept-Ranges':'bytes', 'Content-Type':blob.type, 'Content-Length':String(end - start + 1),
    'Content-Range':'bytes ' + start + '-' + end + '/' + size,
  }});
}

async function download(cache, key, request) {
  const response = await fetch(request);
  if (response.status !== 200 || response.redirected || response.headers.has('Content-Range')) throw new Error('Incomplete response');
  try { await cache.put(key, response); }
  catch (error) {
    if (error.name === 'QuotaExceededError') return false;
    throw error;
  }
  return true;
}
async function serve(request, key) {
  const warm = request.headers.has('X-EW-Preload');
  const range = request.headers.get('Range');
  try {
    const cache = await caches.open(store).catch(() => null);
    if (!cache) return fetch(request);
    // Do not delay live streaming behind a full movie download.
    if (!range && pending.has(key)) await pending.get(key);
    const hit = await cache.match(key);
    if (hit) {
      if (warm) return new Response(null, {status:204});
      if (!range) return hit;
      return await partial(hit, range) || fetch(request);
    }
    if (warm && !range) {
      if (!pending.has(key)) pending.set(key, download(cache, key, request).finally(() => pending.delete(key)));
      return new Response(null, {status:await pending.get(key) ? 204 : 507});
    }
  } catch {
    // A failed cache write must not turn into a second download of a large file.
    if (warm) return new Response(null, {status:503});
  }
  return fetch(request);
}
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode === 'navigate' || !req.url.startsWith(scope)) return;
  const url = new URL(req.url);
  if (url.search && url.search !== self.location.search) return;
  const path = pathFor(url);
  if (Object.hasOwn(self.EW_ASSETS, path)) event.respondWith(serve(req, keyFor(path)));
});
