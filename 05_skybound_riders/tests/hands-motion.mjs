// node tests/hands-motion.mjs
// 90 Hz flight, fixed FOV. At each presentation rate measure visible
// wrists and points 12 mm past each distal joint, in viewport pixels.
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../vendor/three/three.module.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
import {presentation} from '../js/presentation.js';
import {makeViewArms} from '../js/riders/view-arms.js';
import {RIDERS} from '../js/config.js';

const world={radius:25000,probe:()=>false,heightAt:()=>0};
function replay(id,hz) {
  const f=new Flight(id,world,{x:0,y:540,z:3120,yaw:.23},()=>{});
  Object.assign(f,{speed:103,throttle:103,takeoff:1});
  f.flow=airflow(f);
  const draw=presentation(f);
  const frames=[];
  let k=0;
  for(let i=0;i<=hz*10.5;i++) {
    const tick=i*90/hz;
    while(k<=Math.floor(tick+1e-7)) {
      const input=neutral();
      if(k>=36&&k<100)input.pitch=1;
      if(k>=135&&k<180)input.pitch=-.92;
      if(k>=180&&k<239)input.pitch=1;
      if(k>=288&&k<365)input.turn=.95;
      if(k>=365&&k<455)input.turn=-1;
      if(k>=455&&k<535)input.turn=.85;
      if(k>=540&&k<567)input.pitch=-1;
      if(k>=567&&k<657){input.pitch=1;input.turn=-.73;}
      if(k>=702&&k<756){input.turn=.96;input.pitch=-.52;}
      if(k>=756&&k<804)input.pitch=.7;
      if(k===610)assert(f.castSkill());
      draw.beforeStep();
      f.update(1/90,input);
      k++;
    }
    const p=draw.sample(tick-k+1,1/hz);
    const {time,skillCooldown,flow:{bankArm,liftArm,pressure}}=p;
    frames.push({time,skillCooldown,flow:{bankArm,liftArm,pressure}});
  }
  return frames;
}

function continuity(rig,frames,w,h,fov) {
  const camera=new PerspectiveCamera(fov,w/h,.21,26700);
  const markers=rig.limbs.flatMap(({hand,digits})=>[
    {bone:hand,offset:new Vector3()},
    ...digits.map(({c,rest})=>({bone:c,offset:new Vector3(0,-.012,0).applyQuaternion(rest)}))
  ]);
  const v=new Vector3();
  let maxStep=0,maxDelta=0,seen=0;
  for(const f of frames) {
    rig.update({camera,f,reduced:false});
    rig.root.updateMatrixWorld(true);
    let count=0;
    for(const m of markers) {
      v.copy(m.offset).applyMatrix4(m.bone.matrixWorld).project(camera);
      if(!rig.root.visible||Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1) {
        m.run=0;
        continue;
      }
      assert(v.y<.05&&Math.abs(v.x)>.05);
      const x=w*(1+v.x)*.5,y=h*(1-v.y)*.5;
      if(m.run>0){
        const dx=x-m.x,dy=y-m.y;
        maxStep=Math.max(maxStep,Math.hypot(dx,dy));
        if(m.run>=2)maxDelta=Math.max(maxDelta,Math.hypot(dx-m.dx,dy-m.dy));
        m.dx=dx;
        m.dy=dy;
      }
      m.x=x;
      m.y=y;
      m.run=(m.run||0)+1;
      count++;
    }
    if(count)seen++;
  }
  assert(seen>frames.length*.33,'hands missing in the manoeuvre');
  return [maxStep,maxDelta];
}

const rates=[30,60,90,120];
const worst=new Map();
for(const id of RIDERS) {
  const rig=makeViewArms('low',id);
  try {
    for(const hz of rates) {
      const frames=replay(id,hz);
      for(const [w,h,fov] of [[390,844,93],[844,390,71]]) {
        const [step,delta]=continuity(rig,frames,w,h,fov);
        const tag=w+'x'+h+' '+hz+'Hz',prev=worst.get(tag)||[0,0];
        assert(step*hz/60<(w<h?49:24),id+' '+tag+' frame displacement '+step);
        assert(delta*(hz/60)**2<(w<h?21:11),id+' '+tag+' second difference '+delta);
        worst.set(tag,[Math.max(prev[0],step),Math.max(prev[1],delta)]);
      }
    }
  }finally{rig.dispose();}
}
for(const [tag,[step,delta]] of worst)console.log(tag,step.toFixed(2),'px/frame',delta.toFixed(2),'px/frame²');
