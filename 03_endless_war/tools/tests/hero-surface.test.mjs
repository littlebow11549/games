import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { GLTFLoader }=await import('../../vendor/three/loaders/GLTFLoader.js');
const { ShaderLib }=await import('three');
const { tailorActor }=await import('../../js/world/hero-detail.js');

function compile(material){
  const {vertexShader,fragmentShader}=ShaderLib.standard;
  const program={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(program);
  return program;
}

test('Only tailored heroes use local face and hand shading over their original atlas',async()=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  globalThis.location={search:'?look=film&battle=1'};
  try{
    const {finishCast}=await import('../../js/world/cinematic.js');
    for(const [index,id] of ['weiyan','shenting','baizhi','yueli','hailan','shipo'].entries()){
      const file=readFileSync(new URL('../../assets/runtime/models/model0'+(index+1)+'.glb',import.meta.url));
      const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
      let body;scene.traverse(o=>{if(o.isSkinnedMesh)body=o});
      const original=body.geometry,atlas=body.material.map,normal=body.material.normalMap;
      finishCast(scene,id);
      assert.doesNotMatch(compile(body.material).fragmentShader,/ewZones|skinZone/);
      body.material=body.material.clone();
      tailorActor(scene,id);
      finishCast(scene,id);
      assert.equal(body.material.map,atlas);
      assert.equal(body.material.normalMap,normal);
      assert.equal(original.attributes.ewPortrait,undefined);
      const {ewPortrait:mask,skinWeight:w,skinIndex:j}=body.geometry.attributes;
      assert.equal(mask.count,j.count);
      assert.equal(mask.array.byteLength,2*j.count);
      assert.ok(mask.normalized);
      const counts=[0,0,0];
      for(let i=0;i<mask.count;i++){
        const totals=[0,0,0];
        for(let k=0;k<4;k++){
          const n=j.getComponent(i,k);
          if(n===39||n===40)totals[0]+=w.getComponent(i,k);
          if(n>=17&&n<=37)totals[1]+=w.getComponent(i,k);
          if(n>=44&&n<=64)totals[2]+=w.getComponent(i,k);
        }
        assert.ok(Math.abs(mask.getX(i)-totals[0])<.0021,id+' head');
        assert.ok(Math.abs(mask.getY(i)-totals[1]-totals[2])<.0021,id+' hands');
        for(let k=0;k<3;k++)if(totals[k]>.9)counts[k]++;
      }
      assert.ok(counts.every(n=>n>12),id+' head and both hands');
      const s=compile(body.material);
      assert.match(s.vertexShader,/ewZones=ewPortrait/);
      assert.match(s.fragmentShader,/float skinZone=/);
      assert.match(s.fragmentShader,/cloth\*=1\.-subject/);
      assert.match(s.fragmentShader,/canvas=mix\(canvas,porcelain/);
      assert.ok(s.fragmentShader.indexOf('float skinZone=')<s.fragmentShader.indexOf('vec3 porcelain='));
    }
  }finally{delete globalThis.location;}
});

test('AR-112 heads and both hands follow named joints, not mount indices, in the dual preview only',async()=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  globalThis.location={search:'?look=film'};
  globalThis.Image=class {set src(_){this.height=1;queueMicrotask(()=>this.onload());}};
  try{
    const {finishCast}=await import('../../js/world/cinematic.js');
    const {carveBeast}=await import('../../js/world/beast-detail.js');
    for(const id of ['guard','yanlie','miner']){
      const file=readFileSync(new URL('../../assets/runtime/models/ar112/'+id+'.glb',import.meta.url));
      for(const trial of [false,true]){
        globalThis.location.search=trial?'?look=film&battle=1':'?look=film';
        const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
        let body;scene.traverse(o=>{if(o.isSkinnedMesh&&o.material.map&&o.geometry.attributes.position.count>(body?.geometry.attributes.position.count??0))body=o});
        const atlas=body.material.map;
        carveBeast(scene,id);
        finishCast(scene,id);
        assert.equal(body.material.map,atlas);
        const {ewPortrait:mask,skinIndex:j,skinWeight:w}=body.geometry.attributes;
        const {fragmentShader:fs}=compile(body.material);
        if(!trial){
          assert.equal(mask,undefined);
          assert.doesNotMatch(fs,/ewZones|skinZone/);
          continue;
        }
        const counts=[0,0,0];
        for(let i=0;i<mask.count;i++){
          const total=[0,0,0];
          for(let k=0;k<4;k++){
            const bone=body.skeleton.bones[j.getComponent(i,k)].name;
            if(/Head(?:Top_End)?$/.test(bone))total[0]+=w.getComponent(i,k);
            if(/LeftHand/.test(bone))total[1]+=w.getComponent(i,k);
            if(/RightHand/.test(bone))total[2]+=w.getComponent(i,k);
          }
          assert.ok(Math.abs(mask.getX(i)-total[0])<.0021,id+' head');
          assert.ok(Math.abs(mask.getY(i)-total[1]-total[2])<.0021,id+' hands');
          total.forEach((v,r)=>{if(v>.8)counts[r]++});
        }
        assert.ok(counts.every(n=>n>12),id+' head and both hands');
        assert.match(fs,/hideField\*=1\.-subject/);
        assert.match(fs,/float groove=\(1\.-\.57\*skinZone\)/);
        assert.ok(fs.indexOf('float skinZone=')<fs.indexOf('vec3 porcelain='));
      }
    }
  }finally{delete globalThis.location;delete globalThis.Image;}
});
