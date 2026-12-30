// Encounter coverage and actual-world approach checks. For timed completion
// on all five riders also run SR_MODE=mission SR_ALL=1 node tests/course.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {BIOMES,MAPS} from '../js/config.js';
import {Encounters} from '../js/encounters.js';
import {createCity} from '../js/cities/index.js';
import {mappedTaipei} from '../js/cities/geo-city.js';
import {makeWilderness} from '../js/wild/index.js';
import {Flight,neutral} from '../js/flight.js';
import {Goals} from '../js/goals.js';

const seed=45291;
const read=url=>{
  const b=gunzipSync(readFileSync(url));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
const flat={heightAt:()=>0,probe:()=>null,radius:26000,spawn:{x:0,y:540,z:0,yaw:0}};
const paths=new Set(),schedules=new Set(),emit=()=>{};
for(const map of MAPS)for(const zone of map==='wild'?BIOMES:['']){
  const name=zone||map;
  const options={map,zone,seed,id:'pilot'};
  const mission={...options,mode:'mission'},survival={...options,mode:'survive'};
  const f={...flat.spawn,time:2,speed:110,track:0,pitch:0};
  const e=new Encounters(mission,flat,emit);
  e.placeItem(f);
  assert.equal(e.cargo.length,3);
  assert.equal(e.cargo[0].x,0);
  assert.notEqual(e.cargo[0].key,'slow');
  paths.add(JSON.stringify(e.cargo.map(({x,y,z})=>[x,y,z])));
  const s=new Encounters(survival,flat,emit);
  const schedule=[];
  for(let i=0;i<4;i++){
    f.time=i*28+3;
    s.traffic.length=0;
    s.placeTraffic(f);
    const h=s.traffic[0];
    const eta=(h.until-f.time)/2;
    assert(Math.abs(h.x+h.vx*eta)<.0001);
    assert(Math.abs(h.z+h.vz*eta+f.speed*eta)<.0001);
    if(i===0)assert.equal(s.traffic.length,1);
    if(i===1)assert.equal(s.traffic.length,2);
    schedule.push([h.kind,h.heading]);
  }
  schedules.add(JSON.stringify(schedule));
  const world=map==='wild'?makeWilderness('low',zone,null):map==='taipei'?
    await mappedTaipei('low',seed,read):await createCity(map,'low',seed);
  for(const o of [mission,survival]){
    const pilot=new Flight('pilot',world,world.spawn,emit);
    const encounters=new Encounters(o,world,emit);
    const goals=new Goals(pilot,world,o,emit);
    const input=neutral(),dt=1/90;
    let maxCargo=0,maxTraffic=0;
    const seen=new Set();
    for(let i=0;i<90*40&&!goals.end;i++){
      const prev={x:pilot.x,y:pilot.y,z:pilot.z};
      pilot.update(dt,input);
      encounters.update(dt,pilot,prev);
      goals.update(pilot,prev);
      maxCargo=Math.max(maxCargo,encounters.cargo.length);
      maxTraffic=Math.max(maxTraffic,encounters.traffic.length);
      for(const p of encounters.cargo)if(!seen.has(p.id)){
        seen.add(p.id);
        assert(p.y>=Math.max(0,world.heightAt(p.x,p.z))+6.79);
        assert(!world.probe(p.x,p.y,p.z,5),name+' pickup inside collider');
      }
    }
    if(o===survival){
      assert(maxTraffic>0&&maxTraffic<=5,name+' traffic');
      assert.equal(!!goals.end,pilot.hits>=3);
    }else{
      assert(maxCargo>0&&maxCargo<=8,name+' cargo');
      assert(seen.size>=5,name+' not enough accessible pickups');
    }
    console.log(name,o.mode,{pickups:seen.size,maxCargo,maxTraffic,hits:pilot.hits});
  }
  world.dispose();
}
assert.equal(paths.size,11);
assert.equal(schedules.size,11);

// A distant bank would raise the direct approach into a low skybridge.
// Reject it instead of placing a collectible on the far side of the deck.
{
  const crossing={...flat,heightAt:(x,z)=>z< -157?60:0,
    probe:(x,y,z)=>Math.abs(z+90)<10&&y>30&&y<55?{top:55}:null};
  const e=new Encounters({mode:'mission',map:'taipei',seed},crossing,emit);
  assert(!e.approach({x:0,y:15,z:0},{x:0,y:15,z:-180}));
  assert(e.approach({x:0,y:90,z:0},{x:0,y:90,z:-180}));
}
