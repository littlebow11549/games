// Numerical regression for Flight coupled to pressure and the draw-rate wake.
// Run with node tests/skim.mjs. No canvas, network, audio or renderer required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../vendor/three/three.module.js';
import {RIDERS} from '../js/config.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
import {waterResponse} from '../js/waterskim.js';
import {sprayFlow} from '../js/spray-flow.js';
import {makeSpray} from '../js/spray.js';
import {geoField} from '../js/cities/geo-field.js';
import {colliders} from '../js/cities/colliders.js';
import {express} from '../js/cities/viaducts.js';
import {disposeTree} from '../js/math.js';

const water={heightAt:()=>-.45,probe:()=>null,radius:30000};
const land={...water,heightAt:()=>0}; // Same collision datum, no liquid.
const rates=[30,60,90],dt=1/90;

function rider(id,world=water,free=true,initial={}){
  const hits=[],f=new Flight(id,world,{x:0,z:0,y:3,yaw:0,...initial},
    (event,key)=>{if(event==='hit')hits.push([f.time,key]);});
  Object.assign(f,{time:3,takeoff:1,speed:130,throttle:130,...initial});
  if(free)f.flow=airflow(f);
  return {f,hits};
}
function run({f,hits},ticks,intent,onTick,onDraw){
  const wakes=rates.map(hz=>({hz,sim:sprayFlow(f.id,f.world),peak:0,events:[],frames:0}));
  let impulse=0,entry=f.skim.at;
  const contacts=[];
  for(let i=1;i<=ticks;i++){
    f.update(dt,typeof intent==='function'?intent(i):intent);
    impulse+=f.skim.resistance*dt;
    if(entry!==f.skim.at){
      entry=f.skim.at;
      contacts.push({tick:i,entry:f.skim.entry,out:f.vertical});
    }
    assert(f.alt>=2.55-1e-6&&Number.isFinite(f.speed)&&f.speed>=0);
    onTick?.(f,i);
    // The actual simulation clock is fixed. A 60 Hz display sees alternating
    // one- and two-tick steps, not an independent 60 Hz physics simulation.
    for(const w of wakes){
      if(Math.floor(i*w.hz/90)===w.frames)continue;
      w.frames++;
      const s=w.sim.state,serial=s.serial;
      w.sim.update(f);
      w.peak=Math.max(w.peak,s.impact);
      if(s.serial!==serial)w.events.push(f.time);
      if(!s.water)assert(s.impact===0&&s.strength===0);
      onDraw?.(f,w,i);
    }
  }
  return {f,hits,wakes,impulse,contacts};
}
const fmt=values=>values.map(value=>+value.toFixed(4));
const spread=values=>Math.max(...values)-Math.min(...values);
for(const id of RIDERS){
  // Direct force on identical surfaces, including a bank and an upward exit.
  const loss=[];
  for(const [surface,roll,y] of [[land,0,3],[water,0,3],[water,.83,3],[water,0,19]]){
    const {f}=rider(id,surface,true,{roll,y});
    waterResponse(f,0,y,0,f.ground(),dt);
    loss.push((130-f.speed)/dt);
  }
  assert(loss[0]===0&&loss[1]>0&&loss[2]>loss[1]&&loss[3]===0);
  for(const free of [true,false]){
    const dry=run(rider(id,land,free),90,neutral());
    const wet=run(rider(id,water,free),90,neutral());
    const slower=dry.f.speed-wet.f.speed,shorter=dry.f.distance-wet.f.distance;
    assert(dry.impulse===0&&wet.impulse>2&&slower>0);
    assert(dry.wakes.every(w=>!w.sim.state.active&&!w.events.length));
    assert(wet.wakes.every(w=>w.sim.state.active&&w.events.length===1));
    assert(slower>1&&shorter>.5,id+' sustained water drag lost on the next tick');
    console.log(id,free?'glide':'normal','drag integral, speed loss, distance loss',fmt([wet.impulse,slower,shorter]));
  }
  const shallow=run(rider(id,water,true,{y:3.3,pitch:-.1,speed:140,throttle:140,vertical:-14}),180,neutral());
  assert.equal(shallow.contacts.length,1);assert.equal(shallow.hits.length,0);
  const {entry,out}=shallow.contacts[0];
  assert(entry>8&&entry<14&&out>0&&out<entry&&out<=5.7);
  assert(shallow.wakes.every(w=>w.events.length===1));
  // Braking reaches a full stop in standard mode and 2 m/s in free glide.
  for(const free of [true,false]){
    const stop=run(rider(id,water,free),360,{...neutral(),brake:true});
    assert(stop.f.speed<2.1&&stop.f.skim.resistance===0);
    assert(stop.wakes.every(w=>!w.sim.state.active&&w.sim.state.strength===0&&w.events.length===1));
  }
  const climb=run(rider(id),180,i=>({...neutral(),pitch:i<28?0:.62}));
  assert(climb.f.alt>45&&!climb.f.skim.wet&&climb.f.skim.resistance===0);
  assert(climb.wakes.every(w=>w.events.length===1&&!w.sim.state.active));
  // Holding down should give one transient per actual pass, not a stream
  // of hits every time the steering integrator clamps the pilot's altitude.
  const dive=run(rider(id,water,true,{y:11,speed:140,throttle:140,pitch:-.4,vertical:-54}),
    360,{...neutral(),pitch:-1});
  assert(dive.hits.every(([t,k],j)=>k==='water'&&(!j||t-dive.hits[j-1][0]>=1.65-1e-6)));
  assert(dive.hits.length>0&&dive.hits.length<=3);
  const counts=dive.wakes.map(w=>w.events.length);
  assert(counts.every(n=>n>=dive.hits.length&&n<=dive.contacts.length));
  assert.equal(spread(counts),0,id+' repeated dive serial counts differ');
  const drop=run(rider(id,water,true,{y:16,speed:140,throttle:140,pitch:-.48,vertical:-68}),108,neutral());
  const peaks=drop.wakes.map(w=>w.peak);
  assert.equal(drop.hits.length,1);
  assert(drop.wakes.every(w=>w.events.length===1&&w.peak>.2));
  assert(spread(peaks)<.1,id+' draw-dependent impact peak '+fmt(peaks));
  console.log(id,'shallow entry / exit',fmt([entry,out]),'held dive contacts / hits / 30,60,90 Hz transients',
    dive.contacts.length,dive.hits.length,counts,'single impact peaks',fmt(peaks));
}
{
  const {f}=rider('blade'),sim=sprayFlow(f.id,water);
  sim.update(f);const initial=sim.state.serial;
  assert(f.castSkill());sim.update(f);
  assert.equal(sim.state.serial,initial,'speed-only redraw counted as a second entry');
}

// A standard launch from dry ground must not emit a splash until it clears
// the shoreline. Reset to high altitude on the very same Flight and wake.
for(const id of RIDERS){
  const coast={...water,heightAt:(x,z)=>z>0?0:-.45};
  const actor=rider(id,coast,false,{time:0,speed:0,throttle:86,takeoff:0,z:110});
  let crossing;
  const launch=run(actor,360,neutral(),(f,i)=>{
    if(f.z<=0&&!crossing)crossing=i;
    assert.equal(f.y,3);
    if(!crossing)assert(!f.skim.wet&&!f.skim.resistance);
  },(f,w)=>{
    if(!crossing)assert(!w.sim.state.active&&!w.events.length);
  });
  assert(crossing>90&&crossing<340&&launch.wakes.every(w=>w.events.length===1));
  const {f}=launch;
  f.reset({x:0,y:90,z:-50,yaw:0});
  for(const {sim} of launch.wakes){
    sim.update(f);
    assert(!sim.state.active&&!sim.state.impact&&!f.skim.entry&&!f.skim.loss);
  }
  f.update(dt,neutral());
  assert.equal(f.y,90);assert.equal(f.vertical,0);
}

// A held sprint traverses multiple sub-steps per physics tick. Count only
// real re-entries with clear separation, not every sub-step on the floor.
let minFrames=Infinity,maxFrames=0;
for(const id of RIDERS)for(const free of [true,false]){
  const initial={y:14,pitch:-.18,vertical:-68,speed:365,throttle:150};
  let y=initial.y,at=-1,elapsed=0;
  const clear=[];
  const sprint=run(rider(id,water,free,initial),360,{...neutral(),pitch:-.9,burst:true},f=>{
    assert(f.y-y<=Math.max(0,f.vertical)*dt+1e-6,'uncommanded height reset over flat water');
    y=f.y;
    if(f.skim.at!==at){
      at=f.skim.at;
      clear.push(f.y);
    }
    if(clear.length)clear[clear.length-1]=Math.max(clear.at(-1),f.y);
    if(f.y===2.55)elapsed++;
    else if(elapsed){
      minFrames=Math.min(minFrames,elapsed);maxFrames=Math.max(maxFrames,elapsed);elapsed=0;
    }
  });
  assert.equal(elapsed,0,'stuck on the collision plane at the end of a sprint');
  const counts=sprint.wakes.map(w=>w.events.length);
  assert(clear.length>=2&&clear.slice(0,-1).every(h=>h>6));
  assert.equal(sprint.hits.length,2,id+' invulnerability interval');
  assert(sprint.hits.every(([t,k],i)=>k==='water'&&(!i||t-sprint.hits[i-1][0]>=1.65-1e-6)));
  assert(counts.every(n=>n===clear.length),id+' sprint re-entry mismatch '+counts);
  console.log(id,free?'glide':'normal','sprint contacts, damage, crest m',clear.length,sprint.hits.length,fmt(clear));
}
// A hard strike reaches the collision floor but starts rising on the next
// tick even while pitch is recovering. Allow one tick of scheduling slack.
assert(minFrames>=1&&minFrames<=maxFrames&&maxFrames<=2,'hover after water impact');
console.log('Hard-entry time on the 2.55 m floor, ms',fmt([minFrames*dt*1000,maxFrames*dt*1000]));

// Isolate the exact city bridge deck, piers, floodplain and wet mask from
// scenery. Traverse the central opening towards the east bank at 4.2 m.
const field=await geoField(url=>{
  const b=gunzipSync(readFileSync(url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
},undefined,'taipei');
const root=new T.Group(),collision=colliders();
express({id:'taipei',root,field,collision,study:true,mapped:true,lights:[],routes:[],
  mat:{shader:()=>new T.MeshBasicMaterial()}},'Zhongxiao · river span',-2493,23,-910,976,-.548,36,'girder');
const world={heightAt:field.heightAt,waterAt:(x,z)=>field.heightAt(x,z)<0?0:null,
  probe:collision.probe,radius:field.extent};
assert(world.probe(-2493,23,-910,1.6)&&!world.probe(-2493,4.2,-910,1.6));
const yaw=1.178;
let droplets=0,tail=0;
for(const id of RIDERS){
  const actor=rider(id,world,true,{x:-2493-70*Math.sin(yaw),z:-910+70*Math.cos(yaw),
    yaw,y:4.2,speed:140,throttle:140});
  const spray=new T.Group(),fx=makeSpray(spray,id,'low',world,null),mist=spray.getObjectByName('airborne-spray');
  let under=0,bank=0,lastWet=false;
  const pass=run(actor,630,{...neutral(),throttle:.04},(f,i)=>{
    const wet=world.waterAt(f.x,f.z)!=null;
    if(!wet&&lastWet){assert.equal(bank,0);bank=i;}
    lastWet=wet;
    assert.equal(f.skim.wet,wet);
    if(!wet)assert.equal(f.skim.resistance,0);
    if(wet&&world.probe(f.x,23,f.z,.1)){under++;assert(f.skim.resistance>1);}
  },(f,w)=>{
    // Trailing mist may outlive the crossing. Every remaining bead must be
    // above a wet point, and the tail must disappear after its lifetime.
    if(w.hz!==30||f.distance<680)return;
    fx.update(f,false);
    if(mist.visible){
      const p=mist.geometry.attributes.position,n=mist.geometry.drawRange.count;
      for(let i=0;i<n;i++){
        assert.equal(world.waterAt(p.getX(i),p.getZ(i)),0);
        assert(p.getY(i)>0);
      }
      droplets+=n;if(bank)tail+=n;
    }
  });
  assert(under>10&&bank>0&&bank<560&&pass.hits.length===0&&!mist.visible);
  assert(pass.wakes.every(w=>w.events.length===1&&!w.sim.state.active));
  disposeTree(spray);
}
disposeTree(root);
assert(droplets>0&&tail>0);
console.log('Zhongxiao Bridge to bank, wet particles / trailing over river',droplets,tail);
