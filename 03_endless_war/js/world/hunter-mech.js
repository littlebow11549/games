// Light hunter mech, built from plates. Geometry and finishes are shared by every unit in a stage.
import * as THREE from 'three';
import { useBattleFoe } from './rig-policy.js';

// Keep the three batched finishes. Shared relative targets give each
// clone its own planted step without splitting the feet into extra draws.
function strideTargets(plates) {
  const count=plates.reduce((n,g)=>n+g.attributes.position.count,0);
  const targets=Array.from({length:3},()=>new THREE.BufferAttribute(new Float32Array(count*3),3));
  let index=0;
  for (const g of plates) {
    g.computeBoundingBox();
    const centre=g.boundingBox.getCenter(new THREE.Vector3());
    const side=Math.sign(centre.x);
    const leg=centre.y<.6;
    const arm=Math.abs(centre.x)>.53;
    const vertices=g.attributes.position;
    for(let j=0;j<vertices.count;j++,index++){
      if(!leg && !arm)continue;
      const height=vertices.getY(j);
      const lever=leg ? 1-THREE.MathUtils.smoothstep(height,.42,.82)
        : 1-THREE.MathUtils.smoothstep(height,.66,1.47);
      targets[0].setZ(index,side*lever*(leg?.22:-.14));
      if(leg)targets[side>0?1:2].setY(index,lever*.135);
    }
  }
  return targets;
}

function walkingMech(mech){
  const body=mech.clone();
  let x,z,phase=0,walk=0;
  body.userData.stepMech=(foe,dt)=>{
    const distance=x===undefined?0:Math.hypot(foe.x-x,foe.z-z);
    x=foe.x;z=foe.z;
    const moving=!foe.g.reduceMotion && foe.state==='chase' && distance>.0001 && distance<dt*9;
    walk+=((moving?1:0)-walk)*(1-Math.exp(-22*dt));
    if(moving)phase=(phase+distance*Math.PI/.44)%(Math.PI*2);
    // A linear return on the grounded side counters forward travel.
    const swing=2*Math.asin(Math.sin(phase))/Math.PI;
    const lift=Math.cos(phase);
    for(const part of body.children){
      const m=part.morphTargetInfluences;
      m[0]=walk*swing;
      m[1]=walk*Math.max(lift,0)**2;
      m[2]=walk*Math.min(lift,0)**2;
    }
  };
  return body;
}
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';

export function hunterMech(keep, cube, { shell: hull, joints: metal, lamps: light }, finish) {
  const battle=useBattleFoe();
  let mech;
  return () => {
    if (mech) return battle ? walkingMech(mech) : mech.clone();
    mech = new THREE.Group();
    const shell = [], joints = [], lamps = [];
    const plate = (list, x, y, z, w, h, d, tilt = 0) => list.push(cube.clone().scale(w, h, d).rotateZ(tilt).translate(x, y, z));
    plate(shell, 0, 1.06, 0, 1.04, .77, .78);
    plate(shell, 0, 1.57, .09, .73, .48, .68);
    plate(joints, 0, 1.74, .39, .8, .09, .25);
    plate(lamps, 0, 1.58, .443, .59, .13, .09);
    for (const sign of [-1, 1]) {
      plate(shell, .68 * sign, 1.27, 0, .45, .44, .86, -sign * .27);
      plate(joints, .7 * sign, .96, 0, .26, .39, .38);
      plate(shell, .72 * sign, .72, .12, .37, .44, .62, sign * .09);
      plate(joints, .31 * sign, .52, 0, .32, .54, .41, -sign * .14);
      plate(shell, .37 * sign, .24, .07, .46, .4, .66);
      plate(lamps, .68 * sign, 1.34, .44, .27, .07, .06, -sign * .27);
    }
    if(battle){
      // Keep greebles in the same material batches, with the original
      // gait targets, so there are no free-floating panels or extra draws.
      for(const sign of [-1,1]){
        const x=sign*.68;
        plate(joints,x,1.52,.04,.37,.058,.68);
        plate(joints,x,1.25,.445,.35,.20,.055);
        plate(shell,x,1.25,.485,.28,.14,.064);
        plate(lamps,x,1.25,.524,.17,.055,.035);
        for(const y of [.93,1.04,1.15]){
          plate(joints,sign*.27,y,.403,.27,.035,.04,sign*.18);
          plate(joints,sign*.28,y,-.405,.32,.044,.06);
        }
        for(const z of [-.18,.06,.30])plate(joints,sign*.37,.069,z,.49,.068,.10);
        for(const y of [.64,.79])plate(joints,sign*.72,y,.44,.28,.045,.047);
        joints.push(new THREE.CylinderGeometry(.142,.142,.082,12).rotateZ(Math.PI/2).translate(sign*.89,1.22,-.06));
        lamps.push(new THREE.CylinderGeometry(.078,.078,.088,12).rotateZ(Math.PI/2).translate(sign*.9,1.22,-.06));
      }
      plate(joints,0,1.16,.4,.15,.32,.067);
      plate(lamps,0,1.14,.444,.068,.16,.041);
      plate(joints,0,1.58,.437,.67,.193,.042);
      plate(lamps,0,1.58,.48,.54,.071,.035);
    }
    for (const [plates, material, role] of [[shell, hull, 'shell'], [joints, metal, 'bronze'], [lamps, light, 'lens']]) {
      const geometry=keep(mergeGeometries(plates));
      if (battle) {
        geometry.morphTargetsRelative=true;
        geometry.morphAttributes.position=strideTargets(plates);
      }
      const item = new THREE.Mesh(geometry,material);
      item.userData.finish = role;
      finish(item);
      mech.add(item);
    }
    return battle ? walkingMech(mech) : mech.clone();
  };
}
