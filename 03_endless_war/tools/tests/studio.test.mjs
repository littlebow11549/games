import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { studioOn, terrainOn, artOn } from '../../js/core/config.js';
import { quickPassHref } from '../../js/ui/quick-pass.js';
import { stagePriority } from '../../js/core/preload.js';
import { prepareSurfaces, texturePath, surface } from '../../js/world/terrain-art.js';
import { zhulongStudio } from '../../js/world/zhulong-studio.js';

test('Studio opt-in keeps the existing modes and navigation independent', () => {
  for(const [mode,t,a,s] of [['',false,false,false],['new',true,false,false],['art',true,true,false],
    ['studio',true,true,true],['wrong',false,false,false]]){
    globalThis.location = new URL('https://example.org/?stage=3-1&terrain='+mode);
    assert.deepEqual([terrainOn(),artOn(),studioOn()],[t,a,s]);
    const next = new URL(quickPassHref(location.href,true));
    assert.equal(next.searchParams.get('terrain'),t?mode:null);
    assert.equal(next.searchParams.has('stage'),false);
  }
});

test('Preload the cloud atlas once for both thunder levels, release on leaving',async()=>{
  globalThis.location={search:'?terrain=studio'};
  globalThis.EW={VERSION:'test'};
  const paths=[];
  globalThis.Image=class {
    naturalWidth=1254; naturalHeight=1254;
    async decode(){ paths.push(this.src); }
  };
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})};
  const atlas=texturePath('heavens');
  assert.equal(stagePriority('3-1',atlas),1);
  await prepareSurfaces('3-1');
  const cloud=surface('heavens');
  assert.equal(cloud.width,1254);
  await prepareSurfaces('3-2');
  assert.equal(surface('heavens'),cloud);
  assert.equal(paths.filter(p=>p.includes(atlas)).length,1);
  await prepareSurfaces('4-1');
  assert.equal(surface('heavens'),undefined);
  location.search='?terrain=art';
  assert.equal(stagePriority('3-1',atlas),6);
});

test('Studio dragon follows the encounter rig without non-finite vertices or unowned draws',()=>{
  const owned=new Set();
  const {root,head,eyes,follow}=zhulongStudio(o=>{owned.add(o);return o;});
  assert.equal(eyes.length,2);
  let draws=0,faces=0;
  root.traverse(m=>{
    if(!m.isMesh)return;
    draws++;
    const geo=m.geometry;
    assert.ok(owned.has(geo) && owned.has(m.material));
    faces+=(geo.index?.count??geo.attributes.position.count)/3;
    for (const attr of Object.values(geo.attributes)) assert.ok(attr.array.every(Number.isFinite));
    if(geo.index)assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count));
  });
  assert.ok(draws>0 && draws<=8 && faces<30000);
  for(const pose of [[.35,7.6,.55],[0,2.8,2.75],[0,7.6,1.85],[0,6.7,.05]]) {
    head.position.set(...pose);follow();root.updateMatrixWorld(true);
    root.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
  }
  for(const o of owned)o.dispose();
});
