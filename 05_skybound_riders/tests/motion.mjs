// Pose continuity and hard contact constraints on the actual AR-122 skeleton.
// Node does not need a WebGL driver for this test. motion-flight.cjs renders it.
// Set SR_MOTION_BASE=1 to capture the 9df67c9 numbers instead of testing limits.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as T from '../vendor/three/three.module.js';
const base=process.env.SR_MOTION_BASE==='1';
if(base){
  const root=new URL('../js/riders/',import.meta.url);
  registerHooks({load(url,ctx,next){
    if(!url.startsWith(root.href))return next(url,ctx);
    const name=new URL(url).pathname.split('/').at(-1);
    const source=execFileSync('git',['show','9df67c9:05_skybound_riders/js/riders/'+name],
      {cwd:fileURLToPath(root),encoding:'utf8'});
    return {format:'module',source,shortCircuit:true};
  }});
}
const {createRider}=await import('../js/riders/index.js');
const {makeViewArms}=await import('../js/riders/view-arms.js');
const {abilities}=await import('../js/abilities.js');
const {grips}=await import('../js/riders/turbines.js');
const {clips,durationOf,frame}=await import('../js/riders/motions.js');
globalThis.fetch=async url=>new Response(readFileSync(url));
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture();
const ids=['blade','angel','pilot','psy','armor'];
const vec=new T.Vector3(),target=new T.Vector3();
import {input} from './motion-sequence.mjs';
function inspect(actor,id,hz,reduced){
  const n=name=>actor.root.getObjectByName(name);
  const body=n(id==='pilot'?'Windrider':id==='blade'?'Balance':'Spine');
  const joints=['Hips','Spine','Head','L.UpperArm','R.UpperArm','L.Hand','R.Hand','L.Foot','R.Foot']
    .map(n).concat(actor.sockets);
  const position=joints.map(()=>new T.Vector3()),old=position.map(v=>v.clone());
  const angles=joints.map(()=>new T.Quaternion()),previous=angles.map(q=>q.clone());
  let spin=0;
  const samples=[],metric={contact:0,cast:0,release:0,impact:0,bank:0,settle:0,redraw:0};
  const step=pose=>{
    actor.update(pose);actor.root.updateMatrixWorld(true);
    joints.forEach((b,i)=>b.getWorldPosition(position[i]));
  };
  for(let i=0;i<=9*hz;i++){
    const t=i/hz,pose=input(t,hz,reduced);
    step(pose);
    for(let j=0;j<joints.length;j++){
      joints[j].getWorldQuaternion(angles[j]);
      if(i)spin=Math.max(spin,angles[j].angleTo(previous[j]));
      previous[j].copy(angles[j]);
    }
    if(i){
      const event=t>=8?'impact':t>=7?'release':t>=6?'cast':t>=5.5?'settle':t>=2.5?'bank':null;
      if(event)for(let j=0;j<position.length;j++)metric[event]=Math.max(metric[event],position[j].distanceTo(old[j]));
    }
    for(let k=0;k<2;k++){
      const s=k?1:-1,name=k?'R.':'L.';
      if(id==='pilot'){
        body.worldToLocal(n(name+'Hand').getWorldPosition(vec));
        const {x,y,z}=grips[k];
        metric.contact=Math.max(metric.contact,vec.distanceTo(target.set(x,y+.048,z+.045)));
      }
      if(id==='pilot'||id==='blade'){
        body.worldToLocal(n(name+'Foot').getWorldPosition(vec));
        if(id==='pilot')target.set(s*.284,-.306,.353);
        else target.set(s*.069,s<0?-.9125:-.9085,s*.231);
        metric.contact=Math.max(metric.contact,vec.distanceTo(target));
      }
      if(id==='angel'){
        body.worldToLocal(n(name+'Wing').getWorldPosition(vec));
        metric.contact=Math.max(metric.contact,vec.distanceTo(target.set(s*.137,.301,.073)));
      }
      if(id==='psy'){
        const hand=n(name+'Hand');
        const socket=actor.sockets[k];
        assert.equal(socket.parent.parent,hand);
        assert(hand.worldToLocal(socket.getWorldPosition(vec)).length()<.35);
      }
      if(id==='armor'){
        assert.equal(actor.sockets.length,6);
        const hand=n(name+'Hand');
        assert.equal(n(name+'Palm nozzle').parent,hand);
        assert.equal(n(name+'Sole nozzle').parent,n(name+'Foot'));
      }
    }
    for(let j=0;j<position.length;j++)old[j].copy(position[j]);
    if(i%(hz/6)===0){
      samples.push(position.map(v=>v.clone()));
      step({...pose,dt:0});
      for(let j=0;j<position.length;j++)metric.redraw=Math.max(metric.redraw,position[j].distanceTo(old[j]));
    }
  }
  if(!base){
    const cast={...input(9,hz,reduced),dt:0,speed:220,skill:1};
    step(cast);
    step(cast);
    for(let i=0;i<position.length;i++)assert(position[i].distanceTo(old[i])<1e-6);
  }
  return {samples,metric,spin};
}
function gesture(id){
  const arms=makeViewArms('low',id),mesh=arms.root.children[0];
  try{
    for(const [aspect,fov] of [[360/640,93],[640/360,71],[.46,97]]){
      const camera=new T.PerspectiveCamera(fov,aspect,.21,26700);
      const pose=(age,reduced=false,level=1)=>{
        arms.update({camera,reduced,f:{time:2.1,skillCooldown:abilities[id].cooldown-age,
          flow:{bankArm:-.71*level,liftArm:level,pressure:.9}}});
        arms.root.updateMatrixWorld(true);
        return arms.limbs.map(l=>l.digits.map(d=>d.b.rotation.x)).flat();
      };
      const start=pose(0);
      const peak=pose(.27);
      assert.notDeepEqual(peak,start);
      // The animated hand must stay below the horizon with a clear centre.
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,vec).applyMatrix4(mesh.matrixWorld).project(camera);
        assert(vec.toArray().every(Number.isFinite));
        if(Math.max(Math.abs(vec.x),Math.abs(vec.y),Math.abs(vec.z))>1)continue;
        assert(vec.y<.05&&Math.abs(vec.x)>.05);
      }
      assert.deepEqual(pose(.85),start);
      assert.deepEqual(pose(.27,true),pose(0,true));
      pose(.27,false,0);
      assert.equal(arms.root.visible,false);
    }
  }finally{arms.dispose();}
}
for(const id of ids){
  if(!base)gesture(id);
  const actor=createRider(id,process.env.SR_QUALITY||'low',true);
  try{
    await actor.ready;
    assert.equal(actor.body.name,id+' • AR-122');
    for(const name of clips){
      const duration=durationOf(name);
      for(let i=0;i<=32;i++){
        actor.update(frame(name,i/32,duration));actor.root.updateMatrixWorld(true);
        for(const bone of actor.body.skeleton.bones)assert(bone.matrixWorld.elements.every(Number.isFinite));
      }
    }
    const {metric,samples,spin}=inspect(actor,id,60,false);
    let delta=0;
    for(const hz of [18,30,90,120]){
      const other=inspect(actor,id,hz,false);
      other.samples.forEach((frame,i)=>frame.forEach((v,j)=>{delta=Math.max(delta,v.distanceTo(samples[i][j]));}));
    }
    const reduced=inspect(actor,id,30,true);
    const mm=m=>Math.round(m*1e6)/1000;
    console.log(id,'peak deg/frame',+(spin*180/Math.PI).toFixed(2),'mm',JSON.stringify(Object.fromEntries(Object.entries({...metric,delta,reduced:reduced.metric.cast})
      .map(([k,v])=>[k,mm(v)]))));
    assert(metric.redraw<1e-6&&reduced.metric.redraw<1e-6);
    assert(metric.contact<1e-4&&reduced.metric.contact<1e-4);
    if(!base){
      // The 9df67c9 single-frame jumps were 69–698 mm. Constrain both
      // directions and require each skill to still move the skeleton.
      const limit={blade:.05,angel:.1,pilot:.018,psy:.065,armor:.15}[id];
      assert(metric.cast>limit*.35&&metric.cast<limit&&metric.release<limit);
      assert(spin<Math.PI/12,'unexpected joint rotation at 60 Hz');
      assert(metric.impact<.125&&reduced.metric.cast<metric.cast);
      assert(delta<.012,'same-time deviation at 18/30/60/90/120 Hz');
    }
  }finally{actor.dispose();}
}
