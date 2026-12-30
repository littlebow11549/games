// node tests/meteor.mjs — opt-in art and director state, without a browser.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {makeEventFx} from '../js/sky-event-fx.js';
import {SkyEvents} from '../js/sky-events.js';
import {Flight,neutral} from '../js/flight.js';
import {angleDiff,clamp} from '../js/math.js';

const dt=1/90;
const world={radius:20000,heightAt:()=>0,probe:()=>null};
function start(seed=1321){
  const f=new Flight('blade',world,{x:0,y:730,z:0,yaw:.29},()=>{});
  Object.assign(f,{speed:83,throttle:83,time:13.1,takeoff:1,energy:53});
  const log=[];
  const ev=new SkyEvents({mode:'free',seed},world,(...pair)=>log.push(pair));
  ev.pool=['comet'];
  ev.update(dt,f,f);
  assert.equal(ev.active.kind,'comet');
  assert.equal(ev.cometHit.time,-Infinity);
  return {ev,f,log};
}

const counts={};
function fly(seed,quality,art,reduced,aspect){
  const {ev,f,log}=start(seed);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(76,aspect,.22,26700);
  const fx=makeEventFx(scene,ev,quality,art);
  const gem=fx.root.getObjectByName('sky-comet'),g=gem.geometry,m=gem.material;
  assert.equal(!!m.isShaderMaterial,!!art);
  assert(m.forceSinglePass&&!m.depthWrite&&m.depthTest);
  assert.equal(fx.root.children.length,8);
  const receipt=ev.cometHit,prev=new T.Vector3(),input=neutral();
  const buffers=Object.values(g.attributes),versions=buffers.map(a=>a.version);
  const pos=ev.active.targets[0],a=ev.active.a,b=ev.active.b;
  let releases=0;
  g.addEventListener('dispose',()=>releases++);
  m.addEventListener('dispose',()=>releases++);
  for(const attr of buffers)assert(attr.array.every(Number.isFinite));
  if(art){
    assert(g.index.array.every(i=>i<g.attributes.position.count));
    counts[quality]={triangles:g.drawRange.count/3,impact:(g.index.count-g.drawRange.count)/3,
      bufferBytes:g.index.array.byteLength+buffers.reduce((n,x)=>n+x.array.byteLength,0)};
    assert(counts[quality].triangles<1400);
  }
  let samples=0;
  for(let i=0;ev.active&&i<840;i++){
    prev.copy(f);
    if(i>=40){
      const x=pos.x-f.x,z=pos.z-f.z;
      input.turn=clamp(angleDiff(Math.atan2(x,-z),f.yaw)*2.12,-1,1);
      input.pitch=clamp(Math.atan2(pos.y-f.y,Math.hypot(x,z)),-1,1);
    }
    f.update(dt,input);ev.update(dt,f,prev);
    camera.position.copy(f);camera.lookAt(pos.x,pos.y,pos.z);
    camera.updateMatrixWorld();
    fx.update(f,camera,reduced);
    if(!ev.active)break;
    assert.equal(ev.cometHit.time,-Infinity);
    if(!art)continue;
    assert(fx.root.visible&&gem.visible);
    assert(gem.position.distanceTo(pos)===0);
    const axis=new T.Vector3(1,0,0).applyQuaternion(gem.quaternion);
    assert(axis.dot(new T.Vector3().subVectors(a,b).normalize())>.999999);
    const u=m.uniforms;
    assert.equal(u.uImpact.value,-1);
    assert.equal(u.uCalm.value,+reduced);
    assert(reduced?u.uTime.value===0:u.uTime.value>0);
    assert(gem.scale.x<=pos.r*.33+1e-6);
    const projection=Math.max(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
    assert(gem.scale.x*projection/gem.position.distanceTo(camera.position)<=.164001);
    fx.update(f,camera,reduced,{eta:.8});assert(!fx.root.visible);
    fx.update(f,camera,reduced);assert(fx.root.visible);
    samples++;
  }
  assert.deepEqual(log,[['skyStart','skyComet'],['skyWin','skyShield']]);
  assert.equal(ev.active,null);assert.equal(ev.cometHit,receipt);
  assert.equal(receipt.time,f.time);assert(gem.position.distanceTo(receipt)<(art?1e-5:10));
  assert.equal(fx.root.visible,!!art);
  if(art){
    assert(samples>90);
    assert.equal(m.uniforms.uImpact.value,0);
    assert.equal(g.drawRange.count/3,counts[quality].impact);
    fx.update({...f,time:f.time+.18},camera,reduced);
    assert(fx.root.visible&&m.uniforms.uImpact.value>0);
    fx.update({...f,time:f.time+.59},camera,reduced);assert(!fx.root.visible);
  }
  for(let i=0;i<buffers.length;i++)assert.equal(buffers[i].version,versions[i]);
  assert.equal(g,gem.geometry);assert.equal(m,gem.material);
  fx.dispose();assert.equal(releases,2);assert.equal(scene.children.length,0);
  return {log,receipt,next:ev.next,nextDraw:ev.rng(),hits:f.hits,shield:f.effects.shield};
}

let flights=0;
for(const quality of ['low','medium','high']){
  for(const aspect of [390/844,844/390])for(const reduced of [false,true]){
    for(const seed of [1321,45291]){
      const original=fly(seed,quality,undefined,reduced,aspect);
      assert.deepEqual(fly(seed,quality,false,reduced,aspect),original);
      assert.deepEqual(fly(seed,quality,true,reduced,aspect),original);
      flights+=3;
    }
  }
}

// Crossing, cancellation, expiry, a warning on the winning tick and a later
// warning that must stop an already playing burst, without changing rewards.
for(const reason of ['dash','edge','expired','hit','warning','later']){
  const {ev,f,log}=start();
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.22,26700);
  const fx=makeEventFx(scene,ev,'low',true);
  const p=ev.active.targets[0],prev=new T.Vector3().copy(p);
  camera.position.set(p.x,p.y,p.z+150);camera.lookAt(p.x,p.y,p.z);
  camera.updateMatrixWorld();
  if(reason==='expired'){ev.active.left=dt;prev.copy(f);}
  else{
    prev.x-=p.r*2;
    Object.assign(f,{x:p.x+p.r*2,y:p.y,z:p.z,edgeWarning:reason==='edge',hit:reason==='hit'?1:0});
  }
  const danger=reason==='warning'?{eta:.2}:null;
  ev.update(dt,f,prev,danger);assert.equal(ev.active,null);
  assert.equal(log[1][0],reason==='expired'||reason==='edge'?'skySkip':'skyWin');
  fx.update(f,camera,false,danger);
  assert.equal(fx.root.visible,reason==='dash'||reason==='later');
  if(reason==='later')fx.update(f,camera,false,{eta:.6});
  f.time+=.05;f.hit=0;f.edgeWarning=false;
  fx.update(f,camera,false);
  assert.equal(fx.root.visible,reason==='dash');
  fx.dispose();
}
// A slow pass leaves the target stationary. Check its rest state, culling,
// a later real collection and a fresh opportunity on the very same mesh.
{
  const {ev,f}=start();
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,390/844,.22,26700);
  const fx=makeEventFx(scene,ev,'low',true),gem=fx.root.getObjectByName('sky-comet');
  const {geometry,material}=gem;
  const p=ev.active.targets[0],b=ev.active.b;
  for(let i=0;i<450;i++){f.time+=dt;ev.update(dt,f,f);}
  assert.equal(p.x,b.x);assert.equal(p.z,b.z);
  camera.position.copy(f);camera.lookAt(p.x,p.y,p.z);
  fx.update(f,camera,false);
  assert(fx.root.visible);
  assert(Math.abs(material.uniforms.uTail.value-.27)<1e-6);
  camera.position.set(p.x,p.y,p.z+.3);camera.lookAt(p.x,p.y,p.z);
  fx.update(f,camera,false);assert(!fx.root.visible);
  camera.position.set(p.x,p.y,p.z-1);fx.update(f,camera,false);assert(!fx.root.visible);
  camera.position.set(p.x,p.y,p.z+65);
  const prev=new T.Vector3().copy(f);
  f.time+=dt;f.x=p.x;f.y=p.y;f.z=p.z;
  ev.update(dt,f,prev);fx.update(f,camera,false);
  assert.equal(geometry.drawRange.count/3,counts.low.impact);
  for(const kind of ['wind','comet']){
    ev.active=null;ev.pool=[kind];ev.last='';ev.next=f.time;
    ev.update(dt,f,f);
    assert.equal(ev.active.kind,kind);
    const q=ev.active.targets[0];
    camera.position.copy(f);camera.lookAt(q.x,q.y,q.z);
    f.time+=.4;ev.update(.4,f,f);fx.update(f,camera,true);
    assert.deepEqual(fx.root.children.filter(x=>x.visible).map(x=>x.name),['sky-'+kind]);
  }
  assert.equal(geometry,gem.geometry);assert.equal(material,gem.material);
  assert.equal(geometry.drawRange.count/3,counts.low.triangles);
  assert.equal(material.uniforms.uImpact.value,-1);
  fx.dispose();
}
console.log(JSON.stringify({flights,counts,interruptions:6,reused:true}));
