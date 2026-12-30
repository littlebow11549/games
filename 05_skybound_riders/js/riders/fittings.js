import {Bone} from '../../vendor/three/three.module.js';
import {sprintAmount} from './sprint.js?v=r55-flight';
import {measure} from './dimensions.js?v=r54-world';

// Keep the inner feather mantle attached to the rotating shoulder-blades.
// The outside primaries are articulated separately, right to the tips.
export function addFittings(actor){
  const {root}=actor,id=root.name,angel=id==='angel';
  const {axisY,headY,headZ,shoulder,stance}=measure(id);
  const head=root.getObjectByName('Head');
  head.position.set(0,headY-.102,headZ);
  const joint=(parent,name,x=0,y=0,z=0)=>{
    const bone=new Bone();bone.name=name;
    bone.position.set(x,y,z);parent.add(bone);return bone;
  };
  // The optical centre follows the animated skull, including banking.
  // Calibrated in face coordinates, independent of the gaze direction.
  joint(head,'Eye center',0,.095,-.086);
  const hands=[-1,1].map(s=>{
    const p=s<0?'L.':'R.';
    const get=n=>root.getObjectByName(p+n);
    get('UpperArm').position.set(s*shoulder,axisY-.102,0);
    get('Thigh').position.x=stance*s;
    const mount=angel?joint(get('Wing'),p+'Mantle'):null;
    const knuckle=joint(get('Hand'),p+'Fingers',0,-.075);
    const tip=joint(knuckle,p+'Fingertips',0,-.048);
    return {s,mount,knuckle,tip};
  });
  const hair=root.getObjectByName(angel?'Golden hair.A':'Ponytail.A');
  const animate=actor.update;
  actor.update=pose=>{
    animate(pose);
    const dash=sprintAmount(pose.boost);
    const reach=pose.takeoff*(1-.28*pose.boost-.37*Math.max(-pose.pitch,0)-.067*dash);
    if(hair){
      // The roots sit on the neck. Keep the first lock closer than the
      // lighter tips to avoid sweeping the shoulder-length hair into view.
      const wind=pose.takeoff*(.66+.22*pose.boost);
      hair.rotation.x=(angel?1.48:1.335)-wind*(angel?.38:.84)-dash*(angel?.337:.128)
        +.159*(pose.liftLoad??0)-.114*(pose.thrust??0)+
        (pose.reduced?0:.04*Math.sin(pose.time*2.1));
    }
    for(const {s,mount,knuckle,tip} of hands){
      if(mount)mount.rotation.set(-.22-.39*reach,-s*.086,s*(.142+.95*reach+.094*pose.turn*s),'YXZ');
      const curl=id==='pilot'?1.19:id==='armor'?.53-.36*(pose.skill||0):angel?.145:id==='psy'?.36-.24*(pose.skill||0):.245;
      const held=id==='blade'?(s<0?.07:.388):id==='psy'?(s>0?.157:.513):angel?.094:curl;
      const bend=curl+dash*(held-curl);
      knuckle.rotation.z=-s*bend;
      tip.rotation.z=-s*(bend*.76+.05);
    }
  };
}
