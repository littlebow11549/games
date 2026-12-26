import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fourOn} from '../../js/core/config.js';
import {quickPassHref} from '../../js/ui/quick-pass.js';

test('Tripo previews are isolated from the normal game and survive review navigation',()=>{
  for(const mode of ['tripo','tripo-far']){
    const base='https://example.org/?beasts='+mode;
    globalThis.location=new URL(base);
    assert.equal(fourOn(),false);
    globalThis.location=new URL(base+'&quickpass=1');
    assert.equal(fourOn(),true);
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
