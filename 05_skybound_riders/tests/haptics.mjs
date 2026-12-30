import assert from 'node:assert/strict';
import {impactFeedback} from '../js/impact.js';
import {Flight} from '../js/flight.js';
const pattern=[240,45,155,55,80];
const time=pattern.reduce((a,b)=>a+b,0);
const fake=(maxTouchPoints=1)=>{
  let now=0;
  const calls=[],host=Object.assign(new EventTarget(),{
    navigator:{maxTouchPoints,vibrate(n){calls.push(n);return true;}},
    document:Object.assign(new EventTarget(),{hidden:false}),
    performance:{now:()=>now}
  });
  const settings={vibration:true,audio:false};
  const setup=()=>impactFeedback(settings,host);
  const advance=(n=time)=>{now+=n};
  return {host,settings,advance,setup,calls};
};
{
 const {host,setup}=fake(0);
 assert.equal(setup().supported,false);
 host.matchMedia=()=>({matches:true});
 assert.equal(setup().supported,true);
 delete host.navigator.vibrate;
 assert.equal(setup().pulse(),false);
 host.navigator.vibrate=()=>false;
 assert.equal(setup().pulse(),false);
 host.navigator.vibrate=()=>{throw Error('platform refused');};
 assert.equal(setup().pulse(),false);
 Object.defineProperty(host.navigator,'vibrate',{get(){throw Error('blocked');}});
 assert.equal(setup().supported,false);
}
{
 const {host,settings,advance,setup,calls}=fake(),h=setup();
 settings.vibration=false;
 assert.equal(h.pulse(),false);
 settings.vibration=true;
 h.pulse();
 advance(time-1);
 h.pulse();
 assert.deepEqual(calls,[pattern]);
 advance(1);h.stop();
 assert.equal(calls.length,1);
 h.pulse();
 host.document.hidden=true;
 host.document.dispatchEvent(new Event('visibilitychange'));
 assert.equal(h.pulse(),false);
 assert.deepEqual(calls,[pattern,pattern,0]);
 host.document.hidden=false;
 h.pulse();host.dispatchEvent(new Event('pagehide'));h.stop();
 assert.deepEqual(calls,[pattern,pattern,0,pattern,0]);
}
for(const id of ['blade','pilot','angel','psy','armor']){
 const {calls,advance,setup}=fake(),h=setup();
 const world={heightAt:()=>-1,waterAt:()=>0,probe:()=>null};
 const spawn={x:0,y:4,z:0,yaw:0};
 const f=new Flight(id,world,spawn,(e)=>{if(e==='hit')h.pulse()});
 f.collide('building'); // Before takeoff
 f.takeoff=1;f.speed=136;
 f.move(1/90);assert(f.skim.wet);
 f.collect('shield');f.collide('tree');assert(f.shieldHit);
 f.invincible=0;
 if(id==='angel'){f.castSkill();f.collide('rock');assert(!f.skillTime);f.invincible=0;}
 assert.deepEqual(calls,[]);
 Object.assign(f,{vertical:-75,y:2.7,alt:2.7});
 f.move(1/90);
 assert.deepEqual(calls,[pattern]);
 assert.equal(f.hits,1);assert(f.rebound>0);
 advance(1000);f.collide('boat');
 assert.deepEqual(calls,[pattern]); // game protection outlasts motor
 for(const kind of ['building','tree','rock','bridge','ground','traffic']){
   advance(1650);f.invincible=0;
   f.collide(kind);f.collide(kind);
 }
 assert.equal(calls.length,7);
 assert.equal(f.hits,7);
 for(const call of calls)assert.deepEqual(call,pattern);
}
console.log('PASS: 5 riders, guards, skimming, impact, repeated events, platform refusal and cancellation');
