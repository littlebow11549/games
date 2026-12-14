import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readJson} from './helpers.mjs';
const T=await import('three');
const {GLTFLoader}=await import('../../vendor/three/loaders/GLTFLoader.js');
const {enableHero,tickHero,mountHailanEscort}=await import('../../js/world/stage11-art.js');
const defs=readJson('data/combat/heroes.json').heroes.slice(0,5);
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const party={g:{reduceMotion:false,flags:{artReview:true}}};
const data=new Map();
async function make(def,preview=true){
  const url=new URL('../../assets/runtime/models/'+def.model+'.glb',import.meta.url);
  if(!data.has(def)){
    const b=readFileSync(url);
    const asset=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
    if(def.id==='yueli')asset.mazeStyle='moon';
    if(def.id==='hailan'){
      asset.mazeStyle='sea';
      const motion=JSON.parse(readFileSync(new URL('model05-locomotion.json',url)));
      asset.animations=motion.clips.map(c=>new T.AnimationClip(c.name,c.times.at(-1),
        c.tracks.map(t=>new T.QuaternionKeyframeTrack('mixamorig'+t.joint+'.quaternion',c.times,t.values))));
    }
    data.set(def,asset);
  }
  const h={mesh:new T.Group(),def,id:def.id,artSpeed:0,artCue:null};
  enableHero(h,data.get(def),preview,preview);
  return h;
}
function pos(model,suffix){
  const b=model.getObjectByProperty('name','mixamorig'+suffix)??model.getObjectByName(suffix);
  return b.getWorldPosition(new T.Vector3());
}
test('each deployed hero has a distinct seamless breathing loop with stable planted ankles',async()=>{
  const periods=new Set();
  for(const def of defs){
    const h=await make(def);
    const {model,clips}=h.mesh.userData.artHero;
    const clip=clips.get('idle');
    periods.add(clip.duration);
    for(const track of clip.tracks){
      assert.ok(track.values.every(Number.isFinite));
      const w=track.getValueSize();
      for(let k=0;k<w;k++)assert.ok(Math.abs(track.values[k]-track.values[track.values.length-w+k])<1e-5);
    }
    tickHero(h,party,0);
    const feet=['LeftFoot','RightFoot'],rest=feet.map(k=>pos(model,k));
    let drift=0,breath=0;
    const start=pos(model,'Head');
    for(let i=1;i<=48;i++){
      tickHero(h,party,clip.duration/48);
      drift=Math.max(drift,...feet.map((k,j)=>pos(model,k).distanceTo(rest[j])));
      breath=Math.max(breath,pos(model,'Head').distanceTo(start));
    }
    assert.ok(drift<.015,def.id+' ankle drift '+drift);
    assert.ok(breath>.015,def.id+' head travel '+breath);
  }
  assert.equal(periods.size,5);
});
test('chapter two actions keep the native skin, play different tracks and return to idle',async()=>{
  for(const def of defs.slice(3)){
    const h=await make(def), rig=h.mesh.userData.artHero;
    const names=new Set();
    for(const cue of [null,...[0,1,2].map(step=>({name:'attack',step})),
      ...def.skills.map(s=>({name:s.slot==='tagIn'?'tag':'skill',skill:s.kind})),
      {name:'dodge'},{name:'hurt'},{name:'ult'}]){
      h.artCue=cue?{...cue,sec:.45}:null;
      h.artSpeed=cue?0:5;
      for(let i=0;i<18;i++){
        tickHero(h,party,1/60);
        assert.ok(rig.model.visible);
      }
      names.add(h.mesh.userData.artClip);
      const clip=rig.current.getClip();
      assert.ok(clip.tracks.every(t=>t.values.every(Number.isFinite)));
      assert.ok(clip.tracks.some(t=>/Arm.quaternion/.test(t.name)&&new Set(t.values).size>6));
      h.artSpeed=0;
      for(let i=0;i<47;i++)tickHero(h,party,1/60);
      assert.equal(rig.mode,'idle');
      assert.ok(rig.model.visible);
    }
    assert.equal(names.size,10);
    tickHero(h,{g:{reduceMotion:true}},1/60);
    assert.ok(rig.current.getEffectiveTimeScale()<1);
    tickHero(h,party,1/60);
    assert.equal(rig.current.getEffectiveTimeScale(),1);
    enableHero(h,null);
    assert.equal(rig.model.visible,false);
    enableHero(h,data.get(def),true,true);
    tickHero(h,party,.01);
    assert.equal(rig.model.visible,true);
  }
  const escort=mountHailanEscort(data.get(defs[4]),new T.Group(),1.66,true);
  assert.notEqual(escort.mixer.getRoot(),data.get(defs[4]).scene);
  escort.dispose();
});


test('normal entry poses every party member immediately and keeps the body during unrecognised cues',async()=>{
  for(const def of defs){
    const h=await make(def,false), rig=h.mesh.userData.artHero;
    assert.ok(rig.personalIdle && rig.current.isRunning() && rig.model.visible,def.id);
    assert.equal(rig.current.getClip(),(await make(def,true)).mesh.userData.artHero.clips.get('idle'));
    h.artCue={name:'other',sec:.25};
    tickHero(h,{g:{reduceMotion:false}},.05);
    assert.ok(rig.model.visible);
    enableHero(h,null);
    enableHero(h,data.get(def));
    assert.ok(rig.model.visible && rig.current.isRunning());
  }
});
