// node tests/urban-rings.mjs /path/to/d860551/05_skybound_riders
// At mountain/shore seams and the DEM edge, compare every visible index
// against the uncached height lookup. Camera includes bank and reflection.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {mappedTerrain} from '../js/cities/geo-terrain.js';
const base=process.argv[2]||process.env.SR_BASE;
assert(base,'Pass a pristine game directory (see top of file)');
const old=(await import(pathToFileURL(resolve(base,'js/cities/sightlines.js')))).terrainSightlines;
const side=1025;
const heights=Float32Array.from({length:side*side},(_,i)=>{
  const x=i%side,z=Math.floor(i/side);
  const h=720+620*Math.sin(x*.051+z*.023)+470*Math.cos(z*.024-x*.016);
  return Math.max(-31,h+134*Math.sin(x*.17+z*.14));
});
const field={pitch:32,side,heights,walks:new Uint8Array(1),atlas:()=>new T.Texture()};
function selected(g){
  return g.index.array.subarray(0,Math.min(g.index.count,g.drawRange.count));
}
for(const quality of ['low','medium','high']){
  const root=new T.Group(),mat={shader:()=>new T.MeshBasicMaterial()};
  const floor=mappedTerrain({root,field,quality,id:'taipei',mat});
  const active=root.children[0].geometry;
  const first=active.index.array.findIndex(i=>active.attributes.joint.getX(i)<0);
  assert(first>0);
  const ref=active.clone(),check=old(ref,field,first,quality!=='low');
  const camera=new T.PerspectiveCamera(69,390/844,.22,24000);
  let indices=0;
  const baseline=[],candidate=[];
  function verify(i){
    const a=selected(active),b=selected(ref);
    assert.equal(a.length,b.length,quality+' triangles at pose '+i);
    assert.deepEqual(a,b,quality+' index order at pose '+i);
    indices+=a.length;
  }
  const run=(list,step)=>{const t=performance.now();step();list.push((performance.now()-t)*1000);};
  const poses=216;
  for(let i=0;i<poses;i++){
    const radius=[0,220,1451,9400,11760,13800,15250,16384,16920][Math.floor(i/24)];
    const x=i===0?11083:radius*Math.cos(i*.53)+128*(i%5-2)+63.97;
    const z=i===0?227:radius*Math.sin(i*.53)+128*(i%3-1)-64.03;
    const y=10+(i%13)**2*31;
    camera.aspect=i%2?390/844:844/390;
    camera.updateProjectionMatrix();
    camera.position.set(x,y,z);
    camera.lookAt(x+Math.sin(i*.46),y+.64*Math.cos(i*.24),z-Math.cos(i*.46));
    camera.rotateZ(Math.sin(i*.47)*.52);
    const oldStep=()=>check(camera,Math.round(x/128)*128,Math.round(z/128)*128);
    const newStep=()=>floor.update(x,z,camera);
    if(i%2){run(baseline,oldStep);run(candidate,newStep);}
    else{run(candidate,newStep);run(baseline,oldStep);}
    verify(i);
  }
  floor.update(0,0,null);check(null,0,0);verify('unculled');
  const median=a=>Math.round(a.slice(24).sort((a,b)=>a-b)[Math.floor((poses-24)/2)]);
  console.log({quality,poses,indices,baselineMedianUS:median(baseline),candidateMedianUS:median(candidate)});
  floor.dispose();active.dispose();ref.dispose();root.children[0].material.dispose();
}
