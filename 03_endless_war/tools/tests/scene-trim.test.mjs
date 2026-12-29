import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as T from 'three';
import { pickupFinish, preparePickups } from '../../js/world/pickup-art.js';
import { finishTrim } from '../../js/world/scene-trim.js';

test('Candidate pickups preserve the source paint and reuse the sampler for relief',()=>{
  for (const key of ['loot','shard','supply']) {
    const map = new T.Texture();
    const old = pickupFinish(map,key,false), next = pickupFinish(map,key,true);
    assert.ok(old.isMeshBasicMaterial && next.isMeshStandardMaterial);
    assert.equal(old.map, next.map);
    assert.equal(next.map,next.emissiveMap);assert.equal(next.map,next.bumpMap);
    assert.ok(next.bumpScale>0 && next.bumpScale<.02);
  }
  assert.equal(preparePickups(),undefined);
});

test('Solid wearable surfaces receive the trim pass without touching eyes, emissive targets or glass',async()=>{
  const original={location:globalThis.location,document:globalThis.document,Image:globalThis.Image};
  try {
    const root=new T.Group(), sources=['SashRim','SashEnamel','SashEdge','Shield_SilverFrame','Shield_CyanTrim',
      'Shield_TransparentCyan','Core_Weakpoint_Cyan','Zhulong_eyelid_lash','Zhulong_mouth_interior'].map(name=>new T.MeshStandardMaterial({name}));
    sources.forEach(m=>root.add(new T.Mesh(new T.BoxGeometry(),m)));
    await finishTrim(root);
    root.children.forEach((mesh,i)=>assert.equal(mesh.material,sources[i]));
    globalThis.location={search:'?auditScene=1'};
    globalThis.Image=class {width=1;height=1;async decode(){}};
    globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:[95,95,95,255]})})})};
    await finishTrim(root);
    root.children.forEach((mesh,i)=>{
      assert.equal(mesh.material===sources[i],i>=5);
      if(i<5)assert.match(mesh.material.customProgramCacheKey(),/EW-relief/);
      mesh.material.dispose();mesh.geometry.dispose();
    });
  } finally {
    for (const [k,v] of Object.entries(original))if(v===undefined)delete globalThis[k];else globalThis[k]=v;
  }
});

test('Unpainted runtime GLB slots have explicit owners, including inactive boat and character details',()=>{
  const dir=new URL('../../assets/runtime/models/',import.meta.url);
  const exceptions={
    'ar112/guard.glb':/^(Shield_|Core_Weakpoint)/,
    'ar112/zhulong.glb':/^Zhulong_(eyelid_lash|mouth_interior)$/,
    'tripo4/kui.glb':/^Sash(Rim|Edge|Enamel)$/,
    'prop_nestcore.glb':/^Slate cross-section$/
  };
  for(const file of readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.glb'))){
    if(['stage11.glb','stage12.glb','half-sunken-fishing-boat.glb'].includes(file))continue;
    const glb=readFileSync(new URL(file,dir));
    const data=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
    for(const index of new Set(data.meshes.flatMap(m=>m.primitives.map(p=>p.material)))) {
      const material=data.materials[index];
      if(!material?.pbrMetallicRoughness?.baseColorTexture)
        assert.ok(exceptions[file.replace('-far.','.') ]?.test(material?.name),file+' '+material?.name);
    }
  }
});
