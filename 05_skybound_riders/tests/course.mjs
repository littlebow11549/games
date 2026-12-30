// Simulate player inputs through the production integrator; no position writes, skips, or gate triggers.
import assert from 'node:assert/strict';
import {MAPS,RIDERS,BIOMES} from '../js/config.js';
import {Flight,neutral} from '../js/flight.js';
import {Goals} from '../js/goals.js';
import {Encounters} from '../js/encounters.js';
import {angleDiff,clamp} from '../js/math.js';
import {makeWilderness} from '../js/wild/index.js';
import {createCity} from '../js/cities/index.js';
import {mappedTaipei} from '../js/cities/geo-city.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const readMap=url=>{
 const b=gunzipSync(readFileSync(url));
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const dt=1/90;
const failures=[];
const quality=process.env.SR_QUALITY||'low';
const seed=Number(process.env.SR_SEED||45291);
const filters=process.argv.slice(2);
const roles=process.env.SR_ALL?RIDERS:['pilot'];
let runs=0,passed=0;
function exercise(world,options){
 const log=[];
 const emit=(event,key)=>{if(event==='hit'||event==='gate'||event==='sonic')log.push([event,key,goals.index,f.time.toFixed(2)]);};
 const f=new Flight(options.id,world,world.spawn,emit);
 const goals=new Goals(f,world,options,emit),traffic=new Encounters(options,world,emit);
 world.update(f);
 const blocked=goals.gates.filter(g=>world.probe(g.x,g.y,g.z,5)||g.y<world.heightAt(g.x,g.z)+3);
 if(blocked.length)console.log('obstructed centre',blocked);
 let steps=0;
 while(!goals.end&&steps<90*100){
   const prev={x:f.x,y:f.y,z:f.z};
   const intent=neutral();
   if(goals.mode==='race'){
     const dst=goals.target;
     const dx=dst.x-f.x,dz=dst.z-f.z,dy=dst.y-f.y;
     const dist=Math.hypot(dx,dz);
     const yaw=angleDiff(Math.atan2(dx,-dz),f.yaw);
     const pitch=Math.atan2(dy,Math.max(21,dist));
     intent.turn=clamp(yaw*2.35-f.turn*.24,-1,1);
     intent.pitch=clamp(pitch/1.09+(pitch-f.pitch)*.58,-1,1);
     if(Math.abs(yaw)>.82&&f.speed>39)intent.brake=true;
   }else if(goals.mode==='mission'){
     if(f.time<5)intent.pitch=.31;
     if(f.time>5.1&&f.time<8.2)intent.burst=true;
   }
   f.update(dt,intent);
   traffic.update(dt,f,prev);
   goals.update(f,prev);
   if(++steps%15===0)world.update(f);
 }
 const record=goals.report(f);
 const k=goals.mode==='mission'?f.collected:goals.index;
 console.log(options.zone||options.map,options.id,options.mode,record.end,k,'hits',f.hits,record.time.toFixed(1)+'s','distance',Math.round(f.distance));
 if(process.env.SR_LOG)console.log(JSON.stringify({log:log.slice(0,18),gates:goals.gates,pos:[f.x,f.y,f.z]}));
 runs++;
 if(record.end!=='success'||blocked.length)failures.push([options.zone||options.map,options.id,options.mode,k]);
 else passed++;
}
for(const map of MAPS)for(const zone of map==='wild'?BIOMES:['']){
 if(filters.length&&!filters.includes(map)&&!filters.includes(zone))continue;
 const world=map==='wild'?makeWilderness(quality,zone,null):
   map==='taipei'?await mappedTaipei(quality,seed,readMap):await createCity(map,quality,seed);
 for(const id of roles)for(const mode of ['race','mission']){
   if(process.env.SR_MODE&&mode!==process.env.SR_MODE)continue;
   exercise(world,{mode,map,zone,id,quality,seed});
 }
 world.dispose();
}
console.log({runs,passed,failures});
assert(runs>0&&passed===runs);
