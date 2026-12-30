// Verify full camera and sea-mirror coverage across the small angular /
// positional changes for which canopyView reuses an existing instance list.
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.js';
import {randomSeed} from '../js/math.js';
import {placePlant} from '../js/wild/meadow.js';
import {canopyView,plantBox} from '../js/wild/canopy-view.js';

// Group nearby plants, retaining partial final blocks (24 trees, 16 flowers).
const random=randomSeed(3711),total=3079;
let cx,cz;
const trees=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),total);
const rows=[],paint=new T.Color(),center=new T.Vector3(),matrix=new T.Matrix4();
const near=.16,far=26700;
for(let i=0;i<total;i++){
  const t=2*Math.PI*random(),rad=10+random()*random()*742;
  if(i%24===0){cx=rad*Math.cos(t);cz=rad*Math.sin(t);}
  const x=cx+16*(random()-.5),z=cz+16*(random()-.5);
  const y=i%3===0?random()*2:random()*120;
  const h=1+random()*19,w=.9+random()*7;
  matrix.makeRotationY(random()*Math.PI).scale(new T.Vector3(w,h,w)).setPosition(x,y,z);
  trees.setMatrixAt(i,matrix);
  trees.setColorAt(i,paint.setRGB(i/total,.32,.46));
  rows.push(new T.Sphere(new T.Vector3(x,y+h/2,z),Math.hypot(w*.6,h*.56)));
}
const eye=new T.PerspectiveCamera(78,390/844,near,far),mirror=new T.PerspectiveCamera();
const a=new T.Frustum(),b=new T.Frustum(),direction=new T.Vector3();
const vp=new T.Matrix4(),shown=new Uint8Array(total);
const observer=canopyView(true);
const plain=canopyView(),patches=canopyView(true);
const flowers=trees.clone(),list=patches.tiles(flowers);
const actual=new Uint8Array(total);
function populate(offset=0,limit=total){
  list.clear();
  for(let j=offset;j<limit;j+=16){
    const end=Math.min(j+16,limit);
    const m=treesOriginal.subarray(j*16,end*16);
    const c=colorsOriginal.subarray(j*3,end*3);
    list.push(m,c,plantBox(new Float64Array(7),0,m));
  }
}
const treesOriginal=trees.instanceMatrix.array.slice(),colorsOriginal=trees.instanceColor.array.slice();
populate();
const control=trees.clone();
observer.record([trees]);plain.record([control]);
let submitted=0,count=0,exclusive=0,unnecessary=0,extra=0;
const countViews=320;
for(let j=0;j<countViews;j++){
  const i=Math.floor(j/2),tilt=j%2;
  const aspect=[390/844,844/390,1,320/720,932/430][Math.floor(i/32)];
  eye.aspect=aspect;eye.fov=68+18*Math.sin(i*.19)+1.91*tilt;
  eye.position.set(32*Math.sin(i*.056)+7.83*tilt,35+30*Math.cos(i*.11),20*Math.cos(i*.32));
  eye.rotation.set(-.22+.67*Math.sin(i*.21),-.28*i+.069*tilt,.41*Math.cos(i*.129),'YXZ');
  eye.updateProjectionMatrix();eye.updateMatrixWorld();
  // Compute the actual ocean camera instead of mirroring the test points.
  mirror.copy(eye);mirror.position.y=-eye.position.y;eye.getWorldDirection(direction);
  direction.y*=-1;
  mirror.up.set(0,1,0).applyQuaternion(eye.quaternion);mirror.up.y*=-1;
  mirror.lookAt(direction.add(mirror.position));mirror.updateMatrixWorld(true);
  a.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
  b.setFromProjectionMatrix(vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse));
  observer.submit(eye);plain.submit(eye);patches.submit(eye);
  actual.fill(0);
  for(let k=0,last=-1;k<flowers.count;k++){
    const id=Math.round(flowers.instanceColor.getX(k)*total);assert(id>last);
    const p=rows[id].center;center.fromArray(flowers.instanceMatrix.array,k*16+12);
    assert(Math.abs(p.x-center.x)<.001&&Math.abs(p.z-center.z)<.001);
    actual[id]=1;last=id;
  }
  submitted+=trees.count;extra+=trees.count-control.count;

  shown.fill(0);
  let prev=-1;
  for(let k=0;k<trees.count;k++){
    const id=Math.round(trees.instanceColor.getX(k)*total);
    assert(id>prev,'instance order changed');
    prev=id;shown[id]=1;
    center.fromArray(trees.instanceMatrix.array,k*16+12);
    const point=rows[id].center;
    assert(Math.abs(point.x-center.x)<.001&&Math.abs(point.z-center.z)<.001,'wrong matrix or tint');
  }
  for(let k=0;k<rows.length;k++){
    const mask=(a.intersectsSphere(rows[k])?1:0)|(b.intersectsSphere(rows[k])?2:0);
    if(mask){
      assert(actual[k],`missing meadow tile at ${j}, ${k}`);
      assert(shown[k],`missing ${mask===2?'reflection':'main view'} at ${j}, ${k}`);
      count++;
      if(mask===2)exclusive++;
    }else if(!shown[k])unnecessary++;
  }
}
assert(exclusive>total&&extra>0&&unnecessary>.31*total*countViews,'unexpected coverage');
console.log('Visible spheres',count,'mirror only',exclusive,'total candidates',total*countViews,
  'submitted',submitted,'skipped',unnecessary,'across',countViews,'camera pairs');
// No camera movement: a new tile invalidates the list. A full cache
// must never expose unused instances or omit the partial last range.
list.clear();patches.submit(eye);assert.equal(flowers.count,0);
populate();populate(0,19);patches.submit(eye);assert(flowers.count<=19);
populate();patches.submit(eye);assert(flowers.count>19);
// A partial last block respects capacity even on a stationary camera.
// Use a guaranteed-visible oversized AABB for this packing-only check.
const all=new Float64Array([0,0,0,5000,5000,5000,50]);
list.clear();
list.push(treesOriginal.subarray(0,16*19),colorsOriginal.subarray(0,3*19),all);
patches.submit(eye);assert.equal(flowers.count,19);
list.push(treesOriginal.subarray(16*19),colorsOriginal.subarray(3*19),all);
list.push(treesOriginal,colorsOriginal,all);
patches.submit(eye);assert.equal(flowers.count,total);
assert.deepEqual(flowers.instanceMatrix.array,treesOriginal);
assert.deepEqual(flowers.instanceColor.array,colorsOriginal);
list.clear();
list.push(treesOriginal.subarray(0,16*9),colorsOriginal.subarray(0,3*9),all);
list.push(treesOriginal,colorsOriginal,all);
patches.submit(eye);assert.equal(flowers.count,total);
assert.deepEqual(flowers.instanceColor.array.slice(3*9),colorsOriginal.slice(0,-3*9));
patches.dispose();flowers.dispose();
observer.dispose();plain.dispose();trees.dispose();control.dispose();trees.geometry.dispose();trees.material.dispose();

// Verify the yaw-only placement path, including negative zero, against
// Three.js' ordinary transform and the terrain shear used by meadow cards.
const dummy=new T.Object3D(),out=new Float32Array(16);
for(let i=0;i<10000;i++){
 const x=random()*34000-17000,y=random()*2600,z=random()*42000-21000;
 const w=1+random()*36,h=.5+random()*58,d=random()*17;
 const heading=random()*Math.PI*2;
 const a=i%2===0?0:random()-.5,b=i%2===0?0:random()-.5;
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,heading,0);
 dummy.updateMatrix();
 const p=dummy.matrix.elements;
 if(i%2){p[1]=a*p[0]+b*p[2];p[9]=a*p[8]+b*p[10];}
 placePlant(out,0,x,y,z,w,h,d,heading,a,b);
 assert.deepEqual(out,new Float32Array(p));
}
console.log('Tree and meadow transforms, 10,000/10,000 exact.');
