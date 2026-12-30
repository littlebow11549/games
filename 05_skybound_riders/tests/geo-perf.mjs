// CPU only, from the game directory. Snapshot the two JS sources before editing:
// mkdir -p /tmp/sr-before && cp js/cities/{geo-blocks,colliders}.js /tmp/sr-before
// node --expose-gc tests/geo-perf.mjs [tokyo|all] [low|medium|high|all] [/tmp/sr-before]
// Optional third argument replays the saved pair against the same field, sites,
// camera sweep, materials and probes, and verifies output digests in both runs.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {geoField} from '../js/cities/geo-field.js';
import {sunsetHorizon} from '../js/cities/geo-sun.js';
import {parcels} from '../js/cities/parcels.js';
import {cities} from '../js/atlas/cities.js';
import {taiwanSites,taiwanExtras} from '../js/cities/landmarks/taiwan-sites.js';
import {profiles} from '../js/cities/profiles.js';
import {mappedBlocks} from '../js/cities/geo-blocks.js';
import {colliders} from '../js/cities/colliders.js';
const [city='tokyo',level='low',baseline]=process.argv.slice(2);
assert(global.gc,'Use node --expose-gc');
async function previous(file){
  const source=readFileSync(resolve(baseline,file),'utf8')
    .replace(/from '([.][^']+)'/g,(_,link)=>"from '"+new URL(link,pathToFileURL(resolve('js/cities',file)))+"'");
  return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
const before=baseline&&{...await previous('geo-blocks.js'),...await previous('colliders.js')};
// Let V8 finish sweeping the prior scene's array buffers before sampling.
async function collect(){
  for(let i=0;i<3;i++){
    global.gc();
    await new Promise(resolve=>setImmediate(resolve));
  }
}
const memory=()=>{const m=process.memoryUsage();return m.heapUsed+m.arrayBuffers;};
const mib=n=>+(n/1048576).toFixed(2);
const ms=n=>+(n/1000).toFixed(3);
const cpu=t=>{const v=process.cpuUsage(t);return v.user+v.system;};
const reader=url=>{const b=gunzipSync(readFileSync(url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
async function measure(api,id,quality,field){
  const root=new T.Group(),collision=api.colliders();
  const horizon=sunsetHorizon(field.extent,profiles[id].sun);
  const custom=parcels(id,id==='taipei'?[...taiwanSites,...taiwanExtras]:cities[id].places);
  const mat={shader:()=>new T.MeshBasicMaterial()};
  const eye=new T.PerspectiveCamera(72,9/16,.3,30000);
  const digest=createHash('sha256');
  await collect();
  const start=memory();
  let peak=start,prev=process.cpuUsage(),maxChunk=0;
  function sample(){
    maxChunk=Math.max(maxChunk,cpu(prev));peak=Math.max(peak,memory());prev=process.cpuUsage();
  }
  const t0=process.cpuUsage();
  const blocks=await api.mappedBlocks({root,field,id,quality,mat,collision,horizon,custom,seed:45291,yieldIfBusy:sample});
  sample();
  const load=cpu(t0);
  await collect();
  const held=memory();
  digest.update(horizon.texture.image.data);
  const frames=[],visible=[];
  for(const {x,y,z,yaw,pitch} of cities[id].starts){
    for(let j=-1;j<40;j++){
      const xx=x+j*5,zz=z+j*8,angle=yaw+j*.147;
      eye.position.set(xx,y+j*.5,zz);
      eye.aspect=j<20?9/16:16/9;
      eye.updateProjectionMatrix();
      eye.lookAt(xx+Math.sin(angle),y+j*.5+Math.sin(pitch),zz-Math.cos(angle));
      eye.rotateZ(.24*Math.sin(j*.18));
      const start=performance.now();
      blocks.update(xx,zz,j<0?undefined:eye);
      if(j>=0)frames.push(performance.now()-start);
      for(const {geometry:g,visible:shown} of root.children){
        const n=shown?g.instanceCount:0;
        digest.update(String(n)+':');
        if(n)digest.update(g.attributes.site.data.array.subarray(0,10*n));
        visible.push(n);
      }
    }
  }
  const gpuInput=root.children.reduce((n,m)=>n+(m.geometry.attributes.site?.data.array.byteLength||0),0);
  // Exercise mixed query shapes as well as registered surveyed boxes.
  collision.beam([-8,25,-12],[11,36,22],3,'beam');
  collision.box(0,3,0,7,6,20,.4,'deck');
  collision.disc(0,-2,0,2,18,'post');
  const hits=new Float64Array((field.count+128)*2);
  const t1=process.cpuUsage();
  let total=0;
  for(let k=0;k<field.count+128;k++){
    const r=field.records,p=k*14;
    const x=k>=field.count?k-field.count-64:r.getInt16(p,true)*.5;
    const z=k>=field.count?0:r.getInt16(p+2,true)*.5;
    const y=k>=field.count?k%33:field.ground(x,z)+r.getUint16(p+10,true)*.25;
    const v=collision.probe(x+(k%7-3)*4,y+(k%5-2)*.8,z+(k%11-5)*2.5,1.6);
    if(v){
      hits[2*k]=v.top;hits[2*k+1]=['building','beam','deck','post'].indexOf(v.kind)+1;total++;
    }
  }
  const queries=cpu(t1);
  digest.update(hits);
  frames.sort((a,b)=>a-b);
  blocks.dispose();collision.clear();horizon.texture.dispose();
  assert.equal(root.children.length,0);
  assert.equal(collision.probe(0,10,0),null);
  const stats={id,quality,buildings:blocks.num,loadCPUms:ms(load),maxChunkCPUms:ms(maxChunk),
    peakMiB:mib(peak-start),retainedMiB:mib(held-start),instanceCapacityMiB:mib(gpuInput),
    frameMedianMS:+frames[frames.length>>1].toFixed(3),frame95MS:+frames[Math.floor(.95*frames.length)].toFixed(3),
    probeCPUms:ms(queries),total,instances:visible.reduce((a,b)=>a+b,0),hash:digest.digest('hex')};
  console.log(JSON.stringify(stats));
  return stats.hash;
}
for(const id of city==='all'?Object.keys(cities):[city]){
  const field=await geoField(reader,undefined,id);
  for(const quality of level==='all'?['low','medium','high']:[level]){
    const current={mappedBlocks,colliders};
    const runs=before?[before,current]:[current];
    let prev;
    for(const run of runs){
      const hash=await measure(run,id,quality,field);
      if(prev)assert.equal(hash,prev,id+' '+quality+' mismatch');
      prev=hash;
    }
  }
}
