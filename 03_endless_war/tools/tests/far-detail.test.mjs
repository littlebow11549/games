import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectedBeast} from '../../js/core/preload.js';
import {relief} from '../../js/world/far-relief.js';

const root=new URL('../../assets/runtime/models/',import.meta.url);
const entries=['tripo4/mini','tripo4/pao','tripo4/kui','tripo4/di','ar112/zhulong'];
test('far dye is warmed only for the opted-in and selected LOD',()=>{
  const original=globalThis.location;
  try{
    for(const file of entries){
      const path='assets/runtime/models/'+file+'-far-color.webp';
      const far=file.includes('zhulong')?'ar112=far':'quickpass=1&beasts=tripo-far';
      for(const q of ['','look=film&battle=1',far,'look=film&'+far,'battle=1&'+far]){
        globalThis.location=new URL('https://example.org/?'+q);
        assert.equal(selectedBeast(path),false,path+' '+q);
      }
      globalThis.location=new URL('https://example.org/?look=film&battle=1&'+far);
      assert.equal(selectedBeast(path),true,path);
      assert.equal(selectedBeast(path.replace('-far-color.webp','.glb')),false,path);
    }
  }finally{
    if(original===undefined)delete globalThis.location;
    else globalThis.location=original;
  }
});

test('all far edge projections match the original topology and keep UV seams closed',()=>{
  for(const file of entries){
    const key=file.split('/')[1],raw=readFileSync(new URL(file+'-far.glb',root));
    const end=20+raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,end));
    const body=doc.meshes[0].primitives[0];
    const view=i=>{
      const a=doc.accessors[i],v=doc.bufferViews[a.bufferView];
      const type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
      return new type(raw.buffer,raw.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
    };
    const p=view(body.attributes.POSITION),ix=view(body.indices);
    const [count,faces,encoded]=relief[key],steps=Buffer.from(encoded,'base64');
    assert.equal(count,p.length/3);assert.equal(faces,ix.length/3);
    const points=Array.from({length:count},(_,i)=>p.subarray(3*i,3*i+3).join(','));
    const seen=new Set(),seams=new Map();
    let splits=0;
    for(let i=0;i<ix.length;i++){
      const u=ix[i],v=ix[i%3===2?i-2:i+1],id=Math.min(u,v)*count+Math.max(u,v);
      if(seen.has(id))continue;
      const lift=steps.readInt8(seen.size);
      seen.add(id);
      const edge=[points[u],points[v]].sort().join('|');
      if(seams.has(edge))assert.equal(lift,seams.get(edge),key);
      seams.set(edge,lift);
      assert.ok(Math.abs(lift)<=126);
      if(lift)splits++;
    }
    assert.equal(seen.size,steps.length);
    assert.ok(splits>1000&&splits<=2260,key);
    const map=readFileSync(new URL(file+'-far-color.webp',root));
    assert.equal(map.toString('ascii',8,12),'WEBP');
    assert.ok(map.length<500*1024,key);
  }
});
