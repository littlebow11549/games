// Verify the temporal sampler on the production 90 Hz integrator. No GPU,
// DOM, network or wall clock. Run with node tests/presentation.mjs.
import {readFileSync} from 'node:fs';
import {createRider} from '../js/riders/index.js';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
import {presentation} from '../js/presentation.js';
import {Chase} from '../js/chase.js';
import {sprayFlow} from '../js/spray-flow.js';
import {RIDERS} from '../js/config.js';

const tick=1/90,rates=[30,60,90,120],epsilon=1e-7;
const land={heightAt:()=>0,probe:()=>null,radius:30000};
const water={...land,heightAt:()=>-.45};
const emit=()=>{};
const close=(a,b)=>assert(Math.abs(a-b)<epsilon,a+' vs '+b);
const jitter=i=>.0012*Math.sin(1.731*i)+.0008*Math.sin(.537*i);
function flight(id='blade',world=land){
  const f=new Flight(id,world,{x:0,y:75,z:0,yaw:0},emit);
  Object.assign(f,{time:3,takeoff:1,speed:180,throttle:180});
  f.breeze=airflow(f);
  return f;
}
function cameraRig(f,rider){
  const body=rider?.root||new T.Group();
  const camera=new T.PerspectiveCamera(70,9/16,.22,25000);
  const chase=new Chase(camera,f,f.world);
  return {body,camera,draw(p,dt,mode='third'){
    if(rider){
      rider.update({time:p.time,dt,speed:p.speed,turn:p.turn,pitch:p.pitch,boost:p.boost,hit:p.hit,
        skill:+(p.skillTime>0),takeoff:p.takeoff,idle:false,reduced:false});
    }
    chase.update(p,body,dt,false,0,mode);
    if(rider)body.updateMatrixWorld(true);
    close(body.position.x,p.x);close(body.position.z,p.z);
    assert(camera.position.toArray().every(Number.isFinite));
    return camera.position.z;
  }};
}
function steady(hz,noisy){
  const f=flight(),view=presentation(f),rig=cameraRig(f);
  let buffer=0,elapsed=0,last=0,raw=0,oldError=0,error=0;
  let min=Infinity,max=0,cam=rig.draw(f,0);
  const n=hz*8;
  for(let i=0;i<n;i++){
    const dt=1/hz+(noisy?jitter(i):0);
    buffer+=dt;elapsed+=dt;
    while(buffer+1e-9>=tick){
      view.beforeStep();
      // Integrate level travel at constant velocity without throttle decay.
      f.time+=tick;f.move(tick);buffer-=tick;
    }
    const p=view.sample(buffer/tick,dt);
    const displacement=last-p.z,before=raw-f.z,target=dt*180;
    close(p.time,3+Math.max(0,elapsed-tick));
    close(p.z,-180*Math.max(0,elapsed-tick));
    const next=rig.draw(p,dt);
    close(cam-next,displacement);
    if(i>=2){
      oldError+=(before-target)**2;
      error+=(displacement-target)**2;
      min=Math.min(min,displacement);max=Math.max(max,displacement);
    }
    cam=next;last=p.z;raw=f.z;
    if(i%11===0){
      // A projection resize must not advance to the raw body and back.
      rig.camera.aspect=rig.camera.aspect<1?16/9:9/16;
      const redraw=view.sample(undefined,0);
      close(redraw.z,last);close(redraw.time,p.time);
      cam=rig.draw(redraw,0);
      rig.camera.aspect=9/16;
    }
  }
  const rms=v=>+Math.sqrt(v/(n-2)).toFixed(8);
  assert(rms(error)<epsilon);
  console.log(hz+' Hz'+(noisy?' jitter':' steady'),'m/frame',min.toFixed(4),max.toFixed(4),'RMS before/after',rms(oldError),rms(error));
}
for(const hz of rates){steady(hz,false);steady(hz,true);}

function realFlight(id,hz,rider){
  const make=()=>{
    const a=flight(id,water);
    Object.assign(a,{y:18,alt:18,pitch:-.46,vertical:-75});
    delete a.breeze;
    a.flow=airflow(a);
    return a;
  };
  const f=make(),baseline=make(),view=presentation(f),rig=cameraRig(f,rider);
  const wake=sprayFlow(id,water);
  let buffer=0,ticks=0,elapsed=0,last=f.time,impact=0,skill=false,left=false,right=false;
  for(let i=0;i<5*hz;i++){
    const dt=i===hz*3?.135:1/hz+jitter(i);
    elapsed+=dt;buffer+=dt;
    while(buffer+1e-9>=tick){
      if(ticks===95){assert(f.castSkill());assert(baseline.castSkill());}
      const intent={...neutral(),pitch:ticks<24?-.38:ticks<133?.63:0,
        turn:ticks<94?0:ticks<198?1:-1,burst:ticks>=170};
      view.beforeStep();
      f.update(tick,intent);baseline.update(tick,intent);
      buffer-=tick;ticks++;
    }
    const p=view.sample(buffer/tick,dt);
    assert(p.time>=last&&p.time<=f.time+epsilon);
    close(p.time,3+Math.max(0,elapsed-tick));
    assert(p.y>=2.55-epsilon&&p.alt>=2.55-epsilon);
    assert(p.skim.at<=p.time+epsilon);
    close(p.y,p.alt);last=p.time;
    assert(Number.isFinite(p.flow.bankArm+p.flow.liftArm+p.flow.pressure));
    const mode=i<hz?'third':i<2*hz?'first':'head';
    rig.draw(p,dt,mode);
    wake.update(p,rider);
    close(wake.state.time,p.time);
    close(wake.state.z,rig.body.position.z);
    impact=Math.max(impact,wake.state.impact);
    skill||=p.skillTime>0;left||=p.turn<-.8;right||=p.turn>.8;
    // Pausing and resizing cannot create another collision, splash or step.
    const {serial,strength}=wake.state;
    const repeat=view.sample(undefined,0);
    const camera=rig.camera.position.clone(),socket=rider.sockets[0].matrixWorld.clone();
    close(repeat.time,last);
    rig.draw(repeat,0,mode);wake.update(repeat,rider);
    close(camera.distanceTo(rig.camera.position),0);
    assert(socket.equals(rider.sockets[0].matrixWorld));
    assert.equal(wake.state.serial,serial);close(wake.state.strength,strength);
  }
  assert.deepEqual(f,baseline);
  assert.equal(f.hits,1);assert.equal(wake.state.serial,1);
  assert(skill&&left&&right&&impact>.45);
  return impact;
}
// Production AR-122 skeletons and sockets, without decoding the textures.
globalThis.fetch=async url=>new Response(readFileSync(url));
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture();
for(const id of RIDERS){
  const rider=createRider(id,'low',true);
  try{
    await rider.ready;
    assert.equal(rider.body.name,id+' • AR-122');
    const peaks=rates.map(hz=>realFlight(id,hz,rider));
    console.log(id,'impact peaks',peaks.map(v=>+v.toFixed(4)),'simulation unchanged');
    assert(Math.max(...peaks)-Math.min(...peaks)<.1);
  }finally{rider.dispose();}
}

// A cast between two fixed ticks cannot change a paused camera or wind
// back the cooldown clock on a 120 Hz display.
{
  const f=flight(),view=presentation(f);
  view.beforeStep();f.update(tick,neutral());
  const visible=view.sample(.15,tick).z;
  assert(f.castSkill());
  close(view.sample(undefined,0).z,visible);
  assert.equal(view.sample(.9,tick).skillTime,0);
  view.beforeStep();f.update(tick,neutral());
  assert(view.sample(.2,tick).skillTime>2.48);
}

// Clock cuts, wraparound, a sub-tick crest, and a blocked interpolation.
{
  const f=flight(),view=presentation(f);
  const step=()=>{view.beforeStep();f.time+=tick;f.move(tick);};
  f.yaw=f.track=Math.PI-.02;
  view.beforeStep();
  f.time+=tick;f.yaw=f.track=-Math.PI+.02;
  const p=view.sample(.5,tick);close(p.yaw,Math.PI);close(p.track,Math.PI);
  // Fixed capture requests are authoritative, even on a fractional frame.
  for(let i=0;i<90;i++){
    step();step();step();
    assert.equal(view.sample(undefined,1/30),f);
    close(f.time,3+tick+(i+1)/30);
  }
  step();view.sample(.3,tick);
  f.x+=123;f.yaw=2;f.speed=70;
  assert.equal(view.sample(undefined,0),f);
  assert.equal(view.sample(.8,tick),f);
  step();view.sample(.3,tick);
  f.reset({x:713,y:72,z:-7,yaw:.14});
  assert.equal(view.sample(.7,tick),f);
}
{
  const ground={...land,heightAt:(_x,z)=>z<-.7&&z> -1.3?1:0};
  const f=flight('pilot',ground),view=presentation(f);
  f.y=3;f.alt=3;
  view.beforeStep();f.time+=tick;f.move(tick);
  const p=view.sample(.5,tick);
  assert(p.alt>=2.55-epsilon&&p.y>=ground.heightAt(p.x,p.z)+2.55);
  ground.probe=(_x,_y,z)=>z< -2.5&&z> -3.5?{kind:'building',top:12}:null;
  view.beforeStep();f.time+=tick;f.move(tick);
  assert.equal(view.sample(.5,tick),f);
  assert.equal(view.sample(.6,tick),f);
  view.beforeStep();f.time+=tick;f.x=130;
  assert.equal(view.sample(.5,tick),f);
}
console.log('Capture, resize, seek, reset, angles, crest and wall clearance passed');
