// Items that belong to one character (Little Angel, Nightmare) and the healing food all three share.
// Same workbench, inks and finishes as the other sets.
import * as THREE from '../vendor/three/three.module.min.js';
import { sheet, word as say, printShop } from './item-prints.js?v=20261229stage1';

const PI = Math.PI, INK = '#1d1426';

export function ownModels({ lathe, tube, plane, slab, paint, text, standee, within, flow, drop }) {
  const at = (p, r) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
  const group = (b, p = [0, 0, 0], r = [0, 0, 0]) => { const P = at(p, r), put = (g, { at: a = [0, 0, 0], r: q = [0, 0, 0], ...o } = {}) => { b.add(g.applyMatrix4(at(a, q)).applyMatrix4(P), o); return put; }; return put; };
  const { once, letter, print } = printShop({ paint, text });
  const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .8, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .8, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9); g.closePath(); };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, k = i % 2 ? r * .46 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); };
  /** Curls of steam: thin at the foot, full in the middle, a point at the top. */
  const steam = (b, list, y = .3, c = '#fff8f2') => { for (const [x, h] of list) { const k = h / .38; flow(b, [[x, y, .04], [x + .07 * k, y + .10 * k, .04], [x - .03 * k, y + .24 * k, .04], [x + .05 * k, y + .38 * k, .04]], [.006, .042 * k, .046 * k, .004], { flat: .6, o: .013, k: 'paper', c }); } };

  // ---- Little Angel: a bingo card of guilt trips, a jack-in-the-box, a circus ball, bubble mix, the "please wait" sign
  function bingo(b, p, r, tone = '#ff7fb4', hits = [0, 4, 8], k = 1) {
    const m = print('bingo', 640, 800, (g) => {
      if (tone !== '#ff7fb4') { g.save(); g.globalCompositeOperation = 'hue'; g.fillStyle = '#1fb6c4'; g.fillRect(0, 0, 640, 184); g.fillRect(0, 760, 640, 40); g.restore(); g.fillStyle = '#fff6e8'; g.fillRect(74, 74, 492, 53); }
      letter(g, say('bingo'), 320, 103, 480, 66, '#3a1646'); [[504, 285], [136, 472], [320, 472], [320, 656]].forEach(([x, y], i) => letter(g, say('bingo' + i), x, y + 4, 146, 62, INK));
    }, 'bingo' + tone) || once('bingo' + tone, () => paint(320, 400, (g, w, h) => {
      g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.fillStyle = tone; g.fillRect(0, 0, w, 92); text(g, '情勒賓果', w / 2, 50, 62, '#fff', INK);
      ['為你好', '失望', '你變了', '忍一下', '♥', '隨便你', '沒關係', '別人都', '懂你'].forEach((s, i) => { const x = 16 + i % 3 * 98, y = 104 + Math.floor(i / 3) * 96; g.fillStyle = i === 4 ? tone : '#fff'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, 92, 90, 10); g.fill(); g.stroke(); text(g, s, x + 46, y + 47, s.length > 2 ? 28 : 36, i === 4 ? '#fff' : INK); });
      g.strokeStyle = '#8a4bd6'; g.lineWidth = 9; g.lineCap = 'round'; for (const i of hits) { g.beginPath(); g.ellipse(62 + i % 3 * 98, 149 + Math.floor(i / 3) * 96, 41, 37, .2, .2, 6.2); g.stroke(); }
    }));
    const put = group(b, p, r); put(slab(.52 * k, .66 * k, .035, .04, .01), { k: 'paper', c: tone, o: .02 }); for (const s of [1, -1]) put(plane(.50 * k, .635 * k).rotateY(s < 0 ? PI : 0).translate(0, 0, .019 * s), { k: 'paper', map: m, o: 0 });
  }
  function marker(b, p, r, tone = '#7a2fd6') {
    group(b, p, r)(new THREE.CylinderGeometry(.062, .062, .42, 18), { c: '#fdfbff', o: .016 })(new THREE.CylinderGeometry(.066, .066, .2, 18), { c: tone, at: [0, .27, 0], o: .016 })(slab(.03, .17, .03, .01), { c: tone, at: [0, .25, .078], o: .008 })(new THREE.CylinderGeometry(.064, .064, .05, 18), { c: tone, at: [0, -.2, 0], o: 0 })(new THREE.CylinderGeometry(.063, .063, .05, 18), { c: '#ffd84f', at: [0, .02, 0], o: 0 });
  }
  function heartStamp(b, p, r) {
    const s = new THREE.Shape(); s.moveTo(0, -.2); s.bezierCurveTo(-.34, .03, -.18, .26, 0, .09); s.bezierCurveTo(.18, .26, .34, .03, 0, -.2);
    group(b, p, r)(new THREE.ExtrudeGeometry(s, { depth: .08, bevelThickness: .025, bevelSize: .025, bevelSegments: 3, curveSegments: 12 }).translate(0, 0, -.04), { c: '#f52b86', o: .02 })(new THREE.SphereGeometry(.03, 10, 8).scale(1.3, .8, .4), { c: '#ffffff', at: [-.09, .07, .075], r: [0, 0, .6], o: 0 });
  }
  function jack(b) {
    const side = (i) => once('jack' + i, () => paint(256, 256, (g) => { g.fillStyle = i % 2 ? '#8ee0e6' : '#ff8fc0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff50'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) { g.save(); g.translate(x * 64, y * 64); g.rotate(PI / 4); g.fillRect(-22, -22, 44, 44); g.restore(); } g.fillStyle = '#ffd84f'; g.strokeStyle = INK; g.lineWidth = 9; star(g, 128, 132, 78); g.stroke(); g.fill(); text(g, '?', 128, 140, 84, '#7a3fb8'); }));
    const star1 = print('jackbox', 512, 512); b.add(slab(.66, .56, .64, .05, .025), { c: star1 ? '#ee2f86' : '#ff6fae', at: [0, -.26, 0], o: .026 });
    for (let i = 0; i < 4; i++) b.add(star1 ? plane(.52, .52) : plane(.56, .46), { k: star1 ? 'paper' : 'plastic', map: star1 || side(i), at: [Math.sin(i * PI / 2) * .326, -.26, Math.cos(i * PI / 2) * .326], r: [0, i * PI / 2, 0], o: 0 });
    b.add(slab(.70, .07, .68, .03, .015), { c: '#ffc91c', at: [0, .02, 0], o: .02 }).add(slab(.66, .60, .06, .04, .02), { c: '#ff4f9e', at: [0, .26, -.40], r: [-.35, 0, 0], o: .022 });
    b.add(tube(Array.from({ length: 41 }, (_, i) => [Math.cos(i * .9) * .13, .05 + i * .006, Math.sin(i * .9) * .13]), .022, 160), { k: 'metal', c: '#e6ecf4', o: .008 });
    const face = once('jackface', () => paint(512, 256, (g, w, h) => { g.fillStyle = '#fff2ea'; g.fillRect(0, 0, w, h); g.save(); g.translate(128, 132); g.lineCap = 'round'; g.strokeStyle = INK; for (const s of [-1, 1]) { g.fillStyle = '#d0215a'; g.beginPath(); g.ellipse(34 * s, -8, 13, 19, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(34 * s - 4, -15, 5, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(54 * s, -44); g.lineTo(20 * s, -34); g.stroke(); g.fillStyle = '#ff8fb8'; g.beginPath(); g.ellipse(56 * s, 18, 13, 8, 0, 0, 7); g.fill(); } g.fillStyle = '#8b1f45'; g.lineWidth = 6; g.beginPath(); g.moveTo(-34, 22); g.quadraticCurveTo(0, 32, 34, 18); g.quadraticCurveTo(20, 58, -4, 54); g.quadraticCurveTo(-28, 48, -34, 22); g.fill(); g.stroke(); g.fillStyle = '#ff7fa0'; g.beginPath(); g.ellipse(2, 46, 13, 8, 0, 0, 7); g.fill(); g.restore(); }));
    b.add(new THREE.SphereGeometry(.21, 28, 20), { k: 'paper', map: face, at: [0, .46, 0], o: .022 });
    for (const s of [-1, 1]) b.add(tube([[.03 * s, .58, -.02], [.16 * s, .80, 0], [.34 * s, .78, .03], [.42 * s, .60, .06]], .075, 20), { k: 'rubber', c: s > 0 ? '#e01838' : '#ee2a4c', o: .02 }).add(new THREE.SphereGeometry(.062, 16, 12), { k: 'metal', c: '#ffd84f', at: [.43 * s, .55, .065], o: .016 });
    b.add(new THREE.SphereGeometry(.17, 20, 12, 0, 2 * PI, 0, PI / 2).scale(1.2, .8, 1.15), { k: 'rubber', c: '#e01838', at: [0, .54, -.01], o: .016 }).add(new THREE.TorusGeometry(.20, .03, 8, 30), { k: 'paper', c: '#ffffff', at: [0, .545, 0], r: [PI / 2, 0, 0], o: .01 });
  }
  function circusBall(b) {
    const m = print('circusball', 2048, 1024) || once('circus', () => paint(1024, 512, (g, w, h) => { const c = ['#ff7fb8', '#fff8ef', '#7fdcf0', '#fff8ef', '#ffd84f', '#fff8ef', '#b58cff', '#fff8ef']; for (let i = 0; i < 8; i++) { g.fillStyle = c[i]; g.fillRect(i * 128, 0, 129, h); g.fillStyle = INK; g.fillRect(i * 128 - 4, 0, 8, h); } for (let i = 0; i < 4; i++) { g.save(); g.translate(192 + i * 256, 256); g.scale(1, 1.0); g.fillStyle = c[i * 2]; g.strokeStyle = INK; g.lineWidth = 9; i % 2 ? heart(g, 0, 0, 42) : star(g, 0, 0, 50); g.stroke(); g.fill(); g.restore(); } g.fillStyle = '#ff7fb8'; g.fillRect(0, 0, w, 62); g.fillRect(0, h - 62, w, 62); g.fillStyle = INK; g.fillRect(0, 60, w, 8); g.fillRect(0, h - 68, w, 8); }));
    b.add(new THREE.SphereGeometry(.5, 40, 28), { map: m, o: .028 });
  }
  function bubbles(b) {
    const label = once('bubble', () => paint(1024, 256, (g, w, h) => { g.fillStyle = '#ffe3f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7fb8'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); for (const x of [0, 512, 1024]) { g.fillStyle = '#ff4f9e'; heart(g, x, 118, 104); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.fill(); letter(g, say('bubble'), x, 122, 138, 66, '#fff', INK); } }));
    const film = (key, x0, y0) => once('film' + key, () => paint(256, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, w * .5, h); q.addColorStop(0, '#d6fbff'); q.addColorStop(.45, '#8fdcff'); q.addColorStop(.62, '#d9b4ff'); q.addColorStop(.75, '#ffb4e2'); q.addColorStop(1, '#a8f0ff'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.save(); g.translate(x0, y0); g.rotate(-.7); g.beginPath(); g.ellipse(0, 0, 13, 6, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); g.arc(x0 + 26, y0 + 34, 3.5, 0, 7); g.fill(); }));
    const w = within(b, [-.07, -.03, 0], [.16, .30, -.34], .92), wall = '#35c3ea';
    w.add(lathe([[0, -.42], [.27, -.42], [.31, -.38], [.31, .12], [.27, .20], [.235, .23], [.235, .30], [.205, .30], [.205, .16]], 34), { c: wall, hull: lathe([[0, -.448], [.29, -.448], [.338, -.39], [.338, .13], [.29, .225], [.262, .245], [.262, .33], [.20, .33]], 34) })
      .add(new THREE.CylinderGeometry(.314, .314, .30, 34, 1, true), { k: 'paper', map: label, at: [0, -.13, 0], o: 0 }).add(new THREE.CylinderGeometry(.262, .262, .10, 26, 1, true), { c: '#ff5fa2', at: [0, .265, 0], o: 0 }).add(new THREE.TorusGeometry(.242, .032, 10, 32), { c: '#ff7fb8', at: [0, .315, 0], r: [PI / 2, 0, 0], hull: new THREE.TorusGeometry(.242, .050, 10, 32) }).add(new THREE.CircleGeometry(.215, 26), { c: '#8fe8ff', at: [0, .25, 0], r: [-PI / 2, 0, 0], o: 0 });
    for (const [x, z, r] of [[-.08, .08, .07], [.06, .06, .06], [.0, -.07, .065], [.11, -.05, .045]]) w.add(new THREE.SphereGeometry(r, 12, 9), { c: '#dff9ff', at: [x, .27, z], o: .008 });
    const wand = within(b, [.44, .06, .08], [0, 0, -.42]); wand.add(new THREE.CylinderGeometry(.030, .030, .52, 12), { c: '#ffc21c', at: [0, -.16, 0], o: .014 }).add(new THREE.SphereGeometry(.052, 14, 10), { c: '#ffc21c', at: [0, -.43, 0], o: .014 }).add(new THREE.TorusGeometry(.135, .040, 10, 28), { c: '#ffc21c', at: [0, .22, 0], hull: new THREE.TorusGeometry(.135, .056, 10, 28) }).add(new THREE.CylinderGeometry(.046, .046, .05, 12), { c: '#ffd95e', at: [0, .06, 0], o: .010 });
    for (const [i, [x, y, z, r]] of [[-.27, .47, .04, .17], [.20, .53, .0, .105], [-.47, .16, .10, .115]].entries()) b.add(new THREE.SphereGeometry(r, 22, 16), { map: film(i, 50, 40), at: [x, y, z], r: [0, .6, 0], o: .014 });
    b.add(new THREE.SphereGeometry(.16, 20, 8), { c: '#8fe8ff', at: [.34, -.44, .14], s: [1.25, .16, .8], o: .014 }).add(new THREE.SphereGeometry(.05, 12, 6), { c: '#8fe8ff', at: [.50, -.45, .20], s: [1.2, .25, .9], o: .012 });
  }
  function waitSign(b) {
    const T = standee('angel'); for (let i = 0; i < 5; i++) b.add(plane(1.5, 1.5), { k: 'paper', c: i % 2 ? '#d96a9d' : '#ffb1d2', map: T, alpha: true, at: [0, .16, -.018 * (i + 1)], o: 0 }); b.add(plane(1.5, 1.5), { k: 'paper', map: T, alpha: true, at: [0, .16, 0], o: 0 });
    const word = once('wait', () => paint(384, 128, (g) => { g.clearRect(0, 0, 384, 128); letter(g, say('wait'), 192, 68, 350, 104, INK); })); b.add(plane(.50, .167), { k: 'paper', map: word, alpha: true, at: [0, .134, .012], o: 0 });
    b.add(slab(.70, .13, .36, .05, .02), { c: '#ff5fa2', at: [0, -.60, -.02], o: .022 }).add(slab(.60, .04, .28, .02, .01), { c: '#ffeef6', at: [0, -.53, -.02], o: 0 });
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.05, 14, 10), { k: 'metal', c: '#ffd84f', at: [.29 * s, -.57, .15], o: .012 });
  }

  // ---- Nightmare: disappointed notes, a ledger of old scores, emotional baggage, poisoned chicken soup, "for your own good"
  function note(b, p, r, tone = '#9a4df2', mood = '失望', k = 1) {
    const m = once('sad' + tone, () => paint(256, 256, (g, w, h) => { const two = say(mood).includes('\n'); g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff40'; g.fillRect(0, 0, w, 16); g.fillStyle = '#fff6ea'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.roundRect(24, 44, 208, 180, 14); g.fill(); g.stroke(); letter(g, say('sad0'), 82, two ? 82 : 86, 96, two ? 40 : 46, INK); letter(g, say(mood), 128, 160, 184, two ? 56 : 84, '#6a22c0'); g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(190 + 16 * s - 7, 74); g.lineTo(190 + 16 * s + 7, 74); g.stroke(); } g.beginPath(); g.arc(190, 104, 12, 1.15 * PI, 1.85 * PI); g.stroke(); }));
    const put = group(b, p, r), side = '#' + new THREE.Color(tone).multiplyScalar(.7).getHexString(), fold = new THREE.Shape(); fold.moveTo(0, 0); fold.lineTo(-.10 * k, 0); fold.lineTo(0, -.10 * k); fold.closePath(); put(slab(.44 * k, .44 * k, .08, .02, .01), { k: 'plastic', c: side, o: .022 }); for (const s of [1, -1]) put(plane(.43 * k, .43 * k).rotateY(s < 0 ? PI : 0).translate(0, 0, .043 * s), { k: 'plastic', map: m, o: 0 });
    put(new THREE.ExtrudeGeometry(fold, { depth: .02, bevelEnabled: false }).rotateZ(PI), { k: 'paper', c: '#' + new THREE.Color(tone).lerp(new THREE.Color('#ffffff'), .6).getHexString(), at: [.115 * k, .115 * k, .036], o: .009 });
  }
  function crumple(b, p, r, k = 1) {
    const g = new THREE.IcosahedronGeometry(.2 * k, 2), P = g.attributes.position, hash = (x, y, z) => { const n = Math.sin(Math.round(x * 900) * 12.99 + Math.round(y * 900) * 78.23 + Math.round(z * 900) * 37.72) * 43758.55; return n - Math.floor(n); };
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) / k, y = P.getY(i) / k, z = P.getZ(i) / k, n = .78 + .44 * hash(x, y, z); P.setXYZ(i, x * n * k, y * n * k, z * n * k); } g.computeVertexNormals(); const N = g.attributes.normal, tones = ['#fdfaff', '#e6d6ff', '#cdb3f2', '#ab8adb'].map((c) => new THREE.Color(c)), pick = Array.from({ length: P.count }, (_, i) => { const f = Math.floor(i / 3) * 3, d = N.getX(f) * -.45 + N.getY(f) * .6 + N.getZ(f) * .6; return tones[d > .75 ? 0 : d > .3 ? 1 : d > -.2 ? 2 : 3]; });
    group(b, p, r)(g, { k: 'paper', c: (i) => pick[i], o: .02 });
  }
  function ledger(b) {
    const cover = print('ledger', 768, 960, (g) => letter(g, say('ledger'), 385, 221, 430, 104, '#4a2380')) || once('ledger', () => paint(384, 480, (g, w, h) => { g.fillStyle = '#5a2f96'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9be23a'; g.lineWidth = 9; g.strokeRect(22, 22, w - 44, h - 44); g.fillStyle = '#efe6ff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(72, 54, 240, 118, 14); g.fill(); g.stroke(); text(g, '舊帳', 192, 116, 92, '#4a2380'); g.lineCap = 'round'; for (const s of [-1, 1]) { g.fillStyle = '#d6ff6a'; g.beginPath(); g.moveTo(192 + 18 * s, 262); g.lineTo(192 + 118 * s, 214); g.quadraticCurveTo(192 + 112 * s, 296, 192 + 56 * s, 292); g.closePath(); g.lineWidth = 10; g.stroke(); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(192 + 66 * s, 264, 13, 0, 7); g.fill(); } g.fillStyle = '#25123f'; g.lineWidth = 9; g.beginPath(); g.moveTo(92, 330); g.quadraticCurveTo(192, 372, 292, 330); g.quadraticCurveTo(270, 432, 192, 432); g.quadraticCurveTo(114, 432, 92, 330); g.fill(); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const x = 118 + i * 26; g.beginPath(); g.moveTo(x, 344 + Math.sin((i + .5) / 6 * PI) * 12); g.lineTo(x + 24, 344 + Math.sin((i + .5) / 6 * PI) * 12); g.lineTo(x + 12, 372 + Math.sin((i + .5) / 6 * PI) * 12); g.fill(); } }));
    const deep = sheet('ledger'); b.add(slab(.78, .96, .05, .05, .018), { k: 'rubber', c: deep ? '#6418b0' : '#5a2f96', at: [0, 0, .19], o: .024 }).add(slab(.78, .96, .05, .05, .018), { k: 'rubber', c: deep ? '#43127a' : '#452079', at: [0, 0, -.19], o: .024 }).add(slab(.73, .90, .34, .02), { k: 'paper', c: '#f6ecd2', at: [.012, 0, 0], o: 0 }).add(lathe([[.215, -.48], [.215, .48]], 24).scale(.42, 1, 1), { k: 'rubber', c: '#3b1a69', at: [-.36, 0, 0], o: .02 });
    for (let i = -5; i <= 5; i++) b.add(new THREE.BoxGeometry(.004, .88, .008), { k: 'paper', c: '#bda980', at: [.379, 0, i * .028], o: 0 }).add(new THREE.BoxGeometry(.7, .004, .008), { k: 'paper', c: '#bda980', at: [.012, .452, i * .028], o: 0 });
    b.add(plane(.72, .90), { k: 'paper', map: cover, at: [0, 0, .2165], o: 0 });
    for (const [x, y, c, z] of [[.08, .53, '#8fe01e', .06], [-.10, .54, '#ff5fae', .10], [.24, .52, '#ffc21c', .02]]) b.add(slab(.12, .20, .016, .01, .003), { k: 'plastic', c, at: [x, y, z], r: [0, 0, -.10], o: .012 });
    b.add(slab(.06, .15, .46, .025, .012), { k: 'metal', c: '#8a90ac', at: [.405, -.02, 0], o: .014 }).add(slab(.17, .15, .035, .05, .012), { k: 'metal', c: '#8a90ac', at: [.352, -.02, .232], o: .014 }).add(new THREE.CylinderGeometry(.042, .042, .03, 16), { c: '#2a2438', at: [.318, -.02, .258], r: [PI / 2, 0, 0], o: .008 });
    b.add(tube([[.33, .47, -.16], [.42, .60, -.2], [.52, .58, -.2], [.55, .50, -.16]], .021), { k: 'paper', c: '#d8c39a', o: .011 });
  }
  function baggage(b) {
    const face = print('suitcase', 768, 640, (g) => letter(g, say('bag'), 384, 256, 380, 92, '#3b1a69')) || once('baggage', () => paint(384, 320, (g, w, h) => { g.fillStyle = '#6a3bb0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d4cc8'; for (let i = 0; i < 6; i++) g.fillRect(24 + i * 60, 0, 28, h); g.save(); g.translate(192, 150); g.rotate(-.06); g.fillStyle = '#d6ff6a'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.roundRect(-132, -64, 264, 118, 16); g.fill(); g.stroke(); text(g, '情緒包袱', 0, -4, 58, '#3b1a69'); g.restore(); g.save(); g.translate(70, 262); g.rotate(.2); g.fillStyle = '#ff9cc4'; g.lineWidth = 6; heart(g, 0, 0, 30); g.stroke(); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(2, -14); g.lineTo(-8, 2); g.lineTo(8, 8); g.lineTo(-2, 26); g.stroke(); g.restore(); g.save(); g.translate(308, 262); g.rotate(-.15); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-46, -24, 92, 48, 8); g.fill(); g.stroke(); text(g, '超重', 0, 2, 36, '#8a4bd6'); g.restore(); }));
    const deep = sheet('suitcase'); for (const s of [1, -1]) b.add(slab(.80, .86, .22, .12, .05), { c: deep ? (s > 0 ? '#7a22cc' : '#5c169c') : s > 0 ? '#6a3bb0' : '#532a92', at: [0, .02, .12 * s], o: .026 }); b.add(slab(.80, .86, .04, .12, .01), { k: 'metal', c: '#4a4560', at: [0, .02, 0], o: 0 });
    for (const s of [1, -1]) b.add(plane(.70, .76), { k: 'plastic', map: face, at: [0, .02, .2325 * s], r: [0, s < 0 ? PI : 0, 0], o: 0 });
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(.026, .026, .34, 12), { k: 'metal', c: '#cfd6e6', at: [.17 * s, .60, -.10], o: .013 }); b.add(new THREE.CapsuleGeometry(.05, .34, 6, 12), { k: 'rubber', c: '#33304a', at: [0, .78, -.10], r: [0, 0, PI / 2], o: .015 }).add(new THREE.CapsuleGeometry(.032, .18, 6, 12), { k: 'rubber', c: '#4a4668', at: [0, .475, .12], r: [0, 0, PI / 2], o: .012 });
    b.add(slab(.34, .09, .20, .04, .02), { k: 'rubber', c: '#9be61e', at: [.25, .47, .0], r: [0, 0, -.18], o: .016 }).add(slab(.17, .32, .05, .03, .02), { k: 'rubber', c: '#8ad414', at: [.40, .33, .12], r: [.12, .5, .16], o: .016 }); for (let i = 0; i < 4; i++) b.add(new THREE.CapsuleGeometry(.014, .05, 3, 6), { k: 'rubber', c: '#9be61e', at: [.375 + i * .034, .15, .17 - i * .024], r: [0, 0, .16], o: .008 });
    b.add(slab(.20, .13, .10, .04, .02), { k: 'paper', c: '#ff8ab8', at: [-.29, .46, .02], r: [0, 0, .30], o: .015 });
    for (const x of [-.29, .29]) for (const z of [-.13, .15]) b.add(slab(.13, .08, .11, .03, .015), { k: 'rubber', c: '#4a4668', at: [x, -.425, z], o: .012 }).add(new THREE.CylinderGeometry(.078, .078, .075, 16), { c: '#33304a', at: [x, -.51, z], r: [0, -.9, PI / 2], o: .015 }).add(new THREE.CylinderGeometry(.034, .034, .083, 12), { k: 'metal', c: '#a48ad8', at: [x, -.51, z], r: [0, -.9, PI / 2], o: 0 });
  }
  function soup(b) {
    const label = once('soup', () => paint(640, 160, (g, w, h) => { g.fillStyle = '#fbf4ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a3fe0'; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 14, w, 14); for (const x of [0, 320, 640]) letter(g, say('soup'), x, 94, 250, 72, '#6a22c0'); }));
    const top = once('souptop', () => paint(256, 256, (g) => { const q = g.createRadialGradient(110, 100, 10, 128, 128, 140); q.addColorStop(0, '#ecff8a'); q.addColorStop(.6, '#a8e81e'); q.addColorStop(1, '#6fae0c'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff6b8aa'; for (const [x, y, r] of [[70, 90, 14], [180, 150, 18], [100, 190, 10], [190, 70, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }));
    const w = within(b, [.04, 0, 0], [.30, 0, .24]), GOO = '#9ee01a', PALE = '#d4ff5a', ooze = (q, g) => { const n = g.attributes.normal, x = n.getX(q), y = n.getY(q); return x > -.6 && x < -.15 || y > .8 ? PALE : GOO; };
    w.add(lathe([[0, -.42], [.17, -.42], [.19, -.40], [.16, -.34], [.27, -.28], [.40, -.08], [.46, .16], [.48, .17], [.48, .21], [.43, .21], [.42, .14]], 38), { c: '#fbf4ff', hull: lathe([[0, -.448], [.20, -.448], [.22, -.40], [.20, -.36], [.30, -.30], [.43, -.08], [.485, .13], [.508, .15], [.508, .24], [.42, .24]], 38) })
      .add(lathe([[.402, -.075], [.463, .160]], 38), { k: 'paper', map: label, o: 0 }).add(lathe([[.177, -.412], [.197, -.392], [.172, -.350]], 30), { c: '#8a3fe0', o: 0 }).add(new THREE.CircleGeometry(.425, 34), { map: top, at: [0, .165, 0], r: [-PI / 2, 0, 0], o: 0 });
    const leg = within(b, [.20, .235, .02], [.25, .3, -.80], 1.18); leg.add(lathe([[0, -.19], [.09, -.17], [.16, -.06], [.155, .06], [.085, .17], [.045, .21]], 22), { k: 'plastic', c: '#c4631c', o: .018 }).add(new THREE.CylinderGeometry(.036, .036, .2, 12), { k: 'paper', c: '#fff6e2', at: [0, .28, 0], o: .012 }); for (const s of [-1, 1]) leg.add(new THREE.SphereGeometry(.056, 12, 8), { k: 'paper', c: '#fff6e2', at: [.034 * s, .39, 0], o: .012 });
    flow(b, [[-.02, -.02, .24], [-.20, -.02, .30], [-.36, .01, .30], [-.45, -.08, .28], [-.465, -.22, .28]], [.06, .10, .095, .066, .058], { flat: .8, o: .016, c: ooze }); flow(b, [[-.20, -.04, .36], [-.25, -.02, .41], [-.27, -.09, .42], [-.27, -.15, .40]], [.05, .052, .044, .042], { o: .014, c: ooze });
    drop(b, [-.44, -.35, .26], [0, 0, -.1], .13, GOO); drop(b, [-.34, -.40, .27], [0, 0, .1], .075, GOO, .012);
    for (const [x, y, z, r] of [[-.22, .19, .06, .135], [-.07, .11, .26, .105]]) { b.add(new THREE.SphereGeometry(r, 18, 14), { c: '#a8e81e', at: [x, y, z], o: .015 }); for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(r * .17, 10, 8).scale(.9, 1.3, .6), { c: INK, at: [x + r * .32 * s, y + r * .28, z + r * .88], o: 0 }); }
    steam(b, [[-.22, .34], [-.04, .44]], .32, '#c79aff');
  }
  function gift(b) {
    const paper = sheet('giftwrap'), wrap = (i) => print('giftwrap', 512, 512) || once('wrap' + i, () => paint(256, 256, (g) => { g.fillStyle = i ? '#7a45c4' : '#8d55da'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff22'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { heart(g, 32 + x * 56 + (y % 2) * 24, 26 + y * 54, 13); g.fill(); } }));
    b.add(slab(.86, .68, .82, .05, .02), { k: paper ? 'paper' : 'plastic', c: paper ? '#7420c0' : '#7a45c4', at: [0, -.20, 0], o: .026 }); for (let i = 0; i < 4; i++) b.add(plane(.80, .60), { k: paper ? 'paper' : 'plastic', map: wrap(i % 2), at: [Math.sin(i * PI / 2) * (i % 2 ? .4325 : .4125), -.20, Math.cos(i * PI / 2) * .4125], r: [0, i * PI / 2, 0], o: 0 });
    b.add(slab(.94, .18, .90, .05, .02), { c: paper ? '#8f35ea' : '#9a63e8', at: [0, .27, -.03], r: [-.16, 0, 0], o: .024 }).add(new THREE.BoxGeometry(.78, .10, .02), { k: 'paper', c: '#1a0b30', at: [0, .13, .412], o: 0 });
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.05, 14, 10).scale(1.25, .72, .4), { c: '#d6ff6a', at: [.13 * s, .125, .425], r: [0, 0, .25 * s], o: .006 }).add(new THREE.SphereGeometry(.018, 8, 6), { c: INK, at: [.12 * s, .125, .447], o: 0 });
    const R = '#9be61e'; b.add(slab(.15, .52, .02, .01, .005), { c: R, at: [0, -.27, .42], o: .01 }).add(slab(.16, .19, .92, .02, .01), { c: R, at: [0, .275, -.03], r: [-.16, 0, 0], o: .012 });
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(.15, .062, 10, 24).scale(1.3, .9, 1.1), { c: R, at: [.17 * s, .47, -.02], r: [0, .3 * s, .45 * s], o: .016 }).add(slab(.10, .26, .03, .02, .01), { c: '#7fc42a', at: [.12 * s, .36, .24], r: [-1.1, 0, .5 * s], o: .012 });
    b.add(new THREE.SphereGeometry(.075, 16, 12), { c: '#c6f56a', at: [0, .44, -.02], o: .016 });
    const tag = once('gifttag', () => paint(256, 160, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a4bd6'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); paper ? letter(g, say('gift'), 128, 82, 200, 56, '#5a1c96') : (text(g, '都是', 128, 50, 48, INK), text(g, '為你好', 128, 108, 62, '#6a2fb0')); }));
    b.add(slab(.42, .27, .02, .03, .005), { k: 'paper', c: '#fffaf2', at: [.18, -.24, .448], r: [0, 0, -.14], o: .016 }).add(plane(.40, .25), { k: 'paper', map: tag, at: [.18, -.24, .4595], r: [0, 0, -.14], o: 0 });
  }

  // ---- food shared by all three
  function bun(b) {
    const crust = new THREE.SphereGeometry(.44, 64, 36).scale(1, .74, 1), CP = crust.attributes.position, G = .17, puff = (x, z) => Math.sqrt(Math.abs(Math.cos((x + z) * .7071 / G * PI) * Math.cos((x - z) * .7071 / G * PI))), lo = new THREE.Color('#c87818'), hi = new THREE.Color('#ffc23e');
    for (let i = 0; i < CP.count; i++) { const x = CP.getX(i), y = CP.getY(i), z = CP.getZ(i), n = 1 + (y > 0 ? .035 * puff(x, z) : 0); CP.setXYZ(i, x * n, y * n, z * n); } crust.computeVertexNormals();
    b.add(crust, { k: 'plastic', c: (i, g) => { const P = g.attributes.position; return lo.clone().lerp(hi, P.getY(i) > .02 ? .25 + .75 * puff(P.getX(i), P.getZ(i)) : .1); }, at: [0, .02, 0], o: .026 });
    for (const q of [1, -1]) for (let i = -2; i <= 2; i++) { const o = (i + .5) * G; if (Math.abs(o) > .42) continue; const m = Math.sqrt(.1936 - o * o) * .99, pts = []; for (let k = -10; k <= 10; k++) { const u = Math.sin(k / 10 * PI / 2) * m, x = (o + u) * .7071, z = (o - u) * .7071 * q; pts.push([x, .74 * Math.sqrt(Math.max(0, .1936 - x * x - z * z)) * 1.004 + .022, z]); } b.add(tube(pts, .011, 36), { k: 'paper', c: '#9a4f10', o: 0 }); }
    const bag = once('bun', () => paint(768, 128, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#3fae7a'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16); for (const x of [0, 256, 512, 768]) letter(g, say('bun'), x, 66, 200, 66, '#2f8f60'); }));
    const pleat = (g, k = 1) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), t = (y + .34) / .34, f = 1 + (k ? .020 * Math.max(0, t) ** 2 : 0) * Math.cos(a * 18); P.setXYZ(i, x * f, y + (t > .9 ? .024 * Math.cos(a * 18) : 0) * k, z * f); } g.computeVertexNormals(); return g; };
    b.add(pleat(lathe([[.36, -.34], [.475, -.10], [.515, .0], [.497, .0], [.44, -.12]], 108)), { k: 'paper', c: '#fffaf2', hull: pleat(lathe([[0, -.366], [.382, -.366], [.499, -.10], [.536, .016], [.49, .016], [.44, -.10]], 108)) }).add(pleat(lathe([[.374, -.322], [.482, -.085]], 108), 0), { k: 'paper', map: bag, at: [0, 0, 0], s: [1.012, 1, 1.012], o: 0 }).add(new THREE.CylinderGeometry(.32, .30, .03, 30), { k: 'paper', c: '#e6eef6', at: [0, -.35, 0], o: .02 });
  }

  function cocoa(b) {
    const drawn = sheet('mug'), art = print('mug', 1024, 512, undefined, 'mug', .40) || once('cocoa', () => paint(512, 256, (g, w, h) => { g.fillStyle = '#2f8f8a'; g.fillRect(0, 0, w, h); for (const x of [0, 256, 512]) { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(x, 124, 62, .7 * PI, 2.05 * PI); g.arc(x + 24, 106, 48, 2.0 * PI, .8 * PI, true); g.closePath(); g.stroke(); g.fillStyle = '#ffe88a'; g.fill(); star(g, x + 60, 74, 20); g.fill(); star(g, x + 78, 150, 13); g.fill(); star(g, x - 88, 60, 12); g.fill(); } }));
    b.add(lathe([[0, -.38], [.29, -.38], [.32, -.35], [.32, .24], [.30, .26], [.275, .24], [.27, .1]], 36), { c: drawn ? '#147f80' : '#2f8f8a', hull: lathe([[0, -.406], [.32, -.406], [.348, -.36], [.348, .25], [.30, .288]], 36) }).add(new THREE.CylinderGeometry(.323, .323, .5, 36, 1, true), { map: art, at: [0, -.06, 0], o: 0 }).add(new THREE.CircleGeometry(.282, 30), { c: '#6b3418', at: [0, .215, 0], r: [-PI / 2, 0, 0], o: 0 });
    b.add(tube([[.30, .11, 0], [.45, .12, 0], [.52, .0, 0], [.49, -.17, 0], [.30, -.24, 0]], .050, 26), { c: drawn ? '#0f6869' : '#23736f', o: .016 }); steam(b, [[-.10, .32], [.06, .42]], .31);
    for (const [x, z, q] of [[-.11, .08, .3], [.09, .12, -.4], [.02, -.11, .9]]) b.add(slab(.13, .13, .10, .04, .03), { k: 'paper', c: '#fffaf2', at: [x, .245, z], r: [.3, q, .2], o: .012 });
    b.add(new THREE.CylinderGeometry(.18, .18, .065, 26), { k: 'plastic', c: '#e8993a', at: [-.31, -.27, .28], r: [1.25, 0, .22], o: .018 }); for (const [x, y] of [[-.39, -.20], [-.27, -.19], [-.34, -.31], [-.24, -.29]]) b.add(new THREE.SphereGeometry(.028, 8, 6), { k: 'plastic', c: '#5a2a14', at: [x, y, .315 - (y + .25) * .33], o: 0 });
  }
  /** A convenience-store rice ball, still in its printed wrapper: seaweed under clear film, a full cover print, folded corners. */
  function riceball(b) {
    const P = [[0, .47], [-.53, -.37], [.53, -.37]], shape = (k, r) => { const s = new THREE.Shape(), Q = P.map(([x, y]) => [x * k, (y + .09) * k - .09]); Q.forEach((p, i) => { const q = Q[(i + 2) % 3], n = Q[(i + 1) % 3], u = (c) => { const l = Math.hypot(c[0] - p[0], c[1] - p[1]); return [p[0] + (c[0] - p[0]) / l * r, p[1] + (c[1] - p[1]) / l * r]; }, A = u(q), B = u(n); s[i ? 'lineTo' : 'moveTo'](...A); s.quadraticCurveTo(...p, ...B); }); s.closePath(); return s; };
    const cover = print('riceball', 1280, 1024, (g) => letter(g, say('riceball'), 640, 822, 690, 134, '#c23d10', '#ffffff')) || once('riceball', () => paint(640, 512, (g, w, h) => {
      const X = (x) => (x + .53) / 1.06 * w, Y = (y) => (.47 - y) / .84 * h, line = (c, l, ...p) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
      g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#1f3b2d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) line(i % 2 ? '#2c5140' : '#172e23', 3, [i * 11, 0], [i * 11 + 8, h]);
      // cover: orange crown, cream name plate, green foot
      g.save(); g.beginPath(); g.moveTo(320, 18); g.lineTo(X(.475), Y(-.37)); g.lineTo(X(-.475), Y(-.37)); g.closePath(); g.clip();
      const q = g.createLinearGradient(0, 0, 0, 250); q.addColorStop(0, '#ff9a4d'); q.addColorStop(1, '#ff6b3d'); g.fillStyle = q; g.fillRect(0, 0, w, 250);
      g.fillStyle = '#ffffff2e'; for (let i = -6; i < 12; i++) { g.beginPath(); g.moveTo(320, 60); g.lineTo(320 + Math.cos(i * .35) * 600, 60 + Math.sin(i * .35) * 600); g.lineTo(320 + Math.cos(i * .35 + .16) * 600, 60 + Math.sin(i * .35 + .16) * 600); g.fill(); }
      g.fillStyle = '#fff7e6'; g.fillRect(0, 236, w, 190); g.fillStyle = '#2f9a63'; g.fillRect(0, 426, w, 90); g.fillStyle = '#ffd34d'; g.fillRect(0, 226, w, 14); g.fillRect(0, 420, w, 10); g.restore();
      line('#fffaf0', 10, [320, 18], [X(.475), h]); line('#fffaf0', 10, [320, 18], [X(-.475), h]);
      // the salmon on the crown
      g.save(); g.translate(312, 172); g.rotate(-.1); g.strokeStyle = INK; g.lineWidth = 8; g.fillStyle = '#ffc2a3'; g.beginPath(); g.moveTo(-78, 0); g.quadraticCurveTo(-30, -46, 44, -10); g.lineTo(88, -36); g.quadraticCurveTo(76, 0, 90, 32); g.lineTo(44, 10); g.quadraticCurveTo(-30, 42, -78, 0); g.closePath(); g.stroke(); g.fill();
      for (const x of [-22, 0, 22]) line('#ff7f52', 7, [x, -20], [x + 8, 0], [x, 19]); g.fillStyle = INK; g.beginPath(); g.arc(-50, -5, 6, 0, 7); g.fill(); g.restore();
      text(g, '鮭魚', 320, 336, 142, '#e4512b', '#ffffff'); text(g, '超商御飯糰', 320, 468, 46, '#fff', '#1c6b43');
      // tear strip
      g.fillStyle = '#ffd34d'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(300, 26, 40, 66, 8); g.fill(); g.stroke(); line(INK, 6, [320, 40], [320, 76]); line(INK, 6, [309, 64], [320, 77], [331, 64]);
      g.setLineDash([12, 12]); line('#ffffffcc', 4, [320, 104], [320, 132]); g.setLineDash([]);
      g.save(); g.globalAlpha = .34; line('#ffffff', 22, [214, 250], [92, 476]); line('#ffffff', 9, [246, 252], [130, 474]); g.restore();
    }));
    const face = () => { const g = new THREE.ShapeGeometry(shape(1, .16), 12), A = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < A.count; i++) U.setXY(i, (A.getX(i) + .53) / 1.06, (A.getY(i) + .37) / .84); return g; };
    b.add(new THREE.ExtrudeGeometry(shape(1, .16), { depth: .27, bevelThickness: .045, bevelSize: .035, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -.135), { c: '#1b4a30', o: .026 });
    for (const s of [1, -1]) b.add(face(), { map: cover, at: [0, 0, .182 * s], r: [0, s < 0 ? PI : 0, 0], o: 0 });
    // the wrapper folds out at both feet
    for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, .10); f.lineTo(.17, -.04); f.lineTo(.15, -.10); f.lineTo(0, -.10); f.closePath(); b.add(new THREE.ExtrudeGeometry(f, { depth: .16, bevelThickness: .01, bevelSize: .01, bevelSegments: 1 }).translate(0, 0, -.08).rotateY(s < 0 ? PI : 0), { c: '#d9f2f4', at: [.45 * s, -.30, 0], o: .018 }); }
  }
  function drumstick(b, p, r, k = 1) {
    const g = new THREE.SphereGeometry(.2 * k, 26, 20), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / k, y = P.getY(i) / k, z = P.getZ(i) / k, t = Math.min(1, Math.max(0, (y + .2) / .4)), n = (1.12 - .62 * t ** 1.6) * (1 + .075 * Math.sin(x * 47 + z * 19) * Math.cos(y * 41 + z * 37)); P.setXYZ(i, x * n * k, y * 1.45 * k, z * n * k); } g.computeVertexNormals();
    group(b, p, r)(g, { k: 'rubber', c: (i, m) => { const Q = m.attributes.position, v = Math.sin(Q.getX(i) / k * 41 + Q.getZ(i) / k * 23) * Math.cos(Q.getY(i) / k * 35 + Q.getZ(i) / k * 29); return v > .45 ? '#ffb040' : v < -.45 ? '#bd5a0a' : '#e2821a'; }, o: .02 })(new THREE.CylinderGeometry(.036 * k, .04 * k, .20 * k, 12), { k: 'paper', c: '#fff6e2', at: [0, .36 * k, 0], o: .012 })(new THREE.SphereGeometry(.052 * k, 12, 8), { k: 'paper', c: '#fff6e2', at: [-.032 * k, .47 * k, 0], o: .012 })(new THREE.SphereGeometry(.052 * k, 12, 8), { k: 'paper', c: '#fff6e2', at: [.032 * k, .47 * k, 0], o: .012 });
  }
  function chicken(b) {
    const wrap = print('chickenbucket', 1024, 256, (g) => letter(g, say('chicken'), 512, 132, 124, 60, '#8a1f1a'), 'bucket1', .5) || once('bucket', () => paint(1024, 256, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff6e0' : '#e0392f'; g.fillRect(i * 64, 0, 65, h); } for (const x of [0, 341, 682, 1024]) { g.fillStyle = '#ffc928'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(x, 132, 92, 0, 7); g.fill(); g.stroke(); text(g, '炸雞', x, 136, 78, '#8a1f1a'); } g.fillStyle = '#ffc928'; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20); }));
    b.add(lathe([[0, -.46], [.30, -.46], [.43, .10], [.455, .11], [.455, .145], [.41, .145], [.40, .08]], 38), { k: 'paper', c: '#ffbe14', o: .026 }).add(lathe([[.314, -.44], [.436, .085]], 38), { k: 'paper', map: wrap, o: 0 }).add(new THREE.CircleGeometry(.40, 30), { k: 'paper', c: '#a85a1c', at: [0, .09, 0], r: [-PI / 2, 0, 0], o: 0 });
    drumstick(b, [-.17, .26, .08], [.15, 0, .5], 1.02); drumstick(b, [.18, .27, .06], [.1, .6, -.45], 1.02); drumstick(b, [.0, .33, -.14], [-.2, 0, .06], 1.05); drumstick(b, [.01, .20, .22], [.6, 0, -.12], .9);
  }
  function legBento(b) {
    b.add(slab(1.00, .72, .24, .06, .025).rotateX(PI / 2), { k: 'rubber', c: '#e39a3c', at: [0, -.17, 0], o: .026 }).add(slab(1.015, .735, .035, .06, .01).rotateX(PI / 2), { k: 'rubber', c: '#ffc268', at: [0, -.055, 0], o: .012 }).add(slab(.96, .68, .04, .06, .01).rotateX(PI / 2), { k: 'paper', c: '#f3dcae', at: [0, -.05, 0], o: 0 });
    b.add(slab(.90, .60, .11, .08, .03).rotateX(PI / 2), { k: 'paper', c: '#fffdf6', at: [0, -.02, 0], o: .012 }); for (let i = 0; i < 40; i++) b.add(new THREE.CapsuleGeometry(.012, .026, 3, 6), { k: 'paper', c: '#ffffff', at: [-.41 + (i * 37 % 29) / 29 * .82, .042, -.26 + (i * 23 % 17) / 17 * .52], r: [PI / 2, 0, i], o: 0 });
    drumstick(b, [-.09, .185, -.08], [.15, 0, -1.42], 1.32);
    b.add(new THREE.SphereGeometry(.13, 20, 14).scale(1.1, .9, .55), { c: '#c4712c', at: [.32, .10, .20], r: [-.75, 0, 0], o: .015 }).add(new THREE.CircleGeometry(.112, 22).scale(1.1, .9, 1), { k: 'paper', c: '#fffaf0', at: [.32, .152, .253], r: [-.75, 0, 0], o: 0 }).add(new THREE.SphereGeometry(.066, 16, 10).scale(1, 1, .45), { c: '#ffa010', at: [.32, .152, .253], r: [-.75, 0, 0], o: 0 });
    b.add(new THREE.SphereGeometry(.13, 20, 12).scale(1, .5, 1.15), { c: '#fffaf0', at: [.06, .07, .23], r: [.35, 0, 0], o: .014 }).add(new THREE.SphereGeometry(.066, 16, 10).scale(1, .6, 1.1), { c: '#ffa010', at: [.06, .118, .245], o: 0 });
    for (const [x, y, z, k] of [[-.40, .14, .10, 1], [-.30, .17, .05, 1.05], [-.38, .20, .02, .9], [-.26, .11, .14, .85], [-.44, .09, .18, .8]]) b.add(new THREE.IcosahedronGeometry(.082 * k, 2), { k: 'rubber', c: (i) => (Math.floor(i / 3) % 3 ? '#2f9e1e' : '#56c832'), at: [x, y, z], o: .013 }); for (let i = 0; i < 4; i++) b.add(new THREE.SphereGeometry(.075, 12, 8).scale(.55, .5, 1.5), { k: 'rubber', c: i % 2 ? '#8fdc4a' : '#c4f08a', at: [-.34 + i * .062, .075, .24], r: [.35, .5 - i * .28, 0], o: .012 });
    steam(b, [[-.16, .28], [.06, .36]], .50);
  }

  return {
    food: { riceball, chicken, bento: legBento, bun, cocoa },
    angel: {
      toss(b) { bingo(within(b, [-.20, .13, -.06], [0, 0, 0], 1.14), [0, 0, 0], [0, .12, .22], '#8ee0e6', [2, 4, 6]); bingo(within(b, [.08, .07, .06], [0, 0, 0], 1.16), [0, 0, 0], [0, -.05, -.12]); marker(within(b, [.42, -.13, .16], [0, 0, 0], 1.12), [0, 0, 0], [0, 0, -.50]); heartStamp(within(b, [-.34, -.29, .20], [0, 0, 0], 1.18), [0, 0, 0], [0, .15, .05]); },
      tossed: [(b) => bingo(b), (b) => heartStamp(b, [0, 0, 0], [0, 0, 0]), (b) => marker(b, [0, 0, 0], [0, 0, 0]), (b) => bingo(b, [0, 0, 0], [0, 0, 0], '#8ee0e6', [2, 4, 6]), (b) => marker(b, [0, 0, 0], [0, 0, 0], '#ff6fae')],
      bomb: jack, roll: circusBall, slip: bubbles, decoy: waitSign, pour: true, puddle: { inner: '#fdf4ffd8', mid: '#e3c8ffc8', outer: '#a58cf0d8', shore: '#fff2fcf2', deep: '#7a5fd090' },
    },
    nightmare: {
      toss(b) { note(b, [-.17, .17, -.04], [0, .15, .17], '#8fdc1e', '無奈', 1.22); note(b, [.13, .03, .10], [0, -.1, -.14], '#9a4df2', '失望', 1.28); crumple(b, [-.27, -.25, .20], [0, 0, 0], 1.0); crumple(b, [.08, -.31, .30], [1, 0, 0], .92); },
      tossed: [(b) => note(b), (b) => crumple(b), (b) => note(b, [0, 0, 0], [0, 0, 0], '#8fdc1e', '無奈'), (b) => crumple(b, [0, 0, 0], [1, 1, 0], 1.15)],
      bomb: ledger, roll: baggage, slip: soup, decoy: gift, view: { bomb: -.4, roll: -.45, decoy: -.5 }, glide: true, pour: true, puddle: { inner: '#efffa8e0', mid: '#b4dc48d8', outer: '#6f9c2ce0', shore: '#e6d6fff2', deep: '#55307e90' },
    },
  };
}
