// Procedural stand-ins for the 4-2 creatures without models: Paoxiao, the serpent Bashe, the swallowed
// cores and Yanlie before the change. Silhouettes follow the key art; none of these are final models.
import * as THREE from 'three';
import { Kit } from './storm-props.js';

const FUR = 0xb4abd2, MANE = 0xdcd6f2, SHADE = 0x786c9c, ARMOR = 0x241a2a, GOLD = 0xd9a54c, HOOF = 0x2a1c22, CLOTH = 0xa4266a, CORE = 0xff4fd2, HORN = 0xc7a884, EYE = 0xffd23c, FANG = 0xfff4dc;

export function beastMaterials(keep) {
  return {
    rock: keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: true, emissive: 0x241826 })),
    steel: keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35, emissive: 0x160c10 })),
    glow: keep(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
  };
}
const cone = (kit, role, color, from, to, r, n = 6) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), dir = b.clone().sub(a), len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  kit.add(role, color, new THREE.ConeGeometry(r, len, n), new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
};
const limb = (kit, role, color, from, to, r0, r1) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), dir = b.clone().sub(a), len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  kit.add(role, color, new THREE.CylinderGeometry(r1, r0, len, 7), new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
};

/** Faces +z, about 6.5 m tall: goat body on four hooves, armoured man's torso, ram horns, eyes under the arms. */
export function paoxiao(keep, mats) {
  const root = new THREE.Group(); root.name = 'PaoxiaoStandIn';
  const body = new Kit(), head = new Kit(), tail = new Kit();
  // The goat barrel sits low and long behind the upright torso.
  body.ball('rock', FUR, 0, 2.3, -.9, 1.05, .9);
  body.ball('rock', FUR, 0, 2.35, -1.75, .95, .95);
  body.ball('rock', SHADE, 0, 2.25, -.1, .92, .95);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, z = -2.3 + (i % 9) * .28, x = Math.cos(a) * .9, y = 2.35 + Math.sin(a) * .7;
    cone(body, 'rock', i % 3 ? FUR : MANE, [x * .8, y, z], [x * 1.45, y - .4, z - .55], .26, 5);
  }
  for (const s of [-1, 1]) {
    for (const [z, k] of [[.25, 1], [-2.0, -1]]) {
      limb(body, 'rock', FUR, [s * .75, 2.2, z], [s * 1.3, 1.3, z + .35 * k], .3, .48);
      limb(body, 'rock', SHADE, [s * 1.3, 1.3, z + .35 * k], [s * 1.34, .4, z - .15], .18, .26);
      body.drum('steel', HOOF, s * 1.34, .22, z - .1, .24, .38, .44, 6);
      body.drum('steel', GOLD, s * 1.34, .5, z - .13, .27, .27, .12, 6);
    }
    // Broad shoulders and long arms held clear of the body, ending in claws.
    body.ball('steel', ARMOR, s * 1.3, 4.45, .75, .7);
    body.box('glow', CLOTH, s * 1.3, 5.12, .75, .2, .06, .9);
    body.hoop('steel', GOLD, s * 1.3, 4.72, .75, .64, .1, 0, Math.PI / 2, 12);
    cone(body, 'steel', GOLD, [s * 1.45, 4.75, .7], [s * 2.15, 5.45, .35], .17, 5);
    limb(body, 'rock', SHADE, [s * 1.45, 4.35, .8], [s * 2.3, 3.35, 1.2], .24, .36);
    limb(body, 'steel', ARMOR, [s * 2.3, 3.35, 1.2], [s * 2.45, 2.45, 2.25], .42, .3);
    body.hoop('steel', GOLD, s * 2.3, 3.35, 1.2, .4, .09, 0, 0, 10);
    body.ball('glow', CORE, s * 2.38, 2.95, 1.7, .13);
    body.ball('rock', SHADE, s * 2.47, 2.3, 2.4, .3);
    for (let k = -1; k <= 1; k++) cone(body, 'steel', FANG, [s * 2.47 + k * .17, 2.25, 2.55], [s * 2.47 + k * .34, 1.6, 3.05], .09, 4);
    // Eyes under the armpits.
    body.ball('rock', 0x4a2440, s * 1.0, 3.65, 1.15, .3, .75);
    body.ball('glow', EYE, s * 1.05, 3.65, 1.4, .19, .65);
    body.box('glow', 0x300a10, s * 1.05, 3.65, 1.59, .05, .22, .03);
    body.sheet(CLOTH, [s * .5, 3.0, .95], [s * 1.0, 3.0, .35], [s * 1.55, 1.0, .5], [s * .75, 1.15, 1.35], 3, 0, false);
  }
  limb(body, 'steel', ARMOR, [0, 2.4, .45], [0, 4.55, .85], .58, .98);
  body.box('steel', ARMOR, 0, 4.15, 1.45, 1.8, .95, .5, 0, -.22);
  // Saddle cloth and plates along the barrel, what the camera sees from above.
  body.sheet(CLOTH, [-1.02, 2.7, -.3], [-.15, 3.32, -.3], [-.15, 3.3, -1.9], [-1.0, 2.65, -1.9], 3, 0, false);
  body.sheet(CLOTH, [1.02, 2.7, -.3], [.15, 3.32, -.3], [.15, 3.3, -1.9], [1.0, 2.65, -1.9], 3, 0, false);
  for (const z of [-.45, -1.1, -1.75]) body.box('steel', ARMOR, 0, 3.32, z, .55, .18, .42);
  for (const y of [3.65, 4.6]) body.box('steel', GOLD, 0, y, 1.72, 1.5, .11, .14);
  for (const s of [-1, 1]) body.box('steel', GOLD, s * .45, 4.15, 1.72, .11, 1.0, .12, 0, -.22, s * .5);
  body.ball('glow', CORE, 0, 4.12, 1.78, .34);
  body.hoop('steel', GOLD, 0, 3.1, .65, .78, .13, 0, Math.PI / 2, 14);
  body.sheet(CLOTH, [-.45, 3.0, 1.3], [.45, 3.0, 1.3], [.35, 1.3, 1.6], [-.35, 1.3, 1.6], 3, 0, false);
  // The hunter cannon is still strapped on: what is left of the man.
  body.drum('steel', HOOF, -2.75, 3.0, 1.9, .3, .34, 1.5, 9, 0, Math.PI / 2.3);
  body.hoop('glow', CORE, -2.75, 3.27, 2.52, .3, .07, 0, -.3, 12);
  body.build(mats, keep, 'PaoxiaoBody', false).children.forEach(m => root.add(m));

  head.ball('rock', 0xc9b6dd, 0, 0, 0, .52, 1.1);
  head.ball('rock', 0x8d7ca8, 0, -.2, .4, .3, .8);
  head.box('glow', 0x5a0a20, 0, -.36, .6, .34, .14, .1);
  for (const s of [-1, 1]) {
    cone(head, 'steel', FANG, [s * .13, -.3, .66], [s * .12, -.64, .7], .06, 4);
    head.ball('glow', EYE, s * .22, .08, .48, .08, .65);
    // Ram horns: one full curl on each side, turned outward so it reads from above.
    head.add('steel', HORN, new THREE.TorusGeometry(.62, .2, 7, 18, Math.PI * 1.55), head.place(s * .82, .2, -.15, s * (Math.PI / 2 - .7), 0, s > 0 ? -.35 : -.35));
    cone(head, 'steel', HORN, [s * .42, .4, .05], [s * .85, .85, -.15], .24, 6);
  }
  for (let i = 0; i < 18; i++) { const a = -1.6 + (i % 9) * .4, d = i < 9 ? 0 : .22; cone(head, 'rock', MANE, [Math.sin(a) * .38, .4 - d, -.2 - d], [Math.sin(a) * 1.15, -1.35 - d * 2 + Math.abs(a) * .45, -.7 - d], .24, 5); }
  const headGroup = head.build(mats, keep, 'PaoxiaoHead', false); headGroup.position.set(0, 5.95, .55); headGroup.scale.setScalar(.9); root.add(headGroup);

  // A long plume that sweeps to one side and curls up at the tip.
  const path = [[0, 0, 0], [.55, .2, -.55], [1.25, .35, -.8], [1.95, .65, -.65], [2.4, 1.1, -.25], [2.4, 1.6, .15], [2.05, 1.85, .35]];
  path.forEach(([x, y, z], i) => tail.ball('rock', i % 2 ? MANE : FUR, x, y, z, .56 - i * .055));
  for (const i of [2, 4, 6]) { const [x, y, z] = path[i]; tail.ball('glow', CORE, x, y + .45 - i * .04, z, .17); }
  const tailGroup = tail.build(mats, keep, 'PaoxiaoTail', false); tailGroup.position.set(0, 2.5, -2.4); root.add(tailGroup);
  return { root, head: headGroup, tail: tailGroup };
}

/** Yanlie at the crucible: coat, broad shoulders, two name tags and the small box at the waist. */
export function yanlie(keep, mats) {
  const kit = new Kit();
  for (const s of [-1, 1]) {
    kit.box('steel', HOOF, s * .24, .55, 0, .34, 1.1, .4);
    kit.box('steel', ARMOR, s * .62, 2.05, 0, .42, .34, .56);
    limb(kit, 'steel', ARMOR, [s * .66, 2.0, 0], [s * .78, 1.05, .12], .14, .18);
    kit.sheet(0x4a1f2c, [0, 2.1, -.22], [s * .55, 2.0, -.2], [s * .85, .25, -.55], [0, .35, -.5], 3, 0, false);
  }
  kit.box('steel', ARMOR, 0, 1.6, 0, .98, 1.05, .52);
  kit.box('steel', GOLD, 0, 1.12, .02, 1.02, .14, .56);
  kit.ball('rock', 0xc99a7c, 0, 2.42, 0, .25, 1.15);
  kit.ball('rock', 0x6b6770, 0, 2.58, -.05, .27, .7);
  kit.box('glow', 0xe8edff, -.1, 1.82, .29, .13, .2, .03);
  kit.box('glow', 0xffe0a0, .08, 1.74, .29, .09, .14, .03);
  kit.box('glow', 0x8fb8ff, .42, 1.02, .34, .24, .2, .14);
  const group = kit.build(mats, keep, 'YanlieStandIn', false); group.scale.setScalar(1.25);
  return group;
}
