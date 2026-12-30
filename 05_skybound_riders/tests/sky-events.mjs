// Deterministic gameplay and graphics checks. No renderer, server or dev mode.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {SkyEvents,eventLabels} from '../js/sky-events.js';
import {makeEventFx} from '../js/sky-event-fx.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
import {clamp,angleDiff} from '../js/math.js';
import {MODES,RIDERS} from '../js/config.js';
import {Goals} from '../js/goals.js';

const dt=1/90;
const plain={radius:20000,heightAt:()=>0,probe:()=>null};
const sea={...plain,heightAt:()=>-1,waterAt:()=>0};
const kinds=['wind','comet','fork','boost','kite','lantern','skim'];
const terms=new Set();
for(const line of eventLabels.trim().split('\n')){
  const [key,...values]=line.split('|');
  assert(!terms.has(key)&&values.length===3&&values.every(Boolean));
  terms.add(key);
}
function make(kind,id='blade',seed=1321,world=kind==='skim'?sea:plain,glide=false){
  const f=new Flight(id,world,{x:0,y:kind==='skim'?19:730,z:0,yaw:.29},()=>{});
  Object.assign(f,{speed:83,throttle:83,time:13.1,takeoff:1,energy:53});
  if(glide){f.speed=f.throttle=57;f.flow=airflow(f);}
  const log=[];
  const ev=new SkyEvents({mode:'free',seed},world,(...pair)=>log.push(pair));
  if(kind)ev.pool=[kind];
  ev.update(dt,f,f);
  return {f,ev,e:ev.active,log};
}
function fly(kind,id,seed,glide,right){
  const {f,ev,e,log}=make(kind,id,seed,undefined,glide);
  assert.equal(e.kind,kind);
  assert(terms.has(e.label)&&terms.has(e.reward));
  const input=neutral(),prev=new T.Vector3();
  for(let i=0;i<9*90&&ev.active;i++){
    prev.copy(f);
    // Use only real inputs, with 440 ms allowed to read the prompt.
    if(i>=40){
      if(e.targets.length){
        const p=e.targets[right?1:0];
        const x=p.x-f.x,z=p.z-f.z;
        input.turn=clamp(angleDiff(Math.atan2(x,-z),f.yaw)*2.12,-1,1);
        input.pitch=clamp(Math.atan2(p.y-f.y,Math.hypot(x,z)),-1,1);
      }else if(kind==='kite')input.turn=e.sign*.7;
      else if(kind==='lantern')input.pitch=e.sign*.8;
      else if(kind==='boost')input.burst=true;
      else input.pitch=clamp((5.3-f.y)*.031,-.25,.1);
    }
    f.update(dt,input);ev.update(dt,f,prev);
  }
  assert.equal(log.length,2);
  assert.equal(log[1][0],'skyWin',[kind,id,seed,glide,right].join('/'));
  assert.equal(log[1][1],kind==='fork'?(right?'skyMagnet':'skyShield'):e.reward);
  assert.equal(f.collected+f.hits+f.nearMiss,0);
  assert.equal(ev.active,null);
  assert(ev.next-f.time>=6.5);
}
let flights=0;
for(const id of RIDERS)for(const glide of [false,true])for(const kind of kinds)for(const seed of [1,4,10,27]){
  fly(kind,id,seed,glide,false);flights++;
  if(kind==='fork'){fly(kind,id,seed,glide,true);flights++;}
}

// Swept hits even when both sampled points are outside the entire object.
function cross(pack,offset=0){
  const {e,f,ev}=pack,p=e.targets[0],s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  const point=k=>({x:p.x+k*s,y:p.y+offset*p.r,z:p.z-k*c});
  Object.assign(f,point(350));ev.update(dt,f,point(-350));
}
for(const kind of ['wind','comet','fork']){
  const miss=make(kind);cross(miss,1.21);assert(miss.ev.active);
  const pack=make(kind);cross(pack);assert.equal(pack.log[1][0],'skyWin');
  assert.equal(pack.f.collected,0);
}
for(const [unlimited,energy] of [[true,2],[false,100],[false,30]]){
  const p=make('wind'),{f,log}=p;
  Object.assign(f,{unlimited,energy,altCooldown:6,skillCooldown:8,skillTime:2,altTime:1});
  const goals=new Goals(f,plain,{mode:'mission'},()=>{});
  f.collected=4;f.sonic=true;
  cross(p);goals.update(f,f);
  assert.equal(goals.end,'');assert.equal(f.collected,4);
  if(unlimited||energy===100){
    assert.equal(log[1][1],'skyCool');assert.deepEqual([f.skillCooldown,f.altCooldown,f.energy],[4,2,energy]);
  }else assert.equal(f.energy,65);
  assert.deepEqual([f.skillTime,f.altTime],[2,1]);
}
{
  const pack=make('wind');
  pack.f.unlimited=true;pack.f.effects.shield=10;
  cross(pack);assert.equal(pack.f.effects.shield,18);
}
{
  const {ev,f,log}=make('boost');
  f.burn=true;
  for(let i=0;i<97;i++)ev.update(dt,f,f);
  f.burn=false;ev.update(dt,f,f);assert.equal(ev.active.progress,0);
  f.invincible=.28;ev.update(dt,f,f);assert.equal(log.at(-1)[0],'skySkip');
  assert.equal(f.energy,53);
}
// A completely blocked runway or an imminent traffic hazard defers spawning.
{
  const {f,ev}=make('wind','blade',1,{...plain,probe:()=>({kind:'building'})});
  assert.equal(ev.active,null);ev.world=plain;
  f.time+=2;ev.update(dt,f,f,{eta:1.5});assert.equal(ev.active,null);
  f.time+=2;ev.update(dt,f,f,{eta:3.08});assert.equal(ev.active,null);
  f.time+=2;ev.update(dt,f,f,{eta:3.82});assert.equal(ev.active,null);
  f.time+=2;ev.update(dt,f,f);assert(ev.active);
}
function sequence(seed,mode){
  const {f}=make();
  const result=[],ev=new SkyEvents({seed,mode},plain,(tag,key)=>result.push([tag,key,f.time]));
  for(let i=0;i<90*225;i++){
    f.time=i/90;
    ev.update(dt,f,f);
  }
  const starts=result.filter(r=>r[0]==='skyStart');
  assert(starts.length>=10&&starts[0][2]>=8&&starts[0][2]<=13);
  assert.equal(new Set(starts.slice(0,6).map(r=>r[1])).size,6);
  assert(result.every(([tag,key],i)=>tag===(i%2?'skySkip':'skyStart')&&terms.has(key)));
  for(let i=2;i<result.length;i+=2)assert(result[i][2]-result[i-1][2]>=6.5);
  assert.equal(f.energy,53);assert.deepEqual(f.effects,{});
  return result;
}
for(const mode of MODES){
  const a=sequence(45291,mode);
  assert.deepEqual(a,sequence(45291,mode));
  assert.notDeepEqual(a,sequence(45292,mode));
}

// Verify one-time geometry, both motion settings, visibility and disposal.
let maxDraw=0,maxTriangles=0;
for(const quality of ['low','medium','high']){
  const scene=new T.Scene(),state={active:null},fx=makeEventFx(scene,state,quality),camera=new T.PerspectiveCamera();
  const meshes=fx.root.children.slice();
  let releases=0;
  for(const m of meshes)for(const a of [m.geometry,m.material])a.addEventListener('dispose',()=>releases++);
  for(const kind of kinds)for(const reduced of [true,false]){
    const {e,f}=make(kind);state.active=e;e.left-=1;camera.position.copy(f);
    fx.update(f,camera,reduced);assert(fx.root.visible);
    const drawn=meshes.filter(m=>m.visible);
    assert.equal(drawn.length,kind==='fork'?2:1);
    maxDraw=Math.max(maxDraw,drawn.length);
    for(const m of drawn){
      m.updateMatrix();
      assert([...m.matrix.elements,...m.geometry.attributes.position.array].every(Number.isFinite));
      assert(m.material.forceSinglePass);assert(!m.material.depthWrite);
      if(quality==='low')maxTriangles=Math.max(maxTriangles,m.geometry.attributes.position.count/3);
    }
    fx.update(f,camera,reduced,{eta:.8});assert(!fx.root.visible);
    fx.update(f,camera,reduced);assert(fx.root.visible);
    state.active=null;fx.update(f,camera,reduced);assert(!fx.root.visible);
  }
  fx.dispose();assert.equal(scene.children.length,0);assert.equal(releases,meshes.length*2);
}
console.log(JSON.stringify({flights,modes:MODES,labels:terms.size,maxDraw,maxTriangles}));
