// Night and office looks for the five random items. Same workbench, inks and finishes as the campus set.
import * as THREE from '../vendor/three/three.module.min.js';
import { sheet, word as say, printShop } from './item-prints.js?v=20261229stage1';

const PI = Math.PI, INK = '#1d1426';
const wave = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function themedModels({ lathe, tube, plane, slab, paint, text, decoy, within, flow, drop }) {
  const shop = printShop({ paint, text });
  const at = (p, r) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
  /** Parts added through the returned function move together. */
  const group = (b, p = [0, 0, 0], r = [0, 0, 0]) => { const P = at(p, r), put = (g, { at: a = [0, 0, 0], r: q = [0, 0, 0], ...o } = {}) => { b.add(g.applyMatrix4(at(a, q)).applyMatrix4(P), o); return put; }; return put; };
  const within2 = (b, p, k) => within(b, p, [0, 0, 0], k);
  const maps = new Map(), once = (key, make) => { if (!maps.has(key)) maps.set(key, make()); return maps.get(key); };
  const planks = (g, w, h, n, tones) => { for (let i = 0; i < n; i++) { const x = i * w / n; g.fillStyle = tones[i % tones.length]; g.fillRect(x, 0, w / n + 1, h); g.strokeStyle = '#3a2418aa'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { const y = wave(i * 7 + k) * h, l = h * (.15 + wave(i + k * 3) * .25), xx = x + w / n * (.25 + k * .25); g.beginPath(); g.moveTo(xx, y); g.quadraticCurveTo(xx + 4, y + l / 2, xx, y + l); g.stroke(); } g.fillStyle = INK; g.fillRect(x - 2, 0, 5, h); g.fillStyle = '#ffffff30'; g.fillRect(x + 4, 0, 4, h); } };
  const wood = () => once('wood', () => paint(512, 256, (g, w, h) => planks(g, w, h, 12, ['#c4642a', '#ad5220', '#d17634', '#b85c26'])));

  // ---- night: pine cones, stones, acorns
  function pinecone(b, p, r, k = 1) {
    const put = group(b, p, r), scale = new THREE.CylinderGeometry(.42, 1, 1, 4, 1).rotateX(PI / 2).toNonIndexed(); scale.computeVertexNormals(); // a four-sided stud with a blunt tip
    put(new THREE.SphereGeometry(.178 * k, 18, 14).scale(1, 1.74, 1), { k: 'rubber', c: '#4a240f', hull: new THREE.SphereGeometry(.236 * k, 18, 14).scale(1, 1.42, 1) });
    const rows = 8, n = 8, tones = ['#8f4315', '#dd8336', '#f7ad57', '#b96220', '#e08a3c'];
    for (let j = 0; j < rows; j++) {
      const v = (j + .5) / rows, y = (.5 - v) * .60 * k, R = .205 * Math.sqrt(1 - ((v - .5) / .60) ** 2) * k, stud = scale.clone().scale(PI * R / n * 1.04, .073 * k, .06 * k).rotateX((v - .55) * 1.7);
      for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * 2 * PI, dim = .84 + wave(j * 9 + i) * .1; put(stud.clone(), { k: 'paper', c: (q) => new THREE.Color(tones[q < 24 ? Math.floor(q / 6) : 4]).multiplyScalar(dim), at: [Math.sin(a) * R, y, Math.cos(a) * R], r: [0, a, 0], o: 0 }); }
    }
    put(new THREE.ConeGeometry(.125 * k, .15 * k, 6), { k: 'paper', c: (q) => (Math.floor(q / 3) % 2 ? '#dd8336' : '#b96220'), at: [0, .30 * k, 0], o: 0 });
  }
  function stone(b, p, r, k = 1, seed = 1, tone = '#8387bd') {
    const lump = (detail, grow) => { const g = new THREE.IcosahedronGeometry(.25 * k, detail), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = grow * (1 + .13 * Math.sin(x * 13 / k + seed) * Math.cos(y * 11 / k + seed * 2) + .1 * Math.sin(z * 15 / k + seed * 3)); P.setXYZ(i, x * n * 1.18, y * n * .84, z * n); } return g; };
    const g = lump(1, 1.04); g.computeVertexNormals(); const base = new THREE.Color(tone), N = g.attributes.normal, shade = (i) => { const f = Math.floor(i / 3) * 3; return base.clone().multiplyScalar(.66 + .44 * (N.getY(f) * .5 + .5) + .10 * Math.max(0, -N.getX(f)) + (wave(f + seed) - .5) * .12); }, tones = Array.from({ length: N.count }, (_, i) => shade(i)), put = group(b, p, r);
    put(g, { k: 'paper', c: (i) => tones[i], o: .024 });
    // moss sits on top and drips over the edge
    const m = lump(6, 1.09), P = m.attributes.position, keep = []; for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3; if (y > (.118 + .030 * Math.sin(Math.atan2(z, x) * 9 + seed)) * k) for (let q = 0; q < 3; q++) keep.push(P.getX(i + q), P.getY(i + q), P.getZ(i + q)); }
    const moss = new THREE.BufferGeometry(); moss.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); moss.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(keep.length / 3 * 2), 2)); const N3 = []; for (let i = 0; i < keep.length; i += 3) { const v = new THREE.Vector3(keep[i] / 1.4, keep[i + 1] * 1.4, keep[i + 2]).normalize(); N3.push(v.x, v.y, v.z); } moss.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3));
    put(moss, { k: 'rubber', c: (i) => (keep[Math.floor(i / 3) * 9 + 1] > .19 * k ? '#a2e83a' : '#86d226'), o: .010 });
  }
  function acorn(b, p, r, k = 1) {
    group(b, p, r)(lathe([[0, -.24], [.02, -.225], [.05, -.19], [.12, -.12], [.15, -.02], [.145, .06]].map(([x, y]) => [x * k, y * k]), 22), { c: '#f39a2c', o: .02 })
      (lathe([[.13, .035], [.18, .05], [.185, .08], [.15, .14], [.08, .18], [0, .195]].map(([x, y]) => [x * k, y * k]), 22), { k: 'rubber', c: '#8a4526', o: .02 })(new THREE.CylinderGeometry(.018 * k, .024 * k, .09 * k, 8), { k: 'rubber', c: '#73371d', at: [0, .22 * k, 0], o: .014 });
  }
  const leaf = (put, p, r, c, k = 1) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.12 * k, .12 * k, 0, .34 * k); s.quadraticCurveTo(-.12 * k, .12 * k, 0, 0); put(new THREE.ExtrudeGeometry(s, { depth: .012, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 }), { k: 'paper', c, at: p, r, o: .014 }); put(new THREE.BoxGeometry(.008, .28 * k, .034), { k: 'paper', c: '#3f7d3a', at: [p[0] - Math.sin(r[2]) * .16 * k, p[1] + Math.cos(r[2]) * .16 * k, p[2] + .008], r, o: 0 }); };

  function pumpkin(b) {
    const face = shop.print('pumpkin', 2048, 1024, (g) => { g.save(); g.globalCompositeOperation = 'color-burn'; g.fillStyle = '#ffdcc0'; g.fillRect(0, 0, 2048, 1024); g.restore(); }) || once('pumpkin', () => paint(1024, 512, (g, w, h) => {
      for (let x = 0; x < w; x++) { const v = Math.abs(Math.sin(x / w * PI * 10)); g.fillStyle = `rgb(${190 + 62 * v},${84 + 66 * v},${22 + 26 * v})`; g.fillRect(x, 0, 1, h); }
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5f7f2ccc'); q.addColorStop(.2, '#5f7f2c00'); q.addColorStop(.75, '#7a2d1200'); q.addColorStop(1, '#7a2d12aa'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.save(); g.translate(256, 262); const carve = (path) => { g.beginPath(); path(); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#7a2f14'; g.stroke(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); const f = g.createRadialGradient(0, 20, 10, 0, 20, 150); f.addColorStop(0, '#fffbd0'); f.addColorStop(.6, '#ffe45c'); f.addColorStop(1, '#ffc23a'); g.fillStyle = f; g.fill(); };
      for (const s of [-1, 1]) { carve(() => { g.moveTo(24 * s, -28); g.lineTo(104 * s, -74); g.lineTo(98 * s, -12); g.quadraticCurveTo(62 * s, 4, 24 * s, -28); }); g.fillStyle = INK; g.beginPath(); g.arc(66 * s, -28, 10, 0, 7); g.fill(); }
      carve(() => { g.moveTo(0, 0); g.lineTo(14, 24); g.lineTo(-14, 24); });
      carve(() => { g.moveTo(-122, 38); g.quadraticCurveTo(0, 82, 122, 38); g.quadraticCurveTo(96, 118, 52, 122); g.lineTo(42, 98); g.lineTo(20, 100); g.lineTo(14, 128); g.lineTo(-24, 128); g.lineTo(-32, 100); g.lineTo(-56, 98); g.lineTo(-64, 116); g.quadraticCurveTo(-104, 104, -122, 38); });
      g.restore();
    }));
    const g = new THREE.SphereGeometry(.47, 60, 28), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, -x), top = Math.abs(y) / .47, n = 1 - .085 * (1 - Math.abs(Math.sin(a * 5))) ** 2 * (1 - top * .4); P.setXYZ(i, x * n * 1.02, y * .90 * (1 - .22 * top ** 6), z * n * 1.06); } g.computeVertexNormals();
    b.add(g, { map: face, o: .026, at: [0, -.06, 0] }).add(tube([[0, .26, 0], [.01, .38, 0], [.05, .46, -.02], [.12, .50, -.03]], .052, 14), { k: 'rubber', c: '#3f9a26', o: .018 });
    const put = group(b); leaf(put, [-.03, .35, .08], [-.35, 0, 1.05], '#4fc22e', .80); leaf(put, [.03, .35, .09], [-.35, 0, -.85], '#3fae24', .84);
    b.add(tube([[.12, .50, -.03], [.26, .58, -.12], [.42, .44, -.20], [.55, .50, -.16]], .021), { k: 'paper', c: '#d8c39a', o: .011 });
  }
  function barrel(b) {
    const lid = once('lid', () => paint(256, 256, (g, w, h) => { planks(g, w, h, 6, ['#c96f30', '#b55f27', '#d47d3a']); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 12; g.fillStyle = '#ffc526'; g.beginPath(); g.moveTo(150, 56); g.bezierCurveTo(60, 62, 52, 190, 140, 204); g.bezierCurveTo(170, 206, 192, 190, 202, 166); g.bezierCurveTo(120, 178, 108, 110, 150, 56); g.closePath(); g.stroke(); g.fill(); }));
    const body = [[.37, -.5], [.425, -.38], [.475, -.18], [.49, 0], [.475, .18], [.425, .38], [.37, .5]], R = [0, 0, PI / 2];
    b.add(lathe(body, 36), { k: 'rubber', map: wood(), r: R, hull: lathe([[0, -.53], ...body.map(([x, y]) => [x + .028, y * 1.05]), [0, .53]], 36) });
    for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(.36, 30), { k: 'paper', map: lid, at: [.475 * s, 0, 0], r: [0, PI / 2 * s, 0], o: 0 }).add(new THREE.TorusGeometry(.368, .024, 8, 34), { k: 'rubber', c: '#8a5427', at: [.5 * s, 0, 0], r: [0, PI / 2, 0], o: 0 });
    for (const [x, r] of [[-.40, .424], [.40, .424], [-.17, .484], [.17, .484]]) { b.add(new THREE.CylinderGeometry(r, r, .075, 36, 1, true), { k: 'metal', c: '#8f98bd', at: [x, 0, 0], r: R, o: .012 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.add(new THREE.SphereGeometry(.018, 8, 6), { k: 'metal', c: '#eef3ff', at: [x, Math.cos(a) * (r + .004), Math.sin(a) * (r + .004)], o: 0 }); } }
  }
  function sapPail(raw) {
    const b = within(raw, [0, .005, 0], [0, 0, 0], .83), G = '#cde80c', TOP = .36, wall = (y) => .375 - .122 * (TOP - y);
    const sap = once('sap', () => paint(256, 256, (g) => { const q = g.createRadialGradient(105, 95, 8, 128, 128, 140); q.addColorStop(0, '#efff7a'); q.addColorStop(.5, '#d2ee1c'); q.addColorStop(1, '#93b808'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; for (const [r, a, l, w, c] of [[70, 2.6, 2.2, 10, '#a4c80c'], [100, .2, 1.4, 9, '#a4c80c'], [88, 3.4, 1.1, 15, '#fbffd0'], [56, 3.7, .7, 10, '#fbffd0'], [90, .5, .5, 9, '#fbffd0']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(128, 128, r, a, a + l); g.stroke(); } }));
    // twelve staves, each with its own height, so the rim is notched
    const N = 12, step = 2 * PI / N, rise = [0, -.02, .008, -.012, .012, -.018, .004, -.01, .014, -.02, .006, -.008];
    b.add(lathe([[0, -.42], [wall(-.42), -.42], [.32, 0]], 34), { k: 'rubber', c: '#8a4520', hull: lathe([[0, -.444], [wall(-.42) + .024, -.444], [.398, .335], [.396, .378], [.31, .378]], 34) });
    for (let i = 0; i < N; i++) { const top = TOP + rise[i], g = new THREE.LatheGeometry([[wall(-.42), -.42], [wall(top - .02), top - .02], [wall(top) - .010, top], [.325, top], [.312, top - .015], [.30, .10]].map(([x, y]) => new THREE.Vector2(x, y)), 3, i * step + .012, step - .024), U = g.attributes.uv; for (let q = 0; q < U.count; q++) U.setX(q, (i + .10 + U.getX(q) * .84) / N); b.add(g, { k: 'rubber', map: wood(), o: 0 }); }
    for (const y of [.115, -.225]) { const r = wall(y); b.add(lathe([[r - .004, y - .042], [r + .012, y - .036], [r + .020, y + .036], [r + .004, y + .042]], 34), { k: 'metal', c: '#62638c', hull: lathe([[r - .004, y - .056], [r + .016, y - .052], [r + .024, y + .052], [r + .004, y + .056]], 34) }); }
    for (const s of [-1, 1]) b.add(slab(.10, .19, .15, .03, .015), { k: 'rubber', c: '#c4642a', at: [.392 * s, .325, 0], o: .017 });
    b.add(new THREE.CircleGeometry(.322, 32), { map: sap, at: [0, .275, 0], r: [-PI / 2, 0, 0], o: 0 });
    const tone = (q, g) => { const x = g.attributes.normal.getX(q), y = g.attributes.normal.getY(q); return x < -.36 && x > -.62 && y < .8 ? '#f6ffa8' : x > .62 ? '#a9cc08' : G; };
    // the sap lies over the front of the rim, then runs down in three
    const rim = (a, R, y) => [Math.sin(a) * R, y, Math.cos(a) * R]; flow(b, [-1.12, -.85, -.55, -.25, .05, .34, .56].map((a) => rim(a, .335, .350)), [.012, .050, .046, .062, .046, .048, .012], { n: 26, o: .014, c: tone });
    for (const [a, l, r] of [[-.24, .50, .068], [-.86, .31, .052], [.32, .33, .050]]) { const end = TOP - l; flow(b, [rim(a, .24, .285), rim(a, .33, .345), rim(a, wall(.33) + r * .55, .315), rim(a, wall(TOP - l * .5) + r * .45, TOP - l * .5), rim(a, wall(end) + r * .5, end)], [r * .9, r * 1.1, r * 1.02, r * .80, r * 1.04], { n: 20, o: .015, c: tone }); b.add(new THREE.SphereGeometry(r * 1.06, 14, 10), { c: tone, at: rim(a, wall(end) + r * .5, end), o: 0, hull: new THREE.SphereGeometry(r * 1.06 + .015, 14, 10) }); }
    b.add(tube([[-.385, .34, 0], [-.375, .50, 0], [-.30, .71, 0], [-.16, .845, 0], [0, .885, 0], [.16, .845, 0], [.30, .71, 0], [.375, .50, 0], [.385, .34, 0]], .036, 44), { k: 'plastic', c: '#f2b566', hull: tube([[-.385, .34, 0], [-.375, .50, 0], [-.30, .71, 0], [-.16, .845, 0], [0, .885, 0], [.16, .845, 0], [.30, .71, 0], [.375, .50, 0], [.385, .34, 0]], .052, 44) });
    const blade = within(raw, [.04, .262, .13], [-.55, 0, -.90], .74), s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.15, .06, .12, .24, 0, .36); s.bezierCurveTo(-.12, .24, -.15, .06, 0, 0);
    blade.add(new THREE.ExtrudeGeometry(s, { depth: .012, bevelThickness: .006, bevelSize: .006, bevelSegments: 1 }), { k: 'plastic', c: (i, g) => (g.attributes.normal.getZ(i) > .5 ? '#3fb82a' : '#2b8f1c'), o: .014 }).add(new THREE.BoxGeometry(.010, .30, .008), { k: 'paper', c: '#1f6e16', at: [0, .16, .021], o: 0 }); for (const q of [-1, 1]) for (const y of [.10, .18]) blade.add(new THREE.BoxGeometry(.007, .09, .006), { k: 'paper', c: '#1f6e16', at: [.030 * q, y + .03, .021], r: [0, 0, -.85 * q], o: 0 });
  }
  function scarecrow(b) {
    const face = once('burlap', () => paint(512, 256, (g, w, h) => { g.fillStyle = '#ffcf84'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98f5550'; g.lineWidth = 2; for (let i = 0; i < 64; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8, h); g.stroke(); if (i < 32) { g.beginPath(); g.moveTo(0, i * 8); g.lineTo(w, i * 8); g.stroke(); } } g.save(); g.translate(128, 132); g.strokeStyle = INK; g.lineCap = 'round'; for (const s of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.arc(30 * s, -8, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30 * s - 4, -13, 4.5, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(50 * s, -38); g.lineTo(18 * s, -30); g.stroke(); g.fillStyle = '#ef8f86aa'; g.beginPath(); g.ellipse(48 * s, 14, 11, 7, 0, 0, 7); g.fill(); } g.lineWidth = 6; g.beginPath(); g.moveTo(-34, 24); g.quadraticCurveTo(0, 48, 34, 24); g.stroke(); g.lineWidth = 4; for (let i = -2; i <= 2; i++) { const y = 36 - i * i * 3; g.beginPath(); g.moveTo(i * 13, y - 9); g.lineTo(i * 13, y + 9); g.stroke(); } g.restore(); }));
    const check = shop.print('plaid', 512, 512, (g) => { g.save(); g.globalCompositeOperation = 'color-burn'; g.fillStyle = '#c8d4ff'; g.fillRect(0, 0, 512, 512); g.restore(); }); if (check) { check.wrapS = THREE.RepeatWrapping; check.repeat.x = 2; }
    const plaid = check || once('plaid', () => paint(256, 256, (g) => { g.fillStyle = '#3f78c9'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { g.fillStyle = '#1f3f86a0'; g.fillRect(i * 64, 0, 26, 256); g.fillRect(0, i * 64, 256, 26); g.fillStyle = '#ffe08ac0'; g.fillRect(i * 64 + 42, 0, 5, 256); g.fillRect(0, i * 64 + 42, 256, 5); } }));
    const straw = (x, y, z, dir, n, len) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, s = .34 + wave(i + x * 9) * .3; b.add(new THREE.ConeGeometry(.026, len * (.8 + wave(i * 3) * .5), 5).translate(0, len / 2, 0), { k: 'paper', c: i % 2 ? '#ffd24a' : '#eeb02a', at: [x + Math.cos(a) * .035 * (dir ? 0 : 1), y + Math.sin(a) * .035 * (dir ? 1 : 0), z + Math.sin(a) * .035 * (dir ? 0 : 1)], r: dir ? [s * Math.sin(a), 0, -PI / 2 * dir + s * Math.cos(a)] : [PI + s * Math.sin(a), 0, s * Math.cos(a)], o: .007 }); } };
    b.add(new THREE.CylinderGeometry(.045, .055, 1.0, 10), { k: 'rubber', c: '#8a5a30', at: [0, -.28, -.02], o: .016 }).add(new THREE.CylinderGeometry(.036, .036, 1.28, 10), { k: 'rubber', c: '#9a6838', at: [0, .10, -.02], r: [0, 0, PI / 2], o: .014 });
    b.add(lathe([[0, -.36], [.23, -.36], [.25, -.33], [.215, -.1], [.2, .08], [.15, .19], [.06, .23]], 26).scale(1, 1, .72), { k: 'rubber', map: plaid, o: .024 });
    for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(.088, .115, .36, 16), { k: 'rubber', map: plaid, at: [.33 * s, .10, 0], r: [0, 0, PI / 2 * s], o: .02 }); straw(.51 * s, .10, 0, s, 9, .16); b.add(new THREE.CylinderGeometry(.03, .03, .025, 12), { c: '#ffe07a', at: [0, s > 0 ? .06 : -.12, .165], r: [PI / 2, 0, 0], o: .008 }); }
    b.add(slab(.15, .14, .02, .02), { k: 'paper', c: '#ffcf56', at: [.11, -.22, .165], r: [0, .2, .12], o: .008 }); straw(0, -.33, 0, 0, 16, .2);
    b.add(tube([[-.13, .21, .06], [0, .19, .13], [.13, .21, .06], [.08, .22, -.1], [-.08, .22, -.1], [-.13, .21, .06]], .04, 30), { k: 'rubber', c: '#f0302c', o: .014 }).add(slab(.08, .18, .03, .02), { k: 'rubber', c: '#f0302c', at: [.09, .1, .15], r: [0, 0, .25], o: .012 });
    b.add(new THREE.SphereGeometry(.215, 28, 20).scale(1.04, .95, .96), { k: 'paper', map: face, at: [0, .42, 0], o: .022 });
    b.add(lathe([[.375, .575], [.385, .59], [.235, .62], [.222, .63], [.2, .75], [.13, .83], [0, .85]], 30), { k: 'paper', c: (i) => (i % 5 < 2 ? '#f0ae22' : '#ffc93c'), r: [0, 0, .07], hull: lathe([[0, .555], [.402, .555], [.41, .60], [.247, .645], [.222, .765], [.15, .855], [0, .875]], 30) }).add(lathe([[.232, .625], [.220, .690]], 30), { c: '#2f9e8e', r: [0, 0, .07], o: .01 });
  }

  // ---- office: stapler, sticky notes, folders
  function stapler(b, p, r) {
    const put = group(b, p, r), T = '#08b08f';
    put(slab(.62, .13, .17, .05, .02).rotateX(PI / 2), { c: '#3b3a55', at: [0, -.12, 0], o: .02 })(slab(.40, .06, .07, .02).rotateX(PI / 2), { k: 'metal', c: '#e7edf6', at: [.03, -.035, 0], r: [0, 0, .13], o: .012 })
      (slab(.62, .17, .16, .07, .035), { c: T, at: [.0, .075, 0], r: [0, 0, .16], o: .022 })(slab(.36, .02, .10, .01), { c: '#6af0cf', at: [.02, .165, 0], r: [0, 0, .16], o: 0 })(new THREE.CylinderGeometry(.05, .05, .17, 16), { k: 'metal', c: '#cfd8e6', at: [-.22, .0, 0], r: [PI / 2, 0, 0], o: .012 });
  }
  function stickies(b, p, r, tone = '#ffe14d', word = '急件') {
    const pink = tone !== '#ffe14d', m = shop.print('sticky', 512, 512, (g) => { if (pink) shop.recolor(g, 512, 512, [40, 355, 380, 90], '#ff7fb4', '#ffe3ee'); shop.letter(g, say(pink ? 'reply' : 'urgent'), 256, 196, 410, pink ? 130 : 170, INK); }, 'sticky' + tone) || once('note' + tone, () => paint(256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#00000014'; g.fillRect(0, 0, w, 34); text(g, word, 128, 116, 92, INK); g.strokeStyle = '#e0433f'; g.lineWidth = 11; g.lineCap = 'round'; for (const y of [186, 210]) { g.beginPath(); g.moveTo(42, y); g.lineTo(212, y - 6); g.stroke(); } }));
    const put = group(b, p, r), side = '#' + new THREE.Color(tone).multiplyScalar(.84).getHexString(); put(slab(.36, .36, .10, .015, .008), { k: 'paper', c: side, o: .02 }); for (const z of [-.02, .0, .02]) put(new THREE.BoxGeometry(.364, .364, .004), { k: 'paper', c: '#fffbe0', at: [0, 0, z], o: 0 }); for (const s of [1, -1]) put(plane(.35, .35).rotateY(s < 0 ? PI : 0).translate(0, 0, .054 * s), { k: 'paper', map: m, o: 0 });
  }
  function folder(b, p, r, tone = '#ffbe12', word = '最終版', sub = '第 37 次修改') {
    const blue = tone !== '#ffbe12', m = shop.print('folder', 960, 672, (g) => { if (blue) shop.recolor(g, 960, 672, [146, 182, 670, 306], '#2f86ea', '#8fb8ee'); shop.letter(g, say(blue ? 'redo' : 'folder'), 480, 288, 580, 126, '#24406e'); shop.letter(g, say(blue ? 'redo2' : 'folder2'), 480, 412, 580, 66, '#c24a3a'); }, 'folder' + tone) || once('folder' + tone, () => paint(384, 288, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff28'; g.fillRect(0, 0, w, 14); g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(54, 66, 276, 150, 10); g.fill(); g.stroke(); text(g, word, 192, 122, 68, '#24406e'); text(g, sub, 192, 184, 34, '#c24a3a'); }));
    const put = group(b, p, r), dark = '#' + new THREE.Color(tone).multiplyScalar(.82).getHexString(); put(slab(.62, .48, .03, .03), { k: 'paper', c: dark, at: [0, .02, -.045], o: .02 })(slab(.2, .08, .03, .03), { k: 'paper', c: dark, at: [-.17, .28, -.045], o: .02 });
    for (const [x, y, q] of [[.02, .05, .05], [-.01, .035, -.03], [.01, .02, .01]]) put(slab(.56, .44, .014, .005, .003), { k: 'paper', c: '#fffdf4', at: [x, y, -.02 + q * .3], r: [0, 0, q], o: .006 }); put(slab(.62, .44, .03, .03), { k: 'paper', c: tone, at: [0, 0, .035], o: .02 })(plane(.6, .42), { k: 'paper', map: m, at: [0, 0, .0515], o: 0 });
  }
  function printer(b) {
    const front = shop.print('printer', 1032, 636) || once('printer', () => paint(384, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#cfd8e6'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round'; for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.ellipse(192 + 66 * s, 84, 34, 38, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(192 + 56 * s, 92, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(192 + 56 * s - 5, 86, 5, 0, 7); g.fill(); g.lineWidth = 15; g.beginPath(); g.moveTo(192 + 108 * s, 30); g.lineTo(192 + 30 * s, 56); g.stroke(); g.fillStyle = '#ff8f7d88'; g.beginPath(); g.ellipse(192 + 128 * s, 128, 24, 15, 0, 0, 7); g.fill(); } g.fillStyle = INK; g.beginPath(); g.roundRect(82, 150, 220, 48, 20); g.fill(); g.fillStyle = '#e25b4b'; g.beginPath(); g.roundRect(96, 178, 192, 14, 7); g.fill(); }));
    const page = shop.once('jam', () => paint(192, 256, (g) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 192, 256); shop.letter(g, sheet('printer') ? say('jam') : '卡紙', 96, 70, 170, 62, '#d5402f'); g.fillStyle = '#90a4bd'; for (let i = 0; i < 6; i++) g.fillRect(24, 124 + i * 20, 144 - (i % 3) * 28, 8); }));
    b.add(slab(.96, .60, .66, .09, .03), { c: sheet('printer') ? '#e4deef' : '#e6ebf3', at: [0, -.10, 0], o: .028 }).add(plane(.86, .53), { map: front, at: [0, -.10, .332], o: 0 })
      .add(slab(.98, .11, .68, .06, .03), { c: '#33415f', at: [0, .235, -.03], r: [-.2, 0, .05], o: .024 }).add(slab(.24, .10, .06, .02), { c: '#1fae9f', at: [.30, .215, .33], r: [-.35, 0, 0], o: .012 });
    for (let i = 0; i < 3; i++) b.add(new THREE.SphereGeometry(.018, 10, 8), { c: ['#ff5b4b', '#ffd84a', '#ff5b4b'][i], at: [.23 + i * .07, .222, .367], o: .006 });
    b.add(plane(.36, .40).rotateX(-1.0).translate(0, 0, 0), { k: 'paper', map: page, alpha: true, at: [0, -.36, .47], o: 0 }).add(slab(.40, .46, .016, .005, .003), { k: 'paper', c: '#fffdf6', at: [-.08, .50, -.16], r: [-.25, .1, .14], o: .012 }).add(slab(.36, .40, .016, .005, .003), { k: 'paper', c: '#f1ecdc', at: [.10, .44, -.20], r: [-.3, -.1, -.2], o: .012 });
    for (const [x, y, z, r] of [[-.44, .40, .06, .10], [-.37, .53, .02, .09], [-.52, .52, .0, .06]]) b.add(new THREE.SphereGeometry(r, 14, 10), { k: 'paper', c: '#aab3c6', at: [x, y, z], o: .014 });
    b.add(tube([[.44, .06, -.24], [.57, .12, -.26], [.60, .30, -.22], [.50, .50, -.16]], .026), { k: 'rubber', c: '#2a2f45', o: .011 }); for (const x of [-.36, .36]) b.add(slab(.12, .06, .5, .02), { k: 'rubber', c: '#2a2f45', at: [x, -.43, 0], o: .014 });
  }
  function chair(b) {
    const C = '#0f62ee', L = '#3a8dff', D = '#3a3f58', M = '#e4e9f4';
    b.add(slab(.68, .60, .15, .15, .045).rotateX(PI / 2), { k: 'rubber', c: C, at: [0, .025, .02], o: .026 }).add(slab(.54, .46, .05, .12, .02).rotateX(PI / 2), { k: 'plastic', c: L, at: [0, .095, .02], o: 0 });
    b.add(slab(.60, .68, .13, .15, .045), { k: 'rubber', c: C, at: [0, .53, -.27], r: [-.10, 0, 0], o: .026 }).add(slab(.46, .23, .05, .08, .02), { k: 'plastic', c: L, at: [0, .66, -.215], r: [-.10, 0, 0], o: .010 }).add(slab(.48, .22, .06, .08, .02), { k: 'plastic', c: L, at: [0, .395, -.19], r: [-.10, 0, 0], o: .010 });
    b.add(tube([[0, -.06, -.20], [0, .0, -.40], [0, .24, -.37]], .040, 14), { k: 'metal', c: M, o: .014 }).add(new THREE.CylinderGeometry(.05, .05, .28, 14), { k: 'metal', c: M, at: [0, -.19, 0], o: .014 }).add(new THREE.CylinderGeometry(.085, .10, .10, 14), { c: D, at: [0, -.33, 0], o: .014 });
    for (const s of [-1, 1]) b.add(slab(.12, .05, .07, .02), { k: 'metal', c: M, at: [.365 * s, .0, .0], o: .012 }).add(slab(.05, .30, .07, .02), { k: 'metal', c: M, at: [.40 * s, .135, .0], o: .012 }).add(slab(.13, .36, .085, .05, .025).rotateX(PI / 2), { k: 'rubber', c: D, at: [.40 * s, .32, .02], o: .018 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .34, x = Math.sin(a), z = Math.cos(a); b.add(slab(.085, .40, .055, .03, .018).rotateX(PI / 2 + .12), { k: 'metal', c: '#a9b2cc', at: [x * .21, -.365, z * .21], r: [0, a, 0], o: .014 }).add(new THREE.CylinderGeometry(.068, .068, .075, 16), { c: D, at: [x * .40, -.455, z * .40], r: [0, -.9, PI / 2], o: .014 }).add(new THREE.CylinderGeometry(.034, .034, .083, 12), { k: 'metal', c: M, at: [x * .40, -.455, z * .40], r: [0, -.9, PI / 2], o: 0 }); }
  }
  function coffee(b) {
    const drawn = shop.print('coffeecup', 1280, 256, (g) => shop.letter(g, say('cup'), 640, 130, 400, 80, '#5a3420'), 'coffeecup', .455), label = drawn || once('coffee', () => paint(512, 192, (g, w, h) => { g.fillStyle = '#b98450'; g.fillRect(0, 0, w, h); g.fillStyle = '#a5723f'; for (let i = 0; i < 32; i++) g.fillRect(i * 16, 0, 6, h); for (const x of [0, 256, 512]) { g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 100, 24, 200, 144, 18); g.fill(); g.stroke(); text(g, '加班', x, 72, 62, '#5a3420'); text(g, '特調', x, 132, 50, '#1b8f8a'); } }));
    const top = once('latte', () => paint(256, 256, (g) => { const q = g.createRadialGradient(110, 100, 10, 128, 128, 135); q.addColorStop(0, '#b9753f'); q.addColorStop(.7, '#7d4826'); q.addColorStop(1, '#5a3018'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.strokeStyle = '#f7e2bd'; g.lineWidth = 15; g.beginPath(); for (let i = 0; i < 60; i++) { const a = i * .2, r = 8 + i * 1.35; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); }));
    const w = within(b, [-.04, -.06, .04], [.10, 0, .24]), BREW = '#7a3b1c', LIGHT = '#a9602f';
    w.add(lathe([[0, -.46], [.225, -.46], [.236, -.44], [.325, .30], [.35, .31], [.356, .33], [.350, .355], [.325, .36], [.305, .32]], 36), { k: 'paper', c: '#fff4ec', hull: lathe([[0, -.488], [.252, -.488], [.352, .28], [.38, .295], [.386, .33], [.38, .38], [.31, .385]], 36) })
      .add(new THREE.CylinderGeometry(.314, .272, .36, 36, 1, true), { k: 'paper', map: label, at: [0, -.05, 0], o: 0 }).add(new THREE.CircleGeometry(.316, 32), { map: top, at: [0, .30, 0], r: [-PI / 2, 0, 0], o: 0 });
    // the spill: over the low lip, hanging in a thick drip
    const brew = (q, g) => { const x = g.attributes.normal.getX(q), y = g.attributes.normal.getY(q); return y > .45 && y < .85 || (x > -.75 && x < -.4) ? LIGHT : BREW; };
    flow(b, [[.02, .24, .12], [-.18, .235, .15], [-.355, .185, .17], [-.43, .08, .18], [-.45, -.06, .18]], [.03, .075, .080, .055, .010], { flat: .8, o: .018, c: brew }); flow(b, [[-.28, .19, .20], [-.33, .13, .22], [-.34, .06, .22], [-.34, -.01, .22]], [.04, .045, .036, .008], { o: .016, c: brew });
    for (const [x, y, k, q] of [[-.55, -.15, .15, -.12], [-.61, .06, .10, -.3], [-.42, -.24, .075, .2]]) drop(b, [x, y, .18], [0, 0, q], k, BREW, .016);
    const lid = within(b, [.40, .31, -.12], [.62, 0, -.42]); lid.add(lathe([[0, -.09], [.27, -.09], [.285, -.075], [.285, .005], [.27, .02], [.245, .025], [.232, .105], [.21, .12], [.19, .095], [0, .09]], 14), { c: '#5f4a72', o: .024 }).add(slab(.10, .034, .02, .014, .004).rotateX(-PI / 2), { c: '#221629', at: [.0, .096, .10], o: 0 });
    for (const [x, y, k] of [[-.22, .33, .78], [-.02, .36, 1.05]]) flow(b, [[x, y, .04], [x + .07 * k, y + .10 * k, .04], [x - .03 * k, y + .24 * k, .04], [x + .05 * k, y + .38 * k, .04]], [.006, .042 * k, .046 * k, .004], { flat: .6, o: .013, k: 'paper', c: '#fff6ee' });
  }

  return {
    night: {
      toss(b) { pinecone(b, [-.03, .0, .10], [.12, 0, -.24], 1.28); stone(b, [.31, -.24, .16], [0, .5, .1], 1.12, 2); stone(b, [-.38, -.23, .02], [0, 1.4, 0], .82, 5, '#9a97cf'); acorn(b, [.33, .20, -.02], [.15, 0, -.48], 1.25); acorn(b, [-.30, .24, -.10], [.1, 0, .46], 1.08); },
      tossed: [(b) => pinecone(b), (b) => stone(b, [0, 0, 0], [0, 0, 0], 1, 2), (b) => acorn(b, [0, 0, 0], [0, 0, 0], 1.3), (b) => stone(b, [0, 0, 0], [0, 0, 0], .9, 5, '#9a97cf'), (b) => pinecone(b, [0, 0, 0], [0, 0, 0], .85)],
      bomb: pumpkin, roll: barrel, slip: sapPail, pour: true, decoy: scarecrow, view: { roll: -.95 }, puddle: { inner: '#fbffc4e0', mid: '#cfe654d8', outer: '#86b32ce0', shore: '#f6ffd0f2', deep: '#5e8a1c90' },
    },
    office: {
      toss(b) { folder(within2(b, [-.15, .12, -.10], 1.16), [0, 0, 0], [0, .1, .13]); folder(within2(b, [.14, .22, -.26], 1.16), [0, 0, 0], [0, -.1, -.17], '#2f7ff0', '再改一版', '其實第一版好'); stapler(within2(b, [.17, -.24, .26], .92), [0, 0, 0], [-.15, PI - .35, .10]); stickies(b, [-.36, -.21, .16], [0, .2, .16]); },
      tossed: [(b) => stapler(b), (b) => stickies(b), (b) => folder(b), (b) => stickies(b, [0, 0, 0], [0, 0, 0], '#ff9cc4', '速回'), (b) => folder(b, [0, 0, 0], [0, 0, 0], '#2f7ff0', '再改一版', '其實第一版好')],
      bomb: printer, roll: chair, slip: coffee, decoy: (b) => decoy(b, 'office', '加班中', '其實在放空'), view: { roll: -.65 }, glide: true, pour: true, puddle: { inner: '#c98a55e8', mid: '#8d5530e6', outer: '#5f361de8', shore: '#d9fff8f2', deep: '#f1d3a090' },
    },
  };
}
