import { zhulongStudio } from './zhulong-studio.js';
import { studioOn } from '../core/config.js';
import { surface } from './terrain-art.js';
// Procedural stand-in for the torch dragon (no final model yet): a crimson serpent coiled on itself with a
// pale human face, white-streaked mane and golden antlers. Silhouette follows keyart_5-2_brief.
import * as THREE from 'three';
import { Kit } from './storm-props.js';

const SCALE = 0xd2232c, DEEP = 0x8a1226, BELLY = 0xf3c46e, FIN = 0xff7a2e, FACE = 0xf3d9cc, MANE = 0xff5a3a, SNOW = 0xfff4ec, HORN = 0xffd98a, INK = 0x3a0a18, EYE = 0xffd23c;
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const spike = (kit, role, color, from, to, r, n = 5) => {
  const a = V(...from), b = V(...to), dir = b.clone().sub(a), len = dir.length();
  kit.add(role, color, new THREE.ConeGeometry(r, len, n), new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()), V(1, 1, 1)));
};
/** A tapering body along a curve: scales above, a gilt belly line, fins on the spine. */
function serpent(kit, points, r0, r1, fins = 2) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), n = Math.ceil(curve.getLength() / .5);
  for (let i = 0; i < n; i++) {
    const a = curve.getPointAt(i / n), b = curve.getPointAt((i + 1) / n), k = i / n, r = (r0 + (r1 - r0) * k) * (i ? 1 : .7), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir), mid = a.clone().add(b).multiplyScalar(.5);
    kit.add(surface('scale-red') ? 'scale' : 'rock', i % 3 ? SCALE : DEEP, new THREE.CylinderGeometry(r * 1.02, r * .94, len * 1.25, 9), new THREE.Matrix4().compose(mid, q, V(1, 1, 1)));
    const side = V(0, 0, 0).crossVectors(dir, UP).normalize(), top = V(0, 0, 0).crossVectors(side, dir).normalize();
    const out = Math.abs(dir.y) > .7 ? V(-Math.sign(mid.x || 1) * .2, 0, -1).normalize() : top;
    if (i % fins === 0) spike(kit, 'steel', i % 4 ? FIN : HORN, mid.clone().addScaledVector(out, r * .8).toArray(), mid.clone().addScaledVector(out, r * 1.75).addScaledVector(dir, -.35).toArray(), r * .34, 4);
    const low = mid.clone().addScaledVector(out, -r * .82); kit.add('steel', BELLY, new THREE.BoxGeometry(r * .9, len * .8, r * .5), new THREE.Matrix4().compose(low, q, V(1, 1, 1)));
  }
}
function visage(kit) {
  kit.ball('rock', DEEP, 0, .1, -.35, .95, .95); kit.ball('rock', FACE, 0, 0, .12, .78, 1.18); kit.ball('rock', FACE, 0, -.52, .42, .42, .8);
  kit.box('rock', 0xe2bfb0, 0, -.12, .92, .16, .42, .2); kit.box('steel', INK, 0, -.52, .84, .42, .09, .06); kit.ball('steel', 0xc23a3a, 0, -.6, .8, .13, .5);
  // Hairline and a gilt diadem: from above, the brow is most of what the player sees.
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; spike(kit, 'rock', i % 3 ? SCALE : SNOW, [Math.sin(a) * .74, .62 + Math.cos(a) * .12, .38 - Math.abs(a) * .2], [Math.sin(a) * 1.0, 1.05 + Math.cos(a) * .28, -.5], .24); }
  kit.hoop('steel', HORN, 0, .56, .1, .74, .07, 0, Math.PI / 2 - .25, 26); kit.drum('glow', FIN, 0, .5, .86, .02, .12, .42, 4);
  for (const s of [-1, 1]) {
    kit.box('steel', INK, s * .32, .32, .8, .42, .08, .1, 0, 0, -s * .22);
    for (const y of [-.12, -.3]) kit.box('steel', SCALE, s * .5, y, .66, .3, .07, .08, s * .5, 0, -s * .25);
    spike(kit, 'steel', FACE, [s * .16, -.58, .82], [s * .15, -.84, .86], .05, 4);
    // Antlers, tines turned outward so they read from above.
    kit.beam('steel', HORN, [s * .42, .8, -.1], [s * .95, 1.75, -.55], .17); kit.beam('steel', HORN, [s * .95, 1.75, -.55], [s * 1.75, 2.3, -.75], .14);
    spike(kit, 'steel', HORN, [s * .95, 1.7, -.55], [s * .7, 2.55, -.85], .11); spike(kit, 'steel', HORN, [s * 1.7, 2.28, -.74], [s * 2.35, 2.35, -.5], .09); spike(kit, 'steel', HORN, [s * 1.4, 2.05, -.66], [s * 1.55, 2.85, -1.05], .09);
    // Whiskers.
    kit.beam('glow', HORN, [s * .4, -.35, .75], [s * 1.35, -.2, .95], .05); kit.beam('glow', HORN, [s * 1.35, -.2, .95], [s * 2.1, -.7, .7], .04);
  }
  for (let i = 0; i < 34; i++) { const a = -2.2 + (i % 17) * .275, d = i < 17 ? 0 : .3, l = 1.5 + (i * 7 % 5) * .18; spike(kit, 'rock', i % 4 === 0 ? SNOW : i % 3 ? MANE : SCALE, [Math.sin(a) * .68, Math.cos(a) * .72 + .1, -.35 - d], [Math.sin(a) * l, Math.cos(a) * l * .85 - .25, -1.35 - d * 1.6], .3); }
}
const eyes = (keep, parent) => [-1, 1].map(s => { const m = new THREE.Mesh(keep(new THREE.SphereGeometry(.15, 10, 6)), keep(new THREE.MeshBasicMaterial({ color: EYE, toneMapped: false }))); m.position.set(s * .32, .14, .84); parent.add(m); return m; });

/** Faces +z, about 9 m tall over a 2.8 m coil. */
export function zhulong(keep, mats) {
  if (studioOn()) return zhulongStudio(keep);
  const root = new THREE.Group(), body = new Kit(), face = new Kit(); root.name = 'ZhulongStandIn';
  const pts = []; for (let i = 0; i <= 30; i++) { const k = i / 30, a = 2.4 - k * Math.PI * 3.4, r = 3.1 - k * 1.5; pts.push([Math.cos(a) * r, .55 + k * k * 2.6, Math.sin(a) * r]); }
  const [ex, ey, ez] = pts.at(-1); pts.push([ex * .7 + .3, ey + 1.1, ez - .7], [.5, 5.4, -1.7], [.1, 6.7, -1.5], [0, 7.5, -.4]);
  serpent(body, pts, .42, .8); spike(body, 'steel', FIN, [-2.0, .7, 1.9], [-3.4, 1.2, 2.9], .5, 4);
  // The core still burning in his chest.
  body.ball('glow', 0xfff0b8, .4, 5.3, -.75, .4); body.hoop('steel', HORN, .4, 5.3, -.7, .6, .1, 0, 0, 18);
  // Sun and moon that hang behind the crown.
  body.hoop('glow', HORN, 0, 7.8, -2.2, 3, .06, 0, -.5, 48); body.ball('glow', 0xffa640, -2.95, 7.9, -2.2, .5); body.ball('glow', 0xbfd4ff, 2.95, 7.9, -2.2, .42);
  body.build(mats, keep, 'ZhulongBody', false).children.slice().forEach(m => root.add(m));
  visage(face); const head = face.build(mats, keep, 'ZhulongHead', false); head.position.set(0, 7.6, .55); head.scale.setScalar(1.55); root.add(head);
  return { root, head, eyes: eyes(keep, head) };
}
/** A smoky neck and head that rises beside the resonator and comes down on it. */
export function shade(keep, mats) {
  const kit = new Kit(), root = new THREE.Group(); serpent(kit, [[0, -7, -5], [0, -2, -4.6], [0, 1.6, -3.6], [0, 2.6, -1.8], [0, 1.6, -.4]], .7, .66, 3);
  kit.build(mats, keep, 'ShadeNeck', false).children.slice().forEach(m => root.add(m));
  const face = new Kit(); visage(face); const head = face.build(mats, keep, 'ShadeHead', false); head.position.set(0, 1.2, .1); head.rotation.x = .55; head.scale.setScalar(.95); root.add(head); eyes(keep, head);
  return root;
}
