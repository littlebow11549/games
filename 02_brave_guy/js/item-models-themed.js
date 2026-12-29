// Night and office looks for the five random items. Same workbench, inks and finishes as the campus set.
import * as THREE from '../vendor/three/three.module.min.js';
import { sheet, word as say, printShop } from './item-prints.js?v=20261229stage1';

const PI = Math.PI, INK = '#1d1426';
const wave = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function themedModels({ lathe, tube, plane, slab, paint, text, decoy }) {
  const shop = printShop({ paint, text });
  const at = (p, r) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
  /** Parts added through the returned function move together. */
  const group = (b, p = [0, 0, 0], r = [0, 0, 0]) => { const P = at(p, r), put = (g, { at: a = [0, 0, 0], r: q = [0, 0, 0], ...o } = {}) => { b.add(g.applyMatrix4(at(a, q)).applyMatrix4(P), o); return put; }; return put; };
  const maps = new Map(), once = (key, make) => { if (!maps.has(key)) maps.set(key, make()); return maps.get(key); };
  const planks = (g, w, h, n, tones) => { for (let i = 0; i < n; i++) { const x = i * w / n; g.fillStyle = tones[i % tones.length]; g.fillRect(x, 0, w / n + 1, h); g.strokeStyle = '#3a2418aa'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { const y = wave(i * 7 + k) * h, l = h * (.15 + wave(i + k * 3) * .25), xx = x + w / n * (.25 + k * .25); g.beginPath(); g.moveTo(xx, y); g.quadraticCurveTo(xx + 4, y + l / 2, xx, y + l); g.stroke(); } g.fillStyle = INK; g.fillRect(x - 2, 0, 5, h); g.fillStyle = '#ffffff30'; g.fillRect(x + 4, 0, 4, h); } };
  const wood = () => once('wood', () => paint(512, 256, (g, w, h) => planks(g, w, h, 12, ['#b9793f', '#a5672f', '#c48a4e', '#ad7038'])));

  // ---- night: pine cones, stones, acorns
  function pinecone(b, p, r, k = 1) {
    const put = group(b, p, r); put(new THREE.SphereGeometry(.17 * k, 14, 12).scale(1, 1.55, 1), { k: 'rubber', c: '#5b3620', o: .02 });
    for (let j = 0; j < 9; j++) { const v = (j + .5) / 9, y = (.5 - v) * .56 * k, R = (.06 + .165 * Math.sin(Math.min(1, v * 1.08) * PI) ** .7) * k, n = Math.max(5, Math.round(R / k * 48)); for (let i = 0; i < n; i++) { const a = (i + j * .5) / n * 2 * PI, s = new THREE.SphereGeometry(.052 * k, 7, 5).scale(1.05, .55, 1.25); put(s, { k: 'paper', c: (q, g) => (Math.hypot(g.attributes.position.getX(q), g.attributes.position.getZ(q)) > 0 && (q + i) % 7 < 3 ? '#d9a468' : '#a5703d'), at: [Math.sin(a) * R, y, Math.cos(a) * R], r: [.45, a, 0], o: 0 }); } }
    put(new THREE.CylinderGeometry(.022 * k, .03 * k, .1 * k, 8), { k: 'paper', c: '#6d4526', at: [0, .31 * k, 0], o: .012 });
  }
  function stone(b, p, r, k = 1, seed = 1, tone = '#8f97b4') {
    const g = new THREE.IcosahedronGeometry(.25 * k, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = 1 + .13 * Math.sin(x * 13 / k + seed) * Math.cos(y * 11 / k + seed * 2) + .1 * Math.sin(z * 15 / k + seed * 3); P.setXYZ(i, x * n * 1.18, y * n * .84, z * n); } g.computeVertexNormals();
    const base = new THREE.Color(tone), dark = '#' + base.clone().multiplyScalar(.8).getHexString();
    group(b, p, r)(g, { k: 'paper', c: (i, m) => { const f = Math.floor(i / 3) * 3, y = m.attributes.normal.getY(f); return y > .62 ? '#7fc46a' : Math.floor(i / 3) % 3 ? tone : dark; }, o: .022 });
  }
  function acorn(b, p, r, k = 1) {
    group(b, p, r)(lathe([[0, -.24], [.02, -.225], [.05, -.19], [.12, -.12], [.15, -.02], [.145, .06]].map(([x, y]) => [x * k, y * k]), 22), { c: '#dc9b45', o: .02 })
      (lathe([[.13, .035], [.18, .05], [.185, .08], [.15, .14], [.08, .18], [0, .195]].map(([x, y]) => [x * k, y * k]), 22), { k: 'rubber', c: '#7d5330', o: .02 })(new THREE.CylinderGeometry(.018 * k, .024 * k, .09 * k, 8), { k: 'paper', c: '#5e3c22', at: [0, .22 * k, 0], o: .01 });
  }
  const leaf = (put, p, r, c, k = 1) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.12 * k, .12 * k, 0, .34 * k); s.quadraticCurveTo(-.12 * k, .12 * k, 0, 0); put(new THREE.ExtrudeGeometry(s, { depth: .012, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 }), { k: 'paper', c, at: p, r, o: .014 }); put(new THREE.BoxGeometry(.008, .28 * k, .034), { k: 'paper', c: '#3f7d3a', at: [p[0] - Math.sin(r[2]) * .16 * k, p[1] + Math.cos(r[2]) * .16 * k, p[2] + .008], r, o: 0 }); };

  function pumpkin(b) {
    const face = shop.print('pumpkin', 2048, 1024) || once('pumpkin', () => paint(1024, 512, (g, w, h) => {
      for (let x = 0; x < w; x++) { const v = Math.abs(Math.sin(x / w * PI * 10)); g.fillStyle = `rgb(${190 + 62 * v},${84 + 66 * v},${22 + 26 * v})`; g.fillRect(x, 0, 1, h); }
      const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5f7f2ccc'); q.addColorStop(.2, '#5f7f2c00'); q.addColorStop(.75, '#7a2d1200'); q.addColorStop(1, '#7a2d12aa'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.save(); g.translate(256, 262); const carve = (path) => { g.beginPath(); path(); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#7a2f14'; g.stroke(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); const f = g.createRadialGradient(0, 20, 10, 0, 20, 150); f.addColorStop(0, '#fffbd0'); f.addColorStop(.6, '#ffe45c'); f.addColorStop(1, '#ffc23a'); g.fillStyle = f; g.fill(); };
      for (const s of [-1, 1]) { carve(() => { g.moveTo(24 * s, -28); g.lineTo(104 * s, -74); g.lineTo(98 * s, -12); g.quadraticCurveTo(62 * s, 4, 24 * s, -28); }); g.fillStyle = INK; g.beginPath(); g.arc(66 * s, -28, 10, 0, 7); g.fill(); }
      carve(() => { g.moveTo(0, 0); g.lineTo(14, 24); g.lineTo(-14, 24); });
      carve(() => { g.moveTo(-122, 38); g.quadraticCurveTo(0, 82, 122, 38); g.quadraticCurveTo(96, 118, 52, 122); g.lineTo(42, 98); g.lineTo(20, 100); g.lineTo(14, 128); g.lineTo(-24, 128); g.lineTo(-32, 100); g.lineTo(-56, 98); g.lineTo(-64, 116); g.quadraticCurveTo(-104, 104, -122, 38); });
      g.restore();
    }));
    const g = new THREE.SphereGeometry(.47, 60, 28), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, -x), top = Math.abs(y) / .47, n = 1 - .085 * (1 - Math.abs(Math.sin(a * 5))) ** 2 * (1 - top * .4); P.setXYZ(i, x * n * 1.06, y * .84 * (1 - .22 * top ** 6), z * n * 1.06); } g.computeVertexNormals();
    b.add(g, { map: face, o: .026, at: [0, -.06, 0] }).add(tube([[0, .26, 0], [.01, .38, 0], [.05, .46, -.02], [.12, .50, -.03]], .052, 14), { k: 'rubber', c: '#5f8f3c', o: .018 });
    const put = group(b); leaf(put, [-.04, .33, .06], [-.9, 0, 1.0], '#6fbf55', .8); leaf(put, [.02, .33, .08], [-1.0, 0, -.7], '#5aa848', .62);
    b.add(tube([[.12, .50, -.03], [.26, .58, -.12], [.42, .44, -.20], [.55, .50, -.16]], .021), { k: 'paper', c: '#d8c39a', o: .011 });
  }
  function barrel(b) {
    const lid = once('lid', () => paint(256, 256, (g, w, h) => { planks(g, w, h, 6, ['#c08748', '#ae7439', '#c99254']); g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = '#fff0b4'; g.beginPath(); g.arc(128, 128, 58, .75 * PI, 2.05 * PI, false); g.arc(150, 112, 46, 1.98 * PI, .84 * PI, true); g.closePath(); g.stroke(); g.fill(); }));
    const body = [[.37, -.5], [.425, -.38], [.475, -.18], [.49, 0], [.475, .18], [.425, .38], [.37, .5]], R = [0, 0, PI / 2];
    b.add(lathe(body, 36), { k: 'rubber', map: wood(), r: R, hull: lathe([[0, -.53], ...body.map(([x, y]) => [x + .028, y * 1.05]), [0, .53]], 36) });
    for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(.36, 30), { k: 'paper', map: lid, at: [.475 * s, 0, 0], r: [0, PI / 2 * s, 0], o: 0 }).add(new THREE.TorusGeometry(.368, .024, 8, 34), { k: 'rubber', c: '#8a5427', at: [.5 * s, 0, 0], r: [0, PI / 2, 0], o: 0 });
    for (const [x, r] of [[-.40, .424], [.40, .424], [-.17, .484], [.17, .484]]) { b.add(new THREE.CylinderGeometry(r, r, .075, 36, 1, true), { k: 'metal', c: '#aeb9cf', at: [x, 0, 0], r: R, o: .012 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.add(new THREE.SphereGeometry(.018, 8, 6), { k: 'metal', c: '#eef3ff', at: [x, Math.cos(a) * (r + .004), Math.sin(a) * (r + .004)], o: 0 }); } }
  }
  function sapPail(b) {
    const sap = once('sap', () => paint(256, 256, (g) => { const q = g.createRadialGradient(105, 95, 8, 128, 128, 140); q.addColorStop(0, '#fbffc8'); q.addColorStop(.5, '#d3ea58'); q.addColorStop(1, '#8bb52c'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.strokeStyle = '#ffffffd0'; for (const [r, a, l, w] of [[88, 3.4, 1.1, 13], [60, 3.7, .6, 8], [90, .5, .7, 8]]) { g.lineWidth = w; g.beginPath(); g.arc(128, 128, r, a, a + l); g.stroke(); } }));
    const side = [[.27, -.32], [.375, .28]], G = '#c9e24d';
    b.add(lathe([[0, -.32], ...side, [.375, .30], [.335, .30], [.33, .2]], 34), { k: 'rubber', map: wood(), hull: lathe([[0, -.348], [.294, -.348], [.402, .28], [.402, .328], [.33, .328]], 34) });
    for (const y of [-.18, .13]) { const r = .27 + (y + .32) / .6 * .105 + .008; b.add(lathe([[r - .008, y - .035], [r + .006, y + .035]], 34), { k: 'metal', c: '#aeb9cf', o: .01 }); }
    b.add(new THREE.CircleGeometry(.335, 32), { map: sap, at: [0, .245, 0], r: [-PI / 2, 0, 0], o: 0 });
    for (const [a, l] of [[.15, .30], [.55, .18], [-.35, .22], [2.4, .2], [-2.2, .26]]) { const x = Math.sin(a), z = Math.cos(a); b.add(new THREE.CapsuleGeometry(.042, l, 6, 10), { c: G, at: [x * .372, .27 - l / 2, z * .372], r: [-.17 * z, 0, .17 * x], o: .012 }).add(new THREE.SphereGeometry(.056, 12, 8), { c: G, at: [x * .358, .27 - l, z * .358], o: .012 }); }
    for (const [x, z, r] of [[-.12, .08, .06], [.1, .15, .045], [.14, -.1, .055]]) b.add(new THREE.SphereGeometry(r, 12, 8), { c: '#eefb9a', at: [x, .25, z], o: .008 });
    b.add(tube([[-.385, .24, 0], [-.35, .46, -.05], [-.18, .61, -.09], [0, .65, -.10], [.18, .61, -.09], [.35, .46, -.05], [.385, .24, 0]], .024, 36), { k: 'paper', c: '#d9bf8a', o: .013 }); leaf(group(b), [.12, .26, .02], [-.7, 0, -.9], '#6fbf55', .75);
  }
  function scarecrow(b) {
    const face = once('burlap', () => paint(512, 256, (g, w, h) => { g.fillStyle = '#e3c188'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b98f5550'; g.lineWidth = 2; for (let i = 0; i < 64; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8, h); g.stroke(); if (i < 32) { g.beginPath(); g.moveTo(0, i * 8); g.lineTo(w, i * 8); g.stroke(); } } g.save(); g.translate(128, 132); g.strokeStyle = INK; g.lineCap = 'round'; for (const s of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.arc(30 * s, -8, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(30 * s - 4, -13, 4.5, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(50 * s, -38); g.lineTo(18 * s, -30); g.stroke(); g.fillStyle = '#ef8f86aa'; g.beginPath(); g.ellipse(48 * s, 14, 11, 7, 0, 0, 7); g.fill(); } g.lineWidth = 6; g.beginPath(); g.moveTo(-34, 24); g.quadraticCurveTo(0, 48, 34, 24); g.stroke(); g.lineWidth = 4; for (let i = -2; i <= 2; i++) { const y = 36 - i * i * 3; g.beginPath(); g.moveTo(i * 13, y - 9); g.lineTo(i * 13, y + 9); g.stroke(); } g.restore(); }));
    const check = shop.print('plaid', 512, 512); if (check) { check.wrapS = THREE.RepeatWrapping; check.repeat.x = 2; }
    const plaid = check || once('plaid', () => paint(256, 256, (g) => { g.fillStyle = '#3f78c9'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) { g.fillStyle = '#1f3f86a0'; g.fillRect(i * 64, 0, 26, 256); g.fillRect(0, i * 64, 256, 26); g.fillStyle = '#ffe08ac0'; g.fillRect(i * 64 + 42, 0, 5, 256); g.fillRect(0, i * 64 + 42, 256, 5); } }));
    const straw = (x, y, z, dir, n, len) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, s = .34 + wave(i + x * 9) * .3; b.add(new THREE.ConeGeometry(.019, len * (.8 + wave(i * 3) * .5), 5).translate(0, len / 2, 0), { k: 'paper', c: i % 2 ? '#f4d06a' : '#dcae45', at: [x + Math.cos(a) * .035 * (dir ? 0 : 1), y + Math.sin(a) * .035 * (dir ? 1 : 0), z + Math.sin(a) * .035 * (dir ? 0 : 1)], r: dir ? [s * Math.sin(a), 0, -PI / 2 * dir + s * Math.cos(a)] : [PI + s * Math.sin(a), 0, s * Math.cos(a)], o: .007 }); } };
    b.add(new THREE.CylinderGeometry(.045, .055, 1.0, 10), { k: 'rubber', c: '#8a5a30', at: [0, -.28, -.02], o: .016 }).add(new THREE.CylinderGeometry(.036, .036, 1.28, 10), { k: 'rubber', c: '#9a6838', at: [0, .10, -.02], r: [0, 0, PI / 2], o: .014 });
    b.add(lathe([[0, -.36], [.23, -.36], [.25, -.33], [.215, -.1], [.2, .08], [.15, .19], [.06, .23]], 26).scale(1, 1, .72), { k: 'rubber', map: plaid, o: .024 });
    for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(.088, .115, .36, 16), { k: 'rubber', map: plaid, at: [.33 * s, .10, 0], r: [0, 0, PI / 2 * s], o: .02 }); straw(.51 * s, .10, 0, s, 9, .16); b.add(new THREE.CylinderGeometry(.03, .03, .025, 12), { c: '#ffe07a', at: [0, s > 0 ? .06 : -.12, .165], r: [PI / 2, 0, 0], o: .008 }); }
    b.add(slab(.15, .14, .02, .02), { k: 'paper', c: '#ffcf56', at: [.11, -.22, .165], r: [0, .2, .12], o: .008 }); straw(0, -.33, 0, 0, 16, .2);
    b.add(tube([[-.13, .21, .06], [0, .19, .13], [.13, .21, .06], [.08, .22, -.1], [-.08, .22, -.1], [-.13, .21, .06]], .04, 30), { k: 'rubber', c: '#e8584f', o: .014 }).add(slab(.08, .18, .03, .02), { k: 'rubber', c: '#e8584f', at: [.09, .1, .15], r: [0, 0, .25], o: .012 });
    b.add(new THREE.SphereGeometry(.215, 28, 20).scale(1.04, .95, .96), { k: 'paper', map: face, at: [0, .42, 0], o: .022 });
    b.add(lathe([[.40, .535], [.41, .55], [.24, .59], [.225, .60], [.2, .72], [.13, .80], [0, .82]], 30), { k: 'paper', c: (i) => (i % 5 < 2 ? '#e2b44e' : '#f3cb65'), r: [0, 0, .07], hull: lathe([[0, .515], [.43, .515], [.435, .56], [.25, .615], [.225, .735], [.15, .825], [0, .845]], 30) }).add(lathe([[.232, .598], [.222, .655]], 30), { c: '#2f9e8e', r: [0, 0, .07], o: .01 });
  }

  // ---- office: stapler, sticky notes, folders
  function stapler(b, p, r) {
    const put = group(b, p, r), T = '#1fae9f';
    put(slab(.54, .12, .15, .05, .02).rotateX(PI / 2), { c: '#24304a', at: [0, -.12, 0], o: .02 })(slab(.40, .06, .07, .02).rotateX(PI / 2), { k: 'metal', c: '#e7edf6', at: [.03, -.035, 0], r: [0, 0, .13], o: .012 })
      (slab(.54, .15, .13, .06, .03), { c: T, at: [.0, .065, 0], r: [0, 0, .16], o: .022 })(slab(.30, .03, .14, .01), { c: '#8ff0e0', at: [.03, .145, 0], r: [0, 0, .16], o: 0 })(new THREE.CylinderGeometry(.05, .05, .17, 16), { k: 'metal', c: '#cfd8e6', at: [-.22, .0, 0], r: [PI / 2, 0, 0], o: .012 });
  }
  function stickies(b, p, r, tone = '#ffe14d', word = '急件') {
    const pink = tone !== '#ffe14d', m = shop.print('sticky', 512, 512, (g) => { if (pink) shop.recolor(g, 512, 512, [40, 355, 380, 90], '#ff7fb4', '#ffe3ee'); shop.letter(g, say(pink ? 'reply' : 'urgent'), 256, 196, 410, pink ? 130 : 170, INK); }, 'sticky' + tone) || once('note' + tone, () => paint(256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#00000014'; g.fillRect(0, 0, w, 34); text(g, word, 128, 116, 92, INK); g.strokeStyle = '#e0433f'; g.lineWidth = 11; g.lineCap = 'round'; for (const y of [186, 210]) { g.beginPath(); g.moveTo(42, y); g.lineTo(212, y - 6); g.stroke(); } }));
    const put = group(b, p, r), side = '#' + new THREE.Color(tone).multiplyScalar(.84).getHexString(); put(slab(.36, .36, .10, .015, .008), { k: 'paper', c: side, o: .02 }); for (const z of [-.02, .0, .02]) put(new THREE.BoxGeometry(.364, .364, .004), { k: 'paper', c: '#fffbe0', at: [0, 0, z], o: 0 }); for (const s of [1, -1]) put(plane(.35, .35).rotateY(s < 0 ? PI : 0).translate(0, 0, .054 * s), { k: 'paper', map: m, o: 0 });
  }
  function folder(b, p, r, tone = '#f0b43c', word = '最終版', sub = '第 37 次修改') {
    const blue = tone !== '#f0b43c', m = shop.print('folder', 960, 672, (g) => { if (blue) shop.recolor(g, 960, 672, [146, 182, 670, 306], '#2f86ea', '#8fb8ee'); shop.letter(g, say(blue ? 'redo' : 'folder'), 480, 288, 580, 126, '#24406e'); shop.letter(g, say(blue ? 'redo2' : 'folder2'), 480, 412, 580, 66, '#c24a3a'); }, 'folder' + tone) || once('folder' + tone, () => paint(384, 288, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff28'; g.fillRect(0, 0, w, 14); g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(54, 66, 276, 150, 10); g.fill(); g.stroke(); text(g, word, 192, 122, 68, '#24406e'); text(g, sub, 192, 184, 34, '#c24a3a'); }));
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
    for (const [x, y, z, r] of [[-.40, .40, .06, .10], [-.32, .52, .02, .075], [-.46, .55, .0, .055], [.42, .34, .10, .07]]) b.add(new THREE.SphereGeometry(r, 14, 10), { k: 'paper', c: '#aab3c6', at: [x, y, z], o: .014 });
    b.add(tube([[.44, .02, -.28], [.60, .10, -.32], [.64, .34, -.24], [.55, .50, -.16]], .021), { k: 'rubber', c: '#2a2f45', o: .011 }); for (const x of [-.36, .36]) b.add(slab(.12, .06, .5, .02), { k: 'rubber', c: '#2a2f45', at: [x, -.43, 0], o: .014 });
  }
  function chair(b) {
    const C = '#2f6fd0', D = '#26304a', M = '#dfe6f0';
    b.add(slab(.64, .58, .14, .16, .05).rotateX(PI / 2), { k: 'rubber', c: C, at: [0, -.02, .02], o: .026 }).add(slab(.50, .44, .05, .14, .02).rotateX(PI / 2), { k: 'rubber', c: '#4a8cec', at: [0, .055, .02], o: 0 });
    b.add(slab(.58, .64, .13, .16, .05), { k: 'rubber', c: C, at: [0, .48, -.29], r: [-.12, 0, 0], o: .026 }).add(slab(.44, .20, .05, .08, .02), { k: 'rubber', c: '#4a8cec', at: [0, .60, -.235], r: [-.12, 0, 0], o: 0 }).add(slab(.46, .18, .06, .08, .02), { k: 'rubber', c: '#4a8cec', at: [0, .36, -.21], r: [-.12, 0, 0], o: 0 });
    b.add(tube([[0, -.08, -.20], [0, -.02, -.40], [0, .22, -.38]], .036, 14), { k: 'metal', c: M, o: .014 }).add(new THREE.CylinderGeometry(.05, .05, .26, 14), { k: 'metal', c: M, at: [0, -.20, 0], o: .014 }).add(new THREE.CylinderGeometry(.075, .085, .12, 14), { c: D, at: [0, -.32, 0], o: .014 });
    for (const s of [-1, 1]) b.add(tube([[.30 * s, -.03, .06], [.385 * s, .03, .05], [.385 * s, .20, .02]], .026, 14), { k: 'metal', c: M, o: .012 }).add(slab(.10, .34, .06, .05, .02).rotateX(PI / 2), { k: 'rubber', c: D, at: [.385 * s, .23, -.0], o: .016 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI, x = Math.sin(a), z = Math.cos(a); b.add(slab(.075, .34, .05, .03, .015).rotateX(PI / 2), { k: 'metal', c: '#aab6ca', at: [x * .19, -.36, z * .19], r: [0, a, 0], o: .014 }).add(new THREE.CylinderGeometry(.058, .058, .06, 14), { c: D, at: [x * .355, -.435, z * .355], r: [0, a + .5, PI / 2], o: .012 }).add(new THREE.CylinderGeometry(.026, .026, .066, 10), { k: 'metal', c: M, at: [x * .355, -.435, z * .355], r: [0, a + .5, PI / 2], o: 0 }); }
  }
  function coffee(b) {
    const drawn = shop.print('coffeecup', 1280, 256, (g) => shop.letter(g, say('cup'), 640, 130, 400, 80, '#5a3420'), 'coffeecup', .455), label = drawn || once('coffee', () => paint(512, 192, (g, w, h) => { g.fillStyle = '#b98450'; g.fillRect(0, 0, w, h); g.fillStyle = '#a5723f'; for (let i = 0; i < 32; i++) g.fillRect(i * 16, 0, 6, h); for (const x of [0, 256, 512]) { g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 100, 24, 200, 144, 18); g.fill(); g.stroke(); text(g, '加班', x, 72, 62, '#5a3420'); text(g, '特調', x, 132, 50, '#1b8f8a'); } }));
    const top = once('latte', () => paint(256, 256, (g) => { const q = g.createRadialGradient(110, 100, 10, 128, 128, 135); q.addColorStop(0, '#b9753f'); q.addColorStop(.7, '#7d4826'); q.addColorStop(1, '#5a3018'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.strokeStyle = '#f7e2bd'; g.lineWidth = 15; g.beginPath(); for (let i = 0; i < 60; i++) { const a = i * .2, r = 8 + i * 1.35; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); }));
    b.add(lathe([[0, -.42], [.235, -.42], [.245, -.40], [.325, .28], [.35, .29], [.352, .325], [.325, .335], [.305, .30]], 36), { k: 'paper', c: '#fffaf0', hull: lathe([[0, -.448], [.262, -.448], [.352, .26], [.38, .275], [.38, .35], [.31, .36]], 36) })
      .add(new THREE.CylinderGeometry(.314, .272, .36, 36, 1, true), { k: 'paper', map: label, at: [0, -.05, 0], o: 0 }).add(new THREE.CircleGeometry(.312, 32), { map: top, at: [0, .25, 0], r: [-PI / 2, 0, 0], o: 0 });
    if (drawn) group(b, [.20, .47, -.20], [.75, 0, -.6])(lathe([[0, -.07], [.345, -.07], [.365, -.055], [.365, -.015], [.33, .005], [.30, .01], [.285, .065], [.25, .075], [.235, .045], [0, .045]], 36), { c: '#5d4b68', o: .02 })(slab(.09, .03, .02, .012, .004).rotateX(-PI / 2), { c: '#2a2030', at: [0, .05, .16], o: 0 });
    else b.add(lathe([[0, .0], [.33, .0], [.36, -.02], [.36, -.06], [.34, -.07]], 32), { c: '#3a2a3a', at: [.18, .45, -.20], r: [.9, 0, -.75], o: .018 });
    for (const [x, h] of [[-.12, .3], [.04, .38]]) b.add(tube([[x, .33, .04], [x + .06, .33 + h * .35, .04], [x - .04, .33 + h * .7, .04], [x + .03, .33 + h, .04]], .022, 18), { k: 'paper', c: '#e8f7fb', o: .01 });
  }

  return {
    night: {
      toss(b) { pinecone(b, [-.04, .02, .08], [.2, 0, .25], 1.25); stone(b, [.32, -.2, .10], [0, .5, .1], .9, 2); stone(b, [-.36, -.22, .02], [0, 1.4, 0], .8, 5, '#a4a0bd'); acorn(b, [.30, .24, .02], [.1, 0, -.5], 1.05); acorn(b, [-.36, .22, -.02], [0, 0, .7], .85); },
      tossed: [(b) => pinecone(b), (b) => stone(b, [0, 0, 0], [0, 0, 0], 1, 2), (b) => acorn(b, [0, 0, 0], [0, 0, 0], 1.3), (b) => stone(b, [0, 0, 0], [0, 0, 0], .9, 5, '#a4a0bd'), (b) => pinecone(b, [0, 0, 0], [0, 0, 0], .85)],
      bomb: pumpkin, roll: barrel, slip: sapPail, decoy: scarecrow, view: { roll: -.95 }, puddle: { inner: '#fbffc4e0', mid: '#cfe654d8', outer: '#86b32ce0', shore: '#f6ffd0f2', deep: '#5e8a1c90' },
    },
    office: {
      toss(b) { folder(b, [-.06, .10, -.10], [0, .1, .16]); folder(b, [.12, .16, -.24], [0, -.1, -.22], '#5a9bea', '再改一版', '其實第一版好'); stapler(b, [.10, -.22, .22], [.15, -.35, .1]); stickies(b, [-.30, -.20, .16], [0, .2, .25]); },
      tossed: [(b) => stapler(b), (b) => stickies(b), (b) => folder(b), (b) => stickies(b, [0, 0, 0], [0, 0, 0], '#ff9cc4', '速回'), (b) => folder(b, [0, 0, 0], [0, 0, 0], '#5a9bea', '再改一版', '其實第一版好')],
      bomb: printer, roll: chair, slip: coffee, decoy: (b) => decoy(b, 'office', '加班中', '其實在放空'), view: { roll: -.65 }, glide: true, puddle: { inner: '#c98a55e8', mid: '#8d5530e6', outer: '#5f361de8', shore: '#d9fff8f2', deep: '#f1d3a090' },
    },
  };
}
