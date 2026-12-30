// node tests/urban-horizon.mjs [path/to/R8/game]
// A rising, banked nose can see low terrain where the far edge of the DEM
// fades out. Compare every triangle that crosses a view plane with the
// unculled mesh, both in the sky camera and reflected through the sea.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from '../vendor/three/three.module.js';
import {mappedTerrain} from '../js/cities/geo-terrain.js';

const previous=process.argv[2]&&(await import(pathToFileURL(resolve(process.argv[2],'js/cities/geo-terrain.js')))).mappedTerrain;
const side=1025,pitch=32;
const heights=Float32Array.from({length:side*side},(_,i)=>{
  const x=i%side,z=Math.floor(i/side);
  return 600+210*Math.sin(x*.021+z*.063)+182*Math.cos(.018*x-.041*z)+147*Math.sin(.097*z);
});
function create(id,quality,make=mappedTerrain){
  const extent=id==='hollywood'?14336:12288;
  const field={side,pitch,extent,heights,walks:new Uint8Array(1),atlas:()=>new T.Texture()};
  const root=new T.Group(),mat={shader:()=>new T.MeshBasicMaterial()};
  const floor=make({root,field,quality,id,mat});
  assert.equal(root.children.length,1);
  const {geometry,material}=root.children[0];
  return {floor,geometry,extent,clean(){floor.dispose();geometry.dispose();material.dispose();}};
}
const pitchTexel=p=>Math.min(side-1,Math.max(0,p/pitch+512));
function terrainY(x,z,extent){
  const u=Math.max(0,Math.min(1,(Math.max(Math.abs(x),Math.abs(z))-extent)/(16384-extent)));
  return heights[pitchTexel(x)+side*pitchTexel(z)]*(1-u*u*(3-2*u));
}
function check(id,quality){
  const {floor,geometry:g,extent,clean}=create(id,quality);
  const {joint,position:p}=g.attributes;
  const count=g.index.count;
  const all=g.index.array.slice();
  const limit=id==='hollywood'?13800:11760;
  const first=joint.array.findIndex((v,i)=>!(i%2)&&v<0)/2;
  assert(first>0);
  if(previous){
    const saved=create(id,quality,previous),old=saved.geometry;
    assert.equal(old.attributes.position.count,p.count);
    assert.deepEqual(old.index.array,all);
    assert.deepEqual(old.attributes.position.array.subarray(0,first*3),p.array.subarray(0,first*3));
    assert.deepEqual(old.attributes.joint.array.subarray(0,first*2),joint.array.subarray(0,first*2));
    saved.clean();
  }
  let longest=0,mirror=0;
  for(let i=first;i<p.count;i+=2){
    const a=Math.hypot(p.getX(i),p.getZ(i)),b=Math.hypot(p.getX(i+1),p.getZ(i+1));
    assert(b-a>1000);
    assert(joint.getY(i+1)>=0&&joint.getY(i+1)<=1);
    for(let k=i;k<=i+1;k++){
      const far=Math.hypot(p.getX(k),p.getZ(k))+.2*(limit+18);
      longest=Math.max(longest,Math.hypot(far,5818-p.getY(k)));
      mirror=Math.max(mirror,Math.hypot(far,5818+p.getY(k)));
    }
  }
  assert(longest<26700);
  // The main camera fits even before applying the far-range depth offset.
  // For a mirror 5.8 km below the sea, also check the projected depth at
  // the longest ray. The third-person .22 m near clip is the tightest.
  if(quality!=='low'){
    const near=.22,far=26700,bias=3.58e-7;
    const depth=(far+near-2*far*near/mirror)/(far-near)-bias;
    assert(depth<1,id+' mirror depth '+depth);
  }
  const camera=new T.PerspectiveCamera(75,390/844,.22,26700);
  const frustum=new T.Frustum(),bits=new Uint8Array(p.count),reflection=new Uint8Array(p.count);
  function outcode(x,y,z){
    let code=0,j=1;
    for(const plane of frustum.planes){
      const n=plane.normal;
      if(n.x*x+n.y*y+n.z*z+plane.constant<0)code|=j;
      j<<=1;
    }
    return code;
  }
  let checked=0;
  for(let i=0;i<18;i++){
    const radius=[0,8201,limit][i%3],yaw=1.89*i-.53;
    const x=Math.sin(yaw)*radius,y=i%2?5809:31+57*i,z=-Math.cos(yaw)*radius;
    camera.position.set(x,y,z);
    camera.aspect=(i&2)?390/844:844/390;
    camera.updateProjectionMatrix();
    camera.lookAt(x+Math.sin(yaw+.37),y+Math.cos(i*.78)*.51,z-Math.cos(yaw+.37));
    camera.rotateZ(Math.sin(i*.4)*.43);
    floor.update(x,z,camera);
    const ox=Math.round(x/128)*128,oz=Math.round(z/128)*128;
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let v=0;v<p.count;v++){
      const a=joint.getX(v),b=joint.getY(v),rear=a<0;
      const vx=p.getX(v)+(rear?x*.8:ox),vz=p.getZ(v)+(rear?z*.8:oz);
      const h=rear?p.getY(v):(terrainY(vx+a,vz+b,extent)+terrainY(vx-a,vz-b,extent))/2;
      bits[v]=outcode(vx,h,vz);reflection[v]=outcode(vx,-h,vz);
    }
    const m=Math.min(count,g.drawRange.count),active=g.index.array;
    let next=0;
    for(let j=0;j<count;j+=3){
      const a=all[j],b=all[j+1],c=all[j+2];
      if(next<m&&active[next]===a&&active[next+1]===b&&active[next+2]===c){next+=3;continue;}
      if(!(bits[a]&bits[b]&bits[c]))assert.fail(id+' missing '+j+' at pose '+i);
      if(quality!=='low'&&!(reflection[a]&reflection[b]&reflection[c]))assert.fail(id+' missing reflected '+j);
      checked++;
    }
    assert.equal(next,m);
  }
  clean();
  return {id,quality,triangles:count/3,checked,maxRange:Math.round(longest),
    maxMirrorRange:quality==='low'?null:Math.round(mirror)};
}
for(const id of ['taipei','shanghai','tokyo','hollywood']){
  for(const quality of ['low','medium','high'])console.log(JSON.stringify(check(id,quality)));
}
