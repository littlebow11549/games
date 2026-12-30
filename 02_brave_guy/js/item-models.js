// Random-item models. Every item is built once, merged per finish, and shared by all copies:
// bevelled parts, ink outlines, printed labels, and painted light (matcaps) that reads in any stage.
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { themedModels } from './item-models-themed.js?v=20261230pour1';
import { ownModels } from './item-models-own.js?v=20261230pour1';
import { loadPrints, sheet, tongue, word as say, printShop, LETTERS } from './item-prints.js?v=20261229stage1';

const PI = Math.PI, INK = '#1d1426', FONT = '"BG Black","Noto Sans TC",sans-serif';
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const paint = (w, h, draw) => texture(canvas(w, h, draw));

// ---- finishes: a lit ball painted per pixel, looked up by the surface normal
const FINISH = {
  plastic: { base: .76, light: .34, spec: .85, tight: 42, rim: .20 }, rubber: { base: .77, light: .33, spec: .20, tight: 9, rim: .12 },
  paper: { base: .87, light: .13, spec: 0, tight: 1, rim: .04 }, metal: { base: .48, light: .42, spec: .95, tight: 60, rim: .42, bands: .34 },
};
const matcaps = new Map();
function matcap(kind) {
  if (matcaps.has(kind)) return matcaps.get(kind);
  const f = FINISH[kind], S = 128, L = [-.44, .40, .80], H = [-.26, .39, .88];
  const t = texture(canvas(S, S, (g) => {
    const im = g.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      let x = (i + .5) / S * 2 - 1, y = 1 - (j + .5) / S * 2; const r = Math.hypot(x, y); if (r > .995) { x *= .995 / r; y *= .995 / r; }
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), d = Math.max(0, x * L[0] + y * L[1] + z * L[2]), step = d > .55 ? 1 : d > .5 ? .8 + (d - .5) * 4 : .55 + d * .5;
      let v = f.base + f.light * step * d ** .6; if (f.bands) v += f.bands * Math.sin(y * 7 + x * 1.5) * .5 + (y > .05 && y < .22 ? .22 : 0);
      const spec = f.spec * Math.max(0, x * H[0] + y * H[1] + z * H[2]) ** f.tight, rim = f.rim * Math.max(0, .42 - z) * 2 * (x > 0 ? 1 : .4), k = (j * S + i) * 4;
      im.data[k] = Math.min(255, 255 * (v * (d > .5 ? 1 : .93) + spec + rim * .8)); im.data[k + 1] = Math.min(255, 255 * (v * (d > .5 ? .985 : .90) + spec + rim * .85)); im.data[k + 2] = Math.min(255, 255 * (v * (d > .5 ? .95 : 1.0) + spec * .95 + rim)); im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }));
  matcaps.set(kind, t); return t;
}
let ink = null;
const outline = () => (ink ??= new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, toneMapped: false }));

// ---- a small workbench: add parts, merge them by finish
function bench() {
  const bins = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), tint = new THREE.Color();
  const push = (key, make, g, color) => {
    g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { tint.set(typeof color === 'function' ? color(i, g) : color).toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!bins.has(key)) bins.set(key, { make, list: [] }); bins.get(key).list.push(g);
  };
  const add = (g, { k = 'plastic', c = '#ffffff', map = null, bump = null, alpha = false, o = .022, hull = null, on = null, at = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) => {
    M.compose(new THREE.Vector3(...at), Q.setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)); if (on) M.premultiply(on);
    if (hull) push('ink', outline, hull.clone().applyMatrix4(M), INK);
    else if (o) { const h = g.clone(); h.computeBoundingBox(); const b = h.boundingBox, z = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()); h.translate(-m.x, -m.y, -m.z).scale(1 + 2 * o / Math.max(z.x, .02), 1 + 2 * o / Math.max(z.y, .02), 1 + 2 * o / Math.max(z.z, .02)).translate(m.x, m.y, m.z).applyMatrix4(M); push('ink', outline, h, INK); }
    push(k + (map?.uuid || ''), () => new THREE.MeshMatcapMaterial({ matcap: matcap(k), map, bumpMap: bump, bumpScale: bump ? 2.2 : 1, vertexColors: true, side: alpha ? THREE.DoubleSide : THREE.FrontSide, alphaTest: alpha ? .5 : 0, toneMapped: false }), g.clone().applyMatrix4(M), c); return api;
  };
  const api = { add, done() { const root = new THREE.Group(); for (const { make, list } of bins.values()) { const m = new THREE.Mesh(mergeGeometries(list), make()); m.castShadow = true; m.userData.shared = true; root.add(m); } return root; } };
  return api;
}
const lathe = (pts, n = 32) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8);
/** The same bench with everything added to it moved as one piece. */
function within(b, at, r = [0, 0, 0], k = 1) {
  const on = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(k, k, k)), w = { add(g, o = {}) { b.add(g, { ...o, on: o.on ? on.clone().multiply(o.on) : on }); return w; } }; return w;
}
/** A closed tube that swells and thins along its path: poured liquid, steam. `flat` squeezes it towards the viewer. */
function swell(pts, radii, flat = 1, n = 28, sides = 10) {
  const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(path, n, 1, sides), P = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { path.getPointAt(i / n, c); const u = i / n * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(u)), t = u - k, r = radii[k] + (radii[k + 1] - radii[k]) * t * t * (3 - 2 * t); for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; v.fromBufferAttribute(P, q).sub(c).multiplyScalar(r); P.setXYZ(q, c.x + v.x, c.y + v.y, c.z + v.z * flat); } }
  g.computeVertexNormals(); return g;
}
const flow = (b, pts, radii, { flat = 1, o = .016, n = 18, ...rest }) => b.add(swell(pts, radii, flat, n), { ...rest, hull: swell(pts, radii.map((r) => r + o), flat, n) });
/** Hard faces, so a round part catches the light in planes. */
const facet = (g) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const drop = (b, at, r, k, c, o = .014) => b.add(lathe([[0, -.5], [.3, -.42], [.44, -.18], [.4, .06], [.2, .36], [0, .72]].map(([x, y]) => [x * k, y * k]), 14), { c, at, r, o });
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
/** Rounded slab lying in the xy plane. */
function slab(w, h, d, r = .04, bevel = .014) {
  const x = w / 2 - bevel, y = h / 2 - bevel, s = new THREE.Shape(); r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - bevel * 2), bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2 + bevel);
}
const text = (g, s, x, y, size, color, stroke) => { g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (stroke) { g.strokeStyle = stroke; g.lineWidth = size * .2; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); };

// ---- stationery
function pencil(b, at = [0, 0, 0], r = [0, 0, 0], tone = '#ffb400') {
  const P = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)), put = (g, o) => b.add(g.applyMatrix4(P), o);
  const hex = new THREE.CylinderGeometry(.062, .062, .62, 6, 1).toNonIndexed(); hex.computeVertexNormals(); const dark = '#' + new THREE.Color(tone).multiplyScalar(.86).getHexString();
  put(hex, { c: (i) => (Math.floor(i / 6) % 2 ? tone : dark), o: .014 });
  const wood = new THREE.CylinderGeometry(.022, .062, .15, 6, 1).toNonIndexed(); wood.computeVertexNormals();
  put(wood.translate(0, .385, 0), { k: 'paper', c: '#ffd9a0', o: .012 }); put(new THREE.ConeGeometry(.023, .06, 8).translate(0, .488, 0), { c: '#33303c', o: .008 });
  put(lathe([[.062, -.40], [.068, -.39], [.062, -.37], [.068, -.35], [.062, -.33], [.066, -.31]], 16), { k: 'metal', c: '#dfe6ee', o: .012 }); put(lathe([[0, -.50], [.045, -.495], [.06, -.47], [.06, -.40]], 16), { k: 'rubber', c: '#ff7fa8', o: .012 });
}
const shop = printShop({ paint, text });
let notebookLabel, rulerMap, sleeveMap;
function notebook(b) {
  const drawn = shop.print('notebook', 736, 960, (g) => { shop.letter(g, say('notebook'), 393, 412, 450, 128, '#1c4f7a'); shop.letter(g, say('slogan'), 392, 806, 400, 58, '#17603f'); });
  notebookLabel ??= paint(256, 320, (g, w, h) => { g.fillStyle = '#2f9e74'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff18'; for (let i = -10; i < 20; i++) { g.save(); g.translate(i * 34, 0); g.rotate(.5); g.fillRect(0, -200, 13, 700); g.restore(); } g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(44, 52, 178, 120, 12); g.fill(); g.stroke(); text(g, '作業簿', 133, 92, 44, '#1c4f7a'); g.strokeStyle = '#8fb0c8'; g.lineWidth = 4; for (const y of [130, 152]) { g.beginPath(); g.moveTo(66, y); g.lineTo(200, y); g.stroke(); } text(g, '明天再寫', 133, 250, 34, '#ffe27a', '#17603f'); });
  b.add(slab(.50, .64, .028, .04), { c: '#12a566', at: [0, 0, .062] }).add(slab(.50, .64, .028, .04), { c: '#0d8a55', at: [0, 0, -.062] }).add(slab(.47, .60, .10, .02), { k: 'paper', c: '#fff6df', at: [.012, 0, 0], o: 0 });
  for (let i = -2; i <= 2; i++) b.add(new THREE.BoxGeometry(.003, .59, .004), { k: 'paper', c: '#c9b894', at: [.249, 0, i * .018], o: 0 });
  b.add(plane(.46, .60), { map: drawn || notebookLabel, at: [.012, 0, .078], o: 0 }); for (let i = 0; i < 8; i++) b.add(new THREE.TorusGeometry(.078, .011, 6, 14), { k: 'metal', c: '#e6ecf4', at: [-.25, -.26 + i * .074, 0], r: [PI / 2, 0, 0], o: 0 });
}
function eraser(b, at = [0, 0, 0], r = [0, 0, 0]) {
  const sleeve = sheet('notebook') && shop.once('sleeve', () => paint(256, 128, (g, w, h) => { g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 42, w, 44); g.fillStyle = INK; g.fillRect(0, 38, w, 5); g.fillRect(0, 85, w, 5); shop.letter(g, say('eraser'), 128, 65, 236, 34, INK); }));
  sleeveMap ??= paint(256, 128, (g, w, h) => { g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 42, w, 44); g.fillStyle = INK; g.fillRect(0, 38, w, 5); g.fillRect(0, 85, w, 5); text(g, '擦掉黑歷史', 128, 65, 34, INK); });
  const P = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)), put = (g, o) => b.add(g.applyMatrix4(P), o);
  put(slab(.40, .20, .13, .05, .03), { k: 'rubber', c: '#fffdf8' }); put(slab(.27, .215, .145, .02), { k: 'paper', c: '#2f6fe0', at: [0, 0, 0] }); for (const s of [1, -1]) put(plane(.255, .20).rotateY(s < 0 ? PI : 0).translate(0, 0, .0745 * s), { k: 'paper', map: sleeve || sleeveMap, o: 0 });
}
function ruler(b, at = [0, 0, 0], r = [0, 0, 0]) {
  rulerMap ??= paint(512, 80, (g, w, h) => { g.fillStyle = '#ffd34d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff70'; g.fillRect(0, 50, w, 12); g.strokeStyle = INK; for (let i = 0; i <= 60; i++) { const x = 16 + i * 8; g.lineWidth = i % 5 ? 2 : 3.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, i % 10 ? i % 5 ? 14 : 22 : 30); g.stroke(); } for (let i = 0; i <= 6; i++) text(g, String(i), 22 + i * 78, 46, 24, INK); });
  const P = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)), put = (g, o) => b.add(g.applyMatrix4(P), o);
  put(slab(.86, .135, .03, .02, .008), { c: '#ffc93a', o: .014 }); for (const s of [1, -1]) put(plane(.84, .12).rotateY(s < 0 ? PI : 0).translate(0, 0, .0165 * s), { map: rulerMap, o: 0 });
}

// ---- hero props
function clock(b) {
  const face = shop.print('clockface', 1024, 1024) || paint(320, 320, (g) => {
    const q = g.createRadialGradient(140, 120, 20, 160, 160, 165); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#f3e4c2'); g.fillStyle = q; g.fillRect(0, 0, 320, 320); g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const a = i * PI / 30, l = i % 5 ? 6 : 15; g.strokeStyle = i % 5 ? '#8d7c6c' : INK; g.lineWidth = i % 5 ? 3 : 7; g.beginPath(); g.moveTo(160 + Math.sin(a) * 146, 160 - Math.cos(a) * 146); g.lineTo(160 + Math.sin(a) * (146 - l), 160 - Math.cos(a) * (146 - l)); g.stroke(); }
    for (const [s, x, y] of [['12', 160, 44], ['3', 278, 162], ['6', 160, 282], ['9', 42, 162]]) text(g, s, x, y, 36, INK);
    // the face that keeps students awake
    g.strokeStyle = INK; for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.ellipse(160 + 48 * s, 146, 29, 33, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(160 + 40 * s, 152, 13, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(160 + 40 * s - 4, 147, 4.5, 0, 7); g.fill(); g.lineWidth = 14; g.beginPath(); g.moveTo(160 + 84 * s, 94); g.lineTo(160 + 20 * s, 118); g.stroke(); }
    g.fillStyle = '#8b2f3c'; g.lineWidth = 6; g.beginPath(); g.moveTo(112, 200); g.quadraticCurveTo(160, 188, 208, 200); g.quadraticCurveTo(204, 246, 160, 246); g.quadraticCurveTo(116, 246, 112, 200); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(122, 201); g.quadraticCurveTo(160, 192, 198, 201); g.lineTo(195, 212); g.quadraticCurveTo(160, 204, 125, 212); g.fill();
    g.lineWidth = 9; g.strokeStyle = '#1b8f8a'; g.beginPath(); g.moveTo(160, 172); g.lineTo(146, 66); g.stroke(); g.lineWidth = 12; g.beginPath(); g.moveTo(160, 172); g.lineTo(112, 104); g.stroke(); g.fillStyle = '#ffc21f'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(160, 172, 12, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#ffffffc0'; g.lineWidth = 11; g.beginPath(); g.arc(160, 160, 128, PI * 1.08, PI * 1.34); g.stroke();
  });
  const T = '#06a79c';
  b.add(lathe([[0, -.19], [.30, -.19], [.385, -.155], [.43, -.08], [.44, 0], [.43, .08], [.40, .13]], 40), { c: T, r: [PI / 2, 0, 0], o: .026 })
    .add(new THREE.TorusGeometry(.385, .042, 12, 44), { k: 'metal', c: '#fff3cf', at: [0, 0, .13], o: 0 }).add(new THREE.CircleGeometry(.375, 44), { k: 'paper', map: face, at: [0, 0, .135], o: 0 });
  for (const s of [-1, 1]) {
    b.add(lathe([[0, -.022], [.165, -.022], [.178, -.01], [.17, .03], [.135, .095], [.07, .14], [0, .15]], 28), { k: 'plastic', c: '#ffb810', at: [.265 * s, .44, 0], r: [0, 0, -.52 * s], o: .022 }).add(new THREE.SphereGeometry(.034, 12, 8), { k: 'metal', c: '#fff0c0', at: [.345 * s, .585, 0], o: .014 }).add(new THREE.CylinderGeometry(.03, .03, .1, 10), { k: 'metal', c: '#c8d2dc', at: [.235 * s, .385, 0], r: [0, 0, -.52 * s], o: 0 })
      .add(new THREE.CapsuleGeometry(.048, .12, 6, 12), { c: '#127f7a', at: [.25 * s, -.43, 0], r: [0, 0, .55 * s], o: .02 });
  }
  b.add(new THREE.CapsuleGeometry(.036, .06, 6, 12), { k: 'metal', c: '#e7edf4', at: [0, .56, 0], r: [0, 0, PI / 2], o: .018 }).add(new THREE.CylinderGeometry(.016, .016, .14, 8), { k: 'metal', c: '#c8d2dc', at: [0, .49, 0], o: .01 });
  b.add(new THREE.CylinderGeometry(.07, .08, .07, 14), { k: 'metal', c: '#8f9bab', at: [.31, .17, -.17], r: [-1.1, 0, -.4], o: .015 }).add(tube([[.33, .20, -.22], [.42, .34, -.28], [.52, .36, -.22], [.55, .50, -.16]], .021), { k: 'paper', c: '#d8c39a', o: .011 });
}
function basketball(b) {
  const W = 512, H = 256, bump = document.createElement('canvas'); bump.width = W; bump.height = H; const bg = bump.getContext('2d'), bi = bg.createImageData(W, H);
  const map = paint(W, H, (g) => {
    const im = g.createImageData(W, H), pits = (u, v) => { const a = u * 150, c = v * 75, i = Math.floor(a), row = Math.floor(c) % 2 ? .5 : 0, x = (a + row) % 1 - .5, y = c % 1 - .5; return Math.max(0, 1 - Math.hypot(x, y) * 2.3) * (i >= 0 ? 1 : 0); };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const th = (j + .5) / H * PI, ph = (i + .5) / W * 2 * PI, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph), k = (j * W + i) * 4;
      const seam = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(z) - .60) * 1.15), line = Math.max(0, Math.min(1, (.034 - seam) / .012)), pit = pits((i + .5) / W, (j + .5) / H) * Math.sin(th), hue = .95 + .05 * Math.sin(ph * 3 + y * 4), c = [250 * hue + 5 * pit, 108 * hue + 24 * pit, 14 + 18 * pit], d = [40, 24, 34];
      for (let n = 0; n < 3; n++) im.data[k + n] = c[n] * (1 - line) + d[n] * line; im.data[k + 3] = 255; const e = 255 * Math.max(0, .55 + pit * .45 - line * .55); bi.data[k] = bi.data[k + 1] = bi.data[k + 2] = e; bi.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); for (const x of [0, 256, 512]) text(g, 'BRAVE', x, 92, 25, '#2a1a26');
  });
  bg.putImageData(bi, 0, 0); b.add(new THREE.SphereGeometry(.5, 40, 28), { k: 'rubber', map, bump: new THREE.CanvasTexture(bump), o: .028 });
}
function bucket(b) {
  const label = shop.print('bucketlabel', 512, 256, (g) => shop.letter(g, say('bucket'), 256, 88, 430, 92, INK)) || paint(256, 128, (g) => { g.clearRect(0, 0, 256, 128); g.fillStyle = '#ffd22e'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.roundRect(8, 10, 240, 108, 16); g.fill(); g.stroke(); text(g, '小心地滑', 128, 52, 50, INK); g.fillStyle = INK; for (let i = 0; i < 9; i++) { g.save(); g.translate(26 + i * 26, 96); g.transform(1, 0, -.6, 1, 0, 0); g.fillRect(-7, -9, 13, 18); g.restore(); } });
  const water = paint(256, 256, (g) => { const q = g.createRadialGradient(110, 100, 10, 128, 128, 140); q.addColorStop(0, '#d9fbff'); q.addColorStop(.55, '#7fdcf5'); q.addColorStop(1, '#3aa3d8'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffffffc8'; g.lineCap = 'round'; for (const [r, a, l, w] of [[92, 3.4, 1.2, 10], [70, 3.7, .7, 7], [96, .4, .9, 8], [50, .8, .8, 5]]) { g.lineWidth = w; g.beginPath(); g.arc(128, 128, r, a, a + l); g.stroke(); } });
  const w = within(b, [.10, -.06, 0], [.12, .12, .09]);
  w.add(lathe([[0, -.31], [.25, -.31], [.275, -.29], [.292, -.14], [.306, -.13], [.300, -.11], [.335, .13], [.349, .14], [.343, .16], [.365, .27], [.392, .275], [.396, .30], [.38, .315], [.35, .30], [.335, .20], [.30, -.05]], 40), { c: '#1273f0', hull: lathe([[0, -.336], [.272, -.336], [.300, -.30], [.332, -.10], [.390, .25], [.420, .275], [.424, .31], [.39, .342], [.35, .32]], 40) })
    .add(new THREE.CircleGeometry(.345, 36), { map: water, at: [0, .245, 0], r: [-PI / 2, 0, 0], o: 0 }).add(new THREE.CylinderGeometry(.342, .305, .21, 24, 1, true, -.62, 1.24), { k: 'paper', map: label, alpha: true, at: [0, -.005, 0], o: 0 });
  for (const [x, z, r] of [[-.10, .16, .075], [.02, .22, .06], [-.2, -.12, .07], [-.06, -.2, .06], [.24, .14, .08], [.27, -.02, .065], [.16, -.2, .07], [-.02, .02, .06], [.14, .24, .05]]) w.add(new THREE.SphereGeometry(r, 12, 8), { c: '#f6fdff', at: [x, .27, z], o: .009 });
  w.add(slab(.27, .17, .12, .035, .025), { k: 'rubber', c: '#ffd21c', at: [.09, .345, .04], r: [.35, .35, .28], o: .016 });
  for (const s of [-1, 1]) w.add(new THREE.SphereGeometry(.044, 12, 8), { k: 'metal', c: '#dfe6ee', at: [.392 * s, .25, 0], o: .014 });
  w.add(tube([[-.385, .25, 0], [-.37, .47, -.05], [-.22, .65, -.09], [0, .71, -.10], [.22, .65, -.09], [.37, .47, -.05], [.385, .25, 0]], .019, 36), { k: 'metal', c: '#e6ecf4', o: .012 }).add(new THREE.CapsuleGeometry(.05, .16, 6, 14), { c: '#ff4f8b', at: [0, .708, -.10], r: [0, 0, PI / 2], o: .017 });
  // the pour: over the low lip, down to the floor, and up again as a splash. Lit by which way the water faces.
  const wet = (q, g) => { const n = g.attributes.normal, x = n.getX(q), y = n.getY(q); return x < -.72 ? '#35b4f0' : x < -.25 ? '#f2fdff' : x < .30 ? '#8be6ff' : x < .62 ? '#d2f7ff' : y < -.5 ? '#2a9fe2' : '#4cc4f6'; };
  flow(b, [[.04, .17, .12], [-.12, .215, .17], [-.25, .20, .20], [-.365, .07, .20], [-.40, -.12, .19], [-.415, -.34, .17]], [.04, .085, .092, .072, .056, .075], { flat: .8, o: .018, c: wet });
  for (const [x, y, r] of [[-.66, -.27, .042], [-.55, -.17, .036], [-.27, -.17, .034], [-.17, -.27, .042]]) flow(b, [[-.415, -.37, .17], [(-.415 + x) / 2, -.37, .19], [x * .9 - .415 * .1, (y - .36) / 2, .20], [x, y, .20]], [.075, r * 1.35, r, r * .45], { n: 10, c: wet });
  b.add(new THREE.SphereGeometry(.15, 20, 10), { c: wet, at: [-.415, -.375, .16], s: [1.35, .30, .8], o: .018 });
  for (const [x, y, k, q] of [[-.63, -.05, .10, -.35], [-.21, -.05, .075, .3], [-.76, -.33, .065, .5], [-.57, .08, .055, -.2], [-.07, -.35, .07, 1.0]]) drop(b, [x, y, .16], [0, 0, q], k, '#b4f0ff');
}
const standees = new Map(), STANDEE = { campus: '05_紙板人立牌', office: '05_上班族紙板人立牌', angel: '06_小天使請稍候立牌' };
function decoy(b, who = 'campus', line = '上課中', aside = '本人有在聽') {
  const T = standees.get(who), sign = shop.print('board', 1140, 516, (g) => { shop.letter(g, say(who), 570, 200, 860, 190, '#24406e'); shop.letter(g, say(who + '2'), 570, 372, 860, 100, '#c24a3a'); }, 'board' + who) || paint(320, 150, (g) => { g.fillStyle = '#c99859'; g.fillRect(0, 0, 320, 150); g.strokeStyle = '#b3813f'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, i * 11 + 4); g.lineTo(320, i * 11 + 4); g.stroke(); } g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(16, 14, 288, 122, 8); g.fill(); g.stroke(); text(g, line, 160, 56, 58, '#24406e'); text(g, aside, 160, 110, 32, '#c24a3a'); });
  const kraft = '#c08a4c'; for (let i = 0; i < 6; i++) b.add(plane(1.3, 1.3), { k: 'paper', c: i % 2 ? '#a97638' : '#d3a264', map: T, alpha: true, at: [0, .16, -.018 * (i + 1)], o: 0 });
  b.add(plane(1.3, 1.3), { k: 'paper', map: T, alpha: true, at: [0, .16, 0], o: 0 });
  b.add(slab(.98, .46, .05, .03), { k: 'paper', c: kraft, at: [0, -.50, .05], o: .02 }).add(plane(.95, .43), { k: 'paper', map: sign, at: [0, -.50, .078], o: 0 });
  for (const s of [-1, 1]) b.add(plane(.20, .07), { c: '#bfe9f2', at: [.42 * s, -.29, .082], r: [0, 0, -.6 * s], o: .006 });
  b.add(slab(.26, .92, .03, .02), { k: 'paper', c: kraft, at: [0, -.25, -.26], r: [.36, 0, 0], o: .014 });
}

const MODELS = {
  toss(b) {
    notebook(within(b, [.09, -.03, -.02], [0, -.30, -.13], 1.08)); pencil(b, [-.43, .03, .10], [0, 0, .36]); pencil(b, [-.21, .07, .17], [0, 0, .13], '#ff4d72'); ruler(within(b, [.12, .28, -.19], [0, 0, -.76], 1.12)); eraser(within(b, [.12, -.36, .24], [.1, -.35, .10], 1.15));
  },
  bomb: clock, roll: basketball, slip: bucket, decoy: (b) => decoy(b),
};
const TOSSED = [(b) => pencil(b), (b) => eraser(b), notebook, (b) => pencil(b, [0, 0, 0], [0, 0, 0], '#ff4d72'), (b) => ruler(b)];
const KINDS = Object.keys(MODELS), FOODS = ['riceball', 'chicken', 'bento', 'bun', 'cocoa'];
const SETS = { campus: { ...MODELS, tossed: TOSSED, pour: true, puddle: { inner: '#d6fbffd8', mid: '#78d8f2c8', outer: '#3f9fe0d8', shore: '#f2ffffee', deep: '#2f86c890' } }, ...themedModels({ lathe, tube, plane, slab, paint, text, decoy, within, flow, drop, facet }) }; const own = ownModels({ lathe, tube, plane, slab, paint, text, standee: (who) => standees.get(who), within, flow, drop, facet }); Object.assign(SETS, { angel: own.angel, nightmare: own.nightmare });
const built = new Map();
const model = (key, build) => { if (!built.has(key)) { const b = bench(); build(b); built.set(key, b.done()); } return built.get(key).clone(); };
export const itemModel = (kind, set = 'campus') => own.food[kind] ? model('food' + kind + tongue(), own.food[kind]) : model(set + kind + tongue(), SETS[set][kind]);
export const tossedModel = (i, set = 'campus') => { const list = SETS[set].tossed, k = i % list.length; return model(set + 'toss' + k + tongue(), list[k]); };
/** Things on casters glide and turn; round things tumble and bounce. */
export const glides = (set) => !!SETS[set].glide;
/** Containers modelled mid-pour stand in their puddle; the others lie on their side. */
export const pours = (set) => !!SETS[set].pour;

/** A little star that burns at the end of the clock's fuse. */
export function fuseSpark() {
  const s = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, r = i % 2 ? .055 : .17; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.Group(), g0 = new THREE.ShapeGeometry(s); for (const [c, k, z] of [['#fff3b0', 1, 0], ['#ffffff', .5, .01]]) { const m = new THREE.Mesh(g0, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false })); m.scale.setScalar(k); m.position.z = z; g.add(m); }
  g.position.set(.55, .52, -.16); return g;
}
/** Puddle painted once: an uneven pool with a bright shore and reflections. */
const puddles = new Map();
export function puddleTexture(set = 'campus') {
  const tone = SETS[set].puddle;
  if (!puddles.has(set)) puddles.set(set, paint(512, 512, (g) => {
    const edge = (k) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * 2 * PI, r = (208 + 20 * Math.sin(a * 3 + 1) + 15 * Math.sin(a * 5 + 2.2) + 8 * Math.sin(a * 9)) * k; g[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } g.closePath(); };
    const q = g.createRadialGradient(220, 210, 30, 256, 256, 240); q.addColorStop(0, tone.inner); q.addColorStop(.6, tone.mid); q.addColorStop(1, tone.outer); edge(1); g.fillStyle = q; g.fill(); g.lineWidth = 9; g.strokeStyle = tone.shore; g.stroke(); edge(.93); g.lineWidth = 4; g.strokeStyle = tone.deep; g.stroke();
    g.lineCap = 'round'; g.strokeStyle = '#ffffffd8'; for (const [x, y, r, a, l, w] of [[250, 250, 150, 3.4, .9, 15], [250, 250, 118, 3.6, .5, 9], [262, 262, 160, .3, .7, 12], [262, 262, 92, .5, .9, 7], [330, 180, 26, 0, 6.3, 5], [180, 330, 18, 0, 6.3, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, a + l); g.stroke(); }
  }));
  return puddles.get(set);
}
const ready = new Map();
/** Loads the print and builds one place's items ahead of its first drop. Resolves to the button icons.
    `language` turns on the drawn art (AR-120), with its labels in that language. */
export function prepareItems(renderer, set = 'campus', language = null, stage = false) {
  if (!ready.has(set)) ready.set(set, build(renderer, set, language, stage).catch((err) => { ready.delete(set); throw err; }));
  return ready.get(set);
}
async function build(renderer, set, language, stage) {
  const drawn = language ? await loadPrints(set, language, stage).catch((err) => { console.warn('item art', err); return null; }) : null; // without it the original look steps in
  if (STANDEE[set] && !standees.has(set)) standees.set(set, await new THREE.TextureLoader().loadAsync(new URL(`../assets/runtime/pic/items/brave_guy_item${STANDEE[set]}.webp`, import.meta.url).href).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }));
  await document.fonts?.load(`900 40px ${FONT}`, '期限作業簿急件速回最終版第次修改再一其實好卡紙加班特調中在放空情勒賓果為你好失望變了忍一下隨便沒關係別人都懂泡無奈我很舊帳緒包袱超重心靈雞湯是福利社鮭魚超商御飯糰炸' + (drawn ? LETTERS : '')).catch(() => {});
  // One model per tick, so entering a stage never stalls on the whole set.
  const rest = () => new Promise((go) => setTimeout(go));
  for (const k of [...KINDS, ...FOODS]) { itemModel(k, set); await rest(); } for (let i = 0; i < SETS[set].tossed.length; i++) { tossedModel(i, set); await rest(); } puddleTexture(set);
  return renderer ? { ...itemIcons(renderer, set, drawn), ...drawn } : null;
}
/** Button icons are photographs of the models, so the button always matches the pickup. */
function itemIcons(renderer, set, drawn, S = 160) {
  const target = new THREE.WebGLRenderTarget(S, S, { samples: 4 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 20), px = new Uint8Array(S * S * 4), out = {};
  const old = { t: renderer.getRenderTarget(), c: renderer.getClearColor(new THREE.Color()), a: renderer.getClearAlpha(), tone: renderer.toneMapping };
  target.texture.colorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  for (const kind of [...KINDS, ...FOODS]) {
    if (drawn?.[kind]) continue;
    const m = itemModel(kind, set), box = new THREE.Box3().setFromObject(m), r = box.getSize(new THREE.Vector3()).length() / 2, mid = box.getCenter(new THREE.Vector3()); m.rotation.y = kind === 'decoy' ? 0 : SETS[set].view?.[kind] ?? -.35; scene.add(m);
    cam.position.copy(mid).add(new THREE.Vector3(0, r * .9, r * 4.1)); cam.lookAt(mid); renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(target, 0, 0, S, S, px); scene.remove(m);
    out[kind] = canvas(S, S, (g) => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3] / 255; if (a > 0 && a < 1) for (let n = 0; n < 3; n++) im.data[i + n] = Math.min(255, im.data[i + n] / a); } g.putImageData(im, 0, 0); }).toDataURL('image/png');
  }
  renderer.setRenderTarget(old.t); renderer.setClearColor(old.c, old.a); renderer.toneMapping = old.tone; target.dispose(); return out;
}
