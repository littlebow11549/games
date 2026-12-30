// Black-box flight and rule regressions. Uses the game's production simulation tick.
import assert from 'node:assert/strict';
import {RIDERS,craft,items} from '../js/config.js';
import {Flight,neutral} from '../js/flight.js';
import {Encounters} from '../js/encounters.js';
import {Goals,crossesGate,records,createStore,saveFlight} from '../js/goals.js';
import {createCity} from '../js/cities/index.js';

const dt=1/90;
const testWorld={heightAt:()=>0,probe:()=>null,radius:26000,spawn:{x:0,y:550,z:0,yaw:0},places:[]};
function sim(mode='free',id='pilot',world=testWorld,seed=45291){
 const log=[];
 let f;
 const emit=(event,key)=>log.push([event,key,f.time]);
 const o={map:'taipei',id,mode,seed};
 f=new Flight(id,world,world.spawn,emit);
 const goals=new Goals(f,world,o,emit),traffic=new Encounters(o,world,emit);
 const run=(time,intent={},air=false)=>{
   const input={...neutral(),...intent};
   for(let t=0;t<Math.round(time*90)&&!goals.end;t++){
    const old={x:f.x,y:f.y,z:f.z};
    f.update(dt,input);
    if(air)traffic.update(dt,f,old);
    goals.update(f,old);
   }
 };
 return {goals,f,run,traffic,log};
}
for(const id of RIDERS){
 const {run,f,goals,log}=sim('free',id);
 run(2.9);
 assert.equal(f.takeoff,1);assert(f.speed>80);
 const y=f.y;
 run(1.5,{throttle:1,pitch:.6});
 assert(f.y>y+60);
 run(1.5,{pitch:-.68});
 assert(f.vertical<0);
 run(3.5,{burst:true});
 assert(f.sonic&&f.energy<65&&f.peak>=craft[id].max-1);
 assert.equal(log.filter(([e])=>e==='sonic').length,1);
 run(6.8,{brake:true,turn:1});
 assert(f.track>Math.PI*2&&f.speed===0&&!f.sonic);
 run(3,{throttle:1});
 assert(f.energy>90);
 f.collect('turbo');run(.5);const boost=f.speed;
 f.collect('slow');assert(!f.effects.turbo);
 run(1.22);assert(f.speed<boost);
 f.collect('energy');assert.equal(f.energy,100);
 f.collect('shield');
 f.collide('flock');
 assert.equal(f.hits,0);assert(!f.effects.shield&&f.shieldHit===1);
 run(1.7);f.collide('plane');
 assert.equal(f.hits,1);assert(f.energy<=76&&f.speed<=70);
 f.collide('plane');assert.equal(f.hits,1);
 run(13);assert.deepEqual(f.effects,{});
 assert(goals.report(f).peak>343);
}
console.log('Five flight profiles, steering, climb/dive, boost/recharge, immunity and timers passed');
for(const [key,{duration}] of Object.entries(items)){
 const {f,run,traffic}=sim();
 run(3);
 traffic.nextTraffic=traffic.nextItem=Infinity;
 const p={x:f.x+40,y:f.y,z:f.z-4,key,until:80};
 traffic.cargo.push(p);run(.08,{},true);
 assert.equal(f.collected,0);
 f.collect('magnet');run(.09,{},true);
 assert.equal(f.collected,2);assert(f.effects[key]>duration-.2);
 run(duration+.01);assert.equal(f.effects[key],undefined);
}
// A contact can land between two 85 ms approach scans. Never keep a stale
// distance on top of either impact message. Resume warnings when vulnerable.
for(const guard of ['bare','shield','angel']){
 const {f,run,traffic,log}=sim('free',guard==='angel'?'angel':'blade');
 run(3);
 traffic.nextTraffic=traffic.nextItem=Infinity;
 traffic.world={...testWorld,probe:()=>({kind:'building'})};
 run(dt,{},true);
 assert.equal(traffic.warning?.kind,'building');
 assert(traffic.nextScan>f.time+dt);
 if(guard==='angel')assert(f.castSkill());
 if(guard==='shield')f.collect('shield');
 f.collide('building');
 run(dt,{},true);
 assert.equal(traffic.warning,null,'stale contact distance: '+guard);
 assert.equal(f.hits,guard==='bare'?1:0);
 run(1.6,{},true);
 assert.equal(traffic.warning,null);
 assert.equal(log.filter(([e])=>e==='warning').length,1);
 while(f.invincible>0)run(dt,{},true);
 assert.equal(traffic.warning?.kind,'building');
 assert.equal(log.filter(([e])=>e==='warning').length,2);
}
for(const kind of ['plane','flock','crows']){
 const {f,run,traffic,log}=sim('survive');
 run(12);
 traffic.nextTraffic=traffic.nextItem=Infinity;
 traffic.kindIndex=['flock','crows','plane'].indexOf(kind);
 traffic.placeTraffic(f);
 const obj=traffic.traffic[0];
 assert.equal(obj.kind,kind);
 const start=obj.x;
 run(6.15,{},true);
 const warning=log.find(([evt,k])=>evt==='warning'&&k===kind);
 const hit=log.find(([evt,k])=>evt==='hit'&&k===kind);
 assert(warning&&hit);
 const lead=hit[2]-warning[2];
 assert(lead>3.1&&lead<3.93);
 assert.notEqual(obj.x,start);assert.equal(f.hits,1);
 console.log(kind,'warned',lead.toFixed(3),'s before contact');
}
{
 const {f,run,goals}=sim('survive');
 run(4);run(2,{brake:true});
 const first=goals.report(f).score;
 run(177,{brake:true});
 assert.equal(goals.report(f).score,first);
 for(const k of ['plane','crows','flock']){f.collide(k);run(1.7,{brake:true});}
 assert.equal(goals.end,'failedRun');
}
{
 const {f,run,goals}=sim('free');
 run(4);run(2,{brake:true});
 const a=goals.report(f).score;
 for(let i=0;i<10;i++){goals.waypoint={key:'101',x:f.x,y:f.y,z:f.z};run(.1,{brake:true});}
 assert.equal(goals.report(f).score,a+360);
}
{
 const gate={x:0,y:3,z:5,yaw:0,r:36};
 const a={x:2,y:3,z:4},b={x:4,y:4,z:7};
 assert(crossesGate(a,b,gate)&&crossesGate(b,a,gate));
 assert(!crossesGate({...a,x:63},{...b,x:63},gate));
 assert(!crossesGate(a,a,gate));
 const storage=createStore(true);
 const {goals,f,run}=sim('race');
 run(6);
 assert.equal(goals.index,1);
 assert(!saveFlight(storage,goals.report(f)));
 run(190);
 assert(goals.index<8&&goals.end==='');
 const r=sim('mission');
 r.run(94,{brake:true});assert.equal(r.goals.end,'failedRun');
 assert(!saveFlight(storage,r.goals.report(r.f)));
 for(let i=20;i>0;i--)saveFlight(storage,{...goals.report(f),end:'success',time:i});
 assert.deepEqual(records(storage).map(x=>x.time),[1,2,3,4,5,6,7,8,9,10]);
}
{
 const {f,run,log}=sim('free');
 Object.assign(f,{x:0,y:340,z:-25100,yaw:0,track:0});
 run(8,{burst:true});
 assert(log.some(([e])=>e==='edge'));assert(Math.hypot(f.x,f.z)<26000);
}
{
 const city=await createCity('tokyo','low',19);
 const {f,run}=sim('free','armor',city);
 Object.assign(f,{x:47,y:42.5,z:40.926,yaw:0,track:0,speed:526.68,time:4,takeoff:1});
 f.alt=f.y-f.ground();f.collect('turbo');
 run(dt,{burst:true});
 assert(f.hits===1&&f.speed<207&&f.z>36,'narrow steel strut collision');
 console.log('Tokyo beam, one tick 526.68 m/s to',f.speed.toFixed(2),'m/s');
 city.dispose();
}
console.log('Gate plane, objectives, leaderboard, no stationary farming, boundary turn and collisions passed');
