// Offline, Node 24+ from 05_skybound_riders. Wall time for world.update()
// plus CPU per batch of 12 poses including 9 collision probes each.
// Alternate the order every batch, so shared host load cannot move an
// entire version to a different time. No renderer or device FPS here.
// node --expose-gc tests/urban-budget.mjs all low [path/to/old/game]
// SR_REPEAT=3 adds runs in alternating order. Compare to a pristine game.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from '../vendor/three/three.module.js';
import {mappedCity} from '../js/cities/geo-city.js';
const [which='all',quality='low',oldDir]=process.argv.slice(2);
const old=oldDir&&(await import(pathToFileURL(resolve(oldDir,'js/cities/geo-city.js')))).mappedCity;
const read=url=>{const b=gunzipSync(readFileSync(url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
const usage=process.threadCpuUsage;
assert(usage&&global.gc,'Use node 24+ --expose-gc');
const micros=t=>{const a=usage(t);return a.user+a.system;};
// Track buffers reachable by scene geometry and uniform textures only.
// Process RSS and deferred garbage collection cannot isolate one world.
function storage(root){
  let mesh=0,textures=0;
  const counted=new Set();
  function unique(array){
    const b=array?.buffer;
    if(!b||counted.has(b))return 0;
    counted.add(b);return b.byteLength;
  }
  root.traverse(o=>{
    if(o.geometry){
      mesh+=unique(o.geometry.index?.array);
      for(const a of Object.values(o.geometry.attributes))mesh+=unique(a.array);
      mesh+=unique(o.instanceMatrix?.array)+unique(o.instanceColor?.array);
    }
    for(const u of Object.values(o.material?.uniforms||{})){
      if(u.value?.isTexture)textures+=unique(u.value.image?.data);
    }
  });
  return {meshBytes:mesh,textureBytes:textures};
}
const sites={
  taipei:[829.496,19,-493.636,1.591025],shanghai:[-2567.047,19,-269.8,1.153206],
  tokyo:[-239,39.36,-530,-2.881],hollywood:[11083,94.44,227,-.908]
};
const seed=45291,rounds=Number(process.env.SR_REPEAT||1);
function report(samples){
  const a=samples.sort((x,y)=>x-y);
  const ranks=Object.fromEntries([50,95,99,100].map(p=>['p'+p,a[Math.ceil(a.length*p*.01)-1]]));
  return {count:a.length,mean:Math.round(a.reduce((x,y)=>x+y,0)/a.length),...ranks};
}
async function collect(){
  // Give V8 a full turn to release the previous world's ArrayBuffers.
  for(let i=0;i<3;i++){
    global.gc();
    await new Promise(resolve=>setImmediate(resolve));
  }
}
async function build(id,api){
  await collect();
  const view=new PerspectiveCamera(80,390/844,.22,24000);
  const t0=usage();
  const world=await api(id,quality,seed,read);
  const buildMS=micros(t0)*.001;
  await collect();
  const hits=[],batches=[];
  const data={cruise:[],turn:[],cross:[],snap:[]},wall=[];
  const counts={boxes:world.count,routes:world.routeCount,decks:world.roads.decks,piers:world.roads.piers};
  const v={x:0,z:0,y:0,camera:view,reduced:false,time:0};
  function update(x,y,z,yaw,bank,grade,t,stage){
    view.position.set(x,y,z);
    view.lookAt(x+Math.sin(yaw),y+grade,z-Math.cos(yaw));
    view.rotateZ(bank);
    v.x=x;v.y=y;v.z=z;v.time=t/30;
    const t0=performance.now();
    world.update(v);
    const elapsed=Math.round((performance.now()-t0)*1000);
    if(stage){
      wall.push(elapsed);data[stage].push(elapsed);
      for(let j=-4;j<=4;j++){
        const hit=world.probe(x+3*j,y-13,z-j,1.65);
        hits.push(hit?.kind??null,hit?.top??null);
      }
      hits.push(world.heightAt(x,z),world.waterAt(x,z));
    }
  }
  function run(poses,warmup){
    const t=usage();
    for(const pose of poses)update(...pose);
    if(!warmup)batches.push(Math.round(micros(t)/poses.length));
  }
  function print(){
    const cpuWindowUS=report(batches);
    const stats={id,quality,version:api===old?'base':'candidate',...counts,surfacePieces:world.roads.surface,
      buildMS:+buildMS.toFixed(1),...storage(world.root),frames:wall.length,
      sweepCPUusPerPose:cpuWindowUS.mean,wallUS:report(wall),cpuWindowUS};
    for(const [key,values] of Object.entries(data))stats[key]=report(values);
    console.log(JSON.stringify(stats));
  }
  return {world,view,counts,update,run,print,hits};
}
async function measure(id,apis){
  const runs=[];
  for(const api of apis)runs.push(await build(id,api));
  const {world}=runs[0];
  for(const run of runs)assert.deepEqual(run.counts,runs[0].counts);
  const {x:x0,y:y0,z:z0,yaw:yaw0}=world.departures[0];
  const {x:x2,y:y2,z:z2,yaw:yaw2}=world.departures[2];
  const sweep=[[x0,y0,z0,yaw0],sites[id],[x2,y2,z2,yaw2]];
  // Warm road buffers and JIT compilation before comparing continuous
  // movement, changing heading, and crossing a terrain ring anchor.
  for(const n of [-1,0,1,2]){
    const [u,h,w,angle]=sweep[Math.max(0,n)];
    let x=u,z=w,lastX=x,lastZ=z;
    for(const run of runs){
      run.view.aspect=n===2?844/390:390/844;
      run.view.updateProjectionMatrix();
      run.update(x,h,z,angle,0,0,0);
    }
    const poses=[];
    for(let i=1;i<=240;i++){
      const stationary=i>200;
      const step=stationary?0:i<80?4:10;
      const nextX=x+Math.sin(angle)*step,nextZ=z-Math.cos(angle)*step;
      const snap=Math.round(x/128)!==Math.round(nextX/128)||Math.round(z/128)!==Math.round(nextZ/128);
      x=nextX;z=nextZ;
      const y=h+Math.abs(Math.sin(i*.022))*42;
      const turn=stationary?(i-200)*Math.PI/20:Math.sin(i*.043)*.35;
      const cross=(x-lastX)**2+(z-lastZ)**2>=70*70;
      if(cross){lastX=x;lastZ=z;}
      const stage=n<0?null:stationary?'turn':snap?'snap':cross?'cross':'cruise';
      const bank=Math.sin(i*.07)*.31,grade=Math.cos(i*.017)*.14;
      poses.push([x,y,z,angle+turn,bank,grade,i,stage]);
      if(poses.length<12)continue;
      for(let j=0;j<runs.length;j++){
        const run=runs[i%24?runs.length-1-j:j];
        run.run(poses,n<0);
      }
      poses.length=0;
    }
  }
  // Every probe must agree even when scene culling, road paint, or the
  // visibility of a planted island changed.
  for(const run of runs)assert.deepEqual(run.hits,runs[0].hits,id+' physical state diverged');
  for(const run of runs){
    run.print();run.world.dispose();
    assert.equal(run.world.root.children.length,0);
  }
  runs.length=0;
}
for(const id of which==='all'?Object.keys(sites):[which]){
  for(let r=0;r<rounds;r++){
    const apis=old?[old,mappedCity]:[mappedCity];
    if(r%2)apis.reverse();
    await measure(id,apis);
  }
}
