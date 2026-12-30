// node tests/urban-visibility.mjs — pure CPU. Verify box winding, UVs,
// the underside of sloping bridges, and near/far crown visibility. Keep
// collision candidates in the same order with and without either camera.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {boxFaces} from '../js/cities/box-faces.js';
import {trees} from '../js/cities/trees.js';

const mesh=boxFaces(),box=new T.BoxGeometry(1,1,1);
assert.equal(mesh.index.count,18);
function trace(geometry,eye,angle,grade,block,cross=0){
  const {normal,position,uv}=geometry.attributes,out=[];
  const c=Math.cos(angle),s=Math.sin(angle);
  // Only the folded model uses the production selector. The original
  // uses a cross product on transformed triangles to establish facing.
  const nx=eye.x*c+eye.z*s,nz=eye.z*c-eye.x*s;
  const xLen=23.8,zLen=8.9,yLen=block?84.3:2.15;
  for(let i=0;i<geometry.index.count;i+=3){
    const group=[];
    for(let j=i;j<i+3;j++){
      const p=geometry.index.array[j];
      const n=new T.Vector3().fromBufferAttribute(normal,p);
      const corner=new T.Vector3().fromBufferAttribute(position,p);
      const dot=n.x*nx+n.z*nz+(block?0:n.y*(eye.y-nx*grade/xLen-nz*cross/zLen));
      if(geometry===mesh&&dot<0){
        if(n.y)corner.y*=-1;
        else corner.x*=-1;
        corner.z*=-1;
      }
      const v=new T.Vector3(corner.x*c*xLen-corner.z*s*zLen,
        corner.y*yLen+corner.x*grade+corner.z*cross,corner.x*s*xLen+corner.z*c*zLen);
      group.push({v,u:uv.getX(p),w:uv.getY(p)});
    }
    if(block&&normal.getY(geometry.index.array[i])<-.5)continue;
    const [a,b,d]=group.map(x=>x.v);
    const facing=b.clone().sub(a).cross(d.clone().sub(a)).dot(eye.clone().sub(a));
    if(facing>0)out.push(group);
  }
  return out;
}
for(let i=0;i<240;i++){
  const angle=i*.577,grade=i%5?7.27*Math.sin(i*1.831):0;
  const eye=new T.Vector3(Math.cos(i*1.29)*273,Math.sin(i*.43)*147,Math.sin(i*.36)*179);
  for(const sign of [-1,1]){
    eye.y*=sign;
    for(const block of [true,false]){
      const rise=block?0:grade;
      const cross=block||i%3===0?0:Math.cos(i*.31)*1.6;
      assert.deepEqual(trace(mesh,eye,angle,rise,block,cross),trace(box,eye,angle,rise,block,cross));
    }
  }
}
box.dispose();mesh.dispose();
const root=new T.Group(),el=()=>new T.MeshBasicMaterial();
const routes=12,lines=new DataView(new ArrayBuffer(routes*10));
for(let i=0;i<routes;i++){
  const k=i*10,x=(i-6)*88;
  lines.setInt16(k,x*2,true);lines.setInt16(k+2,-1364,true);
  lines.setInt16(k+4,x*2+169,true);lines.setInt16(k+6,1364,true);
  lines.setUint8(k+8,48);lines.setUint8(k+9,3);
}
const field={routes,lines,heightAt:x=>x<0?5:72.25,land:()=>87,surface:()=>0};
const collision={probe:()=>null};
const camera=new T.PerspectiveCamera(76,390/844,.22,24000);
function planes(camera){
  camera.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
}
const bounds=new T.Box3();
function verify(data,g,views){
  const compact=g.attributes.grove.data.array;
  let index=0;
  for(let i=0;i<data.length;i+=8){
    const x=data[i],y=data[i+1],z=data[i+2],h=data[i+3];
    if(index<g.instanceCount*8&&x===compact[index]&&z===compact[index+2]){
      for(let j=0;j<8;j++)assert.equal(compact[index++],data[i+j]);
      continue;
    }
    // Independent bounds include the billboard size, wind and trunk.
    const extent=h*.985;
    bounds.min.set(x-extent,y-h*.05,z-extent);
    bounds.max.set(x+extent,y+h*1.45,z+extent);
    for(const f of views)assert(!f.intersectsBox(bounds),'lost canopy');
    if(y===5){
      // Maxima in the shadow shader: 1.59*1.76 along the light and
      // .68 across. Test their circumcircle for every sun azimuth.
      const r=Math.hypot(1.59*1.76,.68)*h;
      bounds.min.set(x-r,y,z-r);bounds.max.set(x+r,y+.06,z+r);
      for(const f of views)assert(!f.intersectsBox(bounds),'lost foliage shade');
    }
  }
  assert.equal(index,g.instanceCount*8);
}
for(const quality of ['low','medium','high']){
  const grove=trees({id:'hollywood',quality,root,field,mapped:true,seed:45291,collision,mat:{shader:el}});
  grove.update(0,0);
  const batches=root.children.map(m=>m.geometry).filter(g=>g.attributes.species);
  const full=batches.map(g=>g.attributes.grove.data.array.slice(0,g.instanceCount*8));
  const hits=[];
  for(const a of full)for(let i=0;i<a.length&&hits.length<120;i+=320){
    const point=[a[i],a[i+1]+1,a[i+2],1];
    hits.push([point,grove.probe(...point)]);
  }
  let shown=0;
  for(let i=0;i<24;i++){
    camera.aspect=i%3?390/844:844/390;camera.updateProjectionMatrix();
    camera.position.set(8*i,13+55*Math.cos(i*.48),-4*i);
    camera.rotation.set(-.14+.31*Math.sin(i),i*.83,.31*Math.sin(i*.6),'YXZ');
    const views=[planes(camera)];
    if(quality!=='low'){
      const mirror=camera.clone();
      const aim=camera.getWorldDirection(new T.Vector3());
      mirror.position.y*=-1;aim.y*=-1;
      mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
      mirror.lookAt(aim.add(mirror.position));views.push(planes(mirror));
    }
    grove.update(0,0,camera);
    for(let k=0;k<batches.length;k++){
      verify(full[k],batches[k],views);
      shown+=batches[k].instanceCount;
    }
    for(const [point,expected] of hits)assert.deepEqual(grove.probe(...point),expected);
  }
  grove.update(0,0);
  batches.forEach((g,i)=>assert.deepEqual(g.attributes.grove.data.array.slice(0,g.instanceCount*8),full[i]));
  const all=full.reduce((n,a)=>n+a.length/8,0)*24;
  assert(shown>0&&shown<all);
  console.log(quality,{canopy:all,submitted:shown});
  grove.dispose();root.clear();
}
console.log('Box faces, gradients, UVs, mirrored foliage and contacts verified.');
