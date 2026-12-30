// Deterministic CPU study of the actual forest streamer. Headless canvas
// methods are stubs; timing starts AFTER texture creation. Rendering timings
// are deliberately measured separately by meadow-flight.cjs.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {heightAt} from '../js/wild/land.js';

const noop=()=>{};
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
globalThis.document={createElement:()=>({getContext:()=>context})};
const root=fileURLToPath(new URL('../',import.meta.url));
const out=process.env.SR_OUT??'/tmp';
fs.mkdirSync(out,{recursive:true});
const candidate=process.env.SR_TREE||root;
const labels=process.env.SR_BASE?{before:process.env.SR_BASE,after:candidate}:{after:candidate};
const tiers=(process.env.SR_TIERS||'low medium high').split(' ');
const passes=Number(process.env.SR_PASSES||4),length=Number(process.env.SR_MEADOW_FRAMES||384);
const sun=new T.Vector3(-.35,.135,-.92).normalize();
const imports=await Promise.all(Object.entries(labels).map(async([label,base])=>{
  const load=name=>import(pathToFileURL(path.resolve(base,'js/wild/'+name+'.js')));
  const [{makeForest},{Stands},{woodland}]=await Promise.all(['forest','stands','woodland'].map(load));
  return {makeForest,Stands,woodland,label};
}));

// Recreate the resident 5 m terrain interpolation. No synthetic noise or
// camera-dependent height calls in the timed section.
const step=5,w=227,start=-180,north=12750,heights=new Float32Array(w*420);
for(let j=0;j<420;j++)for(let i=0;i<w;i++)heights[i+j*w]=heightAt(start+5*i,north+5*j);
const floor=(x,z)=>{
  const u=(x-start)/step,v=(z-north)/step,i=Math.floor(u),j=Math.floor(v);
  if(i<0||j<0||i>=w-1||j>=419)return heightAt(x,z);
  const a=u-i,b=v-j,k=i+j*w,h=heights;
  return a+b<=1?h[k]*(1-a-b)+h[k+1]*a+h[k+w]*b:
    h[k+w+1]*(a+b-1)+h[k+w]*(1-a)+h[k+1]*(1-b);
};

// Fly upriver, bank sharply into the side wood, climb above the canopy,
// rotate into landscape and back down the centre of the valley.
function pose(n){
  const t=n/30;
  const leg=Math.max(0,n-168),d=n<168?3.56*n:3.56*168+89*Math.sin(leg/20)-3.98*Math.max(0,leg-56);
  const across=5.6*Math.sin(n*.061)+Math.min(193,leg*1.61)-Math.max(0,leg-121)*1.97;
  const x=485.731-d*.29552+across*.95534,z=14150-d*.95534-across*.29552;
  const y=floor(x,z)+3.45+1.2*Math.sin(n*.067)+37.9*Math.min(1,leg/45,Math.max(0,(379-n)/43));
  const yaw=-.3+.071*Math.sin(n*.095)+Math.PI*Math.min(1,leg/57)+Math.sin(leg*.037)*.38;
  const heading=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw));
  const camera=new T.PerspectiveCamera(77+4.5*Math.sin(t*.8),n>=232&&n<319?844/390:390/844,.16,26700);
  camera.position.set(x,y+1.45,z).addScaledVector(heading,n%133<64?-7.5:0);
  camera.rotation.set(-.151-.09*Math.sin(t),-yaw,.17*Math.sin(t*.72),'YXZ');
  camera.updateMatrixWorld();
  return {x,y,z,time:t,reduced:false,camera};
}
const states=Array.from({length},(_,i)=>pose(i));
const cell=(s,w)=>Math.floor(s.x/w)*65536+Math.floor(s.z/w);
const phases=states.map((s,i)=>!i?'entry':cell(s,128)!==cell(states[i-1],128)?'stand':
  cell(s,12)!==cell(states[i-1],12)?'patch':'steady');

function sample({makeForest,Stands,woodland},quality,copies){
  const shade=woodland(sun),stands=new Stands(),group=new T.Group();
  const forest=makeForest(group,quality,[new T.Texture(),new T.Texture(),new T.Texture()],stands,shade,floor);
  const meshes=[];
  const times=[],main=[],counts=[],faces=[],uploads=[];
  const versions=new Map();
  const elapsed=process.threadCpuUsage??process.cpuUsage;
  if(copies){copies.count=0;copies.bytes=0;}
  for(let i=0;i<states.length;i++){
    const ticks=elapsed(),stamp=performance.now();
    forest.update(states[i]);
    times.push(performance.now()-stamp);
    const delta=elapsed(ticks);
    main.push((delta.user+delta.system)/1000);
    if(!i)group.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh);});
    let draws=0,tri=0,bytes=0;
    for(const m of meshes){
      if(!m.visible)continue;
      const n=m.geometry.instanceCount??m.count??0;
      assert(n<=(m.instanceMatrix?.count??Infinity));
      if(!n)continue;
      draws++;tri+=n*m.geometry.index.count/3;
      for(const attr of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.launchPoint]){
        if(!attr||versions.get(attr)===attr.version)continue;
        versions.set(attr,attr.version);
        bytes+=4*(attr.updateRanges.length?attr.updateRanges.reduce((a,b)=>a+b.count,0):attr.array.length);
      }
    }
    counts.push(draws);faces.push(tri);uploads.push(bytes);
  }
  forest.dispose();shade.dispose();
  assert.equal(stands.lots.size,0);assert.equal(group.children.length,0);
  return {times,main,counts,faces,uploads};
}
function summary(values){
  const a=[...values].sort((x,y)=>x-y),round=x=>Math.round(x*1000)/1000;
  const q=x=>round(a[Math.round((a.length-1)*x)]??0);
  return {n:a.length,mean:round(a.reduce((t,v)=>t+v,0)/(a.length||1)),median:q(.5),p95:q(.95),max:q(1),
    above33:a.filter(x=>x>1000/30).length};
}
const result={};
// Run this counter in a separate Node invocation. Counting Float32Array
// slice copies is deliberately narrower than measuring the entire heap.
if(process.argv.includes('--copies')){
  const slice=Float32Array.prototype.slice;
  const counters={};
  try{
    Float32Array.prototype.slice=function(...args){
      const copy=slice.call(this,...args);
      counters.count++;counters.bytes+=copy.byteLength;
      return copy;
    };
    for(const quality of tiers){
      let baseline;
      for(const build of imports){
        const row=sample(build,quality,counters);
        const same=baseline&&['faces','uploads','counts'].every(k=>row[k].every((v,i)=>v===baseline[k][i]));
        result[quality+'-'+build.label]={frames:length,...counters,sameRenderCounts:same};
        baseline??=row;
      }
    }
  }finally{Float32Array.prototype.slice=slice;}
  console.log(result);
  fs.writeFileSync(path.join(out,'copies.json'),JSON.stringify(result,null,2)+'\n');
  process.exit(0);
}
for(const quality of tiers){
  const data={};
  for(const build of imports){data[build.label]=[];sample(build,quality);}
  for(let run=0;run<passes;run++){
    for(const build of run%2?[...imports].reverse():imports){
      const sampleData=sample(build,quality);
      data[build.label].push(sampleData);
    }
  }
  for(const [label,list] of Object.entries(data)){
    const key=quality+'-'+label;
    const sums={clock:process.threadCpuUsage?'thread ms':'process ms'};
    for(const [clock,source] of [['cpu','main'],['wall','times']]){
      const slice=phase=>summary(list.flatMap(a=>a[source].filter((v,i)=>phases[i]===phase)));
      sums[clock]={steady:slice('steady'),patch:slice('patch'),stand:slice('stand'),
        overall:summary(list.flatMap(a=>a[source].slice(1))),entry:slice('entry')};
    }
    for(const name of ['counts','faces','uploads']){
      for(const pass of list.slice(1))assert.deepEqual(pass[name],list[0][name],'non-repeatable '+name);
      const a=summary(list[0][name]);delete a.above33;sums[name]=a;
    }
    result[key]=sums;
    console.log(key,JSON.stringify(sums));
    const raw=['frame,phase,calls,triangles,buffer_bytes,'+list.flatMap((_,j)=>
      ['run'+(j+1)+'_ms','run'+(j+1)+'_cpu_ms']).join(',')];
    for(let i=0;i<length;i++)raw.push([i,phases[i],list[0].counts[i],list[0].faces[i],list[0].uploads[i],
      ...list.flatMap(row=>[row.times[i].toFixed(5),row.main[i].toFixed(5)])].join(','));
    fs.writeFileSync(path.join(out,key+'.csv'),raw.join('\n')+'\n');
  }
}
fs.writeFileSync(path.join(out,'stream.json'),JSON.stringify(result,null,2)+'\n');
