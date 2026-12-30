import { casing, carvedScene } from './scene-carving.js';
// Storm city set pieces. Pieces are merged per island and finish; none of them collide.
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { stream } from './storm-surfaces.js';

export const INK = { gun: 0x8c98c4, dark: 0x4a5278, brass: 0xffd9a0, rock: 0xb4b2dc, amber: 0xffa24a, warm: 0xffd28a, cyan: 0x6fdcff, violet: 0xb58cff, red: 0xd8492f, orange: 0xf07a35, wood: 0xe0b8a0, cream: 0xe9ddc8, white: 0xf2f4ff };

export class Kit {
  constructor(architecture=false) { this.carve=architecture && carvedScene(); this.parts = {}; this.at = new THREE.Matrix4(); this.tint = new THREE.Color(); }
  add(role, color, geo, matrix) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (matrix) g.applyMatrix4(matrix);
    this.tint.set(color);
    const n = g.attributes.position.count, tone = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { tone[i * 3] = this.tint.r; tone[i * 3 + 1] = this.tint.g; tone[i * 3 + 2] = this.tint.b; }
    g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    (this.parts[role] ??= []).push(g);
  }
  place(x, y, z, ry = 0, rx = 0, rz = 0) {
    return this.at.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  }
  box(role, color, x, y, z, w, h, d, ry, rx, rz) {
    // Trim substantial cabinets, pilasters and plinths only. Skip thin braces,
    // luminous planes and large island foundations. Merge as a single batch.
    const mill=this.carve && role!=='glow' && h>=.18 && y>=0 &&
      Math.min(w,d)>=.36 && Math.max(w,d)<5 && Math.max(w,d)<Math.min(w,d)*6;
    this.add(role, color, mill ? casing(w,h,d,.105) : new THREE.BoxGeometry(w,h,d), this.place(x,y,z,ry,rx,rz));
  }
  drum(role, color, x, y, z, top, base, h, n = 10, ry, rx, rz) { this.add(role, color, new THREE.CylinderGeometry(top, base, h, n), this.place(x, y, z, ry, rx, rz)); }
  hoop(role, color, x, y, z, r, tube, ry, rx = Math.PI / 2, seg = 24) { this.add(role, color, new THREE.TorusGeometry(r, tube, 6, seg), this.place(x, y, z, ry, rx)); }
  lathe(role, color, x, y, z, profile, n = 14) { this.add(role, color, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), n), this.place(x, y, z)); }
  ball(role, color, x, y, z, r, sy = 1) { const g = new THREE.SphereGeometry(r, 10, 7); g.scale(1, sy, 1); this.add(role, color, g, this.place(x, y, z)); }
  beam(role, color, a, b, w = .12) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), dir = to.clone().sub(from), len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.add(role, color, new THREE.BoxGeometry(w, len, w), new THREE.Matrix4().compose(from.add(to).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
  }
  // Cloth: a sheet between two edges. uv.x grows away from the seam so only the free side moves.
  sheet(color, a, b, c, d, seg = 5, sag = 0, free = true) {
    const p = [], uv = [], v = (i, j) => { const s = i / seg, t = j; return [0, 1, 2].map(k => (a[k] * (1 - t) + b[k] * t) * (1 - s) + (d[k] * (1 - t) + c[k] * t) * s - (k === 1 ? sag * Math.sin(s * Math.PI) : 0)); };
    for (let i = 0; i < seg; i++) for (const [m, n] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(...v(i + m, n)); uv.push(free ? (i + m) / seg : 0, n); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    this.add('cloth', color, g);
  }
  build(mats, keep, name, shadow = true) {
    const group = new THREE.Group(); group.name = name;
    for (const [role, list] of Object.entries(this.parts)) {
      const geo = keep(mergeGeometries(list)); list.forEach(g => g.dispose());
      const mesh = new THREE.Mesh(geo, mats[role]); mesh.name = name + '_' + role;
      mesh.castShadow = shadow && (role === 'steel' || role === 'wood'); mesh.receiveShadow = role !== 'glow';
      group.add(mesh);
    }
    this.parts = {};
    return group;
  }
}

// Corner pads are the raised pieces the collision rims cut off.
export const pad = (room, i) => { const c = room.rim[i]; return c ? { x: c.x + c.sx * c.u * .3, z: c.z + c.sz * c.v * .3, y: c.sz > 0 ? .54 : .29, u: c.u, v: c.v, sx: c.sx } : null; };

// ---------- hanging islands ----------
export function island(kit, x0, z0, x1, z1, seed, depth = 6, lights = true) {
  const r = stream(seed), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rim = [];
  const cut = Math.min(x1 - x0, z1 - z0) * .16, o = .42;
  const corners = [[x0 - o, z0 + cut], [x0 + cut, z0 - o], [x1 - cut, z0 - o], [x1 + o, z0 + cut], [x1 + o, z1 - .5], [x1 - .5, z1 + o], [x0 + .5, z1 + o], [x0 - o, z1 - .5]];
  corners.forEach((a, i) => { const b = corners[(i + 1) % 8], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7)); for (let k = 0; k < n; k++) rim.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  const band = (y, k, rough) => rim.map(([x, z]) => [cx + (x - cx) * k + (r() - .5) * rough, y - r() * rough * .8, cz + (z - cz) * k + (r() - .5) * rough]);
  const strip = (role, color, top, low) => {
    const p = [];
    for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length; p.push(...top[i], ...top[j], ...low[j], ...top[i], ...low[j], ...low[i]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals();
    kit.add(role, color, g);
  };
  const b0 = band(-.04, 1, 0), b1 = band(-.2, 1.012, 0), b2 = band(-.95, 1, 0), b3 = band(-1.1, .95, 0);
  strip('brass', INK.brass, b0, b1); strip('steel', INK.gun, b1, b2); strip('steel', INK.dark, b2, b3);
  const s1 = band(-1.9, .93, .7), s2 = band(-depth * .52, .76, 1.4), s3 = band(-depth * .8, .46, 1.7), s4 = rim.map(() => [cx, -depth * 1.12, cz]);
  strip('rock', INK.rock, b3, s1); strip('rock', INK.rock, s1, s2); strip('rock', 0x8f8dc0, s2, s3); strip('rock', 0x6f6da6, s3, s4);
  // Stalactites and anchor stubs break the taper.
  for (let i = 0; i < rim.length; i += 3) { const [x, y, z] = s2[i], h = 1.6 + r() * 2.6; kit.drum('rock', 0x9d9bcc, x, y - h * .3, z, .5 + r() * .5, .04, h, 5, r() * 6); }
  if (lights) for (let x = x0 + 1.4; x < x1 - 1; x += 2.6) { kit.box('glow', INK.amber, x, -.56, z1 + .47, 1.15, .13, .06); kit.box('steel', INK.dark, x + 1.3, -.55, z1 + .45, .22, .8, .2); }
}

function crate(kit, x, y, z, s, ry = 0, color = INK.wood) {
  kit.box('wood', color, x, y + s / 2, z, s, s, s, ry);
  for (const k of [.14, .86]) kit.box('steel', INK.dark, x, y + s * k, z, s * 1.05, s * .1, s * 1.05, ry);
  kit.box('brass', INK.brass, x, y + s * 1.01, z, s * .34, .04, s * .34, ry);
}
function lantern(kit, x, y, z, color = INK.warm, s = 1) {
  kit.drum('steel', INK.dark, x, y + .26 * s, z, .03 * s, .16 * s, .1 * s, 6); kit.drum('glow', color, x, y + .08 * s, z, .11 * s, .11 * s, .26 * s, 6); kit.drum('steel', INK.dark, x, y - .08 * s, z, .15 * s, .1 * s, .07 * s, 6);
}
// Stacked porcelain discs: every live mast in the city stands on one.
export function insulator(kit, x, y, z, s = 1, discs = 4) {
  for (let i = 0; i < discs; i++) kit.drum('ceramic', i % 2 ? 0xc8d2ff : 0xf4f4ff, x, y + (.1 + i * .2) * s, z, .13 * s, .3 * s, .13 * s, 10);
  kit.drum('steel', INK.dark, x, y + discs * .1 * s, z, .09 * s, .09 * s, discs * .2 * s, 6);
}
export function rod(kit, x, y, z, h) {
  kit.box('steel', INK.dark, x, y + .2, z, .9, .4, .9); insulator(kit, x, y + .4, z, 1.1, 4);
  kit.drum('steel', INK.gun, x, y + 1.3 + h / 2, z, .05, .13, h, 6);
  for (let i = 0; i < 4; i++) kit.hoop('brass', INK.brass, x, y + 1.5 + i * h * .2, z, .36 - i * .055, .05, 0, Math.PI / 2, 12);
  kit.ball('glow', INK.violet, x, y + 1.45 + h, z, .15, 1.6);
}
function pennant(kit, x, y, z, len, color = INK.red, h = 3) {
  kit.drum('steel', INK.gun, x, y + h / 2, z, .05, .07, h, 6); kit.ball('brass', INK.brass, x, y + h, z, .1);
  kit.sheet(color, [x, y + h - .1, z], [x, y + h - .75, z], [x + len, y + h - .62, z + .1], [x + len, y + h - .38, z + .1], 6);
}
function tent(kit, x, y, z, w, d, h, color, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), p = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c];
  kit.sheet(color, p(-w / 2, h, 0), p(w / 2, h, 0), p(w / 2, .02, d / 2), p(-w / 2, .02, d / 2), 4, .09, false);
  kit.sheet(color, p(-w / 2, h, 0), p(w / 2, h, 0), p(w / 2, .02, -d / 2), p(-w / 2, .02, -d / 2), 4, .09, false);
  kit.beam('wood', INK.wood, p(-w / 2 - .12, h, 0), p(w / 2 + .12, h, 0), .07);
  for (const a of [-w / 2, w / 2]) kit.beam('wood', INK.wood, p(a, 0, 0), p(a, h + .1, 0), .08);
  lantern(kit, ...p(w / 2 + .1, h * .55, .12), INK.warm, .8);
}
// Big stadium links, alternating a quarter turn, sagging between two mounts.
export function chain(kit, a, b, sag, size = 1, color = INK.gun) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.max(3, Math.round(A.distanceTo(B) * 1.05 / (.92 * size)));
  const at = t => A.clone().lerp(B, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0));
  for (let i = 0; i < n; i++) {
    const p = at((i + .5) / n), dir = at((i + 1) / n).sub(at(i / n)).normalize(), g = new THREE.TorusGeometry(.36 * size, .1 * size, 5, 10); g.scale(1.55, 1, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 * Math.PI / 2 + .3));
    kit.add('steel', color, g, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
}
export function millTower(kit, x, z, h, s = 1) {
  kit.lathe('rock', 0xc9c4dc, x, -.4, z, [[1.55 * s, 0], [1.4 * s, .5], [1.12 * s, h * .6], [.95 * s, h]], 8);
  for (const y of [.4, h * .5, h * .92]) kit.lathe('brass', INK.brass, x, y, z, [[1.5 * s - y * .085, 0], [1.56 * s - y * .085, .1], [1.48 * s - y * .085, .2]], 8);
  kit.lathe('steel', INK.dark, x, h - .4, z, [[1.25 * s, 0], [1.1 * s, .3], [.5 * s, 1.2], [.05, 1.6]], 8);
  for (const [a, b] of [[-.35, 1.7], [.3, h * .62]]) { kit.box('glow', INK.warm, x + a, b, z + 1.2 * s, .36, .55, .3); kit.box('steel', INK.dark, x + a, b + .33, z + 1.25 * s, .56, .1, .42); }
  kit.drum('brass', INK.brass, x, h * .84, z + 1.25 * s, .3 * s, .3 * s, 1.1, 10, 0, Math.PI / 2);
}
export function rotor(kit, len) {
  kit.drum('brass', INK.brass, 0, 0, .1, .34, .42, .36, 10, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (u, v, z = 0) => [u * c - v * s, u * s + v * c, z];
    kit.beam('wood', INK.wood, p(.2, 0), p(len, 0), .13);
    for (let k = 1; k < 7; k++) kit.beam('wood', INK.wood, p(len * k / 6.2, 0), p(len * k / 6.2, .95), .05);
    kit.beam('wood', INK.wood, p(len * .16, .95), p(len * .97, .95), .05);
    if (i !== 2) kit.sheet(i ? INK.cream : INK.orange, p(len * .18, .06, .06), p(len * .95, .06, .06), p(len * .95, .9, .06), p(len * .18, .9, .06), 3, 0, false);
    else kit.sheet(INK.cream, p(len * .18, .06, .06), p(len * .56, .06, .06), p(len * .5, .9, .06), p(len * .18, .9, .06), 3, 0, false);
  }
}

// ---------- rolling stock ----------
export function car(kit, x, z, len, head = false) {
  // Runs along +z. Rounded shell from stacked shoulders, a lit window band and brass sill.
  kit.box('steel', INK.dark, x, .42, z, 2.1, .5, len - .7);
  for (const s of [-1, 1]) for (const k of [-.32, .32]) for (const j of [-.45, .45]) kit.drum('steel', INK.gun, x + s * .92, .32, z + len * k + j, .32, .32, .2, 10, 0, 0, Math.PI / 2);
  kit.box('steel', 0xdfe8ff, x, 1.05, z, 2.7, .8, len - .25); kit.box('steel', 0xc3d2ff, x, 1.98, z, 2.62, .34, len - .3); kit.box('steel', INK.gun, x, 2.3, z, 2.1, .32, len - .5);
  kit.box('glow', INK.cyan, x, 1.62, z, 2.66, .4, len - .7); for (let k = -len / 2 + 1; k < len / 2 - .5; k += 1.15) kit.box('steel', INK.dark, x, 1.62, z + k, 2.72, .44, .14);
  kit.box('brass', INK.brass, x, 1.4, z, 2.76, .08, len - .25); kit.box('glow', INK.amber, x, .72, z, 2.74, .06, len - .9);
  for (const k of [-.28, .28]) { kit.box('brass', INK.brass, x, 2.52, z + len * k, 1.2, .14, .9); insulator(kit, x, 2.55, z + len * k, .55, 3); }
  if (!head) return;
  const n = z + len / 2;
  for (let i = 0; i < 4; i++) { const f = 1 - i * .2; kit.box('steel', i % 2 ? 0xc3d2ff : 0xdfe8ff, x, 1 + .02 * i, n + .2 + i * .34, 2.6 * f, 1.9 * (1 - i * .19), .38, 0); }
  kit.box('glow', INK.cyan, x, 1.72, n + .32, 1.9, .34, .5); for (const s of [-1, 1]) kit.ball('glow', INK.white, x + s * .62, .95, n + 1.1, .2);
  kit.box('brass', INK.brass, x, .5, n + 1.2, 1.7, .16, .5);
}
export function gantry(kit, x, z, half, h) {
  for (const s of [-1, 1]) { kit.box('steel', INK.dark, x + s * half, .25, z, .7, .5, .7); kit.box('steel', INK.gun, x + s * half, h / 2, z, .3, h, .3); for (let y = .7; y < h; y += .8) kit.box('brass', INK.brass, x + s * half, y, z, .38, .08, .38); }
  if (h > 2) { for (const y of [h - .1, h - .75]) kit.box('steel', INK.gun, x, y, z, half * 2, .14, .22); for (let k = -half + .3; k < half; k += .7) kit.beam('steel', INK.dark, [x + k, h - .7, z], [x + k + .35, h - .1, z], .08); }
}

// ---------- island dressing ----------
const dress = {
  start(kit, r) {
    const x = r.cx, z = r.z0 - 2.7;
    // Freight lift head: the party arrived in this cage.
    for (const s of [-1, 1]) for (const d of [-1.1, 1.1]) kit.box('steel', INK.gun, x + s * 1.9, 2.3, z + d, .26, 5.4, .26);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) kit.beam('steel', INK.dark, [x + s * 1.9, i * 1.25 - .2, z - 1.1], [x + s * 1.9, i * 1.25 + 1.05, z + 1.1], .1);
    kit.box('steel', INK.dark, x, 5, z, 4.5, .4, 2.8); kit.box('glow', INK.amber, x, 4.78, z + 1.38, 3.4, .12, .1);
    kit.drum('brass', INK.brass, x, 5.6, z, 1, 1, .34, 16, 0, Math.PI / 2); kit.hoop('steel', INK.dark, x, 5.6, z + .2, .72, .1, 0, 0, 16);
    kit.box('steel', INK.gun, x, .04, z, 3.5, .16, 2.3); kit.box('wood', INK.wood, x - .7, .55, z, 1.1, .9, 1.1); kit.drum('steel', INK.dark, x, 3.2, z, .06, .06, 4, 6);
    for (const s of [-1, 1]) lantern(kit, x + s * 1.9, 3.9, z + 1.4, INK.warm, 1.3);
    const b = pad(r, 1); tent(kit, b.x - .4, b.y, b.z + .1, 2.1, 1.7, 1.45, INK.orange, .25); crate(kit, b.x - 2.1, b.y, b.z - .35, .62, .3);
    const c = pad(r, 3); crate(kit, c.x, c.y, c.z, .6, .2); crate(kit, c.x + .75, c.y, c.z + .1, .42, -.3); const d = pad(r, 2); for (let i = 0; i < 3; i++) kit.drum('cloth', [INK.cream, 0xa6677f, 0x7f93c4][i], d.x - .1 + i * .4, d.y + .16, d.z, .17, .17, .85, 8, 0, Math.PI / 2, .2);
    tent(kit, r.x0 - 3.1, -.02, r.z0 + 6.2, 2.4, 2, 1.5, INK.cream, 1.4);
  },
  track(kit, r) {
    const x = 105; gantry(kit, x, r.z0 - .3, 2.5, 4.2); gantry(kit, x, r.z1 + .3, 2.5, 1.1);
    const a = pad(r, 0);
    kit.box('steel', INK.gun, a.x + .7, a.y + .95, a.z - .1, 2.3, 1.9, 1.5); kit.box('steel', INK.dark, a.x + .7, a.y + 2, a.z - .1, 2.7, .22, 1.9); kit.box('glow', INK.warm, a.x + .7, a.y + 1.22, a.z + .68, 1.6, .5, .06); for (const k of [-.4, .4]) kit.box('steel', INK.dark, a.x + .7 + k, a.y + 1.22, a.z + .71, .08, .54, .06);
    for (let i = 0; i < 4; i++) { kit.drum('brass', INK.brass, a.x + .1 + i * .4, a.y + .55, a.z + .85, .05, .05, .6, 6, 0, .5); kit.ball(i === 2 ? 'glow' : 'ceramic', i === 2 ? INK.cyan : INK.white, a.x + .1 + i * .4, a.y + .82, a.z + 1, .09); }
    insulator(kit, a.x - .1, a.y + 2.1, a.z - .4, 1, 3); insulator(kit, a.x + 1.5, a.y + 2.1, a.z - .4, 1, 3);
    const c = pad(r, 3); crate(kit, c.x + .3, c.y, c.z, .85, .2, 0xb9c4e8); kit.drum('steel', INK.dark, c.x + 1.5, c.y + .4, c.z, .4, .4, .8, 10);
    pennant(kit, r.x0 - .1, 0, r.z0 - .2, 2.2, INK.red, 4.2);
  },
  mill(kit, r) {
    millTower(kit, r.x0 + 3.6, r.z0 - 2.3, 6); millTower(kit, r.x1 - 2.6, r.z0 - 2, 4.4, .78);
    for (const i of [2, 3]) { const p = pad(r, i); kit.box('wood', INK.wood, p.x, p.y + .2, p.z, 1.9, .4, .9, .2 * (i - 2.5)); for (let k = 0; k < 9; k++) kit.ball('rock', [0x6fbf8d, 0x8fd39b, 0x4f957f][k % 3], p.x - .75 + k * .19, p.y + .5 + (k % 2) * .12, p.z + (k % 3 - 1) * .2, .2); }
    crate(kit, r.x1 + 1.4, 0, r.z1 - 3, .1); pennant(kit, r.x0 + 7.4, 0, r.z0 - .3, 1.8, INK.orange, 3.4);
  },
  bridge(kit, r) {
    for (const s of [-1, 1]) {
      const x = s < 0 ? r.x0 - 1.7 : r.x1 + 1.7;
      for (const z of [r.z0 + 5.5, r.z1 - 4.5]) { kit.box('steel', INK.dark, s < 0 ? r.x0 - .9 : r.x1 + .9, -.35, z, 2.2, .3, .9); rod(kit, x, -.25, z, 3.3); }
      // Catenaries carry the deck. They stay below the sightline of the near edge.
      for (let k = 0; k < 2; k++) chain(kit, [x + s * .2, 2.6 - k * 2.4, r.z0 + 1 + k * 13], [x + s * .2, .2, r.z0 + 13 + k * 12], .9, 1.15);
      kit.box('steel', INK.gun, x + s * .2, 1, r.z0 + .6, 1.3, 4.2, 1.4); kit.box('steel', INK.dark, x + s * .2, 3.2, r.z0 + .6, 1.6, .35, 1.7); kit.box('glow', INK.amber, x + s * .2, 1.7, r.z0 + 1.34, .16, 1.7, .06); kit.box('brass', INK.brass, x + s * .2, .7, r.z0 + .6, 1.4, .16, 1.5);
      chain(kit, [x + s * .3, 3, r.z0 - .2], [x + s * 6, 6.5, r.z0 - 17], 3, 1.9);
    }
    for (let z = r.z0 + 1; z < r.z1; z += 4) kit.box('steel', INK.gun, r.cx, -.62, z, r.w + 1, .5, .55);
    for (const x of [1.7, 6, 10.3]) kit.box('steel', INK.dark, r.x0 + x, -.42, r.cz, .5, .5, r.h);
  },
  secret(kit, r) {
    for (let i = 0; i < 4; i++) { const x = r.x0 + 1 + i * 2.6, g = new THREE.TorusGeometry(r.h / 2 + .1, .09, 5, 18, Math.PI); g.rotateY(Math.PI / 2); g.scale(1, .55, 1); kit.add('brass', INK.brass, g, kit.place(x, .1, r.cz)); }
    kit.beam('steel', INK.gun, [r.x0, 2.35, r.cz], [r.x1 - .4, 2.35, r.cz], .13);
    kit.box('steel', INK.gun, r.cx, .4, r.z0 - .2, r.w, .8, .3); kit.box('glow', INK.cyan, r.cx, .55, r.z0 + .02, r.w - 2, .1, .06);
    chain(kit, [r.x0 + .8, 2.3, r.cz], [r.x0 - 5, 9, r.z0 - 6], .8, 1.2); chain(kit, [r.x1 - 1.4, 2.3, r.cz - 1], [r.x1 + 1, 6, r.z0 - 9], .8, 1.2);
    for (const s of [-1, 1]) kit.box('steel', INK.dark, r.cx + s * 3.2, -.9, r.cz, .6, 1.2, r.h - 1);
  },
  echo(kit, r) {
    for (const i of [0, 1]) {
      const p = pad(r, i), x = p.x, z = p.z;
      kit.box('steel', INK.gun, x, p.y + 1.7, z, .6, 3.4, .6); for (const y of [1, 2.6]) kit.box('brass', INK.brass, x, p.y + y, z, .72, .14, .72);
      for (const [a, y] of [[-.6, 3.3], [.6, 3.3], [0, 2.5]]) kit.add('brass', INK.brass, new THREE.CylinderGeometry(.62, .12, 1.1, 12, 1, true), kit.place(x + Math.sin(a) * .7, p.y + y, z + Math.cos(a) * .7, a, Math.PI / 2 + .2)), kit.ball('glow', INK.violet, x + Math.sin(a) * .4, p.y + y - .02, z + Math.cos(a) * .4, .18);
    }
    // Station canopies either side of the train gate.
    for (const s of [-1, 1]) {
      const x = r.cx + s * 6.4, z = r.z0 - 2.4;
      kit.box('steel', INK.gun, x, .1, z, 7.6, .5, 2.9); kit.box('steel', INK.dark, x, 3, z, 8.2, .22, 3.3); kit.box('glow', INK.amber, x, 2.86, z + 1.6, 7.4, .1, .08); kit.box('brass', INK.brass, x, 3.14, z + 1.62, 8.3, .1, .12);
      for (const k of [-3, 0, 3]) kit.box('steel', INK.gun, x + k, 1.5, z, .26, 2.9, .26); kit.box('wood', INK.wood, x + 1.5, .7, z + .4, 2, .14, .6);
    }
    for (const i of [2, 3]) { const p = pad(r, i); kit.box('rock', 0xd4d0ea, p.x, p.y + .2, p.z, 2.6, .4, 1.1); kit.box('rock', 0xbab7da, p.x, p.y + .1, p.z - .7, 3.2, .2, .7); }
  },
  weather(kit, r) {
    const x = r.cx, z = r.z0 - 3.4;
    kit.lathe('steel', INK.gun, x, -1, z, [[3.4, 0], [3.2, .9], [2.5, 1.4], [2.2, 3.4], [2.5, 3.6], [2.5, 3.9], [1.7, 4.2], [1.45, 6.6]], 16);
    for (const [y, q] of [[.1, 3.25], [2.5, 2.55], [3, 2.4]]) kit.hoop('brass', INK.brass, x, y, z, q, .1);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; kit.box('glow', i % 3 ? INK.warm : INK.cyan, x + Math.sin(a) * 2.26, 1.5, z + Math.cos(a) * 2.26, .5, .95, .12, a); }
    for (let i = 0; i < 5; i++) kit.hoop('brass', INK.brass, x, 3.4 + i * .5, z, 1.85 - i * .06, .09);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; insulator(kit, x + Math.sin(a) * 2.4, 2.9, z + Math.cos(a) * 2.4, 1.1, 4); }
    for (const i of [0, 1]) { const p = pad(r, i); kit.drum('steel', INK.dark, p.x, p.y + .5, p.z, .12, .3, 1, 8); kit.add('steel', 0xdfe8ff, new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, 1), kit.place(p.x, p.y + .5, p.z + .5, p.sx * .4, 2.1)); kit.beam('brass', INK.brass, [p.x, p.y + 1, p.z], [p.x + p.sx * .3, p.y + 1.7, p.z + .9], .06); }
    for (const i of [2, 3]) { const p = pad(r, i); kit.box('wood', INK.wood, p.x, p.y + .4, p.z, 1.2, .8, .8); kit.drum('ceramic', INK.white, p.x, p.y + .95, p.z, .26, .26, .3, 12); }
  },
  market(kit, r) {
    const stall = (x, z, w, a, b, y = 0) => {
      kit.box('wood', INK.wood, x, y + .45, z, w, .9, .9); kit.box('brass', INK.brass, x, y + .92, z + .1, w + .1, .07, 1.05);
      for (const s of [-1, 1]) kit.beam('wood', INK.wood, [x + s * w / 2, y, z - .4], [x + s * w / 2, y + 2.5, z - .4], .1), kit.beam('wood', INK.wood, [x + s * w / 2, y, z + .6], [x + s * w / 2, y + 2, z + .75], .08);
      const n = 6; for (let i = 0; i < n; i++) { const u = x - w / 2 + w * i / n, v = u + w / n; kit.sheet(i % 2 ? a : b, [u, y + 2.55, z - .5], [v, y + 2.55, z - .5], [v, y + 1.85, z + 1.1], [u, y + 1.85, z + 1.1], 4, .1); }
      for (let i = 0; i < 3; i++) lantern(kit, x - w / 2 + w * (i + .5) / 3, y + 1.6, z + .85, i % 2 ? INK.orange : INK.warm, 1);
      for (let i = 0; i < 6; i++) kit.ball('ceramic', [0xe07b4a, 0xe9c06b, 0x9cc487, 0xcf5a66][i % 4], x - w / 2 + .35 + i * (w - .6) / 5, y + 1.06, z + .15, .16);
    };
    stall(r.x0 + 4, r.z0 - 1.5, 4.4, INK.red, INK.cream); stall(r.x1 - 5.2, r.z0 - 1.5, 4.8, 0x4a74c9, INK.cream); stall(r.x1 - 9.6, r.z0 - 1.3, 2.8, INK.orange, 0x7a3f86);
    for (const i of [0, 1]) { const p = pad(r, i); stall(p.x + p.sx * .5, p.z + .2, 3, i ? 0x8a53b4 : INK.orange, INK.cream, p.y - .2); }
    for (const i of [2, 3]) { const p = pad(r, i); crate(kit, p.x, p.y, p.z, .7, .2); crate(kit, p.x + p.sx * .95, p.y, p.z + .1, .5, -.4, 0xb9c4e8); kit.drum('wood', INK.wood, p.x + p.sx * 1.9, p.y + .28, p.z, .3, .26, .55, 9); }
    // Lantern line across the northern entrance.
    for (let i = 0; i < 9; i++) { const u = i / 8, x = r.x0 + 6.4 + u * 7.4; lantern(kit, x, 2.9 - Math.sin(u * Math.PI) * .7, r.z0 - .4, i % 2 ? INK.red : INK.warm, 1); }
  },
  vault(kit, r) {
    // The room is the deck of a moored supply skiff: hull, bow, wheelhouse and lift pods.
    for (const s of [-1, 1]) { kit.box('steel', 0xc7d4f7, r.cx, -.55, s < 0 ? r.z0 - .3 : r.z1 + .3, r.w + .6, 1.3, .5); kit.box('glow', INK.cyan, r.cx, -.4, s < 0 ? r.z0 - .58 : r.z1 + .58, r.w - 1.5, .1, .05); kit.drum('steel', INK.gun, r.x1 - 1.2, -1, s < 0 ? r.z0 - 1.2 : r.z1 + 1.2, .75, .5, 2.6, 12, 0, 0, Math.PI / 2); kit.drum('glow', INK.cyan, r.x1 + .15, -1, s < 0 ? r.z0 - 1.2 : r.z1 + 1.2, .55, .55, .1, 12, 0, 0, Math.PI / 2); }
    kit.drum('steel', 0xc7d4f7, r.cx, -1.5, r.cz, r.h / 2 + .4, 2, 1.8, 14);
    kit.box('steel', 0xdfe8ff, r.x1 - 2, .95, r.z0 - 1.3, 4.2, 1.9, 1.8); kit.box('glow', INK.cyan, r.x1 - 2, 1.35, r.z0 - .37, 3.2, .5, .06); kit.box('brass', INK.brass, r.x1 - 2, 2, r.z0 - 1.3, 4.5, .16, 2.1); kit.drum('steel', INK.gun, r.x1 - 3.2, 2.9, r.z0 - 1.4, .05, .05, 1.8, 6); kit.ball('glow', INK.red, r.x1 - 3.2, 3.8, r.z0 - 1.4, .12);
    for (const i of [0, 3]) { const p = pad(r, i); crate(kit, p.x + .2, p.y, p.z, .75, .1, 0xb9c4e8); crate(kit, p.x + 1.15, p.y, p.z, .5, .3); }
  },
  train(kit, r) {
    // Cutaway carriage. The camera side stops at the sill.
    for (const [z, h] of [[r.z0 - .25, 2.7], [r.z1 + .25, .85]]) {
      for (const [x, w] of [[r.x0 + 4.1, 8.2], [r.x1 - 4.1, 8.2]]) {
        kit.box('steel', 0xdfe8ff, x, .35, z, w, 1, .3); kit.box('brass', INK.brass, x, .9, z, w, .1, .36);
        if (h > 2) { kit.box('steel', 0xc3d2ff, x, 2.45, z, w, .5, .3); kit.box('glow', 0x4568b8, x, 1.55, z - .06, w, 1.25, .05); for (let k = -w / 2 + .1; k <= w / 2; k += 1.6) kit.box('brass', INK.brass, x + k, 1.55, z, .12, 1.3, .36); kit.box('glow', INK.warm, x, 2.16, z + .18, w - .6, .07, .05); }
        kit.box('glow', INK.amber, x, -.18, z + (h > 2 ? -.17 : .17), w - .5, .08, .05);
      }
      kit.box('steel', INK.dark, r.cx, -.62, z, r.w, .8, .5);
    }
    for (const x of [r.x0 - .25, r.x1 + .25]) { kit.box('steel', 0xc3d2ff, x, .8, r.cz, .3, 1.9, r.h + .5); kit.box('brass', INK.brass, x, 1.8, r.cz, .4, .1, r.h + .6); kit.box('steel', INK.dark, x + Math.sign(x - r.cx) * .7, 0, r.cz, 1.3, .7, 2.4); }
    for (let i = 0; i < 6; i++) { const x = r.x0 + 1.7 + i * 3.3; if (Math.abs(x - r.cx) < 2.3) continue; kit.box('wood', 0xb95667, x, .42, r.z0 + .62, 2.1, .24, .8); kit.box('wood', 0xb95667, x, .88, r.z0 + .26, 2.1, .7, .2); kit.box('wood', 0xb95667, x, .34, r.z1 - .5, 2.1, .2, .7); for (const s of [-.8, .8]) kit.box('brass', INK.brass, x + s, .2, r.z0 + .6, .1, .4, .7); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) kit.drum('steel', INK.gun, r.x0 + 1.6 + (i > 2 ? i + 2.4 : i) * 2.1, -1, r.cz + s * 3.6, .52, .52, .24, 12, 0, Math.PI / 2);
  },
  platform(kit, r) {
    const x = r.cx, z = r.z0 - 1.4;
    for (const s of [-1, 1]) {
      kit.box('rock', 0xc6c1e6, x + s * 5, 1.2, z, 2.6, 4.6, 2.6); kit.box('steel', INK.dark, x + s * 5, 3.7, z, 3.1, .5, 3.1); kit.box('brass', INK.brass, x + s * 5, 2.7, z + 1.32, 2.2, .5, .12); kit.box('glow', INK.violet, x + s * 5, 1.2, z + 1.33, .26, 2.3, .08);
      insulator(kit, x + s * 5, 3.9, z, 1.9, 5); kit.ball('glow', INK.violet, x + s * 5, 6.2, z, .42);
      const p = pad(r, s < 0 ? 3 : 2); kit.box('steel', INK.dark, p.x, p.y + .25, p.z, 2, .16, 1); for (const k of [-.7, .7]) kit.drum('steel', INK.gun, p.x + k, p.y + .15, p.z + .5, .18, .18, .1, 8, 0, Math.PI / 2); kit.box('wood', 0xa6677f, p.x - .4, p.y + .55, p.z, .8, .45, .6); kit.box('wood', 0x7f93c4, p.x + .45, p.y + .5, p.z, .6, .36, .7); kit.box('wood', INK.wood, p.x - .3, p.y + .92, p.z, .5, .3, .4);
      const q = pad(r, s < 0 ? 0 : 1); rod(kit, q.x, q.y - .1, q.z, 3.6);
      pennant(kit, x + s * 2.9, 0, r.z0 - .4, s * 1.5, INK.red, 3.6);
    }
    // The thunder tower fills the horizon beyond the drawbridge.
    kit.lathe('rock', 0xa9a4d6, x, -7, z - 17, [[13, 0], [11.4, 3.5], [10.2, 5.6]], 20); kit.lathe('steel', INK.gun, x, -1.4, z - 17, [[10.4, 0], [10.2, 1.4], [8.4, 1.7], [8, 4.2], [8.5, 4.5], [6.8, 5], [6.3, 8]], 20);
    for (const [y, q] of [[-.6, 10.4], [.2, 10.25], [3, 8.5], [4.3, 6.9]]) kit.hoop('brass', INK.brass, x, y, z - 17, q, .2, 0, Math.PI / 2, 36);
    for (let i = -7; i < 8; i++) { const a = i * .2; kit.box('glow', i % 2 ? INK.warm : INK.violet, x + Math.sin(a) * 8.25, 1.4, z - 17 + Math.cos(a) * 8.25, .8, 1.5, .2, a); }
    kit.box('steel', INK.gun, x, -.35, z - 6.4, 4.6, .5, 2.2);
  },
};
export function dressRoom(kit, room) { dress[room.id]?.(kit, room); }

// Outlying islets with a few lit huts, one below each open stretch of cloud.
export function islet(kit, x, y, z, s, seed) {
  const r = stream(seed);
  kit.lathe('rock', 0x7f7db4, x, y - 5 * s, z, [[.05, 0], [1.3 * s, 2 * s], [2.4 * s, 4 * s], [2.9 * s, 5 * s]], 9);
  kit.lathe('steel', INK.dark, x, y, z, [[2.95 * s, -.1], [3.05 * s, .15], [2.8 * s, .25], [0, .26]], 9);
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.3, d = (.5 + r()) * s, h = (.7 + r() * 1.5) * s, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d;
    kit.box('steel', INK.dark, u, y + h / 2, v, .9 * s, h, .8 * s, a); kit.drum('steel', INK.gun, u, y + h + .2 * s, v, .05, .75 * s, .5 * s, 4, a + .78);
    kit.box('glow', i % 2 ? INK.warm : INK.violet, u, y + h * .55, v + .43 * s, .42 * s, .3 * s, .05, 0);
  }
}
