import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const THREE=await import('three');
const {bellCasting}=await import('../../js/world/mirror-bell.js');

test('6-1 bell is centred on a complete mask, with continuous UVs and a separate crown register',()=>{
  const png=readFileSync(new URL('../../assets/runtime/pic/mirror/bell-taotie.png',import.meta.url));
  const width=png.readUInt32BE(16), height=png.readUInt32BE(20);
  assert.equal(width,height);
  assert.ok(width>=1024);
  const owned=new Set();
  const keep=o=>{ owned.add(o);return o; };
  const map=keep(new THREE.Texture());
  map.colorSpace=THREE.SRGBColorSpace;
  const {shell,crown,face,gilt}=bellCasting(keep,map);
  assert.equal(face.map,map);
  assert.equal(face.map.wrapS,THREE.RepeatWrapping);
  assert.equal(face.bumpMap.colorSpace,THREE.NoColorSpace);
  assert.equal(face.map.colorSpace,THREE.SRGBColorSpace);
  assert.equal(face.bumpMap.source,map.source);
  assert.equal(gilt.map.source,map.source);
  const {uv,position}=shell.attributes;
  assert.equal(uv.getX(0),.5);
  assert.equal(uv.getX(uv.count-1),3.5);
  for(let i=1;i<uv.count;i++){
    if(uv.getX(i)===uv.getX(i-1)) {
      assert.ok(uv.getY(i)>uv.getY(i-1));
      assert.ok(position.getY(i)>position.getY(i-1));
    }
  }
  const top=crown.attributes.uv;
  for(let i=0;i<top.count;i++) assert.ok(top.getY(i)>.83 && top.getY(i)<=1);
  for(const item of owned)item.dispose();
});
