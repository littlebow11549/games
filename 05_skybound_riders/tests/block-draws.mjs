// Run from either checkout with node path/to/block-draws.mjs [low|medium|high] [--baseline].
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const load=p=>import(pathToFileURL(resolve(p)));
const T=await load('vendor/three/three.module.js');
const {geoField}=await load('js/cities/geo-field.js');
const {mappedBlocks}=await load('js/cities/geo-blocks.js');
const {mappedStarts}=await load('js/cities/geo-city.js');
const quality=process.argv[2]||'low';
const field=await geoField(url=>{
  const b=gunzipSync(readFileSync(url));
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
});
const root=new T.Group();
const blocks=await mappedBlocks({root,field,quality,seed:45291,mat:{shader:()=>new T.MeshBasicMaterial()},
  collision:{box(){}},horizon:{footprint(){}},yieldIfBusy:async()=>{}});
const eye=new T.PerspectiveCamera(72,9/16,.3,30000);
function report(camera){
  const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let calls=0,instances=0,indices=0;
  for(const m of root.children)if(m.visible&&(!m.frustumCulled||f.intersectsObject(m))){
    calls++;instances+=m.geometry.instanceCount;indices+=m.geometry.instanceCount*m.geometry.index.count;
  }
  return {calls,instances,indices};
}
// Independent reference: project all eight corners of each shader box
// against each camera plane. A visible record must survive byte-for-byte.
function intersects(a,i,f){
  const c=a[i+6],s=a[i+7];
  for(const p of f.planes){
    let inside=false;
    for(let corner=0;corner<8;corner++){
      const dx=(corner&1?.5:-.5)*a[i+4],dz=(corner&2?.5:-.5)*a[i+5];
      const x=a[i]+dx*c-dz*s,z=a[i+2]+dx*s+dz*c,y=a[i+1]+(corner&4?.5:-.5)*a[i+3];
      if(p.normal.x*x+p.normal.y*y+p.normal.z*z+p.constant>=0){inside=true;break;}
    }
    if(!inside)return false;
  }
  return true;
}
function snapshot(){
  return root.children.map(({geometry:g,visible})=>visible?
    g.attributes.site.data.array.slice(0,g.instanceCount*10):new Float32Array());
}
function verify(original,camera){
  const frustum=c=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  const views=[frustum(camera)];
  if(quality!=='low'){
    const mirror=camera.clone();
    mirror.position.y*=-1;
    const dir=camera.getWorldDirection(new T.Vector3());
    dir.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);
    mirror.up.y*=-1;
    mirror.lookAt(dir.add(mirror.position));
    mirror.updateMatrixWorld();
    views.push(frustum(mirror));
  }
  const output=snapshot();
  original.forEach((a,b)=>{
    const out=output[b];
    let j=0;
    for(let i=0;i<a.length;i+=10){
      let match=j<out.length;
      for(let k=0;match&&k<10;k++)match=a[i+k]===out[j+k];
      if(match)j+=10;
      else for(const f of views)assert(!intersects(a,i,f),'missing instance at '+a[i]+','+a[i+2]);
    }
    assert.equal(j,out.length);
  });
}
for(const {x,y,z,yaw,pitch} of mappedStarts){
  eye.aspect=9/16;eye.updateProjectionMatrix();
  eye.position.set(x,y,z);
  eye.lookAt(x+Math.sin(yaw)*Math.cos(pitch),y+Math.sin(pitch),z-Math.cos(yaw)*Math.cos(pitch));
  eye.updateMatrixWorld();
  blocks.update(x,z);
  const original=snapshot();
  blocks.update(x,z,eye);
  console.log(quality,x,z,report(eye));
  if(process.argv.includes('--baseline'))continue;
  assert.equal(root.children.length,2);
  verify(original,eye);
  eye.aspect=16/9;eye.updateProjectionMatrix();
  eye.rotateY(2.9);eye.rotateZ(.31);eye.updateMatrixWorld();
  blocks.update(x,z,eye);
  verify(original,eye);
  blocks.update(x,z);
  assert.deepEqual(snapshot(),original);
}
blocks.dispose();
assert.equal(root.children.length,0);
