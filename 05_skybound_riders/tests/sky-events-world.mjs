// Real survey colliders, wilderness solids and water levels, on CPU.
// Run from 05_skybound_riders with node tests/sky-events-world.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three/three.module.js';
import {mappedCity} from '../js/cities/geo-city.js';
import {createWild} from '../js/wild/index.js';
import {wildSpawn} from '../js/wild/land.js';
import {makeWeather} from '../js/sky.js';
import {BIOMES,SKY,MAPS,MODES} from '../js/config.js';
import {Flight,neutral} from '../js/flight.js';
import {Encounters} from '../js/encounters.js';
import {Goals} from '../js/goals.js';
import {depart} from '../js/soar.js';
import {SkyEvents} from '../js/sky-events.js';

const seed=45291,dt=1/90;
const noop=()=>{};
const read=url=>{
  const b=gunzipSync(readFileSync(url));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
};
function run(world,o){
  const f=new Flight('blade',world,world.spawn,noop);
  if(o.mapped&&o.mode==='free')depart({world,f,options:o,chase:{}},o.departure);
  const goals=new Goals(f,world,o,noop),traffic=new Encounters(o,world,noop);
  const events=new SkyEvents(o,world,noop),prev=new T.Vector3(),input=neutral();
  // Pull up to avoid the first cliffs or crossing traffic. Do not disable
  // any traffic, auto-turn, building, mission or hazard logic.
  for(let i=0;i<90*24&&!goals.end;i++){
    input.pitch=f.time<6?.7:0;
    prev.copy(f);
    f.update(dt,input,()=>traffic.update(dt,f,prev));
    events.update(dt,f,prev,traffic.warning);goals.update(f,prev);
    if(!events.active)continue;
    const e=events.active;
    assert(f.time>=8);
    for(const p of e.targets){
      assert(p.y>Math.max(world.heightAt(p.x,p.z),0)+p.r);
      assert(!world.probe(p.x,p.y,p.z,p.r));
    }
    return [e.kind,Math.round(f.time*10)/10];
  }
  assert.fail('No available event during flight '+JSON.stringify(o)+' at '+[f.x,f.y,f.z,f.hits,traffic.warning?.kind]);
}
let total=0;
for(const map of [...MAPS].reverse()){
  const wild=map==='wild',weather=wild?makeWeather():null;
  const world=wild?createWild('low',{weather,sun:new T.Vector3(...SKY.wild.sun).normalize()},'dunes'):
    await mappedCity(map,'low',seed,read);
  try{
    for(const zone of wild?BIOMES:['dunes']){
      if(wild)world.spawn=wildSpawn(zone);
      const log={};
      for(const mode of MODES)for(let departure=0;departure<(!wild&&mode==='free'?world.departures.length:1);departure++){
        const o={map,zone,mode,departure,seed,mapped:!wild};
        log[mode+(departure||'')]=run(world,o);
        total++;
      }
      console.log(wild?zone:map,JSON.stringify(log));
    }
  }finally{world.dispose();weather?.dispose();}
}
assert.equal(total,53);
console.log('Real-world routes sampled:',total);
