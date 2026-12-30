import assert from 'node:assert/strict';
import {RIDERS} from '../js/config.js';
import {createCity} from '../js/cities/index.js';
import {Flight,neutral} from '../js/flight.js';
import {airMix,departures,depart} from '../js/soar.js';
const world=await createCity('taipei','medium',45291,true);
const f=new Flight('blade',world,world.spawn,()=>{});
const session={world,f,chase:{},options:{map:'taipei',soar:true}};
const simulate=(i,secs,read=neutral)=>{
  depart(session,i);
  const h=[];
  for(let n=0;n<Math.round(90*secs);n++){
    const input=read(n/90);
    f.update(1/90,input);
    if(n%9===0)world.update(f);
    const m=airMix(f);
    assert(Object.values(m).every(Number.isFinite));
    assert(m.pan>=-1&&m.pan<=1&&m.air<=1.1&&m.air>=0&&f.alt>=2.549);
    if(!(n%9))h.push({time:f.time,y:f.y,z:f.z,x:f.x,alt:f.alt,v:f.speed,hit:f.hits,ceiling:f.flow.ceiling,pass:f.flow.pass,...m});
  }
  return h;
};
function run(){
  assert.equal(world.crossings.length,2);
  const records=departures.map((_,i)=>simulate(i,12));
  for(const [i,h] of records.entries()){
    console.log(i,'first hit',h.find(e=>e.hit)?.time,'overhead peak',Math.max(...h.map(e=>e.ceiling)),
      'peak speed',Math.max(...h.map(e=>e.v)).toFixed(2),'m/s');
    if(process.env.SR_DEBUG)console.log(h.filter((_,n)=>n%10===0).map(s=>[s.z,s.y,s.v,s.pan,s.bass].map(n=>Math.round(n*10)/10)));
  }
  for(const h of records)assert(h.slice(0,62).every(k=>k.hit===0));
  const [glide,drop,river]=records;
  assert(drop[21].y<drop[0].y-63);
  assert(Math.max(...drop.map(e=>e.v))>departures[1].speed+9);
  assert(river.some(k=>k.z<330&&k.z>310&&k.alt<14&&k.ceiling>.7));
  assert(river[55].z<291);
  assert(river[40].bass>glide[40].bass*2);
  for(const turn of [-1,1]){
    const h=simulate(0,3,()=>({...neutral(),turn,pitch:.52,throttle:1}));
    assert(turn*h.at(-1).pan>.14);assert(h.at(-1).y>glide[29].y+45);
  }
  const cancelled=simulate(1,2,t=>({...neutral(),pitch:t<.28?1:0}));
  assert(cancelled.at(-1).y>drop[19].y+65);
  assert(!f.flow.descending);
  assert.throws(()=>depart(session,-1));
  console.log('All departures, dive, recovery, bridge clearance, stereo direction OK');
}
try{run();}finally{world.dispose();}

// Compare the same inputs in unobstructed air. A level glide has the same
// deceleration for all riders. Pull-up recovery is deliberately different.
const sky={heightAt:()=>0,probe:()=>null,radius:11760};
function fly(id,input,duration){
  const f=new Flight(id,sky,departures[2],()=>{});
  depart({f,chase:{},options:{map:'taipei',soar:true}},2);
  const stick={...neutral(),...input};
  for(let i=0;i<Math.round(duration*90);i++) f.update(1/90,stick);
  return f;
}
const level=fly('blade',{},2).speed;
const response=Object.fromEntries(RIDERS.map(id=>{
  const turn=fly(id,{turn:1},.6);
  const burst=fly(id,{burst:true},1);
  const climb=fly(id,{pitch:.64},.6);
  for(let i=0;i<45;i++) climb.update(1/90,neutral());
  assert.equal(fly(id,{},2).speed,level);
  return [id,{turn:turn.track-turn.spawn.yaw,boost:burst.speed,residual:climb.pitch}];
}));
const {blade,angel,pilot,psy,armor}=response;
assert.equal(Math.round(blade.boost),190);
assert(pilot.turn<blade.turn && blade.turn<angel.turn && angel.turn<psy.turn);
assert(angel.residual<blade.residual && pilot.residual>blade.residual);
assert(armor.boost>pilot.boost && pilot.boost>blade.boost && blade.boost>angel.boost);
assert.equal(new Set(RIDERS.map(id=>response[id].turn.toFixed(2))).size,5);
console.log('Five flight profiles',response);

for(const id of RIDERS){
  const velocity=effect=>{
    const flight=fly(id,{},0);
    if(effect)flight.collect(effect);
    for(let i=0;i<90;i++)flight.update(1/90,neutral());
    return flight.speed;
  };
  assert(velocity('turbo')>velocity()+15);
  assert(velocity('slow')<velocity()-10);
}
