// node tests/urban-order.mjs /path/to/d860551/05_skybound_riders
// node tests/urban-order.mjs /path/to/H5/05_skybound_riders --exact-ties
// Test both sides of all eight thresholds, 1 mm from each cut. R5.4
// subtracts the tile allowance from Math.hypot. R8 onwards compares the
// squared distance directly. A tie can round differently between them.
// When comparing two builds with squared thresholds, test equality too.
// Compare the same box records through all eight LOD thresholds. Turning,
// rolling, mirroring and crossing a negative tile seam must not change the
// set of records drawn by either material. Only the near draw order varies.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from '../vendor/three/three.module.js';
import {mappedBlocks} from '../js/cities/geo-blocks.js';

const exact=process.argv.includes('--exact-ties');
const base=process.argv.slice(2).find(a=>!a.startsWith('--'))||process.env.SR_BASE;
assert(base,'Pass the previous game directory');
const previous=(await import(pathToFileURL(resolve(base,'js/cities/geo-blocks.js')))).mappedBlocks;
const sites=[];
// Include a long row of mutually obscuring buildings supplied back to front.
for(let k=0;k<24;k++)sites.push([730-28*k,416,16,16,0,100,1,4]);
for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
  for(let k=0;k<(Math.abs(i)+Math.abs(j)<3?83:9);k++){
    const x=i*768+4+k*41%751,z=j*768+7+k*73%749;
    const turn=(4973*k+7271*(i+6))%65536;
    sites.push([x,z,6+k%41,9+k%29,turn,4+k*13%102,1+k%3,0]);
  }
}
const records=new DataView(new ArrayBuffer(sites.length*14));
for(const [i,[x,z,w,d,turn,h,kind,flag]] of sites.entries()){
  const p=i*14;
  records.setInt16(p,x*2,true);records.setInt16(p+2,z*2,true);
  records.setUint16(p+4,w*4,true);records.setUint16(p+6,d*4,true);
  records.setUint16(p+8,turn,true);records.setUint16(p+10,h*4,true);
  records.setUint8(p+12,kind);records.setUint8(p+13,flag);
}
const field={count:sites.length,records,land:()=>68,ground:(x,z)=>10+5*Math.cos(.02*x-.003*z)};
async function build(api,quality){
  const root=new T.Group(),physical=[];
  const ctx={id:'taipei',quality,seed:45291,field,root,yieldIfBusy:async()=>{},
    mat:{shader:()=>new T.MeshBasicMaterial()},horizon:{texture:null,footprint(){}},
    collision:{surveyBoxes:()=>(...args)=>physical.push(args)}};
  const blocks=await api(ctx);
  assert.equal(root.children.length,2);
  return {root,physical,blocks};
}
function snapshot(mesh){
  if(!mesh.visible)return [];
  const g=mesh.geometry,a=g.attributes.site.data.array;
  const b=Buffer.from(a.buffer,a.byteOffset,40*g.instanceCount),list=[];
  for(let i=0;i<b.length;i+=40)list.push(b.toString('latin1',i,i+40));
  return list;
}
function line(mesh){
  const a=mesh.geometry.attributes.site.data.array;
  let front=Infinity,layers=0;
  for(let i=0;i<mesh.geometry.instanceCount*10;i+=10){
    if(a[i+2]===416&&a[i]>16&&a[i]<front){front=a[i];layers++;}
  }
  return {front,layers};
}
const camera=new T.PerspectiveCamera(82,390/844,.22,26700);
for(const quality of ['low','medium','high']){
  const a=await build(previous,quality),b=await build(mappedBlocks,quality);
  assert.deepEqual(a.physical,b.physical);
  let poses=0,verified=0;
  function compare(x,z,cam){
    a.blocks.update(x,z,cam);b.blocks.update(x,z,cam);
    for(let k=0;k<2;k++){
      const old=snapshot(a.root.children[k]),next=snapshot(b.root.children[k]);
      verified+=old.length;
      if(k===0){old.sort();next.sort();}
      assert.deepEqual(next,old,quality+' pose '+poses+' batch '+k);
    }
    poses++;
  }
  compare(12,416);
  const original=line(a.root.children[0]),ordered=line(b.root.children[0]);
  assert.equal(ordered.front,original.front);assert.equal(ordered.layers,1);
  assert(original.layers>ordered.layers);
  for(let i=0;i<72;i++){
    if(!exact&&i>=8&&i<16)continue;
    const k=i%8,angle=i*.75,edge=(i%3-1)*768;
    const far=quality==='low'?.86:quality==='high'?1.13:1;
    const threshold=[9750,7100,5300,3700,2850,1940,1250,640][k]*far+768*.707;
    const x=i<24?384-threshold+(Math.floor(i/8)-1)*.001:edge+[-.01,0,.01,70,380,404,-70,760][k];
    const z=i<24?384:Math.sin(angle)*1620;
    const y=i%5===0?5780:12+i%7*17;
    camera.aspect=(i&2)?844/390:390/844;
    camera.updateProjectionMatrix();camera.position.set(x,y,z);
    camera.lookAt(x+Math.sin(angle),y+.41*Math.cos(angle*.19),z-Math.cos(angle));
    camera.rotateZ(Math.cos(i*.17)*.53);compare(x,z,camera);
    if(i%8===0){compare(x+69.999,z);compare(x+70,z);}
  }
  compare(-.01,-.01);compare(769,769);compare(12,416);
  assert.deepEqual(line(b.root.children[0]),ordered);
  console.log({quality,poses,verified,front:ordered.front,layers:[original.layers,ordered.layers]});
  a.blocks.dispose();b.blocks.dispose();
}
