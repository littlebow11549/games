import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../vendor/three/three.module.js';
import {RIDERS} from '../js/config.js';
import {makeViewArms} from '../js/riders/view-arms.js';
import {UPPER_ARM,FOREARM} from '../js/riders/anatomy.js';
const cases=[['desktop',16/9,71],['portrait',390/844,93],['phone',844/390,71],['ipad',3/4,84],['wide',2.88,75]];
const p=new Vector3(),q=new Vector3();
function snapshot(a,camera,bankArm,liftArm,reduced=false){
  a.update({f:{time:.8,flow:{bankArm,liftArm,pressure:.7}},camera,reduced});
  if(!a.root.visible)return null;
  a.root.updateMatrixWorld(true);
  const mesh=a.root.children[0];
  const boxes=[[],[]];
  for(const {upper,fore,hand,digits} of a.limbs){
    assert.equal(digits.length,5);
    const arm=upper.getWorldPosition(p).distanceTo(fore.getWorldPosition(q));
    const wrist=fore.getWorldPosition(p).distanceTo(hand.getWorldPosition(q));
    assert(Math.abs(arm-UPPER_ARM)<1e-5&&Math.abs(wrist-FOREARM)<1e-5);
  }
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).project(camera);
    assert([p.x,p.y,p.z].every(Number.isFinite));
    if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)continue;
    boxes[p.x<0?0:1].push([Math.abs(p.x),p.y,p.z]);
  }
  return boxes.map(pts=>pts.length?[
    Math.min(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1])),Math.min(...pts.map(p=>p[2]))
  ].map(n=>+n.toFixed(3)):null);
}
const colors=new Set();
for(const id of RIDERS)for(const quality of ['low','medium','high']){
  const a=makeViewArms(quality,id);
  const mesh=a.root.children[0];
  assert.equal(a.root.children.length,1);
  if(quality==='low') colors.add(mesh.geometry.attributes.color.array.slice(0,3).join(','));
  for(const [label,aspect,fov] of cases){
    const cam=new PerspectiveCamera(fov,aspect,.21,26700);
    cam.position.set(1600,632,-2378);
    cam.rotation.set(.42,-.47,.26);
    cam.updateMatrixWorld(true);
    assert.equal(snapshot(a,cam,0,0),null);
    assert(snapshot(a,cam,0,.95,true).every(Boolean),id+' '+label+' reduced pull');
    for(const [name,bank,lift] of [['pull',0,.91],['right',.92,0],['left',-.92,0],['peak',1,1],['half',.41,0],['ease',0,.11]]){
      const boxes=snapshot(a,cam,bank,lift);
      if(quality==='low'&&id==='blade')console.log(label,name,JSON.stringify(boxes));
      if(!process.env.SR_REPORT){
        for(const b of boxes.filter(Boolean))assert(b[1]<.05&&b[2]>-.8&&b[0]>.05,label+' '+name+JSON.stringify(b));
        if(name==='pull')assert(boxes.every(Boolean),label+' pull');
        if(name==='right')assert(boxes[0],label+' right');
        if(name==='left')assert(boxes[1],label+' left');
        if(name==='ease')assert(boxes.every(v=>!v),label+' ease');
      }
    }
  }
  a.dispose();
}
assert.equal(colors.size,RIDERS.length);
console.log('Five arm palettes, projection, joints and return to level flight checked');
