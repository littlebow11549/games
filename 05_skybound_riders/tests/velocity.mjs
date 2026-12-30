// No canvas or timers. Use the game's physics, real camera and GPU lens
// uniforms. The browser test checks the color buffers and final picture.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {thrustEnvelope,makeSpeedLines} from '../js/velocity.js';
import {RIDERS} from '../js/config.js';
import {Chase} from '../js/chase.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
const dt=1/90;
const world={heightAt:()=>0,probe:()=>null,radius:32000};
const env=thrustEnvelope();
let time=0;
const fill=(n,level,speed=148)=>{
  const f={time,speed,burn:level==='burst',effects:{},id:'pilot'};
  const input={throttle:level==='accelerate'?1:0,brake:level==='brake'};
  for(let i=0;i<n;i++){
    f.time=time+=dt;
    env.step(f,input,dt);
    const phase=env.phase;
    assert(env.scroll(time)>=env.scroll(time-dt));
    assert.equal(phase,env.scroll(time));
  }
  return {gain:env.gain,kick:env.kick,flash:env.flash,burst:env.burst};
};
const idle=fill(90,'',70);
assert(!idle.gain&&!idle.kick&&!idle.flash);
const tap=fill(1,'accelerate');
assert(tap.flash>=.65&&tap.gain>.38);
const peak=fill(9,'accelerate');
assert(peak.kick>.6);
const hold=fill(40,'accelerate');
assert(hold.gain>.6&&hold.gain<.76&&!hold.kick&&!hold.flash);
const turbo=fill(1,'burst');
assert(turbo.gain>hold.gain&&turbo.flash>tap.flash);
const hit=fill(9,'burst');
assert(hit.kick>.98&&hit.burst>.94&&hit.gain>.96);
const sustained=fill(70,'burst');
assert(sustained.kick===0&&sustained.burst>.99);
const stop=fill(20,'brake');
assert(!stop.flash&&!stop.kick&&stop.gain<.011);
console.log('Throttle → hold → turbo → brake',JSON.stringify({tap,peak,hold,turbo,hit,sustained,stop}));
for(const id of RIDERS){
  const scene=new T.Scene(),fx=makeSpeedLines(scene),beam=scene.getObjectByName('velocity-lines');
  assert(beam&&!beam.visible);
  const camera=new T.PerspectiveCamera(70,.5,.1,4000);
  const shell=new T.Group(),eye=new T.Object3D();eye.name='Eye center';eye.position.set(0,.675,-.08);shell.add(eye);
  const f=new Flight(id,world,{x:0,y:233,z:700,yaw:Math.PI-.132},()=>{});
  Object.assign(f,{time:3,takeoff:1,speed:93,throttle:93});
  f.flow=airflow(f);
  const chase=new Chase(camera,f,world);
  const near=new T.Vector2(),far=new T.Vector2(),colors=new Set();
  for(const [w,h] of [[390,844],[844,390],[1080,1920]]){
    fx.size(w,h);camera.aspect=w/h;
    for(const mode of ['third','first','head']){
      for(let i=0;i<120;i++){
        const v={...neutral(),turn:i<60?.685:-.664,pitch:i<40?-.17:.09,burst:i>13&&i<103,throttle:1};
        f.update(dt,v);fx.step(f,v,dt);
        if(i%3!==2)continue;
        chase.update(f,shell,3*dt,false,0,mode,fx.kick);
        const fov=camera.fov;
        fx.draw(f,false,camera,mode);
        assert(beam.visible&&fov>=55&&fov<135);
        const u=beam.material.uniforms;
        assert(Number.isFinite(u.phase.value));
        assert(Math.abs(u.focus.value.x)<.19&&Math.abs(u.focus.value.y)<.27);
        colors.add(u.accent.value.toArray().join(' '));
        if(i===20)near.copy(u.focus.value);
        if(i===92)far.copy(u.focus.value);
        fx.hide();assert.equal(beam.visible,false);
        chase.update(f,shell,0,false,0,mode,fx.kick);
        assert.equal(camera.fov,fov);
        fx.draw(f,true,camera,mode);assert.equal(beam.visible,false);
      }
    }
  }
  assert.equal(colors.size,1);
  assert(near.distanceTo(far)>.012);
  const tri=beam.geometry.index.count/3;
  assert(tri<1500);
  let disposed=0;
  const released=()=>disposed++;
  beam.material.addEventListener('dispose',released);beam.geometry.addEventListener('dispose',released);
  fx.dispose();assert.equal(scene.children.length,0);assert.equal(disposed,2);
  console.log(id,tri,'triangles, 3 sizes × 3 views, vanishing point shift',near.distanceTo(far).toFixed(3),[...colors][0]);
}
