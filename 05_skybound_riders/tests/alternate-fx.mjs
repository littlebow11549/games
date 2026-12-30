// Pooled geometry, deterministic replay, pickup of the interpolated pose
// and projection through all three production chase modes. No GPU required.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {makeAlternateFx} from '../js/alternate-fx.js';
import {alternates} from '../js/abilities.js';
import {RIDERS,VIEWS} from '../js/config.js';
import {Chase} from '../js/chase.js';
import {Flight,neutral} from '../js/flight.js';
import {presentation} from '../js/presentation.js';
import {airflow} from '../js/soar.js';

const dt=1/90;
const stage={radius:46000,heightAt:()=>0,probe:()=>null};
const camera=new T.PerspectiveCamera(62,1,.22,26700);
const body=new T.Group(),eye=new T.Object3D();
eye.name='Eye center';eye.position.set(.02,.76,-.17);body.add(eye);
const point=new T.Vector3(),modelView=new T.Matrix4();
const statuses={};
const topology=new Set();
for(const id of RIDERS)for(const quality of ['low','medium','high']){
  const scene=new T.Scene(),fx=makeAlternateFx(scene,quality,id);
  const root=fx.root,mat=root.material,geo=root.geometry;
  assert(!root.visible&&scene.children.length===1&&root.isMesh);
  assert(mat.depthTest&&!mat.depthWrite&&mat.transparent&&mat.forceSinglePass);
  const position=geo.attributes.position,paint=geo.attributes.ink;
  const buffer=position.data,index=geo.index;
  const f=new Flight(id,stage,{x:-1600,y:1165,z:2183,yaw:Math.PI-.16},()=>{});
  let frames=0,maxTriangles=0,closest=Infinity;
  const check=(pose,quiet,mode)=>{
    fx.update(pose,camera,quiet,mode);
    assert(root.visible&&root.geometry===geo&&root.material===mat);
    assert.equal(position.data,buffer);
    assert.equal(geo.index,index);
    root.updateMatrixWorld();
    modelView.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld);
    const n=geo.drawRange.count;
    maxTriangles=Math.max(maxTriangles,n/3);
    assert(n>0&&n%6===0&&n<=index.count&&index.array[n-1]+1<=position.count);
    let onScreen=0,near=Infinity,far=0;
    for(let i=0;i<=index.array[n-1];i++){
      point.fromBufferAttribute(position,i).applyMatrix4(modelView);
      const depth=-point.z;
      near=Math.min(near,depth);far=Math.max(far,depth);
      point.applyMatrix4(camera.projectionMatrix);
      if(!Number.isFinite(point.x+point.y+point.z+paint.getW(i)))throw Error('Non-finite vertex '+id);
      if(Math.abs(point.x)<1&&Math.abs(point.y)<1&&paint.getW(i)>.25)onScreen++;
    }
    assert(near>camera.near&&far>near&&far<camera.far);
    assert(onScreen>8,id+' '+quality+' '+mode+' lost the effect');
    closest=Math.min(closest,near);
    frames++;
  };
  const raw=()=>buffer.array.slice(0,(index.array[geo.drawRange.count-1]+1)*buffer.stride);
  for(const [w,h] of [[390,844],[844,390],[1366,768]])for(const mode of VIEWS){
    f.reset({x:-1600,y:1165,z:2183,yaw:Math.PI-.16});
    Object.assign(f,{speed:196,time:4,takeoff:1,throttle:167,pitch:-.42});
    const pose=presentation(f),chase=new Chase(camera,f,stage);
    camera.aspect=w/h;
    fx.update(f,camera,false,mode);
    assert(!root.visible);
    assert(f.castAlt(-1)&&f.castSkill());
    const input={...neutral(),burst:true,pitch:.54,turn:-.72};
    for(let i=0;i<Math.round(alternates[id].duration/dt);i++){
      pose.beforeStep();f.update(dt,input);
      const p=pose.sample(.5,dt);
      if(i%10!==0)continue;
      const quiet=i%30===20;
      chase.update(p,body,dt*10,quiet,0,mode);
      if(!index.version){
        fx.update(p,camera,true,mode);
        const small=geo.drawRange.count;
        fx.update(p,camera,false,mode);
        assert(geo.drawRange.count>small&&index.version===2);
      }
      check(p,quiet,mode);
      if(!i){
        const saved=raw();
        fx.update(p,camera,false,mode);
        assert.deepEqual(raw(),saved,'A repeated draw must not advance the cast');
      }
    }
    assert.equal(f.altTime,0);
    fx.update(f,camera,false,mode);assert(!root.visible);
  }
  // Reduced mode has static shape and no extra motes. The same cast ends
  // with a luminance fade and no trailing frame, even on an early cancel.
  f.altTime=alternates[id].duration;
  fx.update(f,camera,true,'third');
  const reduced=raw(),gain=mat.uniforms.gain.value;
  f.altTime*=.59;fx.update(f,camera,true,'third');
  assert.deepEqual(raw(),reduced);
  assert.equal(mat.uniforms.gain.value,gain);
  fx.update(f,camera,false,'third');
  const all=raw();
  assert(all.length>reduced.length&&mat.uniforms.gain.value>gain);
  if(quality==='low')topology.add(geo.drawRange.count);
  f.altTime=.014;fx.update(f,camera,false,'third');
  assert(mat.uniforms.gain.value<.025);
  f.altTime=0;fx.update(f,camera,false,'third');assert(!root.visible);
  f.altTime=alternates[id].duration-.39;
  if(id==='pilot'){
    f.altSide=1;fx.update(f,camera,true,'third');
    const right=raw();
    f.altSide=-1;fx.update(f,camera,true,'third');
    const left=raw();
    let mirrored=0;
    for(let i=0;i<right.length;i+=buffer.stride*2){
      const x=i+buffer.stride;
      mirrored+=Math.abs(right[i]+right[x]+left[i]+left[x]);
    }
    assert(mirrored<.0001);
  }
  if(id==='armor'||id==='psy'){
    f.shieldHit=0;fx.update(f,camera,false,'third');
    const before=raw();
    f.absorb('plane',25);fx.update(f,camera,false,'third');
    assert.notDeepEqual(raw(),before);
  }
  if(id==='angel'||id==='pilot'){
    f.hit=id==='pilot'?1:0;
    f.update(dt,{...neutral(),pitch:-1});
    fx.update(f,camera,false,'third');
    assert.equal(f.altTime,0);
    assert(!root.visible&&mat.uniforms.gain.value===0);
  }
  // Exercise the shortest possible chase distance, middle-of-cast rear
  // look, extreme pitch and ten consecutive low-altitude cancellations.
  const corner={...stage,probe:()=>true};
  let cycles=0;
  for(let i=0;i<10;i++){
    f.reset({x:7100,y:3.5,z:-9518,yaw:i*.74});
    Object.assign(f,{speed:342,time:5,takeoff:1,pitch:i%2?.93:-1.1,roll:i%2?1.04:-1.05});
    f.flow=airflow(f);
    const cam=new Chase(camera,f,corner),mode=VIEWS[i%VIEWS.length];
    camera.aspect=i%2?320/720:832/360;
    const quiet=!!(i%2);
    assert(f.castAlt(i%2?1:-1));
    cam.update(f,body,dt,quiet,i%4===3?Math.PI:0,mode);
    fx.update(f,camera,quiet,cam.view);
    assert(root.visible&&root.geometry===geo&&root.material===mat);
    root.updateMatrixWorld();
    modelView.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld);
    for(let j=0;j<=index.array[geo.drawRange.count-1];j++){
      point.fromBufferAttribute(position,j).applyMatrix4(modelView);
      if(!(-point.z>camera.near&&-point.z<camera.far))throw Error('Near clip '+id);
    }
    f.altTime=0;
    fx.update(f,camera,quiet,cam.view);
    assert(!root.visible&&mat.uniforms.gain.value===0);
    assert(scene.children.length===1&&position.data===buffer&&index===geo.index);
    cycles++;
  }
  let released=0;
  mat.addEventListener('dispose',()=>released++);
  geo.addEventListener('dispose',()=>released++);
  fx.dispose();
  assert.equal(released,2);assert.equal(scene.children.length,0);
  statuses[id+'-'+quality]={frames,cycles,maxTriangles,closest:+closest.toFixed(3)};
}
assert.equal(topology.size,5);
console.log(JSON.stringify(statuses,null,2));
