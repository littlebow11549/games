import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fourOn,fourMode,fourKeys} from '../../js/core/config.js';
import {quickPassHref} from '../../js/ui/quick-pass.js';

import {selectedBeast,stagePriority} from '../../js/core/preload.js';

test('campaign defaults to R1 and preloads only the selected LOD',()=>{
  globalThis.location=new URL('https://example.org/');
  assert.equal(fourMode(),'tripo');
  assert.deepEqual(fourKeys,{'1-1':'mini','3-2':'kui','4-2':'pao','6-1':'di'});
  for(const [id,key] of Object.entries(fourKeys)){
    const path='assets/runtime/models/tripo4/'+key;
    for(const mode of ['tripo','tripo-far','3d','old']){
      assert.equal(selectedBeast(path+'.glb',mode),mode==='tripo');
      assert.equal(selectedBeast(path+'-far.glb',mode),mode==='tripo-far');
      assert.ok(selectedBeast('assets/runtime/models/stage11.glb',mode));
    }
    assert.ok(stagePriority(id,path+'.glb')<stagePriority('2-1',path+'.glb'));
  }
});
test('review alternatives stay isolated from the campaign',()=>{
  for(const mode of ['tripo','tripo-far']){
    const base='https://example.org/?beasts='+mode;
    globalThis.location=new URL(base);
    assert.equal(fourMode(),'tripo');
    globalThis.location=new URL(base+'&quickpass=1');
    assert.equal(fourOn(),true);
    assert.equal(fourMode(),mode);
    assert.equal(new URL(quickPassHref(location.href,true)).searchParams.get('beasts'),mode);
    assert.equal(new URL(quickPassHref(location.href,false)).searchParams.has('beasts'),false);
  }
});

for (const [id,bones,extras] of [
  ['kui',21,['pendant','SashRim']],['mini',23,['banner']],
  ['pao',36,['vial']],['di',43,['clock','bells','shard']]
]) test(id+' has compatible near and far skeletons, detachable props and six playable tracks',()=>{
  let near;
  for(const lod of ['','-far']){
    const file=readFileSync(new URL('../../assets/runtime/models/tripo4/'+id+lod+'.glb',import.meta.url));
    assert.equal(file.toString('ascii',0,4),'glTF');
    assert.equal(file.readUInt32LE(8),file.length);
    const gl=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
    const joints=gl.skins[0].joints.map(j=>gl.nodes[j].name);
    assert.equal(joints.length,bones);
    assert.equal(joints.some(j=>/jaw|mandible/i.test(j)),id!=='di');
    if (near) assert.deepEqual(joints,near);
    near=joints;
    assert.deepEqual(gl.animations.map(c=>c.name),['idle','move','attack','skill','hit','death']);
    for(const c of gl.animations) assert.ok(c.channels.length && c.samplers.every(s=>gl.accessors[s.input].count>1));
    assert.ok(gl.images.every(im=>Number.isInteger(im.bufferView)));
    for (const prop of extras) assert.ok(gl.nodes.some(n=>n.skin==null && gl.meshes[n.mesh]?.name===prop));
    const tris=gl.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+gl.accessors[p.indices].count/3,0);
    assert.ok(tris<(lod?9000:20000));
  }
});

test('entry script cache key matches the current release',()=>{
  const file=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
  const version=file('js/version.js').match(/const VERSION\s*=\s*['"]([^'"]+)/)[1];
  assert.ok(file('index.html').includes('js/version.js?v='+version+'"'));
});
