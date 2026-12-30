// No synthetic control path: use the same cast, clock, encounters and
// presentation as the game. Run with node tests/dual.mjs.
import assert from 'node:assert/strict';
import {Flight,neutral} from '../js/flight.js';
import {abilities,alternates} from '../js/abilities.js';
import {presentation} from '../js/presentation.js';
import {Encounters} from '../js/encounters.js';
import {depart} from '../js/soar.js';
import {RIDERS,MAPS,BIOMES,MODES} from '../js/config.js';
import {translate,langs} from '../js/i18n.js';
const dt=1/90,n=neutral();
const spawn={x:0,y:650,z:0,yaw:0,speed:80,pitch:0};
const world={heightAt:()=>0,probe:()=>null,radius:26000,departures:[spawn]};
const route=MAPS.flatMap(map=>map==='wild'?BIOMES.map(zone=>({map,zone})):[{map}]);
const pilot=(id,flow=false,area={map:'taipei'},mode='free')=>{
  const log=[],f=new Flight(id,world,spawn,(...e)=>log.push(e));
  assert(!f.castAlt()&&!f.castSkill());
  if(flow)depart({f,world,chase:{},options:{map:'taipei',streets:true}},0);
  else run(f,2.5);
  const space=new Encounters({...area,mode,seed:45291},world,()=>{});
  space.nextItem=space.nextTraffic=Infinity;
  const pose=presentation(f);
  return {log,f,space,pose};
};
function jet(f,x=0,y=0,z=0,vx=0){
  return {kind:'plane',x:f.x+x,y:f.y+y,z:f.z+z,vx,vz:0,cos:1,sin:0,before:{cos:1,sin:0},closest:Infinity,until:f.time+18};
}
function run(f,sec,input=n){
  for(let i=0;i<Math.round(sec*90);i++)f.update(dt,{...n,...input});
}
let schemes=0;
for(const id of RIDERS){
  const alt=alternates[id],first=abilities[id];
  for(const lang of langs){
    for(const suffix of ['Skill','Alt','Tip','AltTip']){
      const k=id+suffix;
      assert(translate(lang,k)&&translate(lang,k)!==k);
    }
  }
  for(const area of route)for(const mode of MODES)for(const free of [false,true]){
    const {f,pose,log}=pilot(id,area.map==='taipei',area,mode);
    f.setUnlimited(free);
    const side=free?1:-1;
    assert(free?f.castSkill()&&f.castAlt(side):f.castAlt(side)&&f.castSkill());
    assert.equal(f.altTime,alt.duration);assert.equal(f.altCooldown,alt.cooldown);
    assert.equal(f.skillTime,first.duration);assert.equal(f.skillCooldown,first.cooldown);
    assert(!f.castSkill()&&!f.castAlt());
    assert.equal(f.altSide,side);
    assert.equal(log.filter(([key])=>key==='alt').length,1);
    assert.equal(log.filter(([key])=>key==='skill').length,1);
    const until=Math.max(first.cooldown,alt.cooldown)*90;
    for(let i=1;i<=until;i++){
      pose.beforeStep();
      f.update(dt,free?{...n,burst:true}:n);
      assert.equal(f.altCooldown>0,i<alt.cooldown*90);
      assert.equal(f.skillCooldown>0,i<first.cooldown*90);
      assert.equal(f.altTime>0,i<Math.round(alt.duration*90));
      assert.equal(f.skillTime>0,i<Math.round(first.duration*90));
      const p=pose.sample(.52,dt);
      assert(Math.abs(p.altTime-f.altTime)<=dt+1e-6);
      assert.equal(p.altSide,side);
      if(free){assert.equal(f.energy,100);assert(f.burn);}
    }
    assert(f.castAlt()&&f.castSkill());
    f.reset(spawn);
    assert(!f.altTime&&!f.altCooldown&&!f.skillTime&&!f.skillCooldown&&!f.unlimited);
    schemes++;
  }
}
console.log({schemes,areas:route.length,modes:MODES.length,id:RIDERS.length});
for(const flow of [false,true]){
  for(const side of [-1,1]){
    const {f}=pilot('pilot',flow);
    f.setUnlimited(true);
    f.castAlt(side);f.castSkill();
    const start=f.yaw;
    for(let j=1;j<=126;j++){
      const {x,y,z}=f;
      f.update(dt,{...n,turn:side,burst:true});
      assert(Math.hypot(f.x-x,f.y-y,f.z-z)<6);
      const expected=start+side*Math.PI*.5*(1-Math.cos(j*Math.PI/126));
      assert(Math.abs(f.yaw-expected)<1e-8);
    }
    assert(!f.altTime&&f.skillTime>0);
  }
  {
    const {f}=pilot('angel',flow);
    f.collect('slow');f.castAlt();
    assert(!f.effects.slow);
    const y=f.y;run(f,1);assert(f.y>y+62);
    run(f,.2,{pitch:-.92});assert(!f.altTime&&f.altCooldown>0);
    f.y=5778;f.altCooldown=0;f.castAlt();run(f,4);assert(f.y<=5800);
  }
  {
    const {f}=pilot('armor',flow);
    f.effects.shield=7;f.energy=15;f.dry=true;
    const speed=f.speed;
    f.castAlt();f.collide('building');f.collide('ground');
    assert.equal(f.speed,speed);assert.equal(f.energy,40);
    assert(!f.dry&&f.effects.shield===7&&!f.hits);
    run(f,1.8);const before=f.energy;
    f.collide('building');assert(Math.abs(f.energy-before-25)<1e-5&&!f.hits);
    run(f,3.3);f.collide('ground');assert(!f.effects.shield&&!f.hits);
    run(f,1.8);f.collide('building');assert.equal(f.hits,1);
  }
  {
    const {f,space}=pilot('psy',flow);
    f.castAlt();f.energy=0;f.effects.shield=5;
    space.traffic.push(jet(f));
    space.update(dt,f,{...f});
    assert.equal(f.hits,0);assert.equal(f.energy,20);assert.equal(f.effects.shield,5);
    space.update(dt,f,{...f});assert.equal(f.energy,20);
    space.traffic.push(jet(f,0,0,-135));
    space.scan(f);assert(!space.warning);
    f.altTime=.2;space.scan(f);assert.equal(space.warning.kind,'plane');
    f.altTime=4;delete f.effects.shield;
    f.collide('building');assert.equal(f.hits,1);
  }
  {
    const {f,space}=pilot('blade',flow);
    f.castAlt();
    const h=20*Math.PI/180;
    const edge=[300*Math.sin(h),0,-300*Math.cos(h)];
    for(const [i,[x,y,z]] of [[0,0,-300],edge,[0,0,-301],[0,0,33],[40,0,-100],[0,50,-100]].entries()){
      space.traffic.push({...jet(f,x,y,z),id:i});
      space.cargo.push({x:f.x+x,y:f.y+y,z:f.z+z,key:'turbo',id:i,until:20});
    }
    space.cargo.push({x:f.x,y:f.y,z:f.z-70,key:'slow',id:8,until:20});
    space.update(dt,f,{...f});
    assert.deepEqual(space.traffic.map(o=>o.id),[2,3,4,5]);
    assert.deepEqual(space.cargo.map(o=>o.id),[2,3,4,5,8]);
    assert.equal(f.collected,2);
    f.track=Math.PI;space.update(dt,f,{...f});
    assert.equal(f.collected,3);
  }
}
console.log('Blade cone, cleanse + lift + cancel, integrated turns, phase contacts, charge + shielding OK');

// The entire last 1/90 s of a skill covers the same swept displacement
// against a plane or a building. No extra tick is granted after expiry.
for(const id of ['angel','armor','psy'])for(const flow of [false,true]){
  for(const last of [true,false]){
    const {f,space,log}=pilot(id,flow);
    if(id==='angel')f.castSkill();else f.castAlt();
    const ticks=Math.round(90*(id==='angel'?f.skillTime:f.altTime));
    run(f,(ticks-Number(last))/90);
    const prev={x:f.x,y:f.y,z:f.z};
    const plane=jet(f);space.traffic.push(plane);
    f.update(dt,n,()=>space.update(dt,f,prev));
    assert(plane.touched);
    assert.equal(f.hits,Number(!last));
    assert.equal(log.at(-1)[0],last?(id==='angel'?'blocked':'absorb'):'hit');
    assert.equal(f.altTime+f.skillTime,0);
  }
}
console.log('Final protected tick and first unprotected tick pass for all three contact skills');
