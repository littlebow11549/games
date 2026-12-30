// Five skills on the full game's 90 Hz clock, including street-flight controls.
import assert from 'node:assert/strict';
import {Flight,neutral} from '../js/flight.js';
import {abilities} from '../js/abilities.js';
import {Encounters} from '../js/encounters.js';
import {depart} from '../js/soar.js';
import {RIDERS} from '../js/config.js';

const dt=1/90;
const spawn={x:0,y:650,z:0,yaw:0,speed:80,pitch:0};
const world={heightAt:()=>0,probe:()=>null,radius:26000,departures:[spawn]};
const idle=neutral();
function advance(f,ticks,input=idle){
  for(let i=0;i<ticks;i++)f.update(dt,input);
}
function start(id,flow){
  const events=[];
  const f=new Flight(id,world,spawn,(...event)=>events.push(event));
  assert.equal(f.castSkill(),false);
  if(flow)depart({f,world,chase:{},options:{map:'taipei',streets:true}},0);
  else advance(f,225);
  const e=new Encounters({mode:'free'},world,()=>{});
  e.nextItem=e.nextTraffic=Infinity;
  return {f,events,e};
}
function plane(f,x,vx=0){
  return {x:f.x+x,y:f.y,z:f.z,kind:'plane',vx,vz:0,cos:1,sin:0,
    until:f.time+12,before:{cos:1,sin:0},closest:Infinity};
}
for(const flow of [false,true]){
  for(const id of RIDERS){
    const {f,events}=start(id,flow);
    const {duration,cooldown}=abilities[id];
    assert(f.castSkill());
    assert.equal(f.skillTime,duration);
    assert.equal(f.skillCooldown,cooldown);
    assert(!f.castSkill());
    assert.deepEqual(events.filter(([name])=>name==='skill'),[['skill',id]]);
    advance(f,duration*90-1);
    assert(f.skillTime>0);
    advance(f,1);
    assert.equal(f.skillTime,0);
    advance(f,(cooldown-duration)*90-1);
    assert(!f.castSkill());
    advance(f,1);
    assert(f.castSkill());
    f.reset(spawn);
    assert.equal(f.skillTime,0);
    assert.equal(f.skillCooldown,0);
    assert(!f.castSkill());
  }
  {
    const {f}=start('blade',flow),control=start('blade',flow).f;
    f.castSkill();
    assert(f.speed>=220);
    control.speed=f.speed;
    const stick={...idle,turn:1};
    advance(f,45,stick);advance(control,45,stick);
    assert(Math.abs(f.yaw-2*control.yaw)<1e-9);
  }
  {
    const {f}=start('angel',flow);
    f.energy=15;f.collect('shield');f.castSkill();
    assert.equal(f.energy,55);
    f.collide('building');
    assert.equal(f.hits,0);assert(f.effects.shield);
    assert.equal(f.skillTime,0);assert(!f.castSkill());
    advance(f,160);f.collide('tree');
    assert.equal(f.hits,0);assert(!f.effects.shield);
    advance(f,160);f.collide('plane');assert.equal(f.hits,1);
  }
  {
    const {f}=start('pilot',flow);
    f.energy=0;f.dry=true;f.castSkill();
    advance(f,90);
    assert(f.burn&&f.speed>190);
    advance(f,1,{...idle,brake:true});
    assert(!f.burn&&f.skillTime===0&&!f.castSkill());
    const full=start('pilot',flow).f;
    full.energy=65;full.castSkill();
    advance(full,315);assert.equal(full.energy,65);
    advance(full,1);assert(!full.burn);
  }
  {
    const {f,e}=start('psy',flow);
    const h=plane(f,350,-80);
    e.traffic.push(h);
    for(const x of [200,201])e.cargo.push({x,y:f.y,z:f.z,key:'energy',until:f.time+10});
    f.castSkill();
    e.update(.5,f,f);
    assert.equal(f.collected,1);assert.equal(e.cargo.length,1);
    assert.equal(h.x,340);
    advance(f,540);e.update(.5,f,f);
    assert.equal(h.x,300);
  }
  {
    const {f,e}=start('armor',flow);
    e.traffic.push(plane(f,0),plane(f,160),plane(f,161));
    f.castSkill();e.update(dt,f,f);
    assert.equal(f.hits,0);
    assert.deepEqual(e.traffic.map(h=>h.x),[161]);
    e.traffic[0].vx=-100;
    e.update(dt,f,f);
    assert.equal(e.traffic.length,0);
    f.collide('building');assert.equal(f.hits,1);
    advance(f,360);e.traffic.push(plane(f,0));e.update(dt,f,f);
    assert.equal(f.hits,2);
  }
  console.log(flow?'flow':'standard',RIDERS.length,'skill timers, casts, collision and encounters OK');
}
