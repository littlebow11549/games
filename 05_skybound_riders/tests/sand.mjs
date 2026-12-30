// Run with node tests/sand.mjs. Use the actual flight integrator, sand
// collision map and terrain detail grids. This is independent of WebGL FPS.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {Flight,neutral} from '../js/flight.js';
import {SKY} from '../js/config.js';
import {makeWeather} from '../js/sky.js';
import {makeWilderness} from '../js/wild/index.js';
import {buildSurface} from '../js/wild/tiles.js';
import {makeWake} from '../js/wake.js';
import {disposeTree} from '../js/math.js';

const weather=makeWeather(),sun=new T.Vector3(...SKY.wild.sun).normalize();
const rider={root:new T.Group()};
for(const quality of ['low','medium','high']){
  const world=makeWilderness(quality,'dunes',weather);
  const terrain=buildSurface(quality,weather,sun);
  world.root.add(terrain.root);
  const root=new T.Group(),step=makeWake(root,'pilot',quality,world,weather);
  const dust=root.getObjectByName('slipstream');
  assert(dust.isMesh&&dust.material.forceSinglePass);
  assert.equal(root.children.length,1);
  const {position,plume}=dust.geometry.attributes,triangles=dust.geometry.index.count/3;
  assert(triangles<=(quality==='low'?220:360),'dust budget');
  const start={x:-1053,y:world.heightAt(-1053,-8600)+2.62,z:-8600,yaw:-.055};
  const f=new Flight('pilot',world,start,()=>{});
  Object.assign(f,{pitch:-.02,time:5,takeoff:1,speed:107,throttle:107});
  const input=neutral();
  let skimming=0,clear=0,peak=0;
  // The opening four seconds pass the crest and arch on a thin cushion
  // of air. Once past the lip the ground drops away from the rider.
  for(let i=0;i<=450;i++){
    const t=i/90;
    if(i%15===0){
      terrain.update(f.x,f.z,f);
      step(f,f.time,false,rider,'third');
      assert.equal(f.hits,0,'unexpected rock or ground contact');
      assert.equal(f.skim.pressure,0,'spray while over dry land');
      if(f.alt<=3.65){assert(dust.visible);skimming++;}
      if(f.alt>=17){assert(!dust.visible);clear++;}
      if(dust.visible){
        assert(position.array.every(Number.isFinite));
        assert(plume.array.every(Number.isFinite));
        for(let k=0;k<position.count;k++){
          const x=position.getX(k),y=position.getY(k),z=position.getZ(k);
          assert(Math.hypot(f.x-x,f.z-z)<30,'detached trail');
          if(plume.getY(k)===0&&Math.abs(plume.getZ(k))<2.5){
            const gap=y-terrain.floor(x,z);
            assert(gap>.039&&gap<.06,'floating or buried root');
          }
          peak=Math.max(peak,plume.getW(k));
        }
      }
    }
    input.pitch=t>1.27&&t<2.48?-.119:0;
    f.update(1/90,input);
  }
  assert(skimming>=23&&clear>=1&&peak>.58);
  const pose={...start,turn:0,boost:0,track:start.yaw,alt:2.62,speed:107};
  terrain.update(pose.x,pose.z,pose);
  step(pose,5,false,rider,'third');
  const original=position.array.slice();
  step(pose,5,false,rider,'third');
  assert.deepEqual(position.array,original,'paused drift');
  // A seek to a different dune and a seek back cannot drag a band across the map.
  const remote={...pose,x:-1430,z:-9901};
  terrain.update(remote.x,remote.z,remote);
  step(remote,5.04,false,rider,'third');
  assert(Math.abs(position.getX(0)-remote.x)<5);
  terrain.update(pose.x,pose.z,pose);
  step(pose,5,false,rider,'third');
  assert.deepEqual(position.array,original,'history persisted across a seek');
  // Applying a bank redistributes pressure between the two wings. The
  // old ground track must not snap around the latest yaw on the next tick.
  step({...pose,turn:1},5.01,false,rider,'third');
  const strand=quality==='low'?30:48;
  assert(plume.getW(strand+10)>plume.getW(10));
  const turn={...pose,x:pose.x+1.9,z:pose.z-1,track:1.08};
  step(turn,5.03,false,rider,'third');
  const history=position.getX(strand-4);
  step(turn,5.03,true,rider,'third');
  step(turn,5.03,false,rider,'third');
  assert(Math.abs(history-position.getX(strand-4))>5,'turn did not retain the ground track');
  for(const [edit,reduced,view] of [
    [{speed:25}], [{alt:19}], [{z:12000}], [{x:0,z:-3780}],
    [{},true], [{},false,'head'], [{},false,'first']
  ]){
    if(edit.z===-3780)assert(world.heightAt(edit.x,edit.z)<0,'test site must be wet');
    step({...pose,...edit},5.2,!!reduced,rider,view||'third');
    assert(!dust.visible,'dust outside the skimming envelope');
  }
  console.log(quality,triangles,'triangles, one batch,',skimming,'near-ground samples,',clear,'high');
  disposeTree(root);terrain.dispose();world.dispose();
}
const city=new T.Group();
makeWake(city,'pilot','low',{radius:11760},weather);
assert.equal(city.children.length,0,'city allocated a desert effect');
weather.dispose();
