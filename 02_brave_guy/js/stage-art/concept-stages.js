// Concept-art stage previews (?scene=claude) for 1-1 … 4-1, built from the approved GPT
// concept sheets in assets/source/pic/scene/. Every stage shares the octagonal room layout
// of the concepts (exit top centre, clear central floor, props on the rim) and the 4-step
// pipeline rules: locked palette, contact shadows, cool fill with warm focal light.
// Visual layer plus its own collision grid; the default stages are untouched.
const CELL = 4.6, HALF = CELL / 2;
const INK = 0x3f3150;

export const CONCEPT_ROWS = Object.freeze([
  '###########',
  '#####E#####',
  '###.....###',
  '##.......##',
  '##.......##',
  '##...B...##',
  '##.......##',
  '##...S...##',
  '##.......##',
  '###.....###',
  '###########',
]);

// 13×13 light mazes (all cells reachable, left-right symmetric). Interior blocks are drawn as
// themed islands so the arena reads as a designed space, not a void.
export const CONCEPT_LAYOUTS = Object.freeze({
  ring: Object.freeze(['#############','######E######','####.....####','###.......###','##..##.##..##','##..#...#..##','##....B....##','##..#...#..##','##..##.##..##','##.........##','###...S...###','####.....####','#############']),
  pillars: Object.freeze(['#############','######E######','####.....####','###.#...#.###','##...#.#...##','##.#.....#.##','##.#..B..#.##','##.#.....#.##','##...#.#...##','###.#...#.###','####..S..####','####.....####','#############']),
  hedges: Object.freeze(['#############','######E######','####.....####','###..###..###','##.........##','##.##...##.##','##.#..B..#.##','##.##...##.##','##.........##','###..###..###','####..S..####','####.....####','#############']),
});
// Keep the painted court collision-free; only the two sidelines get bleacher islands.
export const ATELIER_COURT_ROWS = Object.freeze([
  '#############',
  '######E######',
  '####.....####',
  '###.#...#.###',
  '##.........##',
  '##.........##',
  '##....B....##',
  '##.........##',
  '##.........##',
  '###.#...#.###',
  '###...S...###',
  '####.....####',
  '#############',
]);
export const conceptRows = (id, atelier = false) => atelier && id === '1-2'
  ? ATELIER_COURT_ROWS
  : CONCEPT_LAYOUTS[CONCEPT_STAGES[id]?.layout] || CONCEPT_ROWS;

// ---------------------------------------------------------------- textures
function tex(T, size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const glow = (g, s, inner, outer) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, s, s); };
const hex = n => '#' + n.toString(16).padStart(6, '0');
const shade = (n, k) => { const r = Math.min(255, Math.round(((n >> 16) & 255) * k)), g = Math.min(255, Math.round(((n >> 8) & 255) * k)), b = Math.min(255, Math.round((n & 255) * k)); return `rgb(${r},${g},${b})`; };
const FLOORS = {
  planks: (g, s, a, b) => { const h = s / 8; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? hex(a) : hex(b); g.fillRect(0, i * h, s, h); g.fillStyle = 'rgba(80,50,30,.35)'; g.fillRect(0, i * h, s, 2); g.fillRect(((i * .37) % 1) * s, i * h, 2, h); } },
  tiles: (g, s, a, b) => { const n = 4, w = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? hex(a) : shade(a, .95); g.fillRect(i * w, j * w, w, w); } g.strokeStyle = hex(b); g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w, s); g.moveTo(0, i * w); g.lineTo(s, i * w); g.stroke(); } },
  stone: (g, s, a, b) => { g.fillStyle = hex(a); g.fillRect(0, 0, s, s); const h = s / 4; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = ((c + (r % 2) * .5) / 3) * s; g.fillStyle = shade(a, .9 + ((r * 7 + c * 3) % 5) * .04); g.fillRect(x + 3, r * h + 3, s / 3 - 6, h - 6); } g.fillStyle = hex(b); g.globalAlpha = .4; for (let r = 0; r <= 4; r++) g.fillRect(0, r * h - 2, s, 3); g.globalAlpha = 1; },
  marble: (g, s, a, b) => { g.fillStyle = hex(a); g.fillRect(0, 0, s, s); g.strokeStyle = hex(b); g.globalAlpha = .25; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, i * s / 6 + 10); g.bezierCurveTo(s * .3, i * s / 6 - 20, s * .6, i * s / 6 + 30, s, i * s / 6); g.stroke(); } g.globalAlpha = .5; g.lineWidth = 3; g.strokeRect(0, 0, s, s); g.globalAlpha = 1; },
  carpet: (g, s, a, b) => { g.fillStyle = hex(a); g.fillRect(0, 0, s, s); g.strokeStyle = hex(b); g.globalAlpha = .35; g.lineWidth = 10; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(0, i * s / 4 + s / 4); g.lineTo(s / 2, i * s / 4); g.lineTo(s, i * s / 4 + s / 4); g.stroke(); } g.globalAlpha = 1; },
  grass: (g, s, a, b) => { g.fillStyle = hex(a); g.fillRect(0, 0, s, s); for (let i = 0; i < 500; i++) { const x = (i * 97) % s, y = (i * 61) % s; g.fillStyle = i % 3 ? shade(a, 1.12) : hex(b); g.fillRect(x, y, 3, 6); } },
  court: (g, s, a, b) => { g.fillStyle = hex(a); g.fillRect(0, 0, s, s); g.fillStyle = shade(a, 1.05); for (let i = 0; i < 300; i++) g.fillRect((i * 53) % s, (i * 89) % s, 2, 2); },
};

// ---------------------------------------------------------------- kit
function makeKit(T, root, quality, physical) {
  const owned = [];
  const keep = x => (owned.push(x), x);
  const mats = new Map();
  const toon = (color, extra) => { const k = color + JSON.stringify(extra || {}); if (!mats.has(k)) mats.set(k, keep(physical ? new T.MeshStandardMaterial({ color, roughness: .79, ...(extra || {}) }) : new T.MeshToonMaterial({ color, ...(extra || {}) }))); return mats.get(k); };
  const ink = keep(new T.MeshBasicMaterial({ color: INK, side: T.BackSide }));
  const shadows = !!quality.shadows, outlines = !physical && quality.shadows !== false;
  const put = (geo, color, x, y, z, { ry = 0, rx = 0, rz = 0, parent = root, line = .04, emissive, ei = 1.2, sx = 1, sy = 1, sz = 1 } = {}) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.set(sx, sy, sz); parent.add(g);
    const m = new T.Mesh(keep(geo), emissive ? toon(color, { emissive, emissiveIntensity: ei }) : toon(color)); m.castShadow = shadows; m.receiveShadow = true; g.add(m);
    if (outlines && line) { const o = new T.Mesh(geo, ink); o.scale.setScalar(1 + line); g.add(o); }
    return g;
  };
  const roundBox = (w, h, d, r = .15) => {
    r = Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01);
    const sh = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    sh.moveTo(-x, -y - r); sh.lineTo(x, -y - r); sh.quadraticCurveTo(x + r, -y - r, x + r, -y); sh.lineTo(x + r, y); sh.quadraticCurveTo(x + r, y + r, x, y + r);
    sh.lineTo(-x, y + r); sh.quadraticCurveTo(-x - r, y + r, -x - r, y); sh.lineTo(-x - r, -y); sh.quadraticCurveTo(-x - r, -y - r, -x, -y - r);
    const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * .6, bevelSegments: 2, curveSegments: 5 });
    geo.center(); return geo;
  };
  const box = (w, h, d, color, x, y, z, o = {}) => put(roundBox(w, h, d, o.r ?? .12), color, x, y, z, o);
  const ball = (r, color, x, y, z, o = {}) => put(new T.SphereGeometry(r, 16, 12), color, x, y, z, { line: .06, ...o });
  const cyl = (rt, rb, h, color, x, y, z, o = {}) => put(new T.CylinderGeometry(rt, rb, h, o.seg || 14), color, x, y, z, { line: .05, ...o });
  const cone = (r, h, color, x, y, z, o = {}) => put(new T.ConeGeometry(r, h, o.seg || 12), color, x, y, z, { line: .05, ...o });
  const flat = (geo, material, x, y, z, a = 0, parent = root) => { const m = new T.Mesh(keep(geo), material); m.rotation.set(-Math.PI / 2, 0, a); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };
  const group = (x, z, ry = 0, s = 1) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); root.add(g); return g; };
  return { keep, toon, put, box, ball, cyl, cone, flat, group, roundBox, owned };
}

// ---------------------------------------------------------------- props
// Each prop is drawn around its local origin facing +Z (towards the camera).
const PROPS = {
  planter(k, g, p) { k.box(1.4, .8, 1.4, p.trim, 0, .4, 0, { parent: g }); for (let i = 0; i < 5; i++) k.ball(.42, i % 2 ? p.leaf : p.leaf2, Math.cos(i * 1.3) * .35, 1.05 + (i % 2) * .2, Math.sin(i * 1.3) * .35, { parent: g }); if (p.flower) for (let i = 0; i < 4; i++) k.ball(.12, p.flower, Math.cos(i * 1.6) * .45, 1.35, Math.sin(i * 1.6) * .45, { parent: g }); },
  bush(k, g, p) { for (let i = 0; i < 4; i++) k.ball(.55, i % 2 ? p.leaf : p.leaf2, (i - 1.5) * .45, .45, (i % 2) * .2, { parent: g }); },
  plant(k, g, p) { k.cyl(.35, .28, .6, p.trim, 0, .3, 0, { parent: g }); for (let i = 0; i < 6; i++) k.cone(.18, 1.1, p.leaf, Math.cos(i) * .15, 1.1, Math.sin(i) * .15, { parent: g, rz: Math.cos(i * 2) * .5, rx: Math.sin(i * 2) * .5 }); },
  tree(k, g, p) { k.cyl(.35, .55, 2.6, p.wood, 0, 1.3, 0, { parent: g }); for (let i = 0; i < 5; i++) k.ball(1.1, i % 2 ? p.leaf : p.leaf2, Math.cos(i * 1.25) * .8, 3 + (i % 2) * .5, Math.sin(i * 1.25) * .8, { parent: g }); },
  rock(k, g, p) { k.ball(.8, p.stone, 0, .45, 0, { parent: g, sy: .7 }); k.ball(.5, p.stone, .7, .3, .3, { parent: g, sy: .7 }); if (p.moss) k.ball(.55, p.moss, -.1, .75, 0, { parent: g, sy: .35 }); },
  lamp(k, g, p) { k.cyl(.08, .1, 2.6, p.metal, 0, 1.3, 0, { parent: g }); k.box(.5, .55, .5, p.glow, 0, 2.75, 0, { parent: g, emissive: p.glow, ei: 1.6 }); k.cone(.42, .3, p.metal, 0, 3.15, 0, { parent: g, seg: 4 }); },
  lantern(k, g, p) { k.cyl(.06, .06, 2.2, p.wood, 0, 1.1, 0, { parent: g }); k.cyl(.32, .32, .7, p.glow, 0, 2.2, 0, { parent: g, emissive: p.glow, ei: 1.5 }); k.cyl(.36, .36, .08, p.wood, 0, 2.58, 0, { parent: g }); },
  bench(k, g, p) { k.box(2.6, .14, .8, p.wood, 0, .7, 0, { parent: g }); k.box(2.6, .5, .12, p.wood, 0, 1.05, -.35, { parent: g }); for (const s of [-1, 1]) k.box(.12, .7, .7, p.metal, s * 1.1, .35, 0, { parent: g }); },
  locker(k, g, p) { for (let i = 0; i < 3; i++) { k.box(.8, 2.4, .7, p.accent, (i - 1) * .85, 1.2, 0, { parent: g, r: .06 }); for (let j = 0; j < 3; j++) k.box(.5, .04, .04, p.trim, (i - 1) * .85, 1.9 - j * .12, .36, { parent: g, line: 0 }); } },
  clock(k, g, p) { k.cyl(.6, .6, .18, p.glow, 0, 2.6, 0, { parent: g, rx: Math.PI / 2, emissive: p.glow, ei: .4 }); k.box(.06, .4, .04, 0x3b2a2a, 0, 2.72, .1, { parent: g, line: 0 }); k.box(.3, .06, .04, 0x3b2a2a, .12, 2.6, .1, { parent: g, line: 0 }); },
  banner(k, g, p) { k.cyl(.05, .05, 1.8, p.metal, 0, 3.1, 0, { parent: g, rz: Math.PI / 2 }); k.box(1.2, 1.9, .08, p.accent, 0, 2.1, 0, { parent: g, r: .04 }); k.cyl(.2, .2, .04, p.trim, 0, 2.3, .06, { parent: g, rx: Math.PI / 2, seg: 5 }); },
  flagpole(k, g, p) { k.cyl(.08, .12, 5, p.metal, 0, 2.5, 0, { parent: g }); k.box(1.4, .9, .06, p.accent, .75, 4.4, 0, { parent: g, r: .03 }); k.ball(.15, p.metal, 0, 5.05, 0, { parent: g }); },
  podium(k, g, p) { k.box(9, .45, 4, p.stone, 0, .22, 0, { parent: g }); k.box(8, .45, 3.3, p.stone, 0, .65, -.25, { parent: g }); k.box(7, .45, 2.6, p.stone, 0, 1.1, -.5, { parent: g }); k.box(1.6, 1.3, 1, p.wood, 0, 1.95, -.4, { parent: g }); k.box(1.8, .14, 1.2, p.trim, 0, 2.65, -.4, { parent: g, r: .05 }); k.cyl(.12, .12, .5, p.metal, .3, 2.9, -.6, { parent: g }); },
  desk(k, g, p) { k.box(2.4, .16, 1.2, p.wood, 0, 1.2, 0, { parent: g }); for (const [x, z] of [[-1, -.45], [1, -.45], [-1, .45], [1, .45]]) k.box(.14, 1.2, .14, p.wood, x, .6, z, { parent: g }); k.box(.9, .6, .08, 0x2f3340, -.3, 1.62, -.3, { parent: g }); k.box(.4, .3, .3, p.accent, .7, 1.45, 0, { parent: g }); },
  cubicle(k, g, p) { k.box(2.8, 1.6, .14, p.accent, 0, .8, -.9, { parent: g }); k.box(.14, 1.6, 1.8, p.accent, -1.33, .8, 0, { parent: g }); PROPS.desk(k, g, p); k.ball(.32, p.trim, .3, .9, .9, { parent: g, sy: 1.2 }); },
  cabinet(k, g, p) { for (let i = 0; i < 2; i++) { k.box(1, 2.2, .9, p.wood, (i - .5) * 1.05, 1.1, 0, { parent: g }); for (let j = 0; j < 3; j++) k.box(.5, .08, .06, p.metal, (i - .5) * 1.05, .5 + j * .65, .47, { parent: g, line: 0 }); } },
  table(k, g, p) { k.box(2, .14, 2, p.wood, 0, .9, 0, { parent: g }); k.cyl(.12, .2, .9, p.wood, 0, .45, 0, { parent: g }); if (p.glow) k.cyl(.12, .14, .3, p.glow, .4, 1.12, .3, { parent: g, emissive: p.glow, ei: 1.4 }); },
  sofa(k, g, p) { k.box(2.4, .6, 1.1, p.accent, 0, .45, 0, { parent: g, r: .25 }); k.box(2.4, .9, .35, p.accent, 0, .95, -.4, { parent: g, r: .2 }); for (const s of [-1, 1]) k.box(.35, .75, 1.1, p.accent, s * 1.1, .7, 0, { parent: g, r: .15 }); },
  coffee(k, g, p) { k.box(2.4, 1.1, 1, p.wood, 0, .55, 0, { parent: g }); k.box(.7, .8, .6, p.metal, -.5, 1.5, 0, { parent: g }); for (let i = 0; i < 3; i++) k.cyl(.12, .1, .2, p.accent, .3 + i * .3, 1.2, .1, { parent: g }); },
  pan(k, g, p) { k.cyl(.5, .42, .12, p.accent, 0, 1.2 + (p.float || 0), 0, { parent: g, rx: .5 }); k.box(.9, .08, .1, p.wood, .8, 1.25 + (p.float || 0), -.2, { parent: g, line: 0, rz: .2 }); },
  signpost(k, g, p) { k.box(.2, 3, .2, p.wood, 0, 1.5, 0, { parent: g }); for (let i = 0; i < 3; i++) k.box(1.4, .35, .1, p.wood2 || p.wood, (i % 2 ? -.5 : .5), 2.6 - i * .55, 0, { parent: g, ry: (i - 1) * .7, r: .05 }); },
  mushroom(k, g, p) { for (let i = 0; i < 3; i++) { const x = (i - 1) * .45, h = .5 + (i % 2) * .3; k.cyl(.09, .12, h, 0xf3e6c8, x, h / 2, (i % 2) * .3, { parent: g }); k.ball(.32 - (i % 2) * .08, p.glow, x, h, (i % 2) * .3, { parent: g, sy: .55, emissive: p.glow, ei: 1.1 }); } },
  log(k, g, p) { k.cyl(.45, .45, 3, p.wood, 0, .45, 0, { parent: g, rz: Math.PI / 2 }); k.ball(.4, p.moss || p.leaf, .4, .8, 0, { parent: g, sy: .35 }); },
  house(k, g, p) { k.box(3.2, 2.2, 2.4, p.wood, 0, 1.1, 0, { parent: g }); k.box(3.8, .3, 3, p.roof, 0, 2.5, 0, { parent: g, rx: 0 }); k.cone(2.6, 1.3, p.roof, 0, 3.2, 0, { parent: g, seg: 4, ry: Math.PI / 4, sy: 1, sx: 1.1 }); for (const s of [-1, 1]) k.box(.6, .6, .06, p.glow, s * .8, 1.3, 1.22, { parent: g, emissive: p.glow, ei: 1.5, line: 0 }); },
  well(k, g, p) { k.cyl(.9, 1, .9, p.stone, 0, .45, 0, { parent: g }); k.cyl(.75, .75, .1, 0x2f3a52, 0, .92, 0, { parent: g, line: 0 }); for (const s of [-1, 1]) k.box(.14, 1.8, .14, p.wood, s * .85, 1.6, 0, { parent: g }); k.cone(1.3, .6, p.roof, 0, 2.7, 0, { parent: g, seg: 4, ry: Math.PI / 4 }); },
  brazier(k, g, p) { k.cyl(.5, .3, .7, p.metal, 0, .6, 0, { parent: g }); for (let i = 0; i < 3; i++) k.cone(.3 - i * .06, .9, p.fire, Math.cos(i * 2) * .15, 1.3 + i * .1, Math.sin(i * 2) * .15, { parent: g, emissive: p.fire, ei: 1.6 }); },
  barrier(k, g, p) { for (const s of [-1, 1]) k.box(.6, 1.2, .6, p.metal, s * 1.8, .6, 0, { parent: g }); k.box(3.2, .18, .18, p.accent, 0, 1.05, 0, { parent: g, r: .06 }); },
  globe(k, g, p) { k.cyl(.2, .35, .9, p.metal, 0, .45, 0, { parent: g }); k.ball(.5, p.accent, 0, 1.4, 0, { parent: g }); },
  crystal(k, g, p) { for (let i = 0; i < 3; i++) k.cone(.3, 1.4 - i * .3, p.glow, (i - 1) * .35, .7, (i % 2) * .2, { parent: g, seg: 5, rz: (i - 1) * .25, emissive: p.glow, ei: 1 }); },
  hoop(k, g, p) { k.box(.25, 3.4, .25, p.metal, 0, 1.7, 0, { parent: g }); k.box(1.6, 1.1, .1, 0xf4f4f0, 0, 3.4, .3, { parent: g }); k.put(k.ring(.38, .05), p.accent, 0, 2.95, .65, { parent: g, rx: Math.PI / 2, line: 0 }); },
  bleacher(k, g, p) { for (let i = 0; i < 3; i++) k.box(5.6, .25, .9, p.wood, 0, .4 + i * .45, i * -.8, { parent: g }); },
  fence(k, g, p) { k.box(4.4, 2.2, .06, p.metal, 0, 1.1, 0, { parent: g, line: 0 }); for (const s of [-1, 0, 1]) k.box(.14, 2.4, .14, p.metal, s * 2.1, 1.2, 0, { parent: g }); },
  pond(k, g, p) { k.put(new k.T.CylinderGeometry(1.9, 2, .3, 22), p.stone, 0, .15, 0, { parent: g }); k.put(new k.T.CylinderGeometry(1.6, 1.6, .05, 22), 0x7cc6c0, 0, .32, 0, { parent: g, line: 0 }); for (let i = 0; i < 3; i++) k.ball(.6, p.stone, -1.2 + i * .3, .8 + i * .3, -1.2, { parent: g, sy: .8 }); k.box(.5, 1.4, .1, 0xbfe9f2, -.6, 1.2, -.9, { parent: g, line: 0, emissive: 0x9fd8e8, ei: .4 }); },
  board(k, g, p) { k.box(2.6, 1.6, .12, 0xf6f4ec, 0, 2.2, 0, { parent: g }); k.box(2.8, .12, .2, p.wood, 0, 1.35, .05, { parent: g }); for (let i = 0; i < 4; i++) k.box(.25, .2 + i * .25, .04, p.accent, -.8 + i * .5, 1.7 + (.1 + i * .12), .08, { parent: g, line: 0 }); },
  chairRow(k, g, p) { for (let i = 0; i < 4; i++) { k.box(.8, .12, .8, p.accent, (i - 1.5) * 1.1, .7, 0, { parent: g }); k.box(.8, .9, .12, p.accent, (i - 1.5) * 1.1, 1.15, -.35, { parent: g }); } },
  headset(k, g, p) { PROPS.desk(k, g, p); k.box(1.6, .9, .08, p.glow, -.3, 1.7, -.35, { parent: g, emissive: p.glow, ei: .6, line: 0 }); },
  perch(k, g, p) { k.cyl(.15, .3, 2.2, p.metal, 0, 1.1, 0, { parent: g }); k.box(1.6, .14, .14, p.metal, 0, 2.2, 0, { parent: g }); k.ball(.4, p.metal, 0, 2.7, 0, { parent: g, sy: 1.1 }); for (const s of [-1, 1]) k.cone(.25, 1.1, p.metal, s * .55, 2.8, 0, { parent: g, rz: s * -1.1 }); },
  stack(k, g, p) { for (let i = 0; i < 4; i++) k.cyl(.3, .3, .1, p.metal, (i % 2) * .5, .1 + i * .11, 0, { parent: g, seg: 12 }); },
  fragment(k, g, p) { k.box(3, .8, 2.4, p.stone, 0, -.2, 0, { parent: g }); k.box(1.6, 1, 1, p.accent, -.4, .7, 0, { parent: g }); k.ball(.4, p.leaf, .9, .6, .4, { parent: g }); },
  sky: () => {},
};

// ---------------------------------------------------------------- maze islands
const ISLANDS = {
  hedge(k, g, p, n) { for (let i = 0; i < 5; i++) k.ball(.8, i % 2 ? p.leaf : p.leaf2, (i % 3 - 1) * 1.1, 1.3 + (i % 2) * .25, (Math.floor(i / 3) - .5) * 1.4, { parent: g }); if (p.flower) for (let i = 0; i < 4; i++) k.ball(.16, p.flower, Math.cos(i * 1.6 + n) * 1.1, 1.95, Math.sin(i * 1.6 + n) * 1.1, { parent: g }); },
  planter(k, g, p, n) { k.box(3.4, .5, 3.4, p.trim, 0, 1.1, 0, { parent: g, r: .15 }); PROPS.tree(k, g, p); },
  rock(k, g, p, n) { PROPS.rock(k, g, p); PROPS.mushroom(k, k.group(g.position.x + 1, g.position.z + 1), p); if (n % 2) PROPS.signpost(k, k.group(g.position.x - .8, g.position.z - .6), p); },
  crate(k, g, p, n) { for (let i = 0; i < 3; i++) k.box(1.3, 1.3, 1.3, p.wood, (i - 1) * 1.1, 1.55 + (i === 1) * 1.3, (i % 2) * .3, { parent: g, r: .08 }); PROPS.lantern(k, k.group(g.position.x + 1.4, g.position.z + 1.2), p); },
  cubicle(k, g, p, n) { k.box(3.6, 1.3, .2, p.accent, 0, 1.55, 0, { parent: g }); k.box(.2, 1.3, 3.6, p.accent, 0, 1.55, 0, { parent: g }); for (const [x, z] of [[-1, -1], [1, 1]]) { k.box(1.4, .1, 1, p.wood, x, 1.3, z, { parent: g }); k.box(.7, .5, .06, 0x2f3340, x, 1.65, z - .3, { parent: g, line: 0 }); } k.ball(.4, p.leaf, 1.2, 1.5, -1.2, { parent: g }); },
  cabinet(k, g, p, n) { for (let i = 0; i < 3; i++) k.box(1.1, 1.8, 1, p.wood, (i - 1) * 1.15, 1.8, 0, { parent: g, r: .06 }); k.box(3.6, .14, 1.2, p.metal, 0, 2.75, 0, { parent: g }); },
  column(k, g, p, n) { k.cyl(.9, 1, 3.6, p.trim, 0, 2.7, 0, { parent: g, seg: 16 }); k.box(2.2, .35, 2.2, p.post, 0, 4.6, 0, { parent: g }); k.box(.6, .8, .6, p.glow, 0, 5.2, 0, { parent: g, emissive: p.glow, ei: 1.2 }); },
  crystal(k, g, p, n) { PROPS.fragment(k, g, p); PROPS.crystal(k, k.group(g.position.x, g.position.z, 0, 1.4), p); },
  bleacher(k, g, p, n) { for (let i = 0; i < 3; i++) k.box(3.6, .3, 1, p.wood, 0, 1.05 + i * .45, (i - 1) * -.9, { parent: g }); },
};

// ---------------------------------------------------------------- north feature
function northFeature(k, p, kind, x, z) {
  const g = k.group(x, z);
  const arch = (w, h, color, depth = .3) => {
    const s = new k.T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
    return k.put(new k.T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 1, curveSegments: 14 }), color, 0, 0, 0, { parent: g, line: .02 });
  };
  const lit = (w, h, y = h / 2) => k.box(w * .8, h * .85, .08, p.glow, 0, y, .32, { parent: g, emissive: p.glow, ei: .75, line: 0 });
  switch (kind) {
    case 'doors': {
      arch(3.8, 4.6, p.trim, .5); lit(2.6, 3.4, 1.8);
      for (const s of [-1, 1]) { k.box(1.25, 3.4, .14, p.wood, s * .66, 1.7, .55, { parent: g, r: .05 }); for (let j = 0; j < 3; j++) k.box(.8, .7, .05, p.glow, s * .66, 1 + j * .95, .64, { parent: g, emissive: p.glow, ei: .5, line: 0 }); k.ball(.09, p.metal, s * .18, 1.7, .68, { parent: g }); }
      k.box(4.4, .3, .9, p.trim, 0, .15, 1.1, { parent: g, r: .1 }); k.box(3.8, .25, .7, p.trim, 0, .4, 1, { parent: g, r: .1 });
      k.cyl(.45, .45, .12, p.glow, 0, 4.25, .55, { parent: g, rx: Math.PI / 2, seg: 5, emissive: p.glow, ei: .4 });
      break; }
    case 'gate': {
      for (const s of [-1, 1]) {
        k.box(1.3, 5.2, 1.3, p.stone, s * 2.9, 2.6, 0, { parent: g, r: .1 }); k.box(1.6, .35, 1.6, p.trim, s * 2.9, 5.3, 0, { parent: g, r: .08 }); k.ball(.55, p.trim, s * 2.9, 5.9, 0, { parent: g });
        k.box(.5, .7, .5, p.glow, s * 2.9, 3.6, .8, { parent: g, emissive: p.glow, ei: 1.4 }); k.cone(.4, .35, p.metal, s * 2.9, 4.1, .8, { parent: g, seg: 4 });
      }
      lit(4.4, 3.8, 2);
      for (let i = -5; i <= 5; i++) { const h = 3.6 + Math.cos(i / 5 * Math.PI / 2) * 1.1; k.cyl(.06, .06, h, p.metal, i * .44, h / 2, .25, { parent: g, line: 0 }); k.cone(.1, .3, p.metal, i * .44, h + .12, .25, { parent: g, line: 0 }); }
      for (const y of [1.1, 3.0]) k.box(4.8, .12, .12, p.metal, 0, y, .25, { parent: g, line: 0 });
      k.put(k.ring(1.1, .07), p.metal, 0, 4.2, .25, { parent: g, line: 0, sy: .6 }); k.cyl(.35, .35, .1, p.trim, 0, 4.3, .3, { parent: g, rx: Math.PI / 2, seg: 5 });
      break; }
    case 'torii': for (const s of [-1, 1]) k.cyl(.25, .3, 4, p.wood, s * 2, 2, 0, { parent: g }); k.box(5.6, .4, .5, p.roof, 0, 4.2, 0, { parent: g }); k.box(4.6, .25, .3, p.wood, 0, 3.5, 0, { parent: g }); lit(3.4, 3, 1.5); break;
    case 'elevator': k.box(3, 4, .4, p.metal, 0, 2, 0, { parent: g }); k.box(.06, 3.4, .1, p.glow, 0, 1.7, .25, { parent: g, emissive: p.glow, ei: 2, line: 0 }); break;
    case 'punchclock': arch(4, 5, p.stone, .8); k.cyl(1, 1, .3, p.accent, 0, 3.6, .6, { parent: g, rx: Math.PI / 2, emissive: p.accent, ei: .9 }); lit(2.6, 2.6, 1.3); break;
    case 'stage': k.box(6, .5, 2.4, p.wood, 0, .25, .8, { parent: g }); k.box(5, 2.8, .1, 0xfff7e6, 0, 2.6, 0, { parent: g, emissive: p.glow, ei: .5 }); break;
    case 'msgwall': k.box(6.4, 3.6, .3, p.trim, 0, 1.8, 0, { parent: g }); for (let i = 0; i < 18; i++) k.box(.6, .6, .04, i % 3 ? p.accent : p.accent2, -2.6 + (i % 6) * 1.04, 1 + Math.floor(i / 6) * .85, .2, { parent: g, line: 0, rz: ((i * 37) % 10 - 5) * .03 }); k.ball(.3, p.glow, 0, 3.9, 0, { parent: g, emissive: p.glow, ei: 2 }); break;
    case 'perchdesk': k.box(5, .5, 2.4, p.accent2 || p.stone, 0, .25, .5, { parent: g }); k.box(3.2, 1, 1.4, p.wood, 0, 1.2, .6, { parent: g }); PROPS.perch(k, k.group(x, z - .6), p); break;
    case 'vault': k.cyl(2, 2, .6, p.metal, 0, 2.2, 0, { parent: g, rx: Math.PI / 2, seg: 24 }); k.cyl(1.4, 1.4, .1, p.glow, 0, 2.2, .35, { parent: g, rx: Math.PI / 2, emissive: p.glow, ei: 1.3, line: 0 }); break;
    case 'archway': arch(4, 5, p.trim, .6); lit(2.8, 3.6, 1.8); k.box(3, .1, 2.4, p.accent, 0, .05, 1.4, { parent: g, line: 0 }); break;
    case 'trees': for (const s of [-1, 1]) PROPS.tree(k, k.group(x + s * 2.4, z), p); lit(1.6, 3, 1.5); break;
    case 'rift': k.box(3, 1, 1.6, p.wood, 0, .9, .4, { parent: g }); PROPS.crystal(k, k.group(x, z - .6, 0, 1.6), p); break;
    default: lit(2.4, 3.2, 1.6);
  }
}

// ---------------------------------------------------------------- stage table
// Palette slots: floor/floor2, wall/rail/post, trim, accent/accent2, leaf/leaf2, wood, metal,
// stone, glow (warm focal), sky/void, fill/ground (hemisphere), key (sun).
const BASE = { trim: 0xe8d6c0, wood: 0xb77a4c, metal: 0x8a8ea0, stone: 0xb6aaa0, leaf: 0x7fb46a, leaf2: 0x99c97b, glow: 0xffc067, fill: 0xd8d4ff, ground: 0x6a5a8a, key: 0xd2d6ff };
const S = (o) => ({ ...BASE, ...o });
export const CONCEPT_STAGES = Object.freeze({
  '1-1': S({ layout: 'hedges', island: 'hedge', name: 'corridor', floor: 'tiles', floor1: 0xdcae7c, floor2: 0xb88a5e, wall: 0xf1dcc0, rail: 0xc96a4e, post: 0xe5c7a2, accent: 0x9fbf9a, sky: 0xd8a47a, key: 0xffd8a8, fill: 0xf0dccc, ground: 0x8a6e58, north: 'doors', flower: 0xffffff, facade: { windows: true, lamps: true, roof: 0xc8644a, vines: true, windowGlow: 0xffd9a0 },
    decals: [{ kind: 'dapple', color: 0x6a3a2a, alpha: .22, n: 14 }, { kind: 'leaves', n: 26, colors: [0xf2a7bf, 0xffffff, 0x9fbf9a] }],
    props: [['planter', -4.6, -14.4], ['planter', 4.6, -14.4], ['clock', -10, -15.4], ['clock', 10, -15.4], ['locker', -12.4, -13.6, .5], ['pond', 11.6, -12.6], ['locker', -15.2, -2, Math.PI / 2], ['locker', -15.2, 6, Math.PI / 2], ['locker', 15.2, -1, -Math.PI / 2], ['locker', 15.2, 7, -Math.PI / 2], ['bush', -13, 16], ['bush', 13, 16], ['lamp', -15.4, 12], ['lamp', 15.4, 12]] }),
  '1-2': S({ layout: 'ring', island: 'bleacher', name: 'court', floor: 'court', floor1: 0x4f9a8a, floor2: 0x3f8476, wall: 0xc9b39a, rail: 0xb88a5c, post: 0xd8c2a4, accent: 0xe8873a, sky: 0x2d3b62, fill: 0xb8c8ff, ground: 0x34405e, key: 0xa8b8ff, north: 'gate', courtLines: true, facade: { vines: true },
    decals: [{ kind: 'paint', color: 0xf6f0dc, key: 0x3f8476 }, { kind: 'dapple', color: 0xffd28a, alpha: .2, n: 6 }],
    props: [['fence', -9.2, -15.4], ['fence', -4.6, -15.4], ['fence', 4.6, -15.4], ['fence', 9.2, -15.4], ['lamp', -12.6, -13.4], ['lamp', 12.6, -13.4], ['scoreboard', 10.4, -13.4], ['bench', -10, -13.4], ['hoop', -15.4, 1, Math.PI / 2], ['hoop', 15.4, 1, -Math.PI / 2], ['bleacher', 0, 16.4, Math.PI], ['ball', 12, 15], ['bench', 11, 15.8, Math.PI]] }),
  '1-3': S({ layout: 'pillars', island: 'planter', name: 'discipline', floor: 'stone', floor1: 0x9aa0a8, floor2: 0x6f7480, wall: 0xa48270, rail: 0x7a5640, post: 0xb8b0a6, accent: 0xb5333a, sky: 0x8a8f9a, fill: 0xe6e8f0, ground: 0x6a6e78, key: 0xdde2ee, north: 'doors', flower: 0xf4f0e6, facade: { windows: true, lamps: true, banners: true, roof: 0x8a5a48, windowGlow: 0xffd28a },
    decals: [{ kind: 'carpet', color: 0x9a2e34, edge: 0xd8b060 }],
    props: [['podium', 0, -12.4], ['flagpole', -4.4, -13.6], ['desk', 4.6, -12.2], ['planter', -12.6, -13.2], ['planter', 12.6, -13.2], ['planter', -15, -4], ['planter', -15, 3], ['planter', -15, 10], ['planter', 15, -4], ['planter', 15, 3], ['planter', 15, 10], ['banner', -15.8, -9, Math.PI / 2], ['banner', 15.8, -9, -Math.PI / 2]] }),
  '1-4': S({ layout: 'hedges', island: 'hedge', name: 'gate', floor: 'stone', floor1: 0x9e8aa6, floor2: 0x75657e, wall: 0xc8aab8, rail: 0x9a7a8a, post: 0xd4bcc6, accent: 0xc0392b, leaf: 0xc0563e, leaf2: 0xd97a4a, sky: 0x6e4f7e, fill: 0xf3d4e0, ground: 0x6a4e6e, key: 0xffc49a, glow: 0xffb062, north: 'gate', facade: { vines: true },
    decals: [{ kind: 'bars', color: 0x4a3458, alpha: .28 }, { kind: 'leaves', n: 40, colors: [0xc0563e, 0xd97a4a, 0xa83a32] }],
    props: [['booth', 11.4, -12.6], ['bench', -10.6, -13.4], ['bush', -13.4, -13.6], ['bush', 14.4, -9], ['planter', -14, 14], ['globe', 14, 14], ['bush', 15, 4], ['bush', -15, 6], ['lamp', -15.4, 3], ['lamp', 15.4, 3]] }),
  '2-1': S({ layout: 'ring', island: 'rock', facade: { vines: true }, decals: [{ kind: 'dapple', color: 0xffe08a, alpha: .14, n: 12 }, { kind: 'leaves', n: 30, colors: [0x6a9a5a, 0xa88458, 0xffd27a] }], name: 'forest', floor: 'grass', floor1: 0x4f7a4c, floor2: 0x3e6440, wall: 0x7a5a40, rail: 0x5c4230, post: 0x8a6a4a, accent: 0x9a7a52, wood2: 0xa88458, moss: 0x6a9a5a, leaf: 0x3f6e48, leaf2: 0x55885a, glow: 0xffd27a, sky: 0x1f3a3a, fill: 0x9fc0c0, ground: 0x223a30, key: 0xa8c8d8, north: 'trees',
    props: [['mushroom', -11, -13.4], ['signpost', 10.6, -13.2, -.3], ['signpost', -14.4, -4, .3], ['signpost', 14.4, -9, -.4], ['signpost', 14.6, 6, -.2], ['rock', -14, -12], ['rock', 14, 13], ['mushroom', -12.6, -11], ['mushroom', 13, -3], ['mushroom', -14, 14], ['log', -11, 15.4], ['tree', -15.6, 4], ['tree', 15.6, 1]] }),
  '2-2': S({ layout: 'pillars', island: 'crate', facade: { windows: true, lamps: true, roof: 0x5c5478, windowGlow: 0xffc070 }, decals: [{ kind: 'dapple', color: 0xffb45a, alpha: .2, n: 10 }, { kind: 'leaves', n: 24, colors: [0xf2a7d0, 0xffd0e8] }], name: 'village', floor: 'planks', floor1: 0x8f8aa8, floor2: 0x7d7896, wall: 0x9a96a8, rail: 0x6f6680, post: 0xb0aabc, accent: 0x8a5a9a, wood: 0x8a6a5a, roof: 0x6a6280, fire: 0xb048a8, glow: 0xffb45a, sky: 0x3a3a62, fill: 0xb8b8e8, ground: 0x3a3656, key: 0x9aa4e0, north: 'torii',
    props: [['lantern', -9.8, -13.6], ['lantern', 9.8, -13.6], ['brazier', -12.4, -12.8], ['house', -13.4, -11, Math.PI / 2, .8], ['house', 13.4, -11, -Math.PI / 2, .8], ['house', -13.4, 13, Math.PI / 2, .7], ['well', 13.6, 13.6], ['brazier', -3, -13.6], ['brazier', 3, -13.6], ['lantern', -15.2, 0], ['lantern', 15.2, 0], ['lantern', -15.2, 7], ['lantern', 15.2, 7]] }),
  '3-0': S({ layout: 'hedges', island: 'cubicle', facade: { windows: true, windowGlow: 0x3e4870 }, name: 'desk', floor: 'carpet', floor1: 0x6e7380, floor2: 0x5c606c, wall: 0xa8acb6, rail: 0x80848e, post: 0xb8bcc4, accent: 0x8a909e, trim: 0xd8c8a8, wood: 0xc8b28e, glow: 0xffb45a, sky: 0x1e2236, fill: 0x8a92b8, ground: 0x2a2e40, key: 0x7a86b8, north: 'elevator', dim: true,
    props: [['cabinet', -11.4, -13.4], ['plant', 11.6, -13.6], ['clock', 9, -15.4], ['cubicle', -13.6, -8, Math.PI / 2], ['cubicle', -13.6, 0, Math.PI / 2], ['cubicle', -13.6, 8, Math.PI / 2], ['cubicle', 13.6, -8, -Math.PI / 2], ['cubicle', 13.6, 0, -Math.PI / 2], ['cubicle', 13.6, 8, -Math.PI / 2], ['table', 0, 15.6, 0], ['clock', 13, -15.4]] }),
  '3-1': S({ layout: 'pillars', island: 'planter', facade: { windows: true, lamps: true, banners: true, windowGlow: 0xfff0f6 }, decals: [{ kind: 'carpet', color: 0xb8302c, edge: 0xd8c0a0 }], name: 'lobby', floor: 'marble', floor1: 0xf0ecf2, floor2: 0xb8b0c4, wall: 0xe6dfe6, rail: 0xb8b2c0, post: 0xd8d0dc, accent: 0xc8443c, trim: 0xd8d0dc, sky: 0xe8c8dc, fill: 0xf4f0ff, ground: 0xa098b0, key: 0xf0f2ff, glow: 0xff7a5a, north: 'punchclock', flower: 0xf6c6d8,
    props: [['planter', -11.6, -13.4], ['planter', 11.6, -13.4], ['sofa', -9, -12.6], ['elevatorSide', -15.6, -6], ['desk', 13.4, -6, -Math.PI / 2], ['sofa', -14.4, 8, Math.PI / 2], ['planter', -14, -13], ['planter', 14, 14], ['plant', 14.6, 4], ['lamp', -15, 13]] }),
  '3-2': S({ layout: 'ring', island: 'cubicle', facade: { windows: true, lamps: true, windowGlow: 0xdff0ff }, name: 'openoffice', floor: 'tiles', floor1: 0xc4c4c4, floor2: 0xb0b0b0, wall: 0xb8c8a8, rail: 0x9aac8a, post: 0xd8d4c8, accent: 0xa8bc98, trim: 0xece4d6, wood: 0xd8c4a0, glow: 0xffc070, sky: 0xa8d0e8, fill: 0xf4f4ff, ground: 0x9a9aa8, key: 0xf0f0ff, north: 'doors', courtLines: true,
    props: [['coffee', 10.8, -13.2], ['plant', -11.6, -13.6], ['cooler', -9, -13.4], ['cubicle', -13.6, -10, Math.PI / 2], ['cubicle', -13.6, -2, Math.PI / 2], ['cubicle', 13.6, -10, -Math.PI / 2], ['cubicle', 13.6, -2, -Math.PI / 2], ['coffee', 13.4, 9, -Math.PI / 2], ['pan', 11.6, 14], ['pan', 13.6, 15.4], ['plant', -14.4, 12], ['plant', -14, -15]] }),
  '3-3': S({ layout: 'hedges', island: 'cabinet', facade: { banners: true, lamps: true }, name: 'meeting', floor: 'carpet', floor1: 0x5c6c90, floor2: 0x4a5878, wall: 0x6a7aa0, rail: 0x8a6a4a, post: 0x9aa8c4, accent: 0x8a6448, wood: 0x9a6a46, glow: 0xffd09a, sky: 0x8aa0c8, fill: 0xc8d4ff, ground: 0x4a5878, key: 0xb8c8f0, north: 'stage',
    props: [['plant', -11.6, -13.6], ['plant', 11.6, -13.6], ['board', 9.6, -15.4], ['longTable', -12.6, 2], ['board', 15.6, -6, -Math.PI / 2], ['board', 15.6, 4, -Math.PI / 2], ['cabinet', 14.6, 13, -Math.PI / 2], ['plant', -14, -14], ['plant', 14, -14]] }),
  '3-4': S({ layout: 'ring', island: 'cubicle', facade: { windows: true, windowGlow: 0xffd8e4 }, decals: [{ kind: 'leaves', n: 30, colors: [0xf3b4c4, 0xf6c9d4, 0xffffff] }], name: 'callcenter', floor: 'tiles', floor1: 0x9cc8b8, floor2: 0x8ab4a6, wall: 0xc8e0d6, rail: 0xa8c4ba, post: 0xd8e8e0, accent: 0xf3b4c4, accent2: 0xf6c9d4, trim: 0xb89aa6, glow: 0xff5a5a, sky: 0xf0c4d4, fill: 0xf4e8f4, ground: 0x8aa69c, key: 0xf8e8f0, north: 'msgwall',
    props: [['headset', -10.8, -13], ['headset', 10.8, -13], ['headset', -13.6, -8, Math.PI / 2], ['headset', -13.6, -1, Math.PI / 2], ['headset', -13.6, 6, Math.PI / 2], ['headset', 13.6, -8, -Math.PI / 2], ['headset', 13.6, -1, -Math.PI / 2], ['headset', 13.6, 6, -Math.PI / 2], ['cabinet', -14, 14, Math.PI / 2], ['coffee', 13.6, 14, -Math.PI / 2]] }),
  '3-5': S({ layout: 'pillars', island: 'column', facade: { windows: true, lamps: true, banners: true, windowGlow: 0xb8a8e0 }, decals: [{ kind: 'carpet', color: 0xa02a2a, edge: 0xd8a848 }], name: 'bossroom', floor: 'stone', floor1: 0x5e4a6a, floor2: 0x4a3a56, wall: 0x6a5470, rail: 0xc8a050, post: 0xd8b060, accent: 0xb8302c, accent2: 0x7a5a86, metal: 0xd8a848, wood: 0x7a4a3a, glow: 0xffc868, sky: 0x2e2a52, fill: 0xb0a8d8, ground: 0x3a2e4a, key: 0x9ea8e0, north: 'perchdesk',
    props: [['globe', 11.4, -13.2], ['table', -11.4, -13], ['sofa', -14.6, -2, Math.PI / 2], ['sofa', 14.6, -2, -Math.PI / 2], ['table', -14, 4], ['table', 14, 4], ['globe', 14, 13], ['banner', -15.8, -11, Math.PI / 2], ['banner', 15.8, -11, -Math.PI / 2], ['plant', -14, 14]] }),
  '3-6': S({ layout: 'hedges', island: 'cabinet', facade: { windows: true, lamps: true, banners: true, windowGlow: 0xffe8c0 }, decals: [{ kind: 'carpet', color: 0xa8302c, edge: 0xd8a848 }], name: 'finance', floor: 'marble', floor1: 0xf2e8da, floor2: 0xd2bea0, wall: 0xece0cc, rail: 0xc8a050, post: 0xf0e4d0, accent: 0xb8302c, metal: 0xd8a848, wood: 0x8a5a3a, glow: 0xffd070, sky: 0xf0e0c8, fill: 0xfff4e8, ground: 0xb8a48a, key: 0xfff0dc, north: 'vault',
    props: [['stack', -11, -13.2], ['stack', 11, -13.2], ['globe', 9, -13.6], ['cabinet', -14.6, -8, Math.PI / 2], ['cabinet', -14.6, 0, Math.PI / 2], ['cabinet', 14.6, -8, -Math.PI / 2], ['cabinet', 14.6, 0, -Math.PI / 2], ['stack', -13, 8], ['stack', 13, 9], ['barrier', 0, 16.2], ['banner', -6, -15.6], ['banner', 6, -15.6], ['plant', -14, 14], ['plant', 14, 14]] }),
  '3-7': S({ layout: 'pillars', island: 'column', facade: { windows: true, banners: true, windowGlow: 0xffe0b0 }, decals: [{ kind: 'carpet', color: 0xa8302c, edge: 0xe8c890 }], name: 'crossdept', floor: 'planks', floor1: 0xa88466, floor2: 0x957358, wall: 0xf0e2cc, rail: 0xc8a888, post: 0xf4e8d6, accent: 0xb8302c, wood: 0x8a5a3a, glow: 0xffc870, sky: 0x8a6a8a, fill: 0xf2e4ff, ground: 0x6a5468, key: 0xf0e0ff, north: 'archway',
    props: [['pan', -10, -12.8], ['pan', 10, -12.4], ['lamp', -12.4, -13.6], ['lamp', 12.4, -13.6], ['column', -15, -9], ['column', -15, 0], ['column', -15, 9], ['column', 15, -9], ['column', 15, 0], ['column', 15, 9], ['pan', -12.4, -4], ['pan', 12.4, 4], ['pan', 12, -10], ['banner', -15.8, -4.5, Math.PI / 2], ['banner', 15.8, 4.5, -Math.PI / 2], ['lamp', -14, 14], ['lamp', 14, 14]] }),
  '4-1': S({ layout: 'ring', island: 'crystal', facade: { vines: true }, decals: [{ kind: 'cracks', color: 0xffe4a0, n: 18 }], name: 'core', floor: 'stone', floor1: 0x7a6e9a, floor2: 0x5e5480, wall: 0x6e6490, rail: 0x8a7aa8, post: 0x9a8cb8, accent: 0x9a7ab8, wood: 0x8a6a5a, glow: 0xfff0c0, leaf: 0x5a8a5a, sky: 0x2a2450, fill: 0xa89ad8, ground: 0x2e2650, key: 0x9a8ae0, north: 'rift',
    props: [['crystal', -11, -13.2], ['crystal', 11, -13.2], ['fragment', -13.4, -10, .3], ['fragment', 13.4, -10, -.4], ['fragment', -13.4, 12, .5], ['crystal', 14, 6], ['crystal', -14.6, 2], ['crystal', 12, 14], ['bed', -13.6, -2, Math.PI / 2], ['tree', 15.4, -2]] }),
});

// Extra props used by the table above.
PROPS.elevatorSide = (k, g, p) => { k.box(.4, 4, 3, p.metal, 0, 2, 0, { parent: g }); k.box(.1, 3.4, .06, 0xfff4dc, .25, 1.7, 0, { parent: g, emissive: 0xffe0a0, ei: 1, line: 0 }); };
PROPS.longTable = (k, g, p) => { k.box(2.2, .2, 14, p.wood, 0, 1.1, 0, { parent: g }); for (let i = -1; i <= 1; i += 2) for (let z = -6; z <= 6; z += 3) k.box(.12, 1.1, .12, p.wood, i * .9, .55, z, { parent: g, line: 0 }); for (let z = -6; z <= 6; z += 1.5) { k.box(.8, .12, .8, 0xc8b8a0, 1.6, .7, z, { parent: g }); k.box(.12, .9, .8, 0xc8b8a0, 2, 1.15, z, { parent: g }); } };
PROPS.column = (k, g, p) => { k.cyl(.55, .6, 4.2, p.wall, 0, 2.1, 0, { parent: g }); k.box(1.4, .3, 1.4, p.post, 0, 4.3, 0, { parent: g }); k.box(1.4, .3, 1.4, p.post, 0, .15, 0, { parent: g }); };
PROPS.scoreboard = (k, g, p) => { for (const s of [-1, 1]) k.box(.2, 2.4, .2, p.metal, s * 1.2, 1.2, 0, { parent: g }); k.box(3, 1.6, .25, p.trim, 0, 3, 0, { parent: g, r: .2 }); k.box(2.5, 1.1, .08, 0x2f5a4c, 0, 3, .15, { parent: g, line: 0 }); k.cyl(.25, .25, .06, p.accent, 0, 3.95, 0, { parent: g, rx: Math.PI / 2 }); };
PROPS.ball = (k, g, p) => { k.ball(.38, p.accent, 0, .38, 0, { parent: g }); k.box(.9, .5, .6, 0x6a8aa8, .9, .25, .2, { parent: g, r: .2 }); };
PROPS.booth = (k, g, p) => { k.box(2.6, 2.6, 2.4, p.wall, 0, 1.3, 0, { parent: g, r: .15 }); k.box(1.4, 1, .06, p.glow, 0, 1.7, 1.22, { parent: g, emissive: p.glow, ei: 1.2, line: 0 }); k.cone(2.2, 1.2, p.roof || 0x6e5a8a, 0, 3.2, 0, { parent: g, seg: 4, ry: Math.PI / 4 }); };
PROPS.cooler = (k, g, p) => { k.box(.8, 1.2, .8, 0xf0f0f0, 0, .6, 0, { parent: g }); k.cyl(.35, .35, .9, 0xa8d8f0, 0, 1.65, 0, { parent: g }); };
PROPS.bed = (k, g, p) => { k.box(2.6, .6, 4, p.wood, 0, .4, 0, { parent: g }); k.box(2.4, .4, 3.6, 0xd8c8ec, 0, .9, .1, { parent: g }); k.box(1.6, .35, .8, 0xfff0e0, 0, 1.2, -1.4, { parent: g }); };

// ---------------------------------------------------------------- builder
export function dressConceptStage(T, scene, { id, maze, sun, quality = {}, rows = CONCEPT_ROWS, atelier = null }) {
  const campus = atelier?.CAMPUS_ATELIER[id];
  const p = campus ? { ...CONCEPT_STAGES[id], ...campus } : CONCEPT_STAGES[id];
  const root = new T.Group(); root.name = `${campus ? "Atelier campus" : "Concept stage"} | ${id} ${p.name}`;
  scene.add(root);
  const k = makeKit(T, root, quality, Boolean(campus)); k.T = T;
  k.ring = (r, t) => new T.TorusGeometry(r, t, 8, 20);
  const { keep } = k;

  const bg = new T.Color(p.sky);
  scene.background = campus ? keep(tex(T,256,(g,n)=>{
    const sky=p.skyTop??["#5f587a","#27314e","#51586d","#543b65"][Number(id.slice(-1))-1]??hex(p.sky);
    const grad=g.createLinearGradient(0,0,n*.15,n);
    grad.addColorStop(0,sky);grad.addColorStop(.56,hex(p.sky));grad.addColorStop(1,shade(p.sky,.87));
    g.fillStyle=grad;g.fillRect(0,0,n,n);
    const sheen=g.createRadialGradient(n*.61,n*.46,0,n*.61,n*.46,n*.61);
    sheen.addColorStop(0,id==="2-1"?'#bae2be26':id==="2-2"?'#e3b2d935':id==="1-2"?'#b2b5f223':'#ffdbab38');sheen.addColorStop(1,'#fff0');
    g.fillStyle=sheen;g.fillRect(0,0,n,n);
    if(id==='2-1'||id==='2-2'){
      if(id==='2-2'){
        const haze=g.createRadialGradient(n*.68,n*.18,0,n*.68,n*.18,n*.19);
        haze.addColorStop(0,'#f5d9df58');haze.addColorStop(1,'#f5d9df00');
        g.fillStyle=haze;g.fillRect(n*.43,0,n*.57,n*.48);
        g.fillStyle='#e4cbd8a2';g.beginPath();g.arc(n*.68,n*.18,n*.031,0,7);g.fill();
      }
      for(let layer=0;layer<3;layer++){
        g.fillStyle=(id==='2-1'?['#183c3928','#16413a30','#173b3734']:['#514c692c','#463e6031','#302e573c'])[layer];
        g.beginPath();g.moveTo(0,n);
        for(let i=0;i<=32;i++){
          const x=i*n/32,y=n*(.36+layer*.073)+Math.sin(i*.67+layer*.9)*n*.047+Math.cos(i*.23+layer)*n*.039+Math.sin(i*2.9+layer)*n*.023;
          g.lineTo(x,y);
        }
        g.lineTo(n,n);g.closePath();g.fill();
      }
    }
  })) : bg;
  const atmosphereRange = p.fogRange ?? (campus ? ({"1-1":[75,168],"1-2":[72,152],"1-3":[68,158],"1-4":[72,163]}[id]) : [42,100]);
  scene.fog = new T.Fog(bg, ...atmosphereRange);
  const hemi = sun.parent?.children.find(o => o.isHemisphereLight);
  if (hemi) { hemi.color.set(p.fill); hemi.groundColor.set(p.ground); hemi.intensity = p.fillPower ?? (campus ? 1.45 : p.dim ? .55 : .72); }
  sun.color.set(p.key); sun.intensity = p.keyPower ?? (campus ? (id === "1-2" ? .87 : 1.30) : p.dim ? .45 : .95);
  const hidden = [];
  sun.parent?.children.forEach(o => { if (!o.isLight && o.visible) { o.visible = false; hidden.push(o); } });

  const N = rows.length, C = Math.floor(N / 2);
  const wx = i => (i - C) * CELL;
  const room = (c, r) => r >= 0 && c >= 0 && r < N && c < N && rows[r][c] !== '#';
  const exit = maze.exit || { x: 0, z: wx(1) };
  // Stage tables are authored for the 11×11 room (half-width 13.8); scale to the actual grid.
  const F = ((C - 2) * CELL) / 13.8;
  const cellOf = v => Math.round(v / CELL) + C;
  const interior = (c, r) => !room(c, r) && [...Array(N).keys()].some(i => i < c && room(i, r)) && [...Array(N).keys()].some(i => i > c && room(i, r))
    && [...Array(N).keys()].some(i => i < r && room(c, i)) && [...Array(N).keys()].some(i => i > r && room(c, i));

  // Floor.
  const floorMap = keep(tex(T, 256, (g, s) => campus && atelier.paintFloor ? atelier.paintFloor(id,g,s) : FLOORS[p.floor](g, s, p.floor1, p.floor2)));
  const floorMat = keep(campus ? new T.MeshStandardMaterial({ map: floorMap, roughness:.86 }) : new T.MeshToonMaterial({ map: floorMap }));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!room(c, r) && !interior(c, r)) continue;
    const tile = k.flat(new T.PlaneGeometry(CELL, CELL), floorMat, wx(c), .012, wx(r));
    const uv = tile.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + c) * .5, (uv.getY(i) - r) * .5);
    if (!room(c, r)) continue;
    for (const [dc, dr, ry] of [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]]) {
      if (room(c + dc, r + dr) || interior(c + dc, r + dr)) continue;
      k.box(CELL + .6, 1.2, 1, p.ground, wx(c) + dc * (HALF + .4), -.55, wx(r) + dr * (HALF + .4), { ry, r: .3 });
      k.box(CELL, 1.2, .7, new T.Color(p.ground).multiplyScalar(.75).getHex(), wx(c) + dc * (HALF + .3), -1.6, wx(r) + dr * (HALF + .3), { ry, r: .25 });
    }
  }
  const clearCourt = campus && id === '1-2';
  if (clearCourt) {
    const paint = keep(new T.MeshBasicMaterial({ color:0xe8e0bd, transparent:true, opacity:.86 }));
    const key = keep(new T.MeshBasicMaterial({ color:0x9ec1a5, transparent:true, opacity:.14 }));
    const strip = (w,d,x,z) => k.flat(new T.PlaneGeometry(w,d), paint,x,.036,z);
    for (const side of [-1,1]) {
      strip(39,.16,0,side*10.05);
      strip(.16,20.1,side*19.5,0);
      k.flat(new T.PlaneGeometry(6.0,6.3),key,side*16.5,.025,0);
      strip(6,.13,side*16.5,3.15); strip(6,.13,side*16.5,-3.15);
      k.flat(new T.RingGeometry(1.8,1.96,40),paint,side*13.5,.036,0);
      k.flat(new T.RingGeometry(6.65,6.81,48,1,side < 0 ? -Math.PI/2 : Math.PI/2,Math.PI),paint,side*19.4,.036,0);
    }
    strip(.16,20.1,0,0);
    k.flat(new T.RingGeometry(2.68,2.84,56),paint,0,.036,0);
  } else if (p.courtLines) {
    const lineMat = keep(new T.MeshBasicMaterial({ color: 0xf6f0dc, transparent: true, opacity: .75 }));
    const cz = (wx(2) + wx(9)) / 2;
    k.flat(new T.RingGeometry(2.8, 3, 40), lineMat, 0, .03, cz); k.flat(new T.PlaneGeometry(.2, 34), lineMat, 0, .03, cz, Math.PI / 2);
    for (const s of [-1, 1]) k.flat(new T.RingGeometry(5.6, 5.8, 40, 1, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), lineMat, s * 15.6 * F, .03, cz);
  }

  // Walls with posts; the north wall is tall and carries the focal feature.
  const posts = new Set();
  const post = (x, z, h) => { const key = `${x.toFixed(1)},${z.toFixed(1)}`; if (posts.has(key)) return; posts.add(key); k.box(.8, h, .8, p.post, x, h / 2, z, { r: .12 }); k.box(.95, .18, .95, p.rail, x, h + .06, z, { r: .06, line: 0 }); };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!room(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (room(c + dc, r + dr)) continue;
      const x = wx(c) + dc * HALF, z = wx(r) + dr * HALF, ry = dc ? Math.PI / 2 : 0;
      const nature = campus && id === '2-1', town = campus && id === '2-2';
      if ((nature || town) && dr === -1 && r === 1) continue;
      if (nature && interior(c+dc,r+dr)) continue; // rocky island cap itself marks the boundary
      const tall = dr === -1 && r <= 2 || r === 1;
      const h = (nature || town) ? (tall ? 1.35 : .89) : tall ? 3.6 : 1;
      k.box(CELL, h, .4, p.wall, x, h / 2, z, { ry, r: .1 });
      k.box(CELL + .1, .16, .56, p.rail, x, h + .02, z, { ry, r: .05 });
      if (tall) k.box(CELL, .5, .46, p.rail, x, .25, z, { ry, r: .08, line: 0 });
      post(dc ? x : x - HALF, dc ? z - HALF : z, h + .2); post(dc ? x : x + HALF, dc ? z + HALF : z, h + .2);
    }
  }
  let updateCampus;
  if (campus) updateCampus = atelier.dressCampusAtelier({ id,k,root,exit,settings:p });
  else northFeature(k, p, p.north, exit.x, exit.z - HALF + .3);
  // Maze islands: themed caps on interior blocks (their low walls come from the loop above).
  const island = ISLANDS[p.island] || ISLANDS.hedge;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!interior(c, r)) continue;
    const g = k.group(wx(c), wx(r), ((c * 7 + r * 3) % 4) * Math.PI / 2);
    if(!(campus&&id==="2-1"))k.box(CELL - .5, .9, CELL - .5, p.wall, 0, .45, 0, { parent: g, r: .2, line: 0 });
    if(campus && atelier.dressIsland) atelier.dressIsland(k,g,id,c+r);
    else island(k, g, p, c + r);
  }
  // North facade: the strip the portrait camera sees at the top of the screen from the start.
  const northZ = wx(2) - HALF;
  if (p.facade && !campus) {
    const f = p.facade;
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      const x = i * CELL * .95 * Math.min(1, F * .8);
      if (f.windows) { k.box(1.7, 2, .1, f.windowGlow || p.glow, x, 2.3, northZ + .26, { emissive: f.windowGlow || p.glow, ei: .55, line: 0 }); k.box(2, .18, .3, p.trim, x, 1.25, northZ + .3, { r: .05 }); k.box(2, .18, .3, p.trim, x, 3.35, northZ + .3, { r: .05 }); k.box(.12, 2, .14, p.trim, x, 2.3, northZ + .32, { line: 0 }); }
      if (f.lamps && Math.abs(i) === 1) { k.box(.35, .5, .35, p.glow, x * .82, 3.1, northZ + .55, { emissive: p.glow, ei: 1.3 }); k.box(.2, .5, .2, p.metal, x * .82, 3.6, northZ + .45, { line: 0 }); }
      if (f.banners && Math.abs(i) === 2) PROPS.banner(k, k.group(x, northZ + .35), p);
    }
    if (f.roof) for (let i = 0; i < 20; i++) k.box(2.2, .28, 1.4, i % 2 ? f.roof : new T.Color(f.roof).multiplyScalar(.85).getHex(), -20.9 + i * 2.2, 3.95, northZ - .1, { rx: -.35, r: .06 });
    if (f.vines) for (let i = 0; i < 18; i++) k.ball(.35 + (i % 3) * .1, i % 2 ? p.leaf : p.leaf2, -19.5 + i * 2.3, 3.75 + Math.sin(i) * .25, northZ + .35, { sy: .7 });
  }
  // Floor decals: cheap light and story layers on the always-visible central floor.
  const decal = (color, alpha, w, d, x, z, a) => { x *= F; z = (z - 2.3) * F + 2.3; const m = k.flat(new T.PlaneGeometry(w, d), keep(new T.MeshBasicMaterial({ color, transparent: true, opacity: alpha, depthWrite: false })), x, .04, z, a); m.renderOrder = 1; return m; };
  const blob = (color, alpha) => keep(new T.MeshBasicMaterial({ map: keep(tex(T, 64, (g, s) => glow(g, s, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'))), color, transparent: true, opacity: alpha, depthWrite: false }));
  for (const d of p.decals || []) {
    if (clearCourt || p.replaceProps || campus && (d.kind === "dapple" || d.kind === "bars" || (id === "1-3" && d.kind === "carpet"))) continue;
    if (d.kind === 'leaves') for (let i = 0; i < d.n; i++) { const a = i * 2.39996, r = 4 + ((i * .618) % 1) * 12; decal(d.colors[i % d.colors.length], .9, .55, .32, Math.cos(a) * r, 3 + Math.sin(a) * r * 1.1, a * 3); }
    if (d.kind === 'dapple') { const m = blob(d.color, d.alpha); for (let i = 0; i < d.n; i++) { const a = i * 2.39996, r = 3 + ((i * .618) % 1) * 13; const q = k.flat(new T.PlaneGeometry(2.6 + (i % 3), 1.8 + (i % 2)), m, Math.cos(a) * r * F, .041, 2 + Math.sin(a) * r * 1.1 * F, a); q.renderOrder = 1; } }
    if (d.kind === 'bars') for (let i = -6; i <= 6; i++) decal(d.color, d.alpha, .35, 22, i * 1.6, (northZ + 12 - 2.3) / F + 2.3, i * .03);
    if (d.kind === 'carpet') { const L = 26; const zc = (northZ + 15 - 2.3) / F + 2.3; decal(d.color, 1, 3.4, L, 0, zc, 0); decal(d.edge, 1, .25, L, -1.8 / F, zc, 0); decal(d.edge, 1, .25, L, 1.8 / F, zc, 0); }
    if (d.kind === 'cracks') for (let i = 0; i < d.n; i++) { const a = i * 2.39996, r = 3 + ((i * .618) % 1) * 11; decal(d.color, .85, .22, 3 + (i % 3) * 1.5, Math.cos(a) * r, 3 + Math.sin(a) * r, a * 2); }
    if (d.kind === 'paint') { const lm = keep(new T.MeshBasicMaterial({ color: d.color, transparent: true, opacity: .8 })); const cz = (wx(2) + wx(9)) / 2; for (const s of [-1, 1]) { k.flat(new T.PlaneGeometry(5.8, 7), keep(new T.MeshBasicMaterial({ color: d.key, transparent: true, opacity: .55 })), s * 13.2 * F, .028, cz, Math.PI / 2); k.flat(new T.RingGeometry(1.7, 1.9, 32), lm, s * 10.3 * F, .031, cz); } k.flat(new T.CircleGeometry(2.8, 32), keep(new T.MeshBasicMaterial({ color: d.key, transparent: true, opacity: .4 })), 0, .029, cz); }
  }

  // Rim props.
  const blobMat = keep(new T.MeshBasicMaterial({ map: keep(tex(T, 128, (g, s) => glow(g, s, 'rgba(40,24,60,.55)', 'rgba(40,24,60,0)'))), transparent: true, depthWrite: false }));
  for (const [kind, x0, z0, ry = 0, s = 1] of (clearCourt || p.replaceProps ? [] : p.props)) {
    if (campus?.omit.includes(kind)) continue;
    const x = x0 * F, z = (z0 - 2.3) * F + 2.3;
    if (!room(cellOf(x), cellOf(z)) && !interior(cellOf(x), cellOf(z)) ) continue;
    if (interior(cellOf(x), cellOf(z))) continue;
    const g = k.group(x, z, ry, s);
    (PROPS[kind] || (() => {}))(k, g, p);
    const b = k.flat(new T.PlaneGeometry(3.4 * s, 3.4 * s), blobMat, x, .035, z); b.renderOrder = 1;
  }

  // Wall-base occlusion.
  const aoTex = keep(tex(T, 64, (g, n) => { const r = g.createLinearGradient(0, 0, 0, n); r.addColorStop(0, 'rgba(50,30,70,.45)'); r.addColorStop(1, 'rgba(50,30,70,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }));
  aoTex.wrapS = aoTex.wrapT = T.ClampToEdgeWrapping;
  const aoMat = keep(new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!room(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (room(c + dc, r + dr)) continue;
      const m = new T.Mesh(keep(new T.PlaneGeometry(CELL, 1.3)), aoMat);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(-dc, -dr) + Math.PI); m.position.set(wx(c) + dc * (HALF - .85), .034, wx(r) + dr * (HALF - .85)); m.renderOrder = 1; root.add(m);
    }
  }

  // Warm focal light at the exit; one point light on higher tiers.
  const warm = `rgba(${(p.glow >> 16) & 255},${(p.glow >> 8) & 255},${p.glow & 255},`;
  const pool = keep(new T.MeshBasicMaterial({ map: keep(tex(T, 128, (g, s) => glow(g, s, warm + '.5)', warm + '0)'))), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  const fp = k.flat(new T.PlaneGeometry(10, 10), pool, exit.x, .05, exit.z + 3); fp.renderOrder = 2;
  if (id === '3-0') { const lp = k.flat(new T.PlaneGeometry(9, 9), pool, 0, .05, 14.6); lp.renderOrder = 2; }
  if (quality.shadows) { const L = new T.PointLight(p.glow, 10, 11, 1.8); L.position.set(exit.x, 2, exit.z + 1.4); root.add(L); }

  // Void: soft stars.
  const starMat = keep(new T.SpriteMaterial({ map: keep(tex(T, 64, (g, s) => { glow(g, s, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)'); g.fillStyle = '#fff'; g.beginPath(); g.arc(s / 2, s / 2, s * .12, 0, Math.PI * 2); g.fill(); })), transparent: true, depthWrite: false, fog: false }));
  const stars = [];
  for (let i = 0; i < (campus ? (id === "1-2" || id === "2-2" ? 18 : 0) : 50); i++) { const a = i * 2.39996, r = 26 + ((i * .618) % 1) * 36; const s = new T.Sprite(starMat); s.position.set(Math.cos(a) * r, -5 + (i % 7) * 1.2, Math.sin(a) * r + 4); s.scale.setScalar(.6 + (i % 4) * .25); root.add(s); stars.push(s); }
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let t = 0;
  return {
    group: root,
    update(dt = 0) { if (calm || !dt) return; t += dt; updateCampus?.(t); for (let i = 0; i < stars.length; i += 3) stars[i].scale.setScalar(.6 + .25 * (i % 4) * (.8 + .2 * Math.sin(t * 2 + i))); },
    dispose() { root.removeFromParent(); for (const o of k.owned) o.dispose?.(); for (const o of hidden) o.visible = true; },
  };
}
