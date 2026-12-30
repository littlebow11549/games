// Run with node tools/check-motion-mesh.mjs [role ...] from the game directory.
// NPC=1 node tools/check-motion-mesh.mjs nightmare checks the shared 1-4 boss.
// Output JSON Lines. ext is the peak extra triangle edge length vs bind pose
// as a percentage of character height. Inspect outliers in the viewer.
import {models,loadRig} from '../tools/glb-fixture.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
GLTFLoader.prototype.loadAsync=p=>loadRig(p.split('?')[0]);globalThis.location={search:''};
globalThis.document={documentElement:{lang:'zh-Hant'},createElement:()=>({getContext:()=>null})};
const base='..';
const {loadModel,createVisual}=await import(base+'/js/visuals.js');
const {performances}=await import(base+'/js/actor-performance.js');
const roles=Object.keys(performances),players=['student','worker','brave','nightmare','angel_playable'];
const shared={midKing:'ganqiao_mid',jiamangKing:'jiamang',folaidiKing:'folaidi'},bossHeights={midKing:4.4,jiamangKing:3.4,folaidiKing:4.6};
const [count,off,step]=[+(process.env.COUNT||24),+(process.env.OFF||0),+(process.env.STEP||1)];
const keys=process.argv.length>2?process.argv.slice(2):roles.filter(k=>!players.includes(k)).concat(players).filter((r,i)=>i%step===off);
const r3=x=>+x.toFixed(3);
function bind(mesh,h){
 const g=mesh.geometry,{position}=g.attributes,N=position.count;
 const point=new T.Vector3(),rest=new Float64Array(N*3),posed=new Float64Array(N*3);
 for(let i=0;i<N;++i)point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).divideScalar(h).toArray(rest,i*3);
 const A=[],B=[],D=[],visited=new Set(),idx=g.index?.array||Array.from({length:N},(_,i)=>i);
 for(let j=0;j<idx.length;j+=3)for(let n=0;n<3;n++){
  const i=idx[j+n],k=idx[j+(n+1)%3],s=Math.min(i,k),e=Math.max(i,k),key=s*N+e;
  if(s===e||visited.has(key))continue;visited.add(key);
  A.push(s*3);B.push(e*3);D.push(Math.hypot(rest[3*s]-rest[3*e],rest[3*s+1]-rest[3*e+1],rest[3*s+2]-rest[3*e+2]));
 }
 const a=new Uint32Array(A),b=new Uint32Array(B),d=new Float64Array(D);
 function pt(i){
  const x=i/3,{skinWeight:w,skinIndex:j}=mesh.geometry.attributes;
  const weights=Array.from({length:4},(_,k)=>[mesh.skeleton.bones[j.getComponent(x,k)]?.name.replace('mixamorig',''),Math.round(100*w.getComponent(x,k))]).filter(p=>p[1]>0).map(p=>p.join(':')).join('/');
  return [x,Array.from(rest.slice(i,i+3),r3),weights];
 }
 function scan(t,rec){
   mesh.skeleton.update();
   for(let j=0;j<N;j++){mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld).divideScalar(h);if(!Number.isFinite(point.x+point.y+point.z))throw Error('nonfinite vertex '+j+' phase '+t);point.toArray(posed,3*j)}
   let best=0,at=-1,over2=0,over=0,over10=0;
   for(let n=0;n<a.length;n++){
     const i=a[n],k=b[n],dx=posed[i]-posed[k],dy=posed[i+1]-posed[k+1],dz=posed[i+2]-posed[k+2];
     const ext=Math.sqrt(dx*dx+dy*dy+dz*dz)-d[n];
     if(ext>best){best=ext;at=n}
     if(ext>.02)over2++;
     if(ext>.05)over++;
     if(ext>.1)over10++;
   }
   if(at!==-1&&best*100>rec.ext)Object.assign(rec,{ext:r3(best*100),t:r3(t),rest:r3(100*d[at]),points:[pt(a[at]),pt(b[at])]});
   rec.over2=Math.max(over2,rec.over2);rec.over5=Math.max(over,rec.over5);rec.over10=Math.max(over10,rec.over10);
 }
 return {scan,N,E:a.length}
}
const loaded=new Set();
for(const role of keys){
 try{
 const k=shared[role]||role,cfg=models[k],h=bossHeights[role]||cfg.height;
 if(!loaded.has(k)){if(!await loadModel(k,cfg))throw Error('load '+k);loaded.add(k)}
 const app=process.env.NPC?null:shared[role]?{role,modelKind:k,height:h,kingWake:role==='folaidiKing'}:players.includes(role)?{player:true}:null;
 const v=createVisual(k,true,app);v.ink.update=()=>{};v.root.updateMatrixWorld(true);
 const meshes=[];v.root.traverse(m=>{if(m.isSkinnedMesh)meshes.push(bind(m,h))});
 if(!meshes.length)throw Error('empty');
 const states=Object.keys(v.actions);
 if(v.gaits)states.push('walk');if(v.alternateAttack)states.push('alternate');
 const records=[];
 if(process.env.NPC){const index=states.indexOf('walk');if(index!==-1)states.splice(index,1);}
 if(process.env.FOCUS)for(let i=states.length-1;i>=0;--i)if(!new RegExp(process.env.FOCUS).test(states[i]))states.splice(i,1);
 if(!states.length)continue;
 for(const state of states){
  v.state='';v.reactionLeft=0;
  if(!process.env.NPC&&v.gaits&&(state==='walk'||state==='run')){v.current=null;v.playLocomotion(state==='walk'?1.7:['student','worker'].includes(role)?7:8.6);if(v.current!==v.gaits[state].action)throw Error('gait mismatch')}
  else{v.useAlternate=state==='alternate';const name=state==='alternate'?'attack':state;v.play(name,v.actions[name].getClip().duration)}
  const clip=v.current.getClip();
  if(!clip.duration||clip.tracks.some(t=>!(t.values.every(Number.isFinite)&&t.times.every(Number.isFinite))))throw Error('invalid '+state);
  v.update(.18);
  const rec={role,state,clip:clip.name,ext:0,over2:0,over5:0,over10:0};
  for(let n=0;n<=count;n++){
   const t=Math.min(.9999999,n/count);v.current.time=t*clip.duration;v.update(0);v.root.updateMatrixWorld(true);
   for(const m of meshes)m.scan(t,rec);
  }
  records.push(rec);console.log(JSON.stringify(rec));
 }
 v.dispose();const top=records.sort((a,b)=>b.ext-a.ext)[0];
 console.error(role,states.length,meshes.map(m=>m.N+'/'+m.E).join(','),top.state,top.ext,top.points?.map(p=>p[2]).join(' '));
 }catch(e){console.error('ERROR',role,e.stack);process.exitCode=1}
}
