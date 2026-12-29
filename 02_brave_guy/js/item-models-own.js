// Items that belong to one character (Little Angel, Nightmare) and the healing food of every set.
// Same workbench, inks and finishes as the other sets.
import * as THREE from '../vendor/three/three.module.min.js';

const PI = Math.PI, INK = '#1d1426';

export function ownModels({ lathe, tube, plane, slab, paint, text, standee }) {
  const at = (p, r) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
  const group = (b, p = [0, 0, 0], r = [0, 0, 0]) => { const P = at(p, r), put = (g, { at: a = [0, 0, 0], r: q = [0, 0, 0], ...o } = {}) => { b.add(g.applyMatrix4(at(a, q)).applyMatrix4(P), o); return put; }; return put; };
  const maps = new Map(), once = (key, make) => { if (!maps.has(key)) maps.set(key, make()); return maps.get(key); };
  const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .8, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .8, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9); g.closePath(); };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, k = i % 2 ? r * .46 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); };
  const steam = (b, list, y = .3, c = '#ffffff') => { for (const [x, h] of list) b.add(tube([[x, y, .04], [x + .06, y + h * .35, .04], [x - .04, y + h * .7, .04], [x + .03, y + h, .04]], .022, 18), { k: 'paper', c, o: .01 }).add(new THREE.SphereGeometry(.024, 10, 8), { k: 'paper', c, at: [x + .03, y + h, .04], o: .01 }); };

  // ---- Little Angel: a bingo card of guilt trips, a jack-in-the-box, a circus ball, bubble mix, the "please wait" sign
  function bingo(b, p, r, tone = '#ff7fb4', hits = [0, 4, 8], k = 1) {
    const m = once('bingo' + tone, () => paint(320, 400, (g, w, h) => {
      g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.fillStyle = tone; g.fillRect(0, 0, w, 92); text(g, '情勒賓果', w / 2, 50, 62, '#fff', INK);
      ['為你好', '失望', '你變了', '忍一下', '♥', '隨便你', '沒關係', '別人都', '懂你'].forEach((s, i) => { const x = 16 + i % 3 * 98, y = 104 + Math.floor(i / 3) * 96; g.fillStyle = i === 4 ? tone : '#fff'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(x, y, 92, 90, 10); g.fill(); g.stroke(); text(g, s, x + 46, y + 47, s.length > 2 ? 28 : 36, i === 4 ? '#fff' : INK); });
      g.strokeStyle = '#8a4bd6'; g.lineWidth = 9; g.lineCap = 'round'; for (const i of hits) { g.beginPath(); g.ellipse(62 + i % 3 * 98, 149 + Math.floor(i / 3) * 96, 41, 37, .2, .2, 6.2); g.stroke(); }
    }));
    const put = group(b, p, r); put(slab(.46 * k, .58 * k, .03, .04, .01), { k: 'paper', c: tone, o: .02 }); for (const s of [1, -1]) put(plane(.44 * k, .555 * k).rotateY(s < 0 ? PI : 0).translate(0, 0, .0165 * s), { k: 'paper', map: m, o: 0 });
  }
  function marker(b, p, r, tone = '#8a4bd6') {
    group(b, p, r)(new THREE.CylinderGeometry(.062, .062, .42, 18), { c: '#fdfbff', o: .016 })(new THREE.CylinderGeometry(.066, .066, .2, 18), { c: tone, at: [0, .27, 0], o: .016 })(slab(.03, .17, .03, .01), { c: tone, at: [0, .25, .078], o: .008 })(new THREE.CylinderGeometry(.064, .064, .05, 18), { c: tone, at: [0, -.2, 0], o: 0 })(new THREE.CylinderGeometry(.063, .063, .05, 18), { c: '#ffd84f', at: [0, .02, 0], o: 0 });
  }
  function heartStamp(b, p, r) {
    const s = new THREE.Shape(); s.moveTo(0, -.2); s.bezierCurveTo(-.34, .03, -.18, .26, 0, .09); s.bezierCurveTo(.18, .26, .34, .03, 0, -.2);
    group(b, p, r)(new THREE.ExtrudeGeometry(s, { depth: .08, bevelThickness: .025, bevelSize: .025, bevelSegments: 3, curveSegments: 12 }).translate(0, 0, -.04), { c: '#ff5f9e', o: .02 })(new THREE.SphereGeometry(.03, 10, 8).scale(1.3, .8, .4), { c: '#ffffff', at: [-.09, .07, .075], r: [0, 0, .6], o: 0 });
  }
  function jack(b) {
    const side = (i) => once('jack' + i, () => paint(256, 256, (g) => { g.fillStyle = i % 2 ? '#8ee0e6' : '#ff8fc0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff50'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) { g.save(); g.translate(x * 64, y * 64); g.rotate(PI / 4); g.fillRect(-22, -22, 44, 44); g.restore(); } g.fillStyle = '#ffd84f'; g.strokeStyle = INK; g.lineWidth = 9; star(g, 128, 132, 78); g.stroke(); g.fill(); text(g, '?', 128, 140, 84, '#7a3fb8'); }));
    b.add(slab(.66, .56, .64, .05, .025), { c: '#ff6fae', at: [0, -.26, 0], o: .026 });
    for (let i = 0; i < 4; i++) b.add(plane(.56, .46), { map: side(i), at: [Math.sin(i * PI / 2) * .326, -.26, Math.cos(i * PI / 2) * .326], r: [0, i * PI / 2, 0], o: 0 });
    b.add(slab(.70, .07, .68, .03, .015), { c: '#ffd84f', at: [0, .02, 0], o: .02 }).add(slab(.66, .60, .06, .04, .02), { c: '#ff8fc0', at: [0, .26, -.40], r: [-.35, 0, 0], o: .022 });
    b.add(tube(Array.from({ length: 41 }, (_, i) => [Math.cos(i * .9) * .13, .05 + i * .006, Math.sin(i * .9) * .13]), .022, 160), { k: 'metal', c: '#e6ecf4', o: .008 });
    const face = once('jackface', () => paint(512, 256, (g, w, h) => { g.fillStyle = '#fff2ea'; g.fillRect(0, 0, w, h); g.save(); g.translate(128, 132); g.lineCap = 'round'; g.strokeStyle = INK; for (const s of [-1, 1]) { g.fillStyle = '#d0215a'; g.beginPath(); g.ellipse(34 * s, -8, 13, 19, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(34 * s - 4, -15, 5, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(54 * s, -44); g.lineTo(20 * s, -34); g.stroke(); g.fillStyle = '#ff8fb8'; g.beginPath(); g.ellipse(56 * s, 18, 13, 8, 0, 0, 7); g.fill(); } g.fillStyle = '#8b1f45'; g.lineWidth = 6; g.beginPath(); g.moveTo(-34, 22); g.quadraticCurveTo(0, 32, 34, 18); g.quadraticCurveTo(20, 58, -4, 54); g.quadraticCurveTo(-28, 48, -34, 22); g.fill(); g.stroke(); g.fillStyle = '#ff7fa0'; g.beginPath(); g.ellipse(2, 46, 13, 8, 0, 0, 7); g.fill(); g.restore(); }));
    b.add(new THREE.SphereGeometry(.21, 28, 20), { k: 'paper', map: face, at: [0, .46, 0], o: .022 });
    for (const s of [-1, 1]) b.add(tube([[.03 * s, .58, -.02], [.16 * s, .80, 0], [.34 * s, .78, .03], [.42 * s, .60, .06]], .075, 20), { k: 'rubber', c: s > 0 ? '#e23a57' : '#ff5f86', o: .02 }).add(new THREE.SphereGeometry(.062, 16, 12), { k: 'metal', c: '#ffd84f', at: [.43 * s, .55, .065], o: .016 });
    b.add(new THREE.SphereGeometry(.17, 20, 12, 0, 2 * PI, 0, PI / 2).scale(1.2, .8, 1.15), { k: 'rubber', c: '#e23a57', at: [0, .54, -.01], o: .016 }).add(new THREE.TorusGeometry(.20, .03, 8, 30), { k: 'paper', c: '#ffffff', at: [0, .545, 0], r: [PI / 2, 0, 0], o: .01 });
  }
  function circusBall(b) {
    const m = once('circus', () => paint(1024, 512, (g, w, h) => { const c = ['#ff7fb8', '#fff8ef', '#7fdcf0', '#fff8ef', '#ffd84f', '#fff8ef', '#b58cff', '#fff8ef']; for (let i = 0; i < 8; i++) { g.fillStyle = c[i]; g.fillRect(i * 128, 0, 129, h); g.fillStyle = INK; g.fillRect(i * 128 - 4, 0, 8, h); } for (let i = 0; i < 4; i++) { g.save(); g.translate(192 + i * 256, 256); g.scale(1, 1.0); g.fillStyle = c[i * 2]; g.strokeStyle = INK; g.lineWidth = 9; i % 2 ? heart(g, 0, 0, 42) : star(g, 0, 0, 50); g.stroke(); g.fill(); g.restore(); } g.fillStyle = '#ff7fb8'; g.fillRect(0, 0, w, 62); g.fillRect(0, h - 62, w, 62); g.fillStyle = INK; g.fillRect(0, 60, w, 8); g.fillRect(0, h - 68, w, 8); }));
    b.add(new THREE.SphereGeometry(.5, 40, 28), { map: m, o: .028 });
  }
  function bubbles(b) {
    const label = once('bubble', () => paint(512, 160, (g, w, h) => { g.fillStyle = '#fff6fb'; g.fillRect(0, 0, w, h); for (const x of [0, 256, 512]) { g.fillStyle = '#ff8fc0'; heart(g, x, 74, 60); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.fill(); text(g, '泡泡', x, 78, 40, '#fff', INK); } }));
    b.add(lathe([[0, -.44], [.24, -.44], [.27, -.41], [.27, .02], [.24, .10], [.15, .17], [.15, .24]], 34), { c: '#8fdcf2', o: .024 }).add(new THREE.CylinderGeometry(.274, .274, .28, 34, 1, true), { k: 'paper', map: label, at: [0, -.20, 0], o: 0 }).add(new THREE.CylinderGeometry(.172, .172, .05, 24), { c: '#ff6fae', at: [0, .24, 0], o: .014 });
    b.add(new THREE.CylinderGeometry(.022, .022, .5, 10), { c: '#ffd84f', at: [.13, .42, 0], r: [0, 0, -.35], o: .012 }).add(new THREE.TorusGeometry(.12, .026, 10, 28), { c: '#ffd84f', at: [.26, .76, 0], o: .012 }).add(new THREE.CircleGeometry(.11, 24), { c: '#e9d6ff', at: [.26, .76, 0], o: 0 });
    for (const [x, y, z, r, c] of [[-.30, .42, .08, .13, '#d9f6ff'], [-.10, .62, -.04, .09, '#ffdff0'], [-.42, .16, .12, .075, '#efe2ff'], [.42, .34, .10, .10, '#d9f6ff'], [-.32, .74, 0, .06, '#fff4c9']]) b.add(new THREE.SphereGeometry(r, 18, 14), { c, at: [x, y, z], o: .012 }).add(new THREE.SphereGeometry(r * .24, 10, 8), { c: '#ffffff', at: [x - r * .4, y + r * .45, z + r * .78], o: 0 });
  }
  function waitSign(b) {
    const T = standee('angel'); for (let i = 0; i < 5; i++) b.add(plane(1.5, 1.5), { k: 'paper', c: i % 2 ? '#d96a9d' : '#ffb1d2', map: T, alpha: true, at: [0, .16, -.018 * (i + 1)], o: 0 }); b.add(plane(1.5, 1.5), { k: 'paper', map: T, alpha: true, at: [0, .16, 0], o: 0 });
    const word = once('wait', () => paint(384, 128, (g) => { g.clearRect(0, 0, 384, 128); text(g, '請稍候', 192, 68, 104, INK); })); b.add(plane(.50, .167), { k: 'paper', map: word, alpha: true, at: [0, .134, .012], o: 0 });
    b.add(slab(.86, .12, .36, .05, .02), { c: '#ff7fb4', at: [0, -.60, -.02], o: .022 }).add(slab(.74, .04, .28, .02, .01), { c: '#fff2f8', at: [0, -.53, -.02], o: 0 });
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.05, 14, 10), { k: 'metal', c: '#ffd84f', at: [.36 * s, -.56, .15], o: .012 });
  }
  function strawberryCake(b) {
    const wedge = (r, a = .86) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(Math.cos(PI / 2 - a / 2) * r, Math.sin(PI / 2 - a / 2) * r); s.absarc(0, 0, r, PI / 2 - a / 2, PI / 2 + a / 2, false); s.lineTo(0, 0); return s; };
    const layer = (y, h, c, r = .92, k = 'paper') => b.add(new THREE.ExtrudeGeometry(wedge(r), { depth: h, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 14 }).rotateX(PI / 2).translate(0, h, -.46), { k, c, at: [0, y, 0], r: [0, .5, 0], o: .02 });
    layer(-.34, .15, '#f6cf83'); layer(-.17, .07, '#fff6ef', .93, 'plastic'); layer(-.08, .15, '#f6cf83'); layer(.09, .11, '#fff6ef', .95, 'plastic');
    for (const [x, z] of [[-.05, -.16], [-.12, .02], [.05, .10]]) b.add(new THREE.SphereGeometry(.045, 12, 8).scale(1.2, .7, 1), { c: '#ff6f93', at: [x + .32, -.12, z + .1], o: .008 });
    b.add(lathe([[0, .20], [.09, .17], [.135, .07], [.11, -.03], [0, -.07]].reverse(), 22), { c: (i) => (i % 11 === 0 ? '#ffe08a' : '#ff4f78'), at: [0, .34, .06], o: .02 }); for (let i = 0; i < 5; i++) { const a = i * PI * .4; b.add(new THREE.ConeGeometry(.034, .12, 6), { k: 'paper', c: '#5fbf57', at: [Math.sin(a) * .055, .525, .06 + Math.cos(a) * .055], r: [Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15], o: .008 }); }
    for (const [x, z] of [[-.17, .22], [.18, .22], [0, -.24]]) b.add(lathe([[0, .10], [.03, .06], [.07, .02], [.075, -.02], [0, -.04]].reverse(), 14), { c: '#ffffff', at: [x, .25, z], o: .012 });
    b.add(new THREE.CylinderGeometry(.56, .50, .045, 40), { c: '#ffb1d2', at: [0, -.385, 0], o: .02 });
  }

  // ---- Nightmare: disappointed notes, a ledger of old scores, emotional baggage, poisoned chicken soup, "for your own good"
  function note(b, p, r, tone = '#b98bff', word = '失望', k = 1) {
    const m = once('sad' + tone, () => paint(256, 256, (g, w, h) => { g.fillStyle = tone; g.fillRect(0, 0, w, h); g.fillStyle = '#00000018'; g.fillRect(0, 0, w, 36); text(g, '我很', 84, 82, 58, INK); text(g, word, 128, 152, 88, '#fff', INK); g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(196 + 18 * s - 8, 70); g.lineTo(196 + 18 * s + 8, 70); g.stroke(); } g.beginPath(); g.arc(196, 104, 14, 1.15 * PI, 1.85 * PI); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(40, 216); g.lineTo(216, 210); g.stroke(); }));
    const put = group(b, p, r), side = '#' + new THREE.Color(tone).multiplyScalar(.8).getHexString(); put(slab(.40 * k, .40 * k, .07, .015, .008), { k: 'paper', c: side, o: .02 }); for (const s of [1, -1]) put(plane(.39 * k, .39 * k).rotateY(s < 0 ? PI : 0).translate(0, 0, .038 * s), { k: 'paper', map: m, o: 0 });
  }
  function crumple(b, p, r, k = 1) {
    const g = new THREE.IcosahedronGeometry(.2 * k, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / k, y = P.getY(i) / k, z = P.getZ(i) / k, n = 1 + .16 * Math.sin(x * 31 + 1) * Math.cos(y * 27) + .12 * Math.sin(z * 37); P.setXYZ(i, x * n * k, y * n * k, z * n * k); } g.computeVertexNormals();
    group(b, p, r)(g, { k: 'paper', c: (i) => (Math.floor(i / 3) % 4 ? '#e9dcff' : '#b49ad8'), o: .02 });
  }
  function ledger(b) {
    const cover = once('ledger', () => paint(384, 480, (g, w, h) => { g.fillStyle = '#5a2f96'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9be23a'; g.lineWidth = 9; g.strokeRect(22, 22, w - 44, h - 44); g.fillStyle = '#efe6ff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(72, 54, 240, 118, 14); g.fill(); g.stroke(); text(g, '舊帳', 192, 116, 92, '#4a2380'); g.lineCap = 'round'; for (const s of [-1, 1]) { g.fillStyle = '#d6ff6a'; g.beginPath(); g.moveTo(192 + 18 * s, 262); g.lineTo(192 + 118 * s, 214); g.quadraticCurveTo(192 + 112 * s, 296, 192 + 56 * s, 292); g.closePath(); g.lineWidth = 10; g.stroke(); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(192 + 66 * s, 264, 13, 0, 7); g.fill(); } g.fillStyle = '#25123f'; g.lineWidth = 9; g.beginPath(); g.moveTo(92, 330); g.quadraticCurveTo(192, 372, 292, 330); g.quadraticCurveTo(270, 432, 192, 432); g.quadraticCurveTo(114, 432, 92, 330); g.fill(); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const x = 118 + i * 26; g.beginPath(); g.moveTo(x, 344 + Math.sin((i + .5) / 6 * PI) * 12); g.lineTo(x + 24, 344 + Math.sin((i + .5) / 6 * PI) * 12); g.lineTo(x + 12, 372 + Math.sin((i + .5) / 6 * PI) * 12); g.fill(); } }));
    b.add(slab(.78, .96, .05, .05, .018), { k: 'rubber', c: '#5a2f96', at: [0, 0, .19], o: .024 }).add(slab(.78, .96, .05, .05, .018), { k: 'rubber', c: '#452079', at: [0, 0, -.19], o: .024 }).add(slab(.73, .90, .34, .02), { k: 'paper', c: '#f6ecd2', at: [.012, 0, 0], o: 0 }).add(lathe([[.215, -.48], [.215, .48]], 24).scale(.42, 1, 1), { k: 'rubber', c: '#3b1a69', at: [-.36, 0, 0], o: .02 });
    for (let i = -5; i <= 5; i++) b.add(new THREE.BoxGeometry(.004, .88, .008), { k: 'paper', c: '#bda980', at: [.379, 0, i * .028], o: 0 }).add(new THREE.BoxGeometry(.7, .004, .008), { k: 'paper', c: '#bda980', at: [.012, .452, i * .028], o: 0 });
    b.add(plane(.72, .90), { k: 'paper', map: cover, at: [0, 0, .2165], o: 0 });
    for (const [x, y, c, z] of [[.18, .50, '#9be23a', .06], [-.02, .52, '#ff9cc4', -.02], [.30, .49, '#ffd84f', -.09]]) b.add(slab(.09, .16, .012, .01, .003), { k: 'paper', c, at: [x, y, z], r: [0, 0, .06], o: .01 });
    b.add(slab(.12, .16, .46, .03, .015), { k: 'metal', c: '#c8d2dc', at: [.40, 0, 0], o: .016 }).add(new THREE.CylinderGeometry(.03, .03, .02, 14), { c: INK, at: [.40, 0, .235], r: [PI / 2, 0, 0], o: 0 });
    b.add(tube([[.33, .47, -.16], [.42, .60, -.2], [.52, .58, -.2], [.55, .50, -.16]], .021), { k: 'paper', c: '#d8c39a', o: .011 });
  }
  function baggage(b) {
    const face = once('baggage', () => paint(384, 320, (g, w, h) => { g.fillStyle = '#6a3bb0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d4cc8'; for (let i = 0; i < 6; i++) g.fillRect(24 + i * 60, 0, 28, h); g.save(); g.translate(192, 150); g.rotate(-.06); g.fillStyle = '#d6ff6a'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.roundRect(-132, -64, 264, 118, 16); g.fill(); g.stroke(); text(g, '情緒包袱', 0, -4, 58, '#3b1a69'); g.restore(); g.save(); g.translate(70, 262); g.rotate(.2); g.fillStyle = '#ff9cc4'; g.lineWidth = 6; heart(g, 0, 0, 30); g.stroke(); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(2, -14); g.lineTo(-8, 2); g.lineTo(8, 8); g.lineTo(-2, 26); g.stroke(); g.restore(); g.save(); g.translate(308, 262); g.rotate(-.15); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-46, -24, 92, 48, 8); g.fill(); g.stroke(); text(g, '超重', 0, 2, 36, '#8a4bd6'); g.restore(); }));
    b.add(slab(.96, .78, .24, .12, .05), { c: '#6a3bb0', at: [0, .04, .13], o: .026 }).add(slab(.96, .78, .24, .12, .05), { c: '#532a92', at: [0, .04, -.13], o: .026 }).add(slab(.94, .76, .05, .12, .01), { k: 'metal', c: '#dfe6f0', at: [0, .04, 0], o: 0 });
    for (const s of [1, -1]) b.add(plane(.80, .64), { map: face, at: [0, .04, .2525 * s], r: [0, s < 0 ? PI : 0, 0], o: 0 });
    b.add(tube([[-.2, .42, -.10], [-.2, .72, -.12], [.2, .72, -.12], [.2, .42, -.10]], .028, 28), { k: 'metal', c: '#dfe6f0', o: .013 }).add(new THREE.CapsuleGeometry(.05, .3, 6, 12), { k: 'rubber', c: '#26304a', at: [0, .72, -.12], r: [0, 0, PI / 2], o: .014 });
    b.add(tube([[.18, .44, .02], [.28, .54, .06], [.40, .46, .10], [.52, .34, .06]], .05, 16), { k: 'rubber', c: '#9be23a', o: .014 }).add(slab(.16, .11, .05, .03, .015), { k: 'paper', c: '#ff9cc4', at: [-.32, .45, .03], r: [0, 0, .35], o: .014 });
    for (const x of [-.34, .34]) for (const z of [-.16, .16]) b.add(new THREE.CylinderGeometry(.075, .075, .07, 16), { c: '#26304a', at: [x, -.425, z], r: [0, 0, PI / 2], o: .014 }).add(new THREE.CylinderGeometry(.03, .03, .078, 12), { k: 'metal', c: '#dfe6f0', at: [x, -.425, z], r: [0, 0, PI / 2], o: 0 });
  }
  function soup(b) {
    const label = once('soup', () => paint(640, 160, (g, w, h) => { g.fillStyle = '#f7f0ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a4bd6'; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20); for (const x of [0, 320, 640]) { text(g, '心靈雞湯', x, 82, 66, '#9be23a', INK); } }));
    const top = once('souptop', () => paint(256, 256, (g) => { const q = g.createRadialGradient(110, 100, 10, 128, 128, 140); q.addColorStop(0, '#f4ffb0'); q.addColorStop(.6, '#b6e04a'); q.addColorStop(1, '#6b9a2a'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff6b8aa'; for (const [x, y, r] of [[70, 90, 14], [180, 150, 18], [100, 190, 10], [190, 70, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }));
    b.add(lathe([[0, -.36], [.24, -.36], [.27, -.33], [.38, -.12], [.44, .14], [.47, .16], [.47, .20], [.42, .20], [.41, .14]], 38), { c: '#fbf7ff', hull: lathe([[0, -.388], [.29, -.388], [.41, -.12], [.47, .13], [.5, .15], [.5, .23], [.41, .23]], 38) }).add(lathe([[.385, -.115], [.442, .125]], 38), { k: 'paper', map: label, o: 0 }).add(new THREE.CircleGeometry(.415, 34), { map: top, at: [0, .165, 0], r: [-PI / 2, 0, 0], o: 0 });
    group(b, [.10, .30, .02], [.2, .3, -.75])(lathe([[0, -.17], [.09, -.15], [.15, -.05], [.145, .06], [.08, .16], [.045, .2]], 22), { k: 'rubber', c: '#d98a45', o: .02 })(new THREE.CylinderGeometry(.034, .034, .2, 12), { k: 'paper', c: '#fff6e2', at: [0, .28, 0], o: .012 })(new THREE.SphereGeometry(.05, 12, 8), { k: 'paper', c: '#fff6e2', at: [-.03, .39, 0], o: .012 })(new THREE.SphereGeometry(.05, 12, 8), { k: 'paper', c: '#fff6e2', at: [.03, .39, 0], o: .012 });
    b.add(new THREE.SphereGeometry(.10, 18, 14), { c: '#c9f05a', at: [-.20, .22, .10], o: .014 }).add(new THREE.SphereGeometry(.06, 14, 10), { c: '#c9f05a', at: [-.05, .20, .24], o: .012 }); for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.022, 10, 8), { c: INK, at: [-.20 + .036 * s, .25, .188], o: 0 });
    steam(b, [[-.26, .34], [-.10, .42]], .30, '#d2b8ff'); for (const [a, l] of [[.5, .16], [-.7, .22]]) b.add(new THREE.CapsuleGeometry(.036, l, 6, 10), { c: '#b6e04a', at: [Math.sin(a) * .472, .18 - l / 2, Math.cos(a) * .472], o: .012 });
  }
  function gift(b) {
    const wrap = (i) => once('wrap' + i, () => paint(256, 256, (g) => { g.fillStyle = i ? '#7a45c4' : '#8d55da'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff22'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { heart(g, 32 + x * 56 + (y % 2) * 24, 26 + y * 54, 13); g.fill(); } }));
    b.add(slab(.86, .68, .82, .05, .02), { c: '#7a45c4', at: [0, -.20, 0], o: .026 }); for (let i = 0; i < 4; i++) b.add(plane(.80, .60), { map: wrap(i % 2), at: [Math.sin(i * PI / 2) * (i % 2 ? .4325 : .4125), -.20, Math.cos(i * PI / 2) * .4125], r: [0, i * PI / 2, 0], o: 0 });
    b.add(slab(.94, .18, .90, .05, .02), { c: '#9a63e8', at: [0, .27, -.03], r: [-.16, 0, 0], o: .024 }).add(new THREE.BoxGeometry(.78, .10, .02), { k: 'paper', c: '#1a0b30', at: [0, .13, .412], o: 0 });
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.05, 14, 10).scale(1.25, .72, .4), { c: '#d6ff6a', at: [.13 * s, .125, .425], r: [0, 0, .25 * s], o: .006 }).add(new THREE.SphereGeometry(.018, 8, 6), { c: INK, at: [.12 * s, .125, .447], o: 0 });
    const R = '#9be23a'; b.add(slab(.15, .52, .02, .01, .005), { c: R, at: [0, -.27, .42], o: .01 }).add(slab(.16, .19, .92, .02, .01), { c: R, at: [0, .275, -.03], r: [-.16, 0, 0], o: .012 });
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(.14, .05, 10, 24).scale(1.25, .85, .8), { c: R, at: [.17 * s, .47, -.02], r: [0, .3 * s, .45 * s], o: .016 }).add(slab(.10, .26, .03, .02, .01), { c: '#7fc42a', at: [.12 * s, .36, .24], r: [-1.1, 0, .5 * s], o: .012 });
    b.add(new THREE.SphereGeometry(.075, 16, 12), { c: '#c6f56a', at: [0, .44, -.02], o: .016 });
    const tag = once('gifttag', () => paint(256, 160, (g, w, h) => { g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a4bd6'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); text(g, '都是', 128, 50, 48, INK); text(g, '為你好', 128, 108, 62, '#6a2fb0'); }));
    b.add(slab(.42, .27, .02, .03, .005), { k: 'paper', c: '#fffaf2', at: [.18, -.24, .448], r: [0, 0, -.14], o: .016 }).add(plane(.40, .25), { k: 'paper', map: tag, at: [.18, -.24, .4595], r: [0, 0, -.14], o: 0 });
  }
  function milk(b) {
    const art = once('milk', () => paint(512, 256, (g, w, h) => { g.fillStyle = '#4b2a86'; g.fillRect(0, 0, w, h); for (const x of [0, 256, 512]) { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(x, 124, 62, .7 * PI, 2.05 * PI); g.arc(x + 24, 106, 48, 2.0 * PI, .8 * PI, true); g.closePath(); g.stroke(); g.fillStyle = '#ffe88a'; g.fill(); star(g, x + 60, 74, 20); g.fill(); star(g, x + 78, 150, 13); g.fill(); star(g, x - 88, 60, 12); g.fill(); } }));
    b.add(lathe([[0, -.38], [.29, -.38], [.32, -.35], [.32, .24], [.30, .26], [.275, .24], [.27, .1]], 36), { c: '#4b2a86', hull: lathe([[0, -.406], [.32, -.406], [.348, -.36], [.348, .25], [.30, .288]], 36) }).add(new THREE.CylinderGeometry(.323, .323, .5, 36, 1, true), { map: art, at: [0, -.06, 0], o: 0 }).add(new THREE.CircleGeometry(.282, 30), { c: '#fffdf4', at: [0, .20, 0], r: [-PI / 2, 0, 0], o: 0 });
    b.add(tube([[.31, .14, 0], [.50, .12, 0], [.54, -.06, 0], [.46, -.22, 0], [.31, -.22, 0]], .042, 26), { c: '#6a3bb0', o: .016 }); steam(b, [[-.10, .34], [.08, .42]], .26);
    b.add(new THREE.CylinderGeometry(.19, .19, .055, 26), { k: 'paper', c: '#e0a75a', at: [-.34, -.30, .26], r: [1.15, 0, .3], o: .016 }); for (const [x, y] of [[-.40, -.25], [-.29, -.27], [-.36, -.36]]) b.add(new THREE.SphereGeometry(.026, 8, 6), { k: 'paper', c: '#5a3420', at: [x, y, .30], o: 0 });
  }

  // ---- food for the shared places
  function bun(b) {
    b.add(new THREE.SphereGeometry(.44, 36, 24).scale(1, .62, 1), { k: 'rubber', c: (i, g) => (g.attributes.position.getY(i) > -.02 ? '#f2b84a' : '#d98a35'), at: [0, .02, 0], o: .026 });
    for (let i = -2; i <= 2; i++) for (const q of [0, 1]) { const o = i * .15, pts = []; for (let k = -6; k <= 6; k++) { const u = k / 6 * Math.sqrt(Math.max(0, .155 - o * o)), x = q ? u : o, z = q ? o : u, y = .62 * Math.sqrt(Math.max(0, .1936 - x * x - z * z)) + .022; pts.push([x, y, z]); } b.add(tube(pts, .014, 24), { k: 'paper', c: '#b8702a', o: 0 }); }
    const bag = once('bun', () => paint(768, 128, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#3fae7a'; g.fillRect(0, 0, w, 16); g.fillRect(0, h - 16, w, 16); for (const x of [0, 256, 512, 768]) text(g, '福利社', x, 66, 66, '#2f8f60'); }));
    b.add(lathe([[.32, -.34], [.45, -.10], [.465, -.02]], 34), { k: 'paper', c: '#f7fbff', o: .02 }).add(lathe([[.348, -.30], [.461, -.08]], 34), { k: 'paper', map: bag, o: 0 }).add(new THREE.CylinderGeometry(.32, .30, .03, 30), { k: 'paper', c: '#e6eef6', at: [0, -.35, 0], o: .02 });
  }
  function sweetPotato(b) {
    const body = (s, c, p, r, o) => b.add(lathe([[0, -.52], [.06, -.48], [.15, -.36], [.22, -.12], [.23, .08], [.18, .30], [.08, .46], [0, .50]].map(([x, y]) => [x * s, y * s]), 26), { k: 'rubber', c, at: p, r, o });
    body(1.05, (i) => (i % 9 ? '#a64a72' : '#8a3a5e'), [0, .02, -.03], [0, 0, 1.15], .024); body(.8, (i) => (i % 7 ? '#ffcf4d' : '#ffe58a'), [.0, .10, .09], [0, 0, 1.15], .012);
    b.add(lathe([[0, -.02], [.24, 0], [.30, .10], [.27, .24], [.31, .34]], 26), { k: 'metal', c: (i) => (i % 5 ? '#dfe6ee' : '#aeb9cf'), at: [-.24, -.24, -.02], r: [0, 0, -1.9], o: .02 }); steam(b, [[-.05, .30], [.14, .38]], .28);
  }
  function bento(b) {
    b.add(slab(1.0, .72, .24, .08, .025).rotateX(PI / 2), { c: '#2a2f45', at: [0, -.14, 0], o: .026 }).add(slab(.93, .65, .04, .06, .01).rotateX(PI / 2), { c: '#d5493f', at: [0, -.02, 0], o: 0 });
    b.add(slab(.46, .56, .12, .06, .03).rotateX(PI / 2), { k: 'paper', c: '#fffdf6', at: [-.21, .02, 0], o: .014 }); for (let i = 0; i < 26; i++) b.add(new THREE.CapsuleGeometry(.012, .026, 3, 6), { k: 'paper', c: '#ffffff', at: [-.39 + (i * 37 % 19) / 19 * .37, .088, -.24 + (i * 23 % 17) / 17 * .48], r: [PI / 2, 0, i], o: 0 });
    b.add(new THREE.SphereGeometry(.05, 14, 10), { c: '#ff6f93', at: [-.21, .10, 0], o: .01 }).add(slab(.36, .30, .09, .10, .035).rotateX(PI / 2), { k: 'rubber', c: '#c9803a', at: [.23, .05, -.13], r: [0, .3, 0], o: .018 }); for (const z of [-.05, .05]) b.add(new THREE.BoxGeometry(.24, .01, .02), { k: 'paper', c: '#8a4f1f', at: [.23, .102, -.13 + z], r: [0, .3, 0], o: 0 });
    b.add(new THREE.CylinderGeometry(.115, .115, .05, 24), { c: '#fffdf6', at: [.13, .04, .18], o: .014 }).add(new THREE.SphereGeometry(.062, 16, 10).scale(1, .6, 1), { c: '#ffb52e', at: [.13, .07, .18], o: .006 }); for (const [x, z] of [[.31, .16], [.36, .24], [.27, .25]]) b.add(new THREE.SphereGeometry(.062, 10, 8), { k: 'rubber', c: '#5fbf57', at: [x, .06, z], o: .01 });
    for (const x of [-.06, .02]) b.add(new THREE.CylinderGeometry(.014, .02, .96, 8), { k: 'paper', c: '#e0b06a', at: [x, .17, .10], r: [0, .3, PI / 2 + .1], o: .01 }); steam(b, [[-.28, .30], [-.12, .36]], .14);
  }

  return {
    food: { campus: bun, night: sweetPotato, office: bento },
    angel: {
      toss(b) { bingo(b, [-.20, .06, -.06], [0, .12, .30], '#8ee0e6', [2, 4, 6]); bingo(b, [.10, .08, .06], [0, -.05, -.12]); marker(b, [.36, -.12, .16], [0, 0, -.55]); heartStamp(b, [-.30, -.26, .18], [0, .2, .2]); },
      tossed: [(b) => bingo(b), (b) => heartStamp(b, [0, 0, 0], [0, 0, 0]), (b) => marker(b, [0, 0, 0], [0, 0, 0]), (b) => bingo(b, [0, 0, 0], [0, 0, 0], '#8ee0e6', [2, 4, 6]), (b) => marker(b, [0, 0, 0], [0, 0, 0], '#ff6fae')],
      bomb: jack, roll: circusBall, slip: bubbles, decoy: waitSign, heal: strawberryCake, view: { heal: -.2 }, puddle: { inner: '#fdf4ffd8', mid: '#e3c8ffc8', outer: '#a58cf0d8', shore: '#fff2fcf2', deep: '#7a5fd090' },
    },
    nightmare: {
      toss(b) { note(b, [-.18, .14, -.04], [0, .15, .22], '#a5e34a', '無奈', 1.1); note(b, [.16, .06, .10], [0, -.1, -.14], '#b98bff', '失望', 1.2); crumple(b, [-.30, -.24, .14], [0, 0, 0]); crumple(b, [.28, -.30, .12], [1, 0, 0], .8); },
      tossed: [(b) => note(b), (b) => crumple(b), (b) => note(b, [0, 0, 0], [0, 0, 0], '#a5e34a', '無奈'), (b) => crumple(b, [0, 0, 0], [1, 1, 0], 1.15)],
      bomb: ledger, roll: baggage, slip: soup, decoy: gift, heal: milk, view: { bomb: -.4, roll: -.45, decoy: -.5 }, glide: true, puddle: { inner: '#efffa8e0', mid: '#b4dc48d8', outer: '#6f9c2ce0', shore: '#e6d6fff2', deep: '#55307e90' },
    },
  };
}
