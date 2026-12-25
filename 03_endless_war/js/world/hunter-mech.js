// Light hunter mech, built from plates. Geometry and finishes are shared by every unit in a stage.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';

export function hunterMech(keep, cube, { shell: hull, joints: metal, lamps: light }, finish) {
  let mech;
  return () => {
    if (mech) return mech.clone();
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
    for (const [plates, material, role] of [[shell, hull, 'shell'], [joints, metal, 'bronze'], [lamps, light, 'lens']]) {
      const item = new THREE.Mesh(keep(mergeGeometries(plates)), material);
      item.userData.finish = role;
      finish(item);
      mech.add(item);
    }
    return mech.clone();
  };
}
