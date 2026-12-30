// CPU-only regression for the over-shoulder camera. Real actor geometry,
// 90 Hz flight samples, 60 Hz presentation and the production camera.
// The pilot activates thrust, overdrive and a 1.4 s pivot together.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Quaternion,PerspectiveCamera,TextureLoader,Texture} from '../vendor/three/three.module.js';
import {createRider} from '../js/riders/index.js';
import {Chase} from '../js/chase.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
import {presentation} from '../js/presentation.js';
import {RIDERS} from '../js/config.js';
import {alternates} from '../js/abilities.js';

globalThis.fetch=async url=>new Response(readFileSync(url));
TextureLoader.prototype.loadAsync=async()=>new Texture();
const world={radius:25000,probe:()=>false,heightAt:()=>0};
const quality=process.argv[2]||'low';
const p=new Vector3(),eye=new Vector3(),last=new Vector3();
const prior=new Quaternion();
const dt=1/60;
function measure(camera,actor,stats) {
  for(const mesh of [actor.body,actor.root.children[0]]) {
    const n=mesh.geometry.attributes.position.count;
    for(let i=0;i<n;i++) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
      stats.near=Math.min(stats.near,p.distanceTo(camera.position));
      p.project(camera);
      // Euclidean distance alone does not describe a wide near plane.
      // Check the actual projection of every in-frame vertex too.
      if(p.z< -1&&Math.max(Math.abs(p.x),Math.abs(p.y))<=1)stats.clipped++;
      if(Math.abs(p.z)>1||Math.abs(p.x)>.05||Math.abs(p.y)>1)continue;
      stats.ceiling=Math.max(stats.ceiling,p.y);
      if(Math.abs(p.y)<.05)stats.occluded++;
    }
  }
  stats.scans++;
}
function exercise(actor,id,w,h,side,reduced,stats) {
  const marker=actor.root.getObjectByName('Eye center');
  const camera=new PerspectiveCamera(80,w/h,.154,26700);
  const f=new Flight(id,world,{x:0,y:740,z:3120,yaw:.17},()=>{});
  Object.assign(f,{time:3,speed:154,throttle:109,takeoff:1});
  f.flow=airflow(f);f.setUnlimited(true);
  const chase=new Chase(camera,f,world);
  const display=presentation(f);
  const turnTick=72,pivotTicks=Math.round(alternates.pilot.duration*90);
  let tick=0,heading;
  const place=(v,dt)=>{
    const {time,speed,turn,pitch,boost,hit,skillTime,takeoff}=v;
    actor.update({time,dt,speed,turn,pitch,boost,hit,skill:+(skillTime>0),takeoff,reduced});
    chase.update(v,actor.root,dt,reduced,0,'head',0);
    actor.root.updateMatrixWorld(true);
  };
  for(let i=0;i<=224;i++) {
    const step=i*90/60;
    while(tick<=Math.floor(step+1e-7)) {
      const input=neutral();
      input.burst=tick>=9&&tick<278;
      if(id!=='pilot') {
        if(tick>=49&&tick<157)input.turn=side*.98;
        if(tick>=157&&tick<231)input.turn=-side*.95;
      }
      if(tick>=32&&tick<102)input.pitch=.79;
      if(tick>=102&&tick<168)input.pitch=-.93;
      if(tick>=168&&tick<220)input.pitch=.87;
      if(tick===turnTick) {
        heading=f.yaw;
        assert(f.castSkill()&&f.castAlt(side));
      }
      display.beforeStep();f.update(1/90,input);tick++;
      if(id==='pilot'&&tick===turnTick+pivotTicks) {
        assert(Math.abs(f.yaw-heading-side*Math.PI)<1e-6);
        stats.pivots++;
      }
    }
    const v=display.sample(step-tick+1,dt);
    place(v,dt);
    marker.getWorldPosition(eye).project(camera);
    if(i) {
      const shift=.5*Math.hypot((eye.x-last.x)*w,(eye.y-last.y)*h);
      const spin=prior.angleTo(camera.quaternion)*180/Math.PI;
      stats.shift=Math.max(stats.shift,shift);
      stats.spin=Math.max(stats.spin,spin);
    }
    last.copy(eye);prior.copy(camera.quaternion);
    if(i%14===0)measure(camera,actor,stats);
  }
  assert.equal(f.hits,0);
  assert.equal(f.energy,100);
  // Frozen high-angle shots on both sides of a bank. A sign error in
  // camera-up previously put the near plane through wings and shoulder.
  for(const [pitch,turn] of [[.83,.21],[.83,.97],[-.93,-.96],[-.24,0]]) {
    Object.assign(f,{boost:1,speed:245,pitch,turn,roll:-turn*1.1,skillTime:turn>.9?1:0});
    f.time+=1;f.vertical=Math.sin(pitch)*f.speed;
    chase.heading=f.yaw-turn*.148;chase.pitch=.79*pitch;chase.bank=-.135*turn;chase.reset=true;
    place(f,0);
    measure(camera,actor,stats);
  }
  // Just after clearing a narrow alley, the rider can be a shoulder
  // width closer to the camera than the wall behind the turn.
  if(reduced||!(id==='angel'||id==='pilot'))return;
  for(const [angle,turn,pitch] of [[0,-.91,.66],[.48,1,.67],[-.98,-1,.67],[.98,1,0]]) {
    const wall=(x,y,z,r)=>x*Math.sin(angle)+z*Math.cos(angle)+r>1.65;
    chase.world={...world,probe:wall};
    Object.assign(f,{x:0,y:147,z:0,yaw:0,roll:-turn*1.1,pitch,turn,speed:354,skillTime:1});
    f.time=5+.63*turn+.08*pitch;f.vertical=Math.sin(pitch)*f.speed;
    chase.heading=-turn*.18;chase.pitch=pitch*.79;chase.bank=0;chase.reset=true;
    place(f,0);
    const {x,y,z}=camera.position;
    assert(!wall(x,y,z,.19),'over-shoulder lens entered the wall');
    measure(camera,actor,stats);
  }
}

for(const id of RIDERS) {
  const actor=createRider(id,quality,true);
  try {
    await actor.ready;
    assert.equal(actor.body.name,id+' • AR-122');
    const stats={near:Infinity,ceiling:-1,clipped:0,occluded:0,scans:0,pivots:0,shift:0,spin:0};
    for(const reduced of [false,true]) {
      exercise(actor,id,390,844,reduced?1:-1,reduced,stats);
      exercise(actor,id,844,390,reduced?-1:1,reduced,stats);
    }
    const summary=Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,+v.toFixed(3)]));
    console.log(id,JSON.stringify(summary));
    assert(stats.near>.154+.1,'less than 10 cm beyond the 154 mm near distance');
    assert.equal(stats.clipped,0,'a visible surface entered the near plane');
    assert.equal(stats.occluded,0,'the rider covered the reticle');
    assert(stats.shift<20&&stats.spin<8,'60 Hz camera discontinuity');
    assert.equal(stats.pivots,id==='pilot'?4:0);
  }finally{actor.dispose();}
}
