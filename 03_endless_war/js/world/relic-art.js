// AR-111 | Kunlun relics for 5-1 and 5-2: jade paving with gilt joints, carved columns and the six approved machines.
// Rooms, paths, colliders, light floors and telegraphs are the shipped ones; only what they are made of changes.
import * as THREE from 'three';
import { relicOn } from '../core/config.js';
import { project } from './maze-surfaces.js';
import { polishDeck, skyMaterial } from './kunlun-finish.js';
import { Kit } from './storm-props.js';

const TAU = Math.PI * 2, { cos, sin, min, max } = Math;
export const TONE = { cream: 0xfff6e6, white: 0xffffff, lilac: 0xb3a6d2, gold: 0xffd37a, slate: 0x39406e, coal: 0x34333c, teal: 0x1f5a5c, violet: 0x9a5cf0, ember: 0xffc06a };
// Rectangles inside props.webp, cut by tools/ar111/pack.py: [x, y, w, h].
const CELL = { kui: [8, 8, 80, 300], jiuwei: [100, 8, 80, 300], zhulong: [192, 8, 80, 300], wenyao: [284, 8, 80, 300], xuangui: [376, 8, 80, 300],
  side: [476, 8, 536, 204], end: [476, 224, 256, 204], cloud: [744, 224, 240, 104], frieze: [744, 340, 240, 64], star: [8, 324, 240, 104] };
const FILES = { floor: 'ar111/floor', marble: 'ar111/marble', props: 'ar111/props', sky: 'terrain-v2/ew5_sky' };
const sheets = new Map();
let twilight = false;

/** Load the sheets for the two Kunlun stages and let them go everywhere else. */
export async function prepareRelics(id) {
  if (!relicOn(id)) { sheets.clear(); return; }
  await Promise.all(Object.entries(FILES).map(async ([key, path]) => {
    if (sheets.has(key)) return;
    try { const image = new Image(); image.src = 'assets/runtime/pic/' + path + '.webp?v=' + globalThis.EW.VERSION; await image.decode(); sheets.set(key, image); }
    catch (err) { console.warn('Relic sheet unavailable: ' + key, err); }
  }));
}
/** All or nothing: with a sheet missing the shipped look stays. */
export const relics = () => sheets.size === Object.keys(FILES).length;
export const setTwilight = on => { twilight = on; };

// ---------- floors ----------
const DAYSTONE = { cave: [80, 88, 122], lab: [184, 192, 192], worn: [196, 186, 172], fine: [214, 206, 194] };
const DUSKSTONE = { cave: [98, 86, 122], lab: [142, 126, 146], worn: [150, 138, 158], fine: [168, 156, 174] };
export function pave(c, w, h, r, base, tw) {
  const plate = sheets.get('floor'), n = plate.width / 4, th = tw * .75, set = twilight ? DUSKSTONE : DAYSTONE;
  const kind = base[0] < 130 ? 'cave' : base[0] < 162 ? 'lab' : base[0] < 175 ? 'worn' : 'fine', [R, G, B] = set[kind];
  c.fillStyle = twilight ? '#3d3154' : '#75603f'; c.fillRect(0, 0, w, h);
  let row = 0;
  for (let z = 0; z < h; z += th, row++) for (let x = -(row % 2) * tw * .5, i = 0; x < w; x += tw, i++) {
    const k = (i * 13 + row * 7 + i * row * 3) & 15, d = (r() - .5) * 15, flip = (i + row) % 2 ? -1 : 1;
    c.save(); c.translate(x + tw / 2, z + th / 2); c.scale(flip, 1);
    c.drawImage(plate, (k % 4 + .15) * n, ((k >> 2) + .2) * n, n * .7, n * .7 * .75, -tw / 2 + .03, -th / 2 + .03, tw - .06, th - .06); c.restore();
    c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${R + d | 0},${G + d | 0},${B + d * 1.2 | 0})`; c.fillRect(x + .03, z + .03, tw - .06, th - .06); c.globalCompositeOperation = 'source-over';
    // Lit upper edge, shaded lower edge, then the gilt joint itself.
    c.fillStyle = twilight ? '#f6dcef55' : '#fffdf08a'; c.fillRect(x + .035, z + .035, tw - .07, .03); c.fillRect(x + .035, z + .035, .025, th - .07);
    c.fillStyle = twilight ? '#2c204677' : '#6b543270'; c.fillRect(x + .03, z + th - .085, tw - .06, .05); c.fillRect(x + tw - .07, z + .03, .035, th - .06);
    c.fillStyle = twilight ? '#4a3a5c' : '#c8923e'; c.fillRect(x, z - .014, tw, .028); c.fillRect(x - .014, z, .028, th);
    if (r() > .86) fissure(c, x + (.2 + r() * .6) * tw, z + (.2 + r() * .5) * th, r);
  }
}
function fissure(c, x, z, r) {
  c.lineWidth = .02; c.strokeStyle = twilight ? '#30224a99' : '#5a48308a'; c.beginPath(); c.moveTo(x, z);
  for (let k = 0; k < 4; k++) c.lineTo(x += (r() - .5) * .5, z += (r() - .3) * .34);
  c.stroke();
}
const CLOUD = 'M-1.46 .25 Q-.82 .23 -.54 -.05 C-.28 -.36 -.1 -.22 -.18 -.06 C-.3 .07 -.39 -.05 -.26 -.08 M-.7 .25 Q-.25 .18 .06 -.28 C.43 -.82 .89 -.38 .66 -.12 C.57 -.01 .39 -.1 .53 -.21 M-.18 .25 Q.16 .22 .35 .07 C.63 -.14 .9 .14 1.3 .1 Q.7 .45 .32 .25 Q.12 .18 -.18 .25Z';
function cloud(c, x, z, s, turn, fill = '#2f8286') {
  const p = new Path2D(CLOUD);
  c.save(); c.translate(x, z); c.rotate(turn); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = fill; c.fill(p); for (const [w, col] of [[.12, '#6b4417'], [.075, '#d9a04a'], [.022, '#fff0bd']]) { c.lineWidth = w; c.strokeStyle = col; c.stroke(p); } c.restore();
}
/** Long afternoon shade from every solid, sun patches and a few inlaid clouds clear of the machines. */
export function finishFloor(c, room, solids, r) {
  const { w, h } = room, here = solids.map(([x, z, q, kind]) => [x - room.x0, z - room.z0, q, kind]).filter(([x, z]) => x > 0 && z > 0 && x < w && z < h);
  c.save(); c.globalCompositeOperation = twilight ? 'screen' : 'soft-light';
  for (let i = 0; i < w * h / 26; i++) {
    const x = r() * w, z = r() * h, s = 1 + r() * 1.9; c.save(); c.translate(x, z); c.rotate(.5); c.scale(1.9, .62);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s); g.addColorStop(0, twilight ? '#b8623c8c' : '#ffe8b0aa'); g.addColorStop(1, twilight ? '#00000000' : '#ffe8b000'); c.fillStyle = g; c.fillRect(-s, -s, s * 2, s * 2); c.restore();
  }
  c.globalCompositeOperation = 'source-over';
  for (let i = 0, put = 0; !twilight && i < 30 && put < 2; i++) {
    const x = 1.8 + r() * (w - 3.6), z = 1.8 + r() * (h - 3.6), side = min(x, w - x) < 4.4;
    if (!side || here.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + 1.8)) continue;
    cloud(c, x, z, .78, r() * .8 - .4, '#5f9c98'); put++;
  }
  c.globalCompositeOperation = 'multiply';
  for (const [x, z, q, kind] of here) {
    const len = kind === 'heart' || kind === 'dais' ? 1.6 : kind === 'orrery' || kind === 'winch' ? 1.9 : 2.9, col = twilight ? '#5d4a86' : '#78768f';
    for (let k = 0; k < 4; k++) { // Four soft passes read as one blurred shadow.
      const e = q * (1.12 - k * .1), g = c.createLinearGradient(0, 0, e + len, 0); g.addColorStop(0, col + '88'); g.addColorStop(.6, col + '55'); g.addColorStop(1, col + '00');
      c.save(); c.translate(x, z); c.rotate(.62); c.fillStyle = g; c.beginPath(); c.roundRect(-e * .4, -e, e * 1.4 + len, e * 2, e * .8); c.fill(); c.restore();
    }
    const g = c.createRadialGradient(x, z, q * .7, x, z, q * 1.7); g.addColorStop(0, '#4b4260cc'); g.addColorStop(1, '#4b426000'); c.fillStyle = g; c.fillRect(x - q * 2, z - q * 2, q * 4, q * 4);
  }
  for (const [x0, z0, x1, z1] of [[0, 0, 1, 0], [w, 0, w - 1, 0], [0, 0, 0, 1.4], [0, h, 0, h - .7]]) { const g = c.createLinearGradient(x0, z0, x1, z1); g.addColorStop(0, '#6a6078aa'); g.addColorStop(1, '#6a607800'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.restore();
}
export const relicDeck = polishDeck;

// ---------- materials ----------
function shaft() { // One turn of a column: marble, two gilt clouds and a band of teal wave.
  const el = document.createElement('canvas'); el.width = 512; el.height = 256; const c = el.getContext('2d'), m = sheets.get('marble');
  c.drawImage(m, 0, 0, 512, 256); c.scale(64, 64);
  for (let i = 0; i < 4; i++) { cloud(c, 1 + i * 2, i % 2 ? .95 : 1.35, .52, i % 2 ? .2 : -.15, i % 2 ? '#e6dccb' : '#2f7277'); }
  for (let i = 0; i < 4; i++) { cloud(c, i * 2 + .1, 2.9, .72, -.35, '#2f7277'); cloud(c, i * 2 + 1.1, 3.3, .6, .2, '#e6dccb'); }
  return el;
}
/** Old gold: brown in the folds, one warm highlight, never white on a broad face. */
export function gilding(mat) {
  mat.customProgramCacheKey = () => 'relic-gold';
  mat.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 gildAtWorld;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 gildAt=vec4(position,1.);
      #ifdef USE_INSTANCING
        gildAt=instanceMatrix*gildAt;
      #endif
      gildAtWorld=(modelMatrix*gildAt).xyz;`);
    s.fragmentShader = 'varying vec3 gildAtWorld;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 eyeward=normalize(vViewPosition), bounce=reflect(-eyeward,normal);
      float wear=.5+.25*sin(gildAtWorld.x*3.1+sin(gildAtWorld.z*2.3)*1.7)+.25*sin(gildAtWorld.z*4.3+gildAtWorld.y*5.+sin(gildAtWorld.x*1.9)*2.);
      float light=clamp(dot(outgoingLight,vec3(.3,.5,.2)),0.,1.4);
      vec3 gold=mix(vec3(.17,.06,.012),vec3(1.,.57,.15),smoothstep(-.6,.8,bounce.y))*(.3+.72*light)*(.82+.28*wear);
      gold+=vec3(1.,.82,.45)*(pow(max(0.,dot(bounce,normalize(vec3(-.42,.62,.66)))),22.)*.75+pow(1.-abs(dot(normal,eyeward)),3.)*.22);
      outgoingLight=gold;
      #include <opaque_fragment>`);
  };
  return mat;
}
/** Pale stone under strong lamps: keep its own colour and roll the highlights off before they burn out. */
const temper = (mat, key, first) => {
  mat.customProgramCacheKey = () => 'relic-' + key;
  mat.onBeforeCompile = s => { first?.(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float lit=dot(outgoingLight,vec3(.3,.5,.2)), own=max(.05,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*(lit/own),.55)/(1.+max(0.,lit-.78)*.8);
      #include <opaque_fragment>`); };
  return mat;
};
export function relicMaterials(keep, mats) {
  const tex = (image, repeat) => { const t = keep(new THREE.Texture(image)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(repeat); } return t; };
  const std = o => keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, ...o }));
  mats.marble = std({ map: tex(sheets.get('marble'), .42), roughness: .42, color: 0xf0eef4 }); temper(mats.marble, 'marble', project);
  mats.skin = std({ map: tex(sheets.get('props')), roughness: .5, color: 0xdad7e0, emissive: 0xffffff, emissiveIntensity: .12 }); mats.skin.emissiveMap = mats.skin.map; temper(mats.skin, 'skin');
  mats.column = std({ map: tex(shaft()), roughness: .46, color: 0xfffdff, emissive: 0x6f6a78, emissiveIntensity: .3 }); mats.column.map.wrapS = THREE.RepeatWrapping; temper(mats.column, 'column');
  mats.gold = gilding(std({ roughness: .34 }));
  mats.slate = std({ roughness: .55, flatShading: true }); mats.ice = std({ roughness: .16, flatShading: true, emissive: 0x2a8fc4, emissiveIntensity: .34 });
  mats.amethyst = std({ roughness: .2, flatShading: true, emissive: 0x5a1fd0, emissiveIntensity: .55 });
  mats.gilt = mats.gold;
  return mats;
}
export function relicSky(keep, mat, boss, night) {
  const el = document.createElement('canvas'), image = sheets.get('sky'); el.width = image.naturalWidth; el.height = image.naturalHeight; el.getContext('2d').drawImage(image, 0, 0);
  const out = skyMaterial(keep, el, mat, boss, night);
  // Below the horizon, fold back over the cloud banks only, so the sun is seen once.
  mat.fragmentShader = mat.fragmentShader.replace('float v=.016+.96*(1.-abs(mod(f,2.)-1.));', 'float v=.016+.96*(f<1.?f:1.-.42*(1.-abs(mod((f-1.)/.42,2.)-1.)));');
  if (boss) mat.fragmentShader = mat.fragmentShader.replace('    // The eye:', '    col=mix(col,vec3(dot(col,vec3(.35,.5,.15))),.2)*vec3(.86,.85,1.02);\n    // The eye:');
  return out;
}

// ---------- building blocks ----------
const grid = 1 / 1024, uvOf = cell => { const [x, y, w, h] = CELL[cell]; return [x * grid, 1 - (y + h) / 512, w * grid, h / 512]; };
function mesh(kit, role, color, pos, uv, at) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); kit.add(role, color, g, at);
}
/** A flat panel from the sheet, facing `turn` (0 = toward the camera). */
export function panel(kit, cell, x, y, z, w, h, turn = 0, tilt = 0, color = TONE.white) {
  const [u, v, du, dv] = uvOf(cell), a = w / 2, b = h / 2, at = kit.place(x, y, z, turn, tilt);
  mesh(kit, 'skin', color, [-a, -b, 0, a, -b, 0, a, b, 0, -a, -b, 0, a, b, 0, -a, b, 0], [u, v, u + du, v, u + du, v + dv, u, v, u + du, v + dv, u, v + dv], at);
}
/** A ring of facets carrying `reps` copies of a cell, mirrored in turn so the joins meet. */
export function band(kit, cell, x, y, z, top, base, h, reps, cuts = 4, color = TONE.white) {
  const [u, v, du, dv] = uvOf(cell), pos = [], uv = [], n = reps * cuts;
  for (let i = 0; i < n; i++) {
    const a = (i / n - .5 / reps) * TAU, b = ((i + 1) / n - .5 / reps) * TAU, odd = (i / cuts | 0) % 2, k0 = (i % cuts) / cuts, k1 = k0 + 1 / cuts, s = u + du * (odd ? 1 - k0 : k0), t = u + du * (odd ? 1 - k1 : k1);
    const p = [[sin(a) * base, -h / 2, cos(a) * base, s, v], [sin(b) * base, -h / 2, cos(b) * base, t, v], [sin(b) * top, h / 2, cos(b) * top, t, v + dv], [sin(a) * top, h / 2, cos(a) * top, s, v + dv]];
    for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(p[j][0], p[j][1], p[j][2]); uv.push(p[j][3], p[j][4]); }
  }
  mesh(kit, 'skin', color, pos, uv, kit.place(x, y, z));
}
const hoop = (kit, x, y, z, r, t = .06, seg = 40) => kit.hoop('gold', TONE.gold, x, y, z, r, t, 0, Math.PI / 2, seg);
const pale = new THREE.Color(), deep = new THREE.Color();
/** A cut crystal: broad shoulder, long point, lighter toward the tip. */
export function shard(kit, role, [x, y, z], [tx, ty, tz], rad, low, high, n = 6, turn = 0) {
  const at = (k, q) => [...Array(n)].map((_, i) => { const a = turn + i / n * TAU; return [x + (tx - x) * k + cos(a) * rad * q, y + (ty - y) * k, z + (tz - z) * k + sin(a) * rad * q]; });
  const rings = [at(0, 1), at(.3, .86)], pos = [], tone = [], tip = [tx, ty, tz];
  const face = (list, k) => { for (const [p, s] of list) { pos.push(...p); pale.set(low).lerp(deep.set(high), min(1, s)).multiplyScalar(k); tone.push(pale.r, pale.g, pale.b); } };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, k = [1, .84, 1.08, .9, 1.02, .78][i % 6];
    face([[rings[0][i], 0], [rings[1][j], .35], [rings[0][j], 0]], k); face([[rings[0][i], 0], [rings[1][i], .35], [rings[1][j], .35]], k * 1.05); face([[rings[1][i], .35], [tip, 1], [rings[1][j], .35]], k);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals();
  kit.add(role, 0xffffff, g); kit.parts[role].at(-1).setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
}
const slab = (kit, role, color, x, y, z, w, h, d, cut, rx = 0) => { // A block with chamfered upper edges.
  kit.box(role, color, x, y - cut / 2, z, w, h - cut, d, 0, rx);
  const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, cut, 4, 1).rotateY(Math.PI / 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0 ? cut : 0; p.setX(i, p.getX(i) * (w - up * 2)); p.setZ(i, p.getZ(i) * (d - up * 2)); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); kit.add(role, color, flat, kit.place(x, y + h / 2 - cut / 2, z, 0, rx));
};

// ---------- props ----------
const STELES = ['zhulong', 'jiuwei', 'kui', 'wenyao', 'xuangui'];
let stele = 0;
export const resetRelics = () => { stele = 0; };
/** Returns true when it drew the piece. Footprints match the shipped colliders. */
export function relicProp(kit, x, z, r, kind) {
  if (kind === 'pillar') {
    kit.drum('marble', TONE.cream, x, .1, z, r * 1.14, r * 1.2, .2, 24); band(kit, 'frieze', x, .3, z, r * .98, r * 1.1, .2, 8, 3); hoop(kit, x, .42, z, r * .95, .06, 28);
    kit.drum('column', TONE.white, x, 1.52, z, r * .64, r * .76, 2.2, 20); hoop(kit, x, .54, z, r * .8, .05, 28); hoop(kit, x, 2.6, z, r * .72, .085, 28);
    kit.drum('marble', TONE.cream, x, 2.66, z, r * .7, r * .7, .1, 20); kit.drum('marble', TONE.white, x, 2.95, z, .03, r * .58, .5, 20);
  } else if (kind === 'column') {
    band(kit, 'cloud', x, .2, z, r * 1.12, r * 1.28, .4, 10, 1); kit.drum('marble', TONE.cream, x, .39, z, r * 1.1, r * 1.12, .06, 10);
    kit.drum('column', TONE.white, x, 1.75, z, r * .74, r * .84, 2.7, 22); for (const [y, q] of [[.5, .93], [1.72, .9], [3.08, .9]]) hoop(kit, x, y, z, r * q, .085, 32);
    kit.drum('marble', TONE.lilac, x, 3.1, z, r * .84, r * .84, .08, 24);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, u = x + cos(a) * r * 1.35, v = z + sin(a) * r * 1.35; kit.drum('marble', TONE.cream, u, .3, v, .1, .12, .6, 8); kit.drum('gold', TONE.gold, u, .6, v, .12, .12, .05, 8); kit.drum('glow', TONE.ember, u, .78, v, .01, .1, .32, 8); }
  } else if (kind === 'orrery') {
    band(kit, 'cloud', x, .24, z, r * .94, r * 1.1, .4, 8, 1); kit.drum('gold', TONE.gold, x, .03, z, r * 1.12, r * 1.13, .06, 8, TAU / 16); kit.drum('marble', TONE.cream, x, .45, z, r * .9, r * .95, .06, 32); hoop(kit, x, .47, z, r * .86, .06, 40);
    kit.lathe('gold', TONE.gold, x, .46, z, [[.3, 0], [.3, .07], [.21, .12], [.2, .2], [.13, 1.1], [.17, 1.16], [.17, 1.22], [.1, 1.26]], 18); kit.add('gold', TONE.gold, new THREE.SphereGeometry(.38, 24, 16), kit.place(x, 2, z));
  } else if (kind === 'crystal') {
    const s = r / .9; kit.drum('slate', TONE.slate, x, .2, z, r * .98, r * 1.12, .4, 8, .3); hoop(kit, x, .03, z, r * 1.12, .025, 8);
    const low = 0x2fb2e6, high = 0xf0fdff;
    for (const [a, b, c, d, h, q] of [[-.2, .1, .08, .02, 3, .34], [.24, -.3, .42, -.36, 2.25, .24], [.46, .02, .62, .02, 1.75, .21], [-.54, -.22, -.5, -.32, 1.55, .17], [.2, .44, -.04, .5, 1.3, .23], [.6, .36, .62, .42, .98, .15], [-.1, -.52, -.06, -.56, 1.5, .18]])
      shard(kit, 'ice', [x + a * s, .34, z + b * s], [x + c * s, .34 + h * s * .92, z + d * s], q * s, low, high, 6, a * 5);
  } else if (kind === 'winch') {
    band(kit, 'frieze', x, .26, z, r * 1.08, r * 1.12, .3, 10, 3); for (const y of [.06, .46]) hoop(kit, x, y, z, r * 1.08, .07, 48); kit.drum('marble', TONE.cream, x, .45, z, r * 1.04, r * 1.04, .1, 40);
    kit.lathe('gold', TONE.gold, x, .5, z, [[.52, 0], [.52, .08], [.44, .13], [.42, .2], [.3, 1.16], [.36, 1.2], [.36, 1.28], [.2, 1.3]], 20); kit.ball('marble', TONE.white, x, 1.92, z, .22); kit.add('amethyst', 0xb98cff, new THREE.IcosahedronGeometry(.29, 1), kit.place(x, 2.32, z));
  } else if (kind === 'dais') {
    band(kit, 'star', x, .18, z, r, r * 1.06, .36, 10, 4); kit.drum('marble', TONE.cream, x, .35, z, r, r, .04, 48);
    kit.drum('marble', TONE.lilac, x, .52, z, r * .8, r * .86, .34, 48); kit.drum('marble', TONE.cream, x, .84, z, r * .6, r * .66, .34, 48); hoop(kit, x, 1.02, z, r * .6, .06, 48);
    for (const [q, y] of [[.93, .4], [.74, .72]]) kit.hoop('glow', TONE.violet, x, y, z, r * q, .032, 0, Math.PI / 2, 48);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, u = x + cos(a) * .68, v = z + sin(a) * .62, h = .8 + (i % 3) * .24; shard(kit, 'amethyst', [u, 1, v], [u - cos(a) * .08, 1 + h, v - sin(a) * .08], .19, 0x6a2fd8, 0xd9b8ff, 5, i); }
  } else if (kind === 'stele') {
    slab(kit, 'marble', TONE.white, x, .22, z, r * 2, .44, r * 1.6, .14); kit.box('slate', TONE.coal, x, 1.4, z, 1.04, 2, .62, 0, -.06); panel(kit, STELES[stele++ % 5], x, 1.4, z + .325, .66, 1.72, 0, -.06);
    slab(kit, 'gold', TONE.gold, x, 2.5, z - .06, 1.24, .26, .84, .05); for (const s of [-1, 1]) kit.drum('gold', TONE.gold, x + s * .42, 2.84, z - .06, .015, .12, .5, 10, 0, 0, -s * .36);
  } else if (kind === 'altar') {
    for (let i = 0; i < 3; i++) { const q = r * (1 - i * .22); band(kit, i < 2 ? 'frieze' : 'star', x, .19 + i * .34, z, q, q * 1.05, .24, 8 - i, 4); kit.drum('marble', TONE.cream, x, .19 + i * .34, z, q * .99, q * 1.02, .34, 32); hoop(kit, x, .35 + i * .34, z, q, .035, 40); }
    kit.drum('marble', TONE.white, x, 1.08, z, r * .5, r * .5, .06, 32); kit.drum('glow', 0xfff1c8, x, 1.12, z, r * .3, r * .3, .03, 24);
  } else if (kind === 'heart') {
    for (let i = 0; i < 3; i++) { const q = r * (1 - i * .24); kit.drum('marble', i % 2 ? TONE.lilac : TONE.cream, x, .25 + i * .45, z, q, q * 1.02, .48, 56); band(kit, 'frieze', x, .26 + i * .45, z, q * 1.012, q * 1.03, .24, 16 - i * 4, 3); hoop(kit, x, .5 + i * .45, z, q, .07, 64); }
    kit.drum('glow', 0xffe9b0, x, 1.45, z, 1.1, 1.1, .08, 32);
  } else if (kind === 'conduit') {
    kit.drum('column', TONE.white, x, .95, z, r * .74, r * .92, 1.7, 18); for (const [y, q] of [[.1, 1], [.34, .97], [1.5, .84], [1.8, .8]]) hoop(kit, x, y, z, r * q, .06, 28); kit.drum('glow', 0x7fe9ff, x, 1.95, z, r * .5, r * .5, .3, 14);
  } else return false;
  return true;
}
/** An engraved ring of the armillary: gold with cloud-jade insets. */
export function relicRing(mats, keep, r) {
  const kit = new Kit(); kit.add('gold', TONE.gold, new THREE.TorusGeometry(r, .058, 10, 72));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; kit.add('ceramic', 0x3f9a98, new THREE.SphereGeometry(.075, 10, 8).scale(1.9, .72, 1), kit.place(cos(a) * r, sin(a) * r, 0, 0, 0, a + Math.PI / 2)); }
  return kit.build(mats, keep, 'ArmillaryRing', false);
}
/** Winch arms, built apart because they turn. */
export function relicArms(kit) {
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; kit.drum('gold', TONE.gold, cos(a) * 1.3, 1.5, sin(a) * 1.3, .055, .055, 2.4, 10, -a, 0, Math.PI / 2); kit.add('marble', TONE.white, new THREE.SphereGeometry(.18, 16, 12), kit.place(cos(a) * 2.5, 1.5, sin(a) * 2.5)); }
}
export function relicCar(kit) {
  kit.box('marble', TONE.cream, 0, 1.02, 0, 2.96, 1.42, 1.86); kit.box('slate', TONE.coal, 0, .2, 0, 2.7, .3, 1.6);
  for (const s of [-1, 1]) {
    panel(kit, 'side', 0, 1.02, s * .95, 3, 1.44, s > 0 ? 0 : Math.PI); panel(kit, 'end', s * 1.5, 1.02, 0, 1.9, 1.44, s * Math.PI / 2);
    for (let i = 0; i < 3; i++) kit.box('glow', i === 1 ? 0x8cf0ff : 0xffce7a, -.9 + i * .9, 1.21, s * .955, .6, .5, .02);
  }
  slab(kit, 'gold', TONE.gold, 0, 1.86, 0, 3.24, .26, 2.12, .1); kit.box('glow', 0xff8a4a, -1.52, .62, 0, .04, .1, 1.2);
}
/** Four thin bars and a lozenge: the signal colour frames the carving instead of covering it. */
export function steleFrame(keep) {
  const kit = new Kit(), w = .74, h = 1.8, t = .075;
  for (const s of [-1, 1]) { kit.box('glow', 0xffffff, s * w / 2, 0, 0, t, h + t, .05); kit.box('glow', 0xffffff, 0, s * h / 2, 0, w, t, .05); } kit.box('glow', 0xffffff, 0, 1.11, .16, .2, .2, .1, 0, 0, Math.PI / 4);
  const parts = kit.parts.glow, pos = new Float32Array(parts.reduce((n, g) => n + g.attributes.position.array.length, 0)); let at = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, at); at += g.attributes.position.array.length; g.dispose(); }
  const out = keep(new THREE.BufferGeometry()); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return out;
}
/** Colonnade posts share the shaft; the wreaths keep their places. */
export function relicPost(kit, x, h, z) {
  kit.drum('column', TONE.white, x, h / 2 - .4, z, .27, .33, h, 14); slab(kit, 'gold', TONE.gold, x, h - .34, z, .84, .2, .84, .05); hoop(kit, x, h - .54, z, .3, .04, 18); hoop(kit, x, .06, z, .35, .05, 18);
}
/** The city above: lantern halls hung from broken rock, far behind the last colonnade. */
export function hangingCity(kit, cx, z0, rand) {
  // Leaned back toward the camera, which looks down at fifty degrees: otherwise only roofs would show.
  const lean = (part, x, y, z, s) => { const at = new THREE.Matrix4().makeRotationX(-.62).setPosition(x, y, z).scale(new THREE.Vector3(s, s, s)); for (const [role, list] of Object.entries(part.parts)) for (const g of list) { g.applyMatrix4(at); (kit.parts[role] ??= []).push(g); } };
  const hall = (x, y, z, s) => {
    const k = new Kit(), roof = (cy, w) => { const g = new THREE.CylinderGeometry(w * .22, w, w * .36, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); k.add('slate', 0x4a5cA4, g, k.place(0, cy, 0)); k.drum('gold', TONE.gold, 0, cy - w * .19, 0, w * 1.04, w * 1.04, w * .06, 4, Math.PI / 4); k.drum('gold', TONE.gold, 0, cy + w * .2, 0, w * .1, w * .24, w * .08, 4, Math.PI / 4); };
    k.drum('slate', 0x5a5488, 0, 2.5, 0, .62, .22, .6, 6, rand() * 3); k.drum('gold', TONE.gold, 0, 1.6, 0, .035, .035, 1.4, 5);
    for (const [d, w] of [[.62, .8], [-.1, 1.15], [-.78, .7]]) { roof(d, w); k.box('glow', 0xffcf74, 0, d - .37, 0, w * .95, .36, w * .95); for (const q of [-1, 0, 1]) k.box('slate', 0x5b3f60, q * w * .32, d - .37, w * .48, .05, .38, .03); k.drum('gold', TONE.gold, 0, d - .57, 0, w * .72, w * .6, .06, 4, Math.PI / 4); }
    k.drum('gold', TONE.gold, 0, -1.62, 0, .1, .01, .56, 6); k.add('ice', 0x9ff5ff, new THREE.OctahedronGeometry(.15), k.place(0, -1.98, 0)); lean(k, x, y, z, s);
  };
  for (const [x, y, z, s] of HALLS) hall(cx + x, y - 4.4, z0 + z, s);
  for (const [x, y, z, l] of [[-5.6, 1.6, -14, 3], [3.4, 1.4, -14.6, 2.6], [8, 2.2, -16, 3]]) { const k = new Kit(); k.box('slate', 0x2f7f8c, 0, 0, 0, .42, l, .04); for (const s of [-1, 1]) k.box('gold', TONE.gold, s * .22, 0, 0, .05, l, .06); lean(k, cx + x, y - 4, z0 + z, 1); }
}
const HALLS = [[1, .6, -15, 1.5], [-3.4, 1.2, -17, .95], [5.6, 1.4, -17, 1], [-7.6, 2, -19, .8], [9.6, 2.2, -19, .85], [-1.4, 3, -20, 1.1], [3.6, 3.2, -21, .9], [7.4, -.8, -15, .6], [-5.6, -.6, -15, .6], [-11, 1.4, -18, .7], [12.6, .8, -17, .7]];
