import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { stagePriority } from '../../js/core/preload.js';
const { surfaces, surface, prepareSurfaces, texturePath } = await import('../../js/world/terrain-art.js');

const root = new URL('../../',import.meta.url);
const names = [...new Set(Object.values(surfaces).flat())];

test('Every preview surface has a preloaded lossless WebP within budget', () => {
  const manifest = readFileSync(new URL('data/asset-list.js',root),'utf8');
  assert.equal(names.length,14);
  for (const name of names) {
    const path = texturePath(name), url = new URL(path,root);
    assert.ok(manifest.includes(JSON.stringify(path)),path);
    assert.ok(statSync(url).size < 2*1024*1024,path);
    const data = readFileSync(url);
    assert.equal(data.toString('ascii',12,16),'VP8L',path);
    const dims = data.readUInt32LE(21);
    assert.equal((dims & 16383)+1,2048);
    assert.equal(((dims >>> 14)&16383)+1,name === 'wall-frieze' ? 512 : 2048);
    assert.ok(stagePriority(path.match(/ew(\d)_/)[1] + '-1',path) < stagePriority('1-1',path));
  }
});

test('Opt-in, bounded decodes, graceful failure, retry and cancellation on district change',async t => {
  globalThis.location = {search:''};
  globalThis.EW = {VERSION:'test'};
  let fail = true, reads = 0, active = 0, peak = 0;
  globalThis.Image = class {
    async decode() {
      reads++;
      peak = Math.max(peak,++active);
      await Promise.resolve();
      active--;
      if (fail && this.src.includes('jade-floor')) throw new Error('missing');
    }
  };
  globalThis.document = {createElement:()=>({getContext:()=>({drawImage(){}})})};
  t.mock.method(console,'warn',()=>{});
  await prepareSurfaces('5-2');
  assert.equal(reads,0);
  location.search = '?terrain=new';
  await prepareSurfaces('5-2');
  assert.equal(peak,2);
  assert.ok(surface('scale-red'));
  assert.equal(surface('jade-floor'),undefined);
  assert.equal(console.warn.mock.calls.length,1);
  fail = false;
  await prepareSurfaces('5-2');
  assert.equal(reads,surfaces['5-2'].length+1);
  assert.ok(surface('jade-floor'));
  await Promise.all([prepareSurfaces('3-1'),prepareSurfaces('6-1')]);
  assert.deepEqual(names.filter(surface),['lake-enamel']);
  await prepareSurfaces('1-1');
  assert.deepEqual(names.filter(surface),[]);
});

test('The Kunlun sky is exclusive to the art review and releases on district exit',async () => {
  globalThis.location={search:'?terrain=art'};
  globalThis.EW={VERSION:'test'};
  globalThis.Image=class {
    naturalWidth=1254; naturalHeight=1254;
    async decode() {}
  };
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})};
  const url=texturePath('heavens');
  assert.ok(readFileSync(new URL('data/asset-list.js',root),'utf8').includes(JSON.stringify(url)));
  assert.ok(stagePriority('5-1',url)<stagePriority('4-1',url));
  await prepareSurfaces('5-1');
  assert.equal(surface('heavens').width,1254);
  const atlas=surface('heavens');
  await prepareSurfaces('5-2');
  assert.equal(atlas,surface('heavens'));
  await prepareSurfaces('3-1');
  assert.equal(surface('heavens'),undefined);
  location.search='?terrain=new';
  await prepareSurfaces('5-1');
  assert.equal(surface('heavens'),undefined);
  assert.ok(surface('starchart'));
});
