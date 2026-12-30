import assert from 'node:assert/strict';
import {Flight,neutral} from '../js/flight.js';
import {Encounters,pickupRadius} from '../js/encounters.js';
import {RIDERS,craft,items,MODES,MAPS} from '../js/config.js';
import {Goals,createStore,saveFlight,records} from '../js/goals.js';
import {depart} from '../js/soar.js';
const spawn={x:0,y:970,z:0,yaw:0,speed:80,pitch:0};
const limits={heightAt:()=>0,probe:()=>null,radius:1e7,spawn,places:[],departures:[spawn]};
const empty=()=>{};
const dt=1/90;
let sessions=0,checks=0;
for(const id of RIDERS)for(const mode of MODES)for(const map of MAPS){
 const options={id,mode,map,mapped:map!=='wild',zone:'grove',seed:1};
 let boosts=0;
 const f=new Flight(id,limits,spawn,e=>{if(e==='boost')boosts++});
 if(mode==='free'&&map!=='wild')depart({f,world:limits,options,chase:{}},0);
 const goals=new Goals(f,limits,options,empty);
 const advance=(ticks,burst)=>{const intent={...neutral(),burst};for(let i=0;i<ticks;i++)f.update(dt,intent)};
 advance(270,false);
 f.dry=true;f.energy=0;
 f.setUnlimited(true);
 const long=id==='pilot'&&map==='taipei'&&mode==='free'?600:45;
 advance(long*90,true);
 assert.equal(boosts,1);
 assert(f.energy===100&&f.burn&&!f.dry&&f.boost>.99);
 assert(f.speed>craft[id].max*.955);
 advance(1,false);
 assert.equal(f.burn,false);
 f.collide('building');assert.equal(f.hits,1);assert(f.speed<craft[id].max*.49);
 assert.equal(f.energy,100);
 advance(1,true);assert.equal(f.burn,false);
 advance(180,true);assert(f.burn&&f.energy===100);
 assert(f.castSkill());assert(!f.castSkill());assert(f.skillCooldown>0);
 advance(630,true);
 f.setUnlimited(false);
 assert(!f.unlimited);
 advance(90,true);assert(Math.abs(f.energy-(100-craft[id].cost))<.00001);
 advance(810,true);assert(f.energy<40&&f.usedUnlimited);
 const result=goals.report(f);assert(result.assisted);
 const save=createStore(true);
 const normal={mode:'free',map,id,end:'free',distance:1e3,time:12,score:20};
 assert(saveFlight(save,normal));assert.equal(records(save).length,1);
 assert(!saveFlight(save,{...normal,assisted:true,score:999}));
 assert.deepEqual(records(save),[normal]);
 f.reset(spawn);
 assert(!f.usedUnlimited&&!f.unlimited&&!f.dry&&f.energy===100);
 sessions++;
}
assert.deepEqual(pickupRadius,{near:25,magnet:72,tide:200});
for(const key of Object.keys(items))for(const id of RIDERS)for(const distance of [0,14.9,15,16,24.99,25,25.01,40,72,72.01,200,200.01]){
 for(const type of ['regular','magnet',...(id==='psy'?['tide']:[])]){
  const f=new Flight(id,limits,spawn,empty);
  const e=new Encounters({mode:'mission',seed:1},limits,empty);
  const prev={x:0,y:970,z:40};
  f.z=-40;f.takeoff=1;f.time=3;
  if(type==='magnet')f.effects.magnet=1;
  if(type==='tide')f.castSkill();
  const r=type==='tide'?200:type==='magnet'?72:25;
  e.cargo.push({key,x:distance,y:970,z:0,until:9});
  e.nextTraffic=e.nextItem=Infinity;
  for(let k=0;k<2;k++)e.update(dt,f,prev);
  assert.equal(f.collected,Number(distance<=r));
  checks++;
 }
}
for(const kind of ['hill','wall']){
 const test=x=>x>8&&x<12;
 const w={...limits,probe:x=>kind==='wall'&&test(x)?{top:1100}:null,heightAt:x=>kind==='hill'&&test(x)?1200:0};
 const f=new Flight('blade',w,spawn,empty),e=new Encounters({mode:'free',seed:1},w,empty);
 e.cargo.push({key:'energy',x:20,y:f.y,z:0,until:4});
 e.update(dt,f,f);assert(!f.collected);
}
console.log(sessions,'long holds across 5 riders × 4 modes × 5 maps, one simulated 10-minute boost, release, impact, cooldown, reset and score isolation passed.');
console.log(checks,'swept pickup checks, two obstructions and no duplicate credit passed.');
