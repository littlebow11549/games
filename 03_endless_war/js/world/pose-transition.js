// EW-AUDIT.3: optional, render-only transitions. Never move a simulation root.
import * as T from 'three';
import { capturePose } from './hero-pose.js';

// Use the currently visible pose even when a clip restarts or interrupts a fade.
export function startPose(a, next, seconds) {
  if (a.current) capturePose(a,seconds);
  next.reset().setEffectiveWeight(a.current ? 0 : 1).play();
  a.current=next;
}

// A procedural rig writes outside AnimationMixer. Cache its output and restore it
// before the next update so that interpolated joints never feed back into IK.
export function poseBridge(root,extra=null) {
  const nodes=[];
  const state=()=>({p:new T.Vector3(),q:new T.Quaternion(),s:new T.Vector3()});
  root.traverse(b=>{if(b.isBone||b===extra)nodes.push({b,source:state(),target:state()});});
  const store=(n,t)=>{t.p.copy(n.position);t.q.copy(n.quaternion);t.s.copy(n.scale);};
  let age=0,duration=0,applied=false;
  return {
    start(seconds){
      for(const {b,source} of nodes)store(b,source);
      age=0;duration=seconds;
    },
    restore(){
      if(!applied)return;
      for(const {b,target} of nodes){
        b.position.copy(target.p);b.quaternion.copy(target.q);b.scale.copy(target.s);
      }
      applied=false;
    },
    render(dt,forceTarget=false){
      if(forceTarget)age=duration;
      if(age>=duration)return;
      age+=dt;
      const t=1-T.MathUtils.smoothstep(age,0,duration);
      if(t<=0)return;
      for(const {b,source,target} of nodes){
        store(b,target);
        b.position.lerp(source.p,t);b.quaternion.slerp(source.q,t);b.scale.lerp(source.s,t);
      }
      applied=true;
    }
  };
}

// Pick sole vertices from a small grid on the bind pose. At runtime only the
// representatives are skinned. A jump can leave the floor; only penetrate less.
// Shi Po can roll onto his head and back. Sample the support envelope of
// those bones and the separate shell in addition to the ordinary soles.
// Toe boxes rotate away from the bind-pose grid on steep foot rolls.
function supportEnvelope(model,rock,fullToe) {
  const joints=rock ? /Head|Neck|Foot|ToeBase|Shell/ : /ToeBase/;
  const dirs=[],v=new T.Vector3(),samples=[];
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
    if(x||y||z)dirs.push(new T.Vector3(x,y,z));
  }
  model.traverse(mesh=>{
    if(!mesh.isMesh||(!rock&&!mesh.isSkinnedMesh))return;
    const {position,skinIndex}=mesh.geometry.attributes;
    const extremes=new Map();
    for(let i=0;i<position.count;i++){
      const joint=skinIndex?mesh.skeleton.bones[skinIndex.getX(i)].name:'Shell';
      if(!joints.test(joint))continue;
      if(fullToe){samples.push({mesh,i});continue;}
      v.fromBufferAttribute(position,i);
      for(let j=0;j<dirs.length;j++){
        const dot=v.dot(dirs[j]), k=joint+j;
        if(!extremes.has(k)||dot>extremes.get(k).dot)extremes.set(k,{dot,i});
      }
    }
    for(const i of new Set([...extremes.values()].map(e=>e.i)))samples.push({mesh,i});
  });
  return samples;
}
export function soleSamples(model,height,rock=false,id='') {
  const cells=new Map(),v=new T.Vector3(),inv=new T.Matrix4();
  model.updateMatrixWorld(true);
  const m=model.parent;
  if(!m)return null;
  const origin=m.getWorldPosition(new T.Vector3());
  inv.copy(m.matrixWorld).invert();
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const count=mesh.geometry.attributes.position.count;
    for(let i=0;i<count;i++){
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
      if(v.y>height*.075)continue;
      const k=Math.floor(v.x*42/height)*256+Math.floor(v.z*42/height);
      if(!cells.has(k)||cells.get(k).y>v.y)cells.set(k,{mesh,i,y:v.y});
    }
  });
  const samples=[...cells.values()].sort((a,b)=>a.y-b.y).slice(0,96);
  if(id!=='yueli')samples.push(...supportEnvelope(model,rock,id==='baizhi'));
  if(!samples.length)return null;
  return ()=>{
    m.updateWorldMatrix(true,false); m.updateMatrixWorld(true);
    m.getWorldPosition(origin);
    let min=Infinity;
    for(const {mesh,i} of samples){
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
      min=Math.min(min,v.y-origin.y);
    }
    return min-(id==='baizhi' ? .002 : 0);
  };
}
export function supportFoot(a,dt) {
  if (!a.support || !dt) return;
  const clearance=a.support()-a.lift;
  const next=T.MathUtils.clamp((a.shell ? .005 : .002)-clearance,0,a.bodyHeight*.115);
  // Contact is immediate, release is damped so the model will not chatter.
  const lift=Math.max(next,a.lift*Math.exp(-36*dt));
  a.model.position.y+=lift-a.lift;
  a.lift=lift;
}

// A short transition only at state discontinuities. On contact the original
// authored key has priority, even when the attack was started one tick ago.
export function stateBridge(root) {
  const bridge=poseBridge(root);
  let previous;
  return {
    enter(state,seconds=.08) {
      if(previous!==undefined && previous!==state)bridge.start(seconds);
      previous=state;
      bridge.restore();
    },
    finish(dt,contact=false) { bridge.render(dt,contact); }
  };
}
