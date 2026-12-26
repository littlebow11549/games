import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadRig,models} from './glb-fixture.mjs';
import {performances,performanceClip} from '../js/actor-performance.js';
import {polishPunchClip} from '../js/protagonist-punch.js';
import {combatClip} from '../js/combat-motion.js';
import {polishActorClip,motionRoles} from '../js/motion-polish.js';
const shared={midKing:'ganqiao_mid',jiamangKing:'jiamang',folaidiKing:'folaidi'};
test('every shipped role is included, including shared-rig bosses and companions',()=>assert.deepEqual([...motionRoles].sort(),Object.keys(performances).sort()));
for(const role of motionRoles)test(role+' all states preserve timing, contact and authored foot tracks',async()=>{
 const kind=shared[role]||role,cfg=models[kind],{scene,animations}=await loadRig(cfg.url);
 const states={...cfg.clips};
 if(performances[role].beats.rescue)states.rescue=states.idle;
 if(states.run&&!states.stun)states.stun=states.idle;
 if(kind==='nightmare')states.talk=states.idle;
 if(role==='folaidiKing'&&states.spawn)states.spawn='KingWake';
 for(const [state,name] of Object.entries(states)){
  const src=T.AnimationClip.findByName(animations,name);assert.ok(src,role+'/'+state);
  const punch=polishPunchClip(T,scene,src,kind,state);
  const base=performanceClip(T,scene,punch===src?combatClip(T,scene,src,kind,state,false,cfg.rotationY):punch,role,state);
  const out=polishActorClip(T,scene,base,role,state);assert.equal(out.duration,base.duration);assert.ok(out.validate());
  const changed=out.tracks.filter(t=>!base.tracks.includes(t));assert.equal(changed.length,2,role+'/'+state+' two real upper-body joints');
  for(const track of changed){
   const source=base.tracks.find(t=>t.name===track.name),bone=scene.getObjectByName(track.name.split('.')[0]);
   const original=source?.createInterpolant(),edited=track.createInterpolant();
   const delta=t=>new T.Quaternion().fromArray(edited.evaluate(t)).normalize().angleTo(original?new T.Quaternion().fromArray(original.evaluate(t)).normalize():bone.quaternion);
   assert.ok(delta(0)<1e-5&&delta(base.duration)<1e-5,role+'/'+state+' endpoints retained');
   if(performances[role].beats[state]!==undefined&&!['idle','run','backstep','stun','hit','die','rescue','spawn'].includes(state))assert.ok(delta(base.duration*performances[role].beats[state])<1e-5,role+'/'+state+' exact release retained');
   assert.ok(track.values.every(Number.isFinite));
  }
  for(const track of base.tracks.filter(t=>/Foot|Leg|Thigh|Shin|Paw|Hips|Root/i.test(t.name)))assert.ok(out.tracks.includes(track),role+'/'+state+' foot/root data not rewritten');
 }
});

import {buildPlayerGait} from '../js/player-gait.js';
for(const role of ['student','worker','brave','nightmare','angel_playable'])test(role+' polished walk/run retain planted foot positions',async()=>{
 const cfg=models[role],{scene,animations}=await loadRig(cfg.url);
 const source=T.AnimationClip.findByName(animations,cfg.clips.run),idle=T.AnimationClip.findByName(animations,cfg.clips.idle);
 const gaits=buildPlayerGait(T,scene,source,role,cfg.rotationY,idle);
 const feet=['Left','Right'].map(side=>scene.getObjectByName(role==='worker'?side[0]+'_Foot':'mixamorig'+side+'Foot'));
 const sample=(clip,phase)=>{const mixer=new T.AnimationMixer(scene);mixer.clipAction(clip).play();mixer.setTime(phase);const points=feet.map(b=>b.getWorldPosition(new T.Vector3()));mixer.stopAllAction();mixer.uncacheRoot(scene);return points;};
 for(const gait of Object.values(gaits)){
  const polished=polishActorClip(T,scene,gait.clip,role,'run');
  for(const phase of [0,.07,.18,.29,.43,.57,.73,.89,.99]){
   const original=sample(gait.clip,phase),edited=sample(polished,phase);
   original.forEach((p,i)=>assert.ok(p.distanceTo(edited[i])<1e-5,role+' gait foot point retained'));
  }
 }
});
