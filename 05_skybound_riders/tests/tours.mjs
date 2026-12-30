// Verify the planner, 3D spawns, course gates and in-flight guidance in local metres.
import assert from 'node:assert/strict';
import {Flight,neutral} from '../js/flight.js';
import {Goals} from '../js/goals.js';
import {atlas,startFor,discovery,zones,localKey,tourFor,gatesFor,launchNames,portals,distance} from '../js/atlas/catalog.js';
import {wildSpawn,heightAt} from '../js/wild/land.js';
import {translate,langs} from '../js/i18n.js';
import {MODES,MAPS,RIDERS} from '../js/config.js';
import {region} from '../js/feats.js';
import {depart} from '../js/soar.js';

const labels=new Set(Object.values(launchNames).flat());
const flat={roads:true,probe:()=>null,heightAt:()=>0,waterAt:()=>null};
let launchCount=0,rings=0,arrivals=0,closePairs=0;
const keys=points=>points.map(p=>p.key);
const coordinates=p=>[p.x,p.y,p.z,p.yaw];
for(const map of MAPS){
  const city=atlas[map],wild=map==='wild',points=discovery[map];
  const world={...flat,radius:city.base.span/2,places:points,departures:city.starts};
  assert.equal(new Set(keys(points)).size,points.length,map+' duplicate names');
  for(const p of points){
    labels.add(p.key);
    assert(Math.hypot(p.x,p.z)<world.radius,map+' outside flight area: '+p.key);
    if(wild)assert(p.y>Math.max(0,heightAt(p.x,p.z))+2.5,'buried: '+p.key);
  }
  for(const zone of wild?zones:['dunes']){
    const spawn=wild?wildSpawn(zone):city.courseStart||city.starts[0];
    if(wild)assert.deepEqual(coordinates(portals.find(p=>p.key===zone)),coordinates(spawn));
    const options={map,zone,mode:'free',mapped:!wild};
    const area=localKey(options);
    labels.add(area);labels.add(area+'Run');
    for(let departure=0;departure<(wild?1:city.starts.length);departure++){
      const o={...options,departure};
      const f=new Flight('blade',world,spawn,()=>{});
      if(!wild)depart({f,world,chase:{},options:o},departure);
      assert.deepEqual(coordinates(f),coordinates(startFor(o)),area+' launch '+departure);
      labels.add(region(o)+'Feat');
      const stops=tourFor(o),visited=[];
      assert(stops.length>1&&stops.every(Boolean),area+' incomplete tour');
      const goals=new Goals(f,world,o,(event,key)=>{if(event==='arrival')visited.push(key)});
      goals.follow(stops,area);
      assert.deepEqual(keys([goals.target,...goals.queue]),keys(stops));
      let previous={...f};
      const tick=next=>{
        Object.assign(f,next,{speed:140,time:f.time+1/90,takeoff:1,alt:120});
        goals.update(f,previous);previous={x:f.x,y:f.y,z:f.z};
      };
      for(const [i,p] of stops.entries()){
        const next=stops[i+1],target=goals.target;
        assert.equal(target.key,p.key);
        assert.equal(distance(target,p),0);
        if(next){
          const gap=distance(p,next);
          assert(target.r+goals.queue[0].r<gap,p.key+' intersects '+next.key);
          if(gap<115)closePairs++;
        }
        tick(p);
        assert.equal(visited.length,i+1);
        // Keep moving at up to 540 m/s for one more physics tick. A close
        // neighbour (Walk of Fame → cinema) must still require a new approach.
        if(next){
          const k=6/distance(p,next);
          tick({x:p.x+k*(next.x-p.x),y:p.y+k*(next.y-p.y),z:p.z+k*(next.z-p.z)});
          assert.equal(goals.target?.key,next.key,p.key+' skipped '+next.key);
          assert.equal(visited.length,i+1);
        }
      }
      assert.deepEqual(visited,keys(stops));
      assert.equal(goals.target,null);assert.equal(goals.tour,'');assert.equal(goals.queue.length,0);
      goals.follow(stops,area);
      goals.navigate(points.at(-1).key,points);
      assert.equal(goals.target.key,points.at(-1).key);assert.equal(goals.tour,'');
      assert.equal(goals.queue.length,0);
      goals.navigate('',points);
      assert.equal(goals.target,null);
      launchCount++;arrivals+=visited.length;

      // A non-free mode must ignore any retained city launch selection.
      for(const mode of MODES.filter(m=>m!=='free')){
        const other={...o,mode};
        assert.deepEqual(coordinates(startFor(other)),coordinates(spawn));
        const challenge=new Goals(new Flight('blade',world,spawn,()=>{}),world,other,()=>{});
        if(mode==='race'){
          const gates=gatesFor(other);
          assert.equal(gates.length,8);
          assert.deepEqual(challenge.gates.map(p=>[p.x,p.z]),gates.map(p=>[p.x,p.z]));
          if(!departure)rings+=gates.length;
        }else assert.equal(challenge.target,null);
      }
    }
  }
}
for(const term of labels)for(const lang of langs){
  const name=translate(lang,term);
  assert(name&&name!==term,'missing '+lang+' '+term);
}
assert.equal(launchCount,20);assert.equal(rings,88);assert(closePairs>0);
console.log({launchCount,rings,arrivals,closePairs,labels:labels.size,languages:langs});

// Worst-case sprint into the automatic turn, with and without opposing input.
for(const id of RIDERS){
  let least=Infinity;
  for(const turn of [0,1,-1])for(const yaw of [0,.38,1.08]){
    const radius=atlas.taipei.base.span/2;
    const p={x:0,y:380,z:-radius+2500,yaw,speed:430,pitch:0};
    const world={...flat,radius,departures:[p]};
    const f=new Flight(id,world,p,()=>{});
    depart({f,chase:{},world,options:{mapped:true}},0);
    const input={...neutral(),burst:true,throttle:1};
    for(let i=0;i<90*19;i++){
      if(i>220)input.turn=turn;
      f.update(1/90,input);
      least=Math.min(least,radius-Math.hypot(f.x,f.z));
    }
  }
  assert(least>0,id+' escaped the chart');
  console.log(id,'closest boundary margin',Math.round(least),'m');
}
