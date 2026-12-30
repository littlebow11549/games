// node tests/hands-sprint.mjs [low|medium|high]
// Real 90 Hz Flight, presentation, AR-122 data and both rigs. No GL driver,
// remote resource or image decoding needed for the geometry measurements.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Quaternion,PerspectiveCamera,TextureLoader,Texture} from '../vendor/three/three.module.js';
import {createRider} from '../js/riders/index.js';
import {makeViewArms} from '../js/riders/view-arms.js';
import {grips} from '../js/riders/turbines.js';
import {Flight,neutral} from '../js/flight.js';
import {airflow} from '../js/soar.js';
import {presentation} from '../js/presentation.js';
import {RIDERS} from '../js/config.js';
import {abilities} from '../js/abilities.js';

globalThis.fetch=async url=>new Response(readFileSync(url));
TextureLoader.prototype.loadAsync=async()=>new Texture();
const quality=process.argv[2]||'low';
const world={radius:25000,probe:()=>false,heightAt:()=>0};
const vec=new Vector3(),rotation=new Quaternion();
const sensor={blade:'L.Hand',angel:'Head',pilot:'Head',psy:'R.Hand',armor:'Head'};

function launch(id) {
  const f=new Flight(id,world,{x:0,y:740,z:3120,yaw:.23},()=>{});
  Object.assign(f,{time:4.75,speed:103,throttle:103,takeoff:1});
  f.flow=airflow(f);
  return f;
}
function track(f,hz,seconds,held) {
  const drawing=presentation(f),frames=[];
  let tick=0;
  for(let i=0;i<=hz*seconds;i++) {
    const step=i*90/hz;
    while(tick<=Math.floor(step+1e-7)) {
      const input=neutral();
      input.burst=tick>=45&&(held||tick<225);
      if(held) {
        if(tick>=149&&tick<225)input.turn=-.94;
        if(tick>=225&&tick<312)input.turn=.98;
        if(tick>=173&&tick<221)input.pitch=.89;
        if(tick>=224&&tick<295)input.pitch=-.88;
        if(tick===194)assert(f.castSkill());
      }
      drawing.beforeStep();
      f.update(1/90,input);
      tick++;
    }
    const p=drawing.sample(step-tick+1,1/hz);
    const {time,speed,turn,pitch,boost,hit,skillTime,takeoff}=p;
    const {bankArm,liftArm,pressure}=p.flow;
    frames.push({time,speed,turn,pitch,boost,hit,skill:+(skillTime>0),takeoff,dt:1/hz,reduced:false,
      skillCooldown:p.skillCooldown,flow:{bankArm,liftArm,pressure}});
    if(held&&i>hz*1.55)assert(p.boost>.991&&p.burn);
  }
  assert.equal(f.hits,0);
  return frames;
}

function instrument(actor,id) {
  const node=name=>{
    const b=actor.root.getObjectByName(name);
    assert(b,'missing '+name);return b;
  };
  const pivot=node(id==='pilot'?'Windrider':id==='blade'?'Balance':'Spine');
  const marker=node(sensor[id]);
  const locks=[];
  for(const [k,s] of [-1,1].entries()) {
    const p=s<0?'L.':'R.';
    const lock=(key,x,y,z)=>locks.push({bone:node(p+key),position:new Vector3(x,y,z)});
    if(id==='blade')lock('Foot',s*.069,s<0?-.9125:-.9085,s*.231);
    if(id==='pilot') {
      const {x,y,z}=grips[k];
      lock('Hand',x,y+.048,z+.045);
      lock('Foot',s*.284,-.306,.353);
    }
    if(id==='angel')lock('Wing',s*.137,.301,.073);
    if(id==='psy')assert.equal(actor.sockets[k].parent.parent,node(p+'Hand'));
    if(id==='armor') {
      assert.equal(node(p+'Palm nozzle').parent,node(p+'Hand'));
      assert.equal(node(p+'Sole nozzle').parent,node(p+'Foot'));
    }
  }
  const points=['Hips','Spine','Head','L.UpperArm','R.UpperArm','L.Hand','R.Hand','L.Foot','R.Foot']
    .map(node).concat(actor.sockets);
  const last=points.map(()=>new Quaternion());
  const stats={gap:0,deg:0,angle:''};
  function move(pose,measure=false) {
    actor.update(pose);
    actor.root.updateMatrixWorld(true);
    for(const {bone,position} of locks) {
      vec.setFromMatrixPosition(bone.matrixWorld);
      pivot.worldToLocal(vec);
      stats.gap=Math.max(stats.gap,vec.distanceTo(position)*1000);
    }
    for(const [i,bone] of points.entries()) {
      bone.getWorldQuaternion(rotation);
      if(measure) {
        const deg=last[i].angleTo(rotation)*180/Math.PI;
        assert(Number.isFinite(deg));
        if(deg>stats.deg){stats.deg=deg;stats.angle=bone.name;}
      }
      last[i].copy(rotation);
    }
    return new Vector3().setFromMatrixPosition(marker.matrixWorld);
  }
  return {move,stats};
}

// At every clock tick take the reference at exactly the same speed,
// flight attitude, wind, skill and idle phase. The resting position is
// not a fixed bind pose. Mark 90% progress and return to within 10%.
function settle(kit,frames,hz) {
  const reference=frames.map(p=>[0,1].map(boost=>kit.move({...p,dt:0,boost})));
  let on,off,length=0,held=0;
  for(const [i,p] of frames.entries()) {
    const [a,b]=reference[i],v=kit.move(p,i>0),range=a.distanceTo(b);
    const t=i/hz;
    if(t>=.5&&t<2.5&&on==null&&v.distanceTo(b)<range*.1)on=t-.5;
    if(t>=2.5&&off==null&&v.distanceTo(a)<range*.1)off=t-2.5;
    if(t>=1.5&&t<=2.4)held=Math.max(held,v.distanceTo(b));
    if(t===2)length=range;
  }
  return {on:Math.round(on*1000),off:Math.round(off*1000),mm:+(length*1000).toFixed(2),held:+(held*1000).toFixed(3)};
}

function angles(kit,id) {
  const f=launch(id);f.setUnlimited(true);
  const frames=track(f,60,8,true);
  for(const [i,frame] of frames.entries())kit.move(frame,i>0);
  assert.equal(f.energy,100);
  const input={...neutral(),burst:true};
  for(let i=0;i<90*37;i++) {
    f.update(1/90,input);
    if(i%45===0)kit.move({...frames.at(-1),time:f.time,dt:0,boost:f.boost,speed:f.speed,turn:f.turn,pitch:f.pitch});
    assert(f.burn&&f.boost>.999);
  }
  assert.equal(f.energy,100);
  assert.equal(f.hits,0);
  f.setUnlimited(false);f.update(1/90,input);
  assert(f.energy<100);
  const held={...frames.at(-1),dt:0,time:65,boost:1};
  let min=Infinity;
  for(const speed of [0,80,176,340,520])for(const [turn,pitch,skill,reduced] of [
    [0,0,0,false],[.94,.83,1,false],[-.89,-.91,1,false],[.92,-.8,0,true],[-.98,.71,0,true]
  ]) {
    const p={...held,speed,turn,pitch,skill,reduced};
    const rest=kit.move({...p,boost:0}),dash=kit.move(p);
    min=Math.min(min,dash.distanceTo(rest));
    assert(kit.move(p).distanceTo(dash)<1e-7,'frozen time must not move a joint');
  }
  const turbo=launch(id);turbo.collect('turbo');
  for(let i=0;i<90;i++)turbo.update(1/90,neutral());
  assert(!turbo.burn&&turbo.boost>.95);
  if(id==='pilot') {
    const overdrive=launch(id);assert(overdrive.castSkill());
    for(let i=0;i<90;i++)overdrive.update(1/90,neutral());
    assert(overdrive.burn&&overdrive.boost>.98);
    overdrive.update(1/90,{...neutral(),brake:true});
    assert(!overdrive.burn);
  }
  return +(min*1000).toFixed(2);
}

// Time the first and last visible wrist or fingertip, independent of the
// pose visibility flag. No samples bridge a spell outside the viewport.
function entry(arms,frames,w,h,fov) {
  const camera=new PerspectiveCamera(fov,w/h,.21,26700);
  const marks=arms.limbs.flatMap(({hand,digits})=>[
    {bone:hand,local:new Vector3()},
    ...digits.map(({c,rest})=>({bone:c,local:new Vector3(0,-.012,0).applyQuaternion(rest)}))
  ]);
  let on=Infinity,off=-Infinity,peak=0,delta=0;
  for(const [i,f] of frames.entries()) {
    arms.update({camera,f,reduced:false});
    arms.root.updateMatrixWorld(true);
    if(!arms.root.visible)continue;
    for(const m of marks) {
      vec.copy(m.local).applyMatrix4(m.bone.matrixWorld).project(camera);
      if(Math.max(Math.abs(vec.x),Math.abs(vec.y),Math.abs(vec.z))>1)continue;
      on=Math.min(on,i/60-.5);
      off=Math.max(off,i/60-2.5);
      const x=vec.x*w*.5,y=vec.y*h*.5;
      if(m.frame===i-1) {
        const dx=x-m.x,dy=y-m.y;
        peak=Math.max(peak,Math.hypot(dx,dy));
        if(m.before===i-2)delta=Math.max(delta,Math.hypot(dx-m.dx,dy-m.dy));
        m.dx=dx;m.dy=dy;
      }
      m.x=x;m.y=y;m.before=m.frame;m.frame=i;
    }
  }
  assert(on>0&&on<.4&&off>0&&off<.85);
  assert(peak<32&&delta<10,'sprint hand speed or acceleration discontinuity');
  return {on:Math.round(on*1000),off:Math.round(off*1000),peak:+peak.toFixed(2),delta:+delta.toFixed(2)};
}

function project(id,frames) {
  const arms=makeViewArms(quality,id);
  const mesh=arms.root.children[0];
  let clearX=1,top=-1;
  try{
    for(const [w,h,fov] of [[390,844,93],[390,844,104],[844,390,71],[844,390,82],[360,920,101],[768,1024,84],[1280,456,74]]) {
      const camera=new PerspectiveCamera(fov,w/h,.21,26700);
      for(const [boost,bankArm,liftArm,age,reduced] of [
        [1,0,0,2,false],[1,.97,.86,.22,false],[1,-1,1,.28,false],[1,0,0,2,true],[.37,-.92,.95,.216,false]
      ]) {
        const f={time:5,boost,flow:{pressure:.87,bankArm,liftArm},skillCooldown:abilities[id].cooldown-age};
        arms.update({camera,f,reduced});arms.root.updateMatrixWorld(true);
        assert(arms.root.visible);
        let seen=0;
        for(let i=0;i<mesh.geometry.attributes.position.count;i++){
          mesh.getVertexPosition(i,vec).applyMatrix4(mesh.matrixWorld).project(camera);
          if(Math.max(Math.abs(vec.x),Math.abs(vec.y),Math.abs(vec.z))>1)continue;
          seen++;
          clearX=Math.min(clearX,Math.abs(vec.x));top=Math.max(top,vec.y);
        }
        if(boost===1)assert(seen>500,'sustained sprint hands missing');
      }
      arms.update({camera,reduced:false,f:{time:6,boost:0,flow:{pressure:.5,bankArm:0,liftArm:0}}});
      assert(!arms.root.visible);
    }
    assert(clearX>.05&&top<.05,'blocked reticle or horizon');
    return {clearX:+clearX.toFixed(3),top:+top.toFixed(3),
      portrait:entry(arms,frames,390,844,101),landscape:entry(arms,frames,844,390,81)};
  }finally{arms.dispose();}
}

for(const id of RIDERS) {
  const actor=createRider(id,quality,true);
  try{
    await actor.ready;
    assert.equal(actor.body.name,id+' • AR-122');
    const kit=instrument(actor,id);
    const frames=track(launch(id),60,4,false);
    const main=settle(kit,frames,60);
    const minimum=angles(kit,id);
    const {deg,gap,angle}=kit.stats;
    const first=project(id,frames);
    console.log(id,JSON.stringify({...main,minimum,deg:+deg.toFixed(2),angle,gap:+gap.toFixed(4),...first}));
    assert(main.on>150&&main.on<=500&&main.off>250&&main.off<=660);
    assert(main.held<5,'held posture drift over 5 mm');
    assert(minimum>{blade:440,angel:380,pilot:140,psy:240,armor:300}[id]);
    assert(deg<15,'60 Hz joint discontinuity');
    assert(gap<.1,'foot, grip or wing root moved');
  }finally{actor.dispose();}
}
