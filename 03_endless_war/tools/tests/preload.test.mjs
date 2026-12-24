import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { stagePriority } from '../../js/core/preload.js';

test('preload list matches shipped media and fingerprints', () => {
  execFileSync(process.execPath, ['tools/art/asset-list.mjs', '--check'], {cwd:new URL('../../', import.meta.url)});
});
test('promote the selected district and its first scene', () => {
  const first = stagePriority('2-2','assets/runtime/pic/bg/keyart_2-2.webp');
  assert.ok(first < stagePriority('2-2','assets/runtime/pic/bg/keyart_4-1.webp'));
  for (const [id, name] of [['1-1','models/stage11.glb'], ['2-1','video/harbour-dock.mp4'], ['6-1','pic/mirror/abyss.png']]) {
    const path = 'assets/runtime/' + name;
    assert.ok(stagePriority(id, path) < stagePriority('3-1', path));
  }
});

function worker() {
  const scope = 'https://example.org/games/03_endless_war/';
  const media = scope + 'clip.mp4';
  const listeners = {}, store = new Map();
  let downloads = 0;
  const cache = {
    match: async key => store.get(key)?.clone(),
    put: async (key, res) => store.set(key, res),
  };
  const self = {
    registration:{scope}, location:{search:'?v=test'}, EW_ASSETS:{'clip.mp4':'abc'},
    addEventListener: (key, fn) => { listeners[key] = fn; },
  };
  const fetch = async () => {
    downloads++;
    return new Response('0123456789', {headers:{'Content-Type':'video/mp4'}});
  };
  vm.runInNewContext(readFileSync(new URL('../../asset-worker.js', import.meta.url),'utf8'), {
    self, fetch, caches:{ open:async () => cache }, importScripts() {}, Response, URL,
  });
  const get = (url = media, headers = {}) => {
    let result;
    listeners.fetch({request:new Request(url,{headers}),respondWith(p) { result = p; }});
    return result;
  };
  return {get, media, downloads:() => downloads, store};
}
test('cache one full movie and serve browser byte ranges without another fetch', async () => {
  const {get, media, downloads, store} = worker();
  const preload = () => get(media+'?v=test',{'X-EW-Preload':'1'});
  const results = await Promise.all([preload(), preload()]);
  assert.deepEqual(results.map(r => r.status), [204,204]);
  assert.ok(store.has(media+'?sha=abc'));
  for (const [range, expected] of [['0-1','01'],['-2','89'],['6-','6789'],['8-99','89']]) {
    const response = await get(media,{Range:'bytes='+range});
    assert.equal(response.status,206);
    assert.equal(response.headers.get('content-length'),String(expected.length));
    assert.equal(await response.text(),expected);
  }
  assert.equal((await get(media,{Range:'bytes=10-'})).status,416);
  assert.equal(await (await get()).text(),'0123456789');
  assert.equal(downloads(),1);
});
test('worker leaves navigation, other games and unknown versions alone', () => {
  const {get, media} = worker();
  for (const url of [media+'?v=old', new URL('index.html', media), new URL('../other/clip.mp4',media)]) {
    assert.equal(get(url),undefined);
  }
});
