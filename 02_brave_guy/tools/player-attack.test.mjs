import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {loadRig,models} from './glb-fixture.mjs';
import {punchTiming} from '../js/protagonist-punch.js';

// Use the production player branch and all its clip layers, without a GPU.
globalThis.location={search:''};
GLTFLoader.prototype.loadAsync=path=>loadRig(path.split('?')[0]);
const {loadModel,createVisual}=await import('../js/visuals.js');
async function character(role,player){
  assert.ok(await loadModel(role,models[role]));
  const a=createVisual(role,true,player ? {player:true} : null);
  a.ink.update=()=>{};
  a.root.updateMatrixWorld(true);
  return a;
}
const roles=['student','worker','brave','nightmare','angel_playable'];
for(const role of roles) {
  test(role+' carries both strides through a strike without delaying the attack clock',async()=>{
    const a=await character(role,true),height=models[role].height;
    const bones=['LeftFoot','RightFoot','LeftHand','RightHand','Hips','Head'].map(name=>
      a.root.getObjectByName(role==='worker'?name.replace('Left','L_').replace('Right','R_'):'mixamorig'+name));
    const sample=()=>bones.map(b=>b.getWorldPosition(new T.Vector3()).divideScalar(height));
    const still=prev=>sample().forEach((p,j)=>assert.ok(p.distanceTo(prev[j])<.00005,bones[j].name+' at interruption'));
    const states=Object.keys(a.actions).filter(x=>/^(attack[123]?|skill[123]|ult)$/.test(x));
    const count=a.mixer._actions.length;
    for(const speed of [1.7,8.6])for(const phase of [.1,.35,.61,.88])for(const state of states){
      a.playLocomotion(speed);a.update(.2);a.current.time=phase;a.update(0);
      const start=sample(), [duration,contact]=punchTiming[role]?.[state] ||
        (state==='attack3'?[.46,.18]:state==='attack'?[.38,.0532]:[.40,.14]);
      a.play(state,duration);a.update(0);still(start);
      assert.match(a.current.getClip().name,/\|strike$/);
      a.update(1/60);
      const first=sample();
      for(let i=0;i<2;i++)assert.ok(first[i].distanceTo(start[i])<.115,state+' initial foot change');
      a.update(contact-1/60);
      assert.ok(Math.abs(a.current.time/a.current.getClip().duration-contact/duration)<1e-6);
      assert.ok(sample().every(p=>p.toArray().every(Number.isFinite)));
      if(punchTiming[role]?.[state])assert.equal(a.transition.duration,0);
      a.update(duration-contact);
      assert.equal(a.current,a.actions[state]);
      const last=sample();
      a.playLocomotion(speed);a.update(0);still(last);
    }
    a.update(.12);a.play(states[0],.4);a.update(.021);
    const interrupted=sample();a.play('hit',.3);a.update(0);still(interrupted);
    assert.equal(a.mixer._actions.length,count);
    a.dispose();
  });
}

// Measure posed edge length relative to bind length, not motion of the root.
// These previously pulled the cuff out of the hip or the hair out of the arm.
for(const [role,state,limit,npc] of [
  ['incubus_final','attack2',.03],['nightmare','talk',.035],
  ['incubus','wave',.03],['hell','skill3',.045],['qian_manager','officeSummon',.042],
  ['lan_school','skill1',.05],['lan_manager','officeWhistle',.06],
  ['kabanKing','kabanSlam',.045],['kaban','attack',.07],
  ['student','attack2',.05],['worker','attack1',.05],['brave','attack2',.045],
  ['angel_playable','skill2',.06],['nightmare','attack2',.045],
  ['nightmare','attack2',.04,true],['ganqiaoFull','skill3',.10],
  ['jiasen','attack',.08],['jiamang','attack',.095],['folaidi','attack',.065],
  ['brave_spirit','rescue',.085],['student_spirit','ult',.08],
]){
  test(role+(npc?' boss':'')+' limits local mesh stretch during '+state,async()=>{
    const a=await character(role,!npc && roles.includes(role)), h=models[role].height;
    const mesh=a.root.getObjectByProperty('isSkinnedMesh',true);
    const {attributes,index}=mesh.geometry;
    const pos=Array.from({length:attributes.position.count},(_,i)=>
      new T.Vector3().fromBufferAttribute(attributes.position,i).applyMatrix4(mesh.matrixWorld));
    const distance=i=>pos[index.getX(i)].distanceTo(pos[index.getX(i%3===2?i-2:i+1)]);
    const rest=Float32Array.from({length:index.count},(_,i)=>distance(i));
    a.useAlternate=true;
    a.play(state,.4);a.update(.2);
    let worst=0;
    for(let phase=0;phase<=12;phase++){
      a.current.time=phase/12*a.current.getClip().duration;
      a.update(0);a.root.updateMatrixWorld(true);
      for(let i=0;i<pos.length;i++)mesh.getVertexPosition(i,pos[i]).applyMatrix4(mesh.matrixWorld);
      for(let i=0;i<index.count;i++)worst=Math.max(worst,(distance(i)-rest[i])/h);
    }
    assert.ok(worst<limit,'maximum extra length / height '+worst);
    a.dispose();
  });
}
