import * as T from 'three';
import { GLTFLoader } from '../../../vendor/three/loaders/GLTFLoader.js';
import { heroArt, enableHero, tickHero } from '../../../js/world/stage11-art.js';
import { GAITS, runClip, fallenClip } from '../../../js/world/ar112-gait.js';
import { retargetZhuyan } from '../../../js/world/zhuyan-maze-art.js';
import { updateShield } from '../../../js/world/rock-rig.js';
import { updateThunderSpear } from '../../../js/world/hero-spear.js';

const game=new URL('../../../',import.meta.url);
export const {heroes,common}=await fetch(new URL('data/combat/heroes.json',game)).then(r=>r.json());
const loader=new GLTFLoader();
export async function other(path,candidate=false){
  const data=await loader.loadAsync(new URL('assets/runtime/models/'+path,game).href);
  if(candidate&&/^tripo4\/(mini|pao)(-far)?\.glb$/.test(path)){
    const {softenBeastSkin}=await import('../../../js/world/tripo4.js');
    softenBeastSkin(data.scene,path.slice(7,-4).replace(/-far$/,''));
  }
  if(candidate&&path==='ar114/xuangui.glb'){
    const {turtleMotion}=await import('../../../js/combat/beast-form.js');
    data.animations=data.animations.map(c=>turtleMotion(data.scene,c));
  }
  const clips=new Map(data.animations.map(c=>[c.name,c]));
  const generated=[];
  if(path==='beast01-maze.glb'){
    const source=await loader.loadAsync(new URL('assets/runtime/models/beast01.glb',game).href);
    generated.push(...retargetZhuyan(source,data));
  }
  if(path.startsWith('ar112/')){
    const key=path.slice(6,-4);
    for(const [name,gait] of Object.entries(GAITS[key]||{}))generated.push(runClip(name,data.scene,data.animations,gait));
    if(key==='miner')generated.push(fallenClip(data.scene,data.animations));
  }
  for(const c of generated)clips.set(c.name,c);
  return {mesh:data.scene,a:{model:data.scene,mixer:new T.AnimationMixer(data.scene),clips},generated:generated.map(c=>c.name)};
}

export async function actor(def,profile='game',candidate){
  const data=await heroArt(def.model,'1-1');
  if(!data)throw Error('無法載入 '+def.model);
  const mesh=new T.Group(),hero={def,id:def.id,mesh,artSpeed:0,artCue:null};
  enableHero(hero,data,profile!=='game',profile==='art',candidate);
  const a=mesh.userData.artHero;
  if(!a.mazeStyle)a.model.scale.multiplyScalar(profile==='art'?1.48:1.32);
  if(candidate!==undefined)a.auditMotion=candidate;
  if(def.id==='hailan'&&profile!=='art'){
    for(let i=0;i<200&&!a.clips.has('tidal_cry');i++)await new Promise(r=>setTimeout(r,20));
    if(!a.clips.has('tidal_cry'))throw Error('海瀾 tidal_cry 載入失敗');
  }
  const party={g:{reduceMotion:false},rock:{holds:()=>party.guard},cast:null};
  return {hero,mesh,party,a};
}
export function routes(d){
  const list=[{label:'待機'},{label:'跑步',speed:d.stats.speed},
    ...d.attack.hits.map((h,i)=>({label:'普攻 '+(i+1),cue:{name:'attack',step:i,sec:h.t,heavy:!!h.heavy}})),
    {label:'受擊',cue:{name:'hurt',sec:.24}},
    {label:'閃避',cue:{name:'dodge',sec:d.dodge?.time??common.dodgeDefault.time}},
    ...d.skills.map(s=>({label:s.nameZh,cue:{name:s.slot==='tagIn'?'tag':'skill',skill:s.kind,sec:s.params.time??.4}})),
    {label:d.ult.nameZh,cue:{name:'ult',sec:d.ult.params.castSec,miracle:d.ult.kind==='miracle'}},
    {label:'合體技主施放',cue:{name:'ult',sec:.8},bond:true}];
  if(d.id==='shipo')list.push({label:'舉盾',guard:true},{label:'持盾跑步',guard:true,speed:d.stats.speed},
    {label:'收盾反擊',cue:{name:'skill',sec:.5,skill:'guard_end'}});
  return list;
}
export function cue(actor,event){
  const {hero,party}=actor;
  hero.artCue=event.cue?{...event.cue}:null;
  hero.artSpeed=event.speed??0;
  party.guard=!!event.guard;
  party.cast=event.cue?.name==='ult'?{t:event.cue.sec,hero,ult:hero.def.ult,bond:!!event.bond}:null;
}
export function tick(actor,dt){
  const {hero,party}=actor;
  if(party.cast && (party.cast.t-=dt)<=0)party.cast=null;
  tickHero(hero,party,dt);
}
export function rawStep({a,mesh},dt){
  a.mixer.update(dt);
  if(a.shell)updateShield(a.shell,a.current.getClip().name,a.current.time,dt);
  if(a.weapon)updateThunderSpear(a.weapon,mesh,a.mode,dt);
}
export function rawStart({a},name){
  a.mixer.stopAllAction();
  a.current=a.mixer.clipAction(a.clips.get(name)).reset().setLoop(T.LoopOnce,1).setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  a.current.clampWhenFinished=true;
  a.mode=name;
  a.mixer.update(0);
}
export function sequence(d){
  const r=routes(d);
  return [[0,.6],[1,.24],[2,.18],[3,.2],[4,.14],[5,.06],[6,.1],[7,.35],[1,.3],[2,.1],[2,.27],[10,1.65],[0,.6]]
    .map(([id,sec])=>({...r[id],sec}));
}
function bones({a}){
  const list=[];
  a.model.traverse(o=>{if(o.isBone&&!/thumb|index|middle|pinky|ring\d|finger/i.test(o.name))list.push(o);});
  return ()=>list.map(b=>({name:b.name,q:b.quaternion.clone().normalize()}));
}
const round=x=>+x.toFixed(2);
function compare(start,end,peak={degrees:0,bone:''}){
  for(let i=0;i<start.length;i++){
    const angle=start[i].q.angleTo(end[i].q)*180/Math.PI;
    if(!Number.isFinite(angle))throw Error('invalid rotation '+start[i].name);
    if(angle>peak.degrees)peak={degrees:round(angle),bone:start[i].name};
  }
  return peak;
}
export function scan(actor){
  const {a}=actor,pose=bones(actor),result=[];
  for(const [name,clip] of a.clips){
    rawStart(actor,name);
    const first=pose(),frames=Math.ceil(clip.duration*30);
    let prev=first,peak;
    for(let i=1;i<=frames;i++){
      a.mixer.update(clip.duration/frames);
      const now=pose();
      peak=compare(prev,now,peak);
      prev=now;
    }
    result.push({name,sec:round(clip.duration),tracks:clip.tracks.length,
      derived:actor.generated?.includes(name)||false,peak,
      seam:/^(idle|run|walk|guard_run|guard_hold|fly|scuttle|move)$/.test(name)?compare(first,prev):null});
  }
  return result;
}
export async function monitor(def,profile){
  const ar=await actor(def,profile),pose=bones(ar),a=ar.a,events=routes(def);
  const records=[];
  for(const e of events){
    cue(ar,{});for(let i=0;i<18;i++)tick(ar,1/30);
    cue(ar,e);tick(ar,e.speed?1/30:0);
    const name=a.current.getClip().name,sec=a.activeFor||a.current.getClip().duration;
    let last=pose(),peak;
    const frames=Math.ceil(sec*30);
    for(let i=1;i<=frames;i++){
      tick(ar,sec/frames);const now=pose();peak=compare(last,now,peak);last=now;
    }
    records.push({label:e.label,name,sec:round(sec),peak});
  }
  const pattern=[1,2,2,5,6,7,8,9,3,4,4,6,5,10,11,0];
  let delta,frame,contact,active=0,actions=0,idx=0;
  const trace=[];
  for(let i=0;i<80;i++){
    const e=events[pattern[i%pattern.length]];
    const before=pose(),from=a.current.getClip().name;
    cue(ar,e);tick(ar,0);
    const snap=compare(before,pose());
    const cut=a.review && e.cue?.name==='attack' && (e.cue.contact || def.id==='baizhi') && a.clips.has('link_cast');
    if(cut)contact=compare(before,pose(),contact);
    else delta=compare(before,pose(),delta);
    tick(ar,.02);const step=compare(before,pose());
    if(!frame||step.degrees>frame.degrees){frame=step;idx=i;}
    active=Math.max(active,a.mixer.stats.actions.inUse);
    if(i===47)actions=a.mixer.stats.actions.total;
    trace.push({from,cut:!!cut,to:a.current.getClip().name,initial:snap.degrees,step:step.degrees});
  }
  const total=a.mixer.stats.actions.total;
  const on=a.auditMotion;
  enableHero(ar.hero,null);
  if(on && (a.poseBlend||active>2||delta.degrees>.1||actions!==total||a.mixer.stats.actions.inUse))throw Error(def.id+' '+JSON.stringify({delta,active,actions,total}));
  return {records,stress:{delta,contact,frame,idx,active,total,trace:trace.slice(0,16)}};
}
// Check the actual attachments in world space at the delivered key times.
export function lockedKeys(before,after,name,ids,first=0){
  const times=before.a.clips.get(name).tracks.reduce((a,t)=>a.length>t.times.length?a:t.times,[]);
  const sample=ar=>{
    rawStart(ar,name);
    const joints=ids.map(id=>ar.a.model.getObjectByName(id));
    return Array.from(times,t=>{
      ar.a.current.paused=false;ar.a.mixer.setTime(t);
      return joints.map(b=>({p:b.getWorldPosition(new T.Vector3()),q:b.getWorldQuaternion(new T.Quaternion()).normalize()}));
    });
  };
  const aa=sample(before),bb=sample(after);
  let distance=0,degrees=0;
  for(let i=first;i<times.length;i++)for(let j=0;j<ids.length;j++){
    distance=Math.max(distance,aa[i][j].p.distanceTo(bb[i][j].p));
    degrees=Math.max(degrees,aa[i][j].q.angleTo(bb[i][j].q)*180/Math.PI);
  }
  if(!(distance<.0005 && degrees<.05))throw Error('contact moved '+name+' '+distance+' '+degrees);
  return {name,ids,keys:times.length-first,distance,degrees};
}
