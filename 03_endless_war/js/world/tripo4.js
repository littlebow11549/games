import { finishTrim } from './scene-trim.js';
import { stateBridge } from './pose-transition.js';
import { auditMotion } from './hero-pose.js';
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
  const asset = await loader.loadAsync(url.href);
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

const clamp=x=>Math.max(0,Math.min(1,x));
export function make(key,fallback,candidate=auditMotion) {
  const asset=assets.get(key);
  if(!asset) return fallback();
  const root=clone(asset.scene);
  root.name='Tripo4_'+key;
  root.traverse(obj=>{if(obj.isSkinnedMesh)obj.frustumCulled=false});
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
  const bolt=key==='kui'?lightning(root):null;
  let move=0,previousHit=0,striking=false,phase=0,skill=false,clock=0;
  function animate(p) {
    const dt=Math.min(.1,p.dt);
    const contact=p.hit>0 && p.hit>previousHit+.08;
    bridge?.enter(p.down>0?'down':p.hurt>.2?'hurt':p.wind>0||contact||striking?'strike':'free');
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
    const hurt=(1-fall)*clamp(p.hurt*3);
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
    play('hit',.25+.75*(1-p.hurt),hurt);
    play('death',p.down,fall);
    mixer.update(0);
    bridge?.finish(dt,contact);
    root.updateMatrixWorld(true);
    if(bolt)bolt(p.still?0:active*clamp(1-Math.abs(phase-.49)*4));
  }
  return {root,animate,frame:frame[key]};
}
