// Fit the inside of both gloves to a cylinder in Windrider space.
// Move the vertices back into the original bind pose using the inverse
// of each vertex's weighted skin transform. No live per-vertex IK.
import * as T from '../../vendor/three/three.module.js';
import {grips} from '../../js/riders/turbines.js';
export function fitHandle(mesh,actor,rig){
  actor.update({time:2.12,dt:1/30,speed:157,turn:0,pitch:0,boost:0,hit:0,skill:0,takeoff:1,idle:false,reduced:false});
  actor.root.updateMatrixWorld(true);
  const local=actor.root.getObjectByName('Windrider').matrixWorld.clone().invert();
  const transforms=rig.joints.map(j=>local.clone().multiply(j.bone.matrixWorld).multiply(j.inverse));
  const deform=new T.Matrix4(),v=new T.Vector3();
  const {position:p,joint,weight}=mesh;
  for(let i=0;i<p.length/3;i++){
    const x=p[i*3];
    if(Math.abs(x)<.756)continue;
    deform.elements.fill(0);
    for(let j=i*4;j<i*4+4;j++){
      if(!weight[j])continue;
      const m=transforms[joint[j]].elements;
      for(let k=0;k<16;k++)deform.elements[k]+=m[k]*(weight[j]/65535);
    }
    v.fromArray(p,i*3).applyMatrix4(deform);
    const grip=grips[x>0?1:0];
    const d=Math.hypot(v.y-grip.y,v.z-grip.z);
    if(Math.abs(v.x-grip.x)>.102||d>=.047||d<.001)continue;
    const r=.027+Math.max(0,d-.027)**2/.020;
    v.y=grip.y+(v.y-grip.y)*(r/d);
    v.z=grip.z+(v.z-grip.z)*(r/d);
    v.applyMatrix4(deform.invert()).toArray(p,i*3);
  }
}
