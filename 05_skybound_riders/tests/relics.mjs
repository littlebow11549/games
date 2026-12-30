// Reuse the shipping simulation, disposal, radius, alignment and projection
// checks with only the art query changed. No synthetic imports in game code.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {items} from '../js/config.js';
import {disposeTree} from '../js/math.js';
globalThis.location={search:'?lang=en&art=celestial'};
try{await import('./pickups.mjs');}finally{delete globalThis.location;}
const {makePickups}=await import('../js/pickups.js');
const keys=Object.keys(items);
const legacy=new T.Group(),candidate=new T.Group();
const old=makePickups(legacy,false),update=makePickups(candidate);
const camera=new T.PerspectiveCamera(81,390/844,.22,26700);
assert.equal(candidate.children.length,6);
assert.equal(candidate.children[0].material,candidate.children[4].material);
const triangles={};
let bytes=0,maxDepth=0;
for(const key of keys){
  const g=candidate.getObjectByName('pickup-'+key).geometry;
  const p=g.attributes.position;
  triangles[key]=p.count/3;
  bytes+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);
  g.computeBoundingBox();
  assert.notEqual(p.count,legacy.getObjectByName('pickup-'+key).geometry.attributes.position.count);
  // Every edge, including the back of each spark and pole, must belong to
  // exactly two facets traversed in opposite directions. Quantize tiny sine
  // errors at the endpoints of the magnet's semicircle.
  const edges=new Map();
  const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(',');
  for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){
    const a=vertex(i+j),b=vertex(i+(j+1)%3),edge=a<b?a+'|'+b:b+'|'+a;
    const winding=edges.get(edge)||[];
    winding.push(a<b?1:-1);edges.set(edge,winding);
  }
  for(const [edge,w] of edges){
    assert(w.length===2&&w[0]===-w[1],key+' open or reversed edge '+edge);
  }
}
const xyz=new T.Vector3(),matrix=new T.Matrix4();
for(const [w,h,fov] of [[320,568,95],[844,390,64],[390,844,81],[1366,768,73]]){
  camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix();
  for(let step=0;step<48;step++){
    const a=step*Math.PI/24;
    camera.position.set(2473*Math.sin(a),187+step,4984*Math.cos(a));
    camera.rotation.set(.44*Math.cos(2*a),a,-.32*Math.sin(3*a),'YXZ');
    camera.updateMatrixWorld();
    const cargo=Array.from({length:8},(_,i)=>{
      const d=[-2,11,38,63,104,245,860,900][i];
      xyz.set((i-4)*.058*d,0,-d).applyMatrix4(camera.matrixWorld);
      return Object.freeze({...xyz,key:keys[(step+i)%5],phase:i*.94});
    });
    const t=step/17,reduced=step%7===0;
    old(cargo,camera,t,reduced);update(cargo,camera,t,reduced);
    for(const m of candidate.children){
      const b=legacy.getObjectByName(m.name);
      assert.equal(m.visible,b.visible);
      assert.equal(m.count,b.count);
      assert.deepEqual(m.instanceMatrix.array,b.instanceMatrix.array);
      if(m.instanceColor)assert.deepEqual(m.instanceColor.array,b.instanceColor.array);
      else for(let n=0;n<m.count;n++){
        // A conservative bound on the back of this entire view-space box.
        // The glow should never bisect it under normal steering and roll.
        m.getMatrixAt(n,matrix);
        matrix.premultiply(camera.matrixWorldInverse);
        const e=matrix.elements,{min,max}=m.geometry.boundingBox;
        const depth=[2,6,10].reduce((d,j,k)=>d-e[j]*(e[j]<0?max:min).getComponent(k),0);
        maxDepth=Math.max(maxDepth,depth/matrix.getMaxScaleOnAxis());
      }
    }
  }
}
// Project each moving silhouette on the centreline. A contact-range item
// must leave room to steer. A distant item must still read on a small phone.
camera.position.set(0,0,0);camera.rotation.set(0,0,0);camera.updateMatrixWorld();
const projection=[];
for(const [w,h,fov] of [[320,568,95],[390,844,81],[844,390,64]]){
  camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix();
  for(const d of [15,38,245,860]){
    const cargo=keys.map((key,i)=>({x:0,y:0,z:-d,key,phase:i*.981}));
    let minWidth=Infinity,maxSide=0;
    for(let frame=0;frame<24;frame++){
      update(cargo,camera,frame*.35,false);
      for(const k of keys){
        const mesh=candidate.getObjectByName('pickup-'+k),p=mesh.geometry.attributes.position;
        mesh.getMatrixAt(0,matrix);matrix.premultiply(camera.projectionMatrix);
        let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
        for(let i=0;i<p.count;i++){
          xyz.fromBufferAttribute(p,i).applyMatrix4(matrix);
          x0=Math.min(xyz.x,x0);x1=Math.max(xyz.x,x1);y0=Math.min(xyz.y,y0);y1=Math.max(xyz.y,y1);
        }
        minWidth=Math.min(minWidth,.5*w*(x1-x0));
        maxSide=Math.max(maxSide,.5*w*(x1-x0),.5*h*(y1-y0));
      }
    }
    const percent=100*maxSide/Math.min(w,h);
    assert(minWidth>=14&&percent<21);
    projection.push({w,h,fov,d,minWidth:+minWidth.toFixed(2),maxSide:+maxSide.toFixed(2),percent:+percent.toFixed(2)});
  }
}
disposeTree(candidate);disposeTree(legacy);
assert(maxDepth<.87);
assert(bytes<1500*3*40);
console.log(JSON.stringify({triangles,bytes,matchedFrames:192,maxDepth,projection}));
