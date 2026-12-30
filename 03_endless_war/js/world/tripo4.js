import { carveBeast, farModel } from './beast-detail.js';
import { finishCast } from './cinematic.js';
import { useFittedRig, useBattleFoe } from './rig-policy.js';
import { localWeights } from './tripo4-weights.js';
import { finishTrim } from './scene-trim.js';
import { stateBridge } from './pose-transition.js';
import { releasedMotion } from './hero-pose.js';
// The rig owns only geometry and state sampling. No timers or combat events.
import * as T from 'three';
import { GLTFLoader } from '../../vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../vendor/three/utils/SkeletonUtils.js';

const assets = new Map();
// Bounds include attacks and the entire fall for both LODs at the battle camera yaw.
const frame = { kui:[-.081,.569,.628], pao:[-.045,.458,.546], di:[-.023,.603,.662] };
const clips = ['idle','move','attack','skill','hit','death'];

export async function prepare(key,far) {
  const loader = new GLTFLoader();
  const suffix = far ? '-far' : '';
  const url = new URL('../../assets/runtime/models/tripo4/'+key+suffix+'.glb', import.meta.url);
  url.searchParams.set('v',globalThis.EW.VERSION);
  const [asset,sculpt] = await Promise.all([
    farModel(loader.loadAsync(url.href),'tripo4/'+key+suffix+'.glb'),
    useBattleFoe()&&!far ? import('./beast-relief.js').catch(()=>null) : null,
  ]);
  asset.relief=sculpt?.relief[key];
  asset.far=far;
  if (!clips.every(n=>asset.animations.some(a=>a.name===n))) throw Error('missing clips');
  if(key==='kui') await finishTrim(asset.scene);
  assets.set(key,asset);
}

// The lance remains a short lived lightning effect, separate from the animal.
function lightning(root) {
  const fx = new T.Group();
  fx.name='Bolt';
  const pivot=root.getObjectByName('Skull');
  const core=new T.MeshBasicMaterial({color:0xe4ffff,transparent:true,depthWrite:false});
  const aura=new T.MeshBasicMaterial({color:0x8247ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  for (let i=0;i<2;i++) {
    const m=new T.Mesh(new T.ConeGeometry(i ? .038 : .012,.32,6),i?aura:core);
    m.rotation.x=Math.PI/2;
    fx.add(m);
  }
  fx.position.set(0,.026,.275);
  pivot.add(fx);
  return power=>{
    fx.visible=power>.02;
    fx.scale.set(1,1,power);
    core.opacity=power;
    aura.opacity=power*.54;
  };
}

// EW-AUDIT.3.3. High gradients at the small beast's shoulder plates and
// Paoxiao's neck/rib cage stretch short edges when the bones diverge.
// Diffuse only across connected triangles, joining exact UV duplicates.
// Keep the jaw, feet, fingers, accessories and the bind geometry untouched.
const softened = new WeakMap();
function softenSeams(mesh,key) {
  const source=mesh.geometry;
  if(softened.has(source)){mesh.geometry=softened.get(source);return}
  const {position:p,skinIndex:j,skinWeight:w}=source.attributes;
  const names=key==='mini'?/^(Basin|Plate|Humerus[LR]|Cuff[LR])$/:/^(barrel|lumbar|thorax|neck|mane|skull|upper[LR])$/;
  const allowed=mesh.skeleton.bones.flatMap((b,i)=>names.test(b.name)?[i]:[]);
  const size=allowed.length;
  const points=new Map(), vertices=[];
  for(let i=0;i<p.count;i++){
    const id=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
    if(!points.has(id)){
      const weights=new Float64Array(size);
      let pinned=false;
      for(let k=0;k<4;k++){
        const bone=j.getComponent(i,k), value=w.getComponent(i,k);
        if(!value)continue;
        const slot=allowed.indexOf(bone);
        if(slot<0)pinned=true;
        else weights[slot]=value;
      }
      points.set(id,{weights,pinned,at:new T.Vector3().fromBufferAttribute(p,i),adj:new Map()});
    }
    vertices.push(points.get(id));
  }
  const index=source.index;
  for(let i=0;i<index.count;i++){
    const a=vertices[index.getX(i)],b=vertices[index.getX(i%3===2?i-2:i+1)];
    if(a.pinned||b.pinned||a===b)continue;
    const weight=1/a.at.distanceToSquared(b.at);
    a.adj.set(b,weight);b.adj.set(a,weight);
  }
  const movable=Array.from(points.values()).filter(v=>v.adj.size);
  for(const v of movable){
    v.next=new Float64Array(size);
    const total=[...v.adj.values()].reduce((a,b)=>a+b,0);
    v.links=Array.from(v.adj,([other,factor])=>({other,w:.56*factor/total}));
  }
  // Wider shoulder plate junctions need more iterations than neck seams.
  const passes=key==='mini'?12:5;
  for(let pass=0;pass<passes;pass++){
    for(const v of movable){
      for(let k=0;k<size;k++)v.next[k]=.44*v.weights[k];
      for(const {other,w} of v.links){
        for(let k=0;k<size;k++)v.next[k]+=w*other.weights[k];
      }
    }
    for(const v of movable){
      const old=v.weights;v.weights=v.next;v.next=old;
    }
  }
  const copy=source.clone(), {skinIndex,skinWeight}=copy.attributes;
  vertices.forEach((v,i)=>{
    if(!v.adj.size)return;
    const list=allowed.map((bone,k)=>[bone,v.weights[k]]).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const sum=list.reduce((acc,item)=>acc+item[1],0);
    for(let k=0;k<4;k++){
      skinIndex.setComponent(i,k,list[k]?.[0]??0);
      skinWeight.setComponent(i,k,(list[k]?.[1]??0)/sum);
    }
  });
  softened.set(source,copy);
  mesh.geometry=copy;
}

export function softenBeastSkin(root,key) {
  if(key!=='mini'&&key!=='pao'&&key!=='kui')return;
  const fit=useFittedRig();
  root.traverse(obj=>{
    if(!obj.isSkinnedMesh)return;
    if(key!=='kui')softenSeams(obj,key);
    if(fit)obj.geometry=localWeights(obj.geometry,key);
  });
}

const clamp=x=>Math.max(0,Math.min(1,x));
export function make(key,fallback,candidate=releasedMotion) {
  const asset=assets.get(key);
  if(!asset) return fallback();
  const root=clone(asset.scene);
  if(!useBattleFoe())finishCast(root,key);
  root.name='Tripo4_'+key;
  root.traverse(obj=>{if(obj.isSkinnedMesh)obj.frustumCulled=false});
  if(candidate)softenBeastSkin(root,key);
  if(useBattleFoe()){
    carveBeast(root,key,asset.relief);
    finishCast(root,key);
  }
  const mixer=new T.AnimationMixer(root);
  const actions=Object.fromEntries(asset.animations.map(clip=>{
    const action=mixer.clipAction(clip);
    action.paused=true;
    action.setLoop(T.LoopOnce,1);
    action.clampWhenFinished=true;
    action.play();
    return [clip.name,action];
  }));
  const bridge=candidate?stateBridge(root):null;
  const battle=useBattleFoe();
  const bolt=key==='kui'?lightning(root):null;
  let recoil=0,previousHurt=0;
  let move=0,previousHit=0,striking=false,phase=0,skill=false,clock=0;
  function animate(p) {
    const dt=Math.min(.1,p.dt);
    const contact=p.hit>0 && p.hit>previousHit+.08;
    const strikingNow = p.wind>0 || contact || striking;
    // Combat flashes last only .08s. Returning the entire skeleton to
    // the hit pose for each flash otherwise cancels the visible attack.
    const softened = battle && !p.still;
    if (softened && p.hurt>previousHurt+.08 && !strikingNow && recoil===0) recoil=1;
    previousHurt=p.hurt;
    recoil=strikingNow ? 0 : Math.max(0,recoil-dt/.32);
    const response=softened ? recoil : p.hurt;
    bridge?.enter(p.down>0?'down':response>.2?'hurt':strikingNow?'strike':'free');
    if (!p.still) clock+=dt;
    move+=(clamp(p.move)-move)*Math.min(1,dt*11);
    if (p.wind>0) {
      striking=false;
      // Keep a distinct pre-contact silhouette. The final .04 is still
      // reserved for the simulation's exact strike tick (.5).
      phase=(candidate?.46:.38)*p.wind;
      skill=/big|skill|slam|brood|devour|cannon|rage/.test(p.id);
    } else if(p.hit>0 && p.hit>previousHit+.08) {
      // The impact key is sampled on the simulation frame that deals damage.
      striking=true;
      phase=.5;
    } else if(striking) {
      phase=clamp(phase+dt/(skill?1.38:1));
      if(phase===1)striking=false;
    } else phase=0;
    previousHit=p.hit;
    const fall=clamp(p.down*6);
    const hurt=(1-fall)*(softened ? .68*Math.sin(Math.PI*response)**2 : clamp(response*3));
    const active=(1-fall-hurt)*Math.min(1,phase*8,Math.max(0,(1-phase)*7));
    const rest=Math.max(0,1-fall-hurt-active);
    const play=(name,at,weight)=>{
      const a=actions[name];
      a.time=clamp(at)*a.getClip().duration;
      a.setEffectiveWeight(weight);
    };
    play('idle',(clock/2.4)%1,rest*(1-move));
    play('move',clock%1,rest*move);
    play('attack',phase,skill?0:active);
    play('skill',phase,skill?active:0);
    play('hit',.25+.75*(1-response),hurt);
    play('death',p.down,fall);
    mixer.update(0);
    bridge?.finish(dt,contact);
    root.updateMatrixWorld(true);
    if(bolt)bolt(p.still?0:active*clamp(1-Math.abs(phase-.49)*4));
  }
  return {root,animate,frame:frame[key]};
}
