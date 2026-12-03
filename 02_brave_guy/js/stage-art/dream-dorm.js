// Experimental 1-0 stage ("dorm adrift in a pastel dream"), built from the approved reference
// image: one large rectangular room, exit door top centre, furniture in the four corners.
// Loaded only with ?scene=claude; main.js builds the collision maze from DREAM_ROWS so the
// corner furniture is solid. Default 1-0 is untouched.
const CELL = 4.6, HALF = CELL / 2;
const INK = 0x4b3566; // shared cartoon outline colour
// Locked art direction (decided before modelling, per the 4-step visual pipeline):
//   palette 60% honey wood / 30% lavender-pink / 10% butter, mint, rose accents;
//   materials: felt & quilting, rounded lacquered wood, candy plastic;
//   banned: neon purple, pure black, large pure-white areas, saturated blue;
//   light: cool violet night, warm pools only at the exit door and the desk lamp.

// 11×11 grid: rows 2–9, cols 2–8 form the room; bed/wardrobe fill the north corners,
// shelf/desk fill side-wall alcoves on row 6.
export const DREAM_ROWS = Object.freeze([
  '###########',
  '#####E#####',
  '###.....###',
  '##.......##',
  '##.......##',
  '##...B...##',
  '###.....###',
  '##...S...##',
  '##.......##',
  '##.......##',
  '###########',
]);
// South corners sit below the hero in the portrait camera, so the shelf and desk stand in
// side-wall alcoves at mid-room where they come into view.
const FURNITURE = { bed: [2, 2], wardrobe: [8, 2], shelf: [2, 6], desk: [8, 6] };

function canvasTexture(T, size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const star = (g, x, y, r, inner = .48) => {
  g.beginPath();
  for (let j = 0; j < 10; j++) { const rr = j % 2 ? r * inner : r, a = -Math.PI / 2 + j * Math.PI / 5; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
};
const glow = (g, s, inner, outer) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, inner); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, s, s);
};
// Long honey planks with staggered seams and soft grain.
const planks = (g, s) => {
  const rows = 8, h = s / rows, tones = ['#e6b97f', '#ddb074', '#e9c08a', '#d8a96e'];
  for (let i = 0; i < rows; i++) {
    g.fillStyle = tones[i % 4]; g.fillRect(0, i * h, s, h);
    g.fillStyle = 'rgba(150,96,58,.16)'; for (let k = 0; k < 4; k++) g.fillRect(0, i * h + 5 + k * h / 4, s, 1.2);
    g.fillStyle = 'rgba(120,74,48,.45)'; g.fillRect(0, i * h, s, 2);
    g.fillRect(((i * 0.37) % 1) * s, i * h, 2, h);
    g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(0, i * h + 3, s, 2);
  }
};
// Felt rug: lavender disc, dashed stitching, sleepy crescent moon with blush.
const rug = (g, s) => {
  const c = s / 2;
  g.clearRect(0, 0, s, s);
  g.fillStyle = '#a77fcc'; g.beginPath(); g.arc(c, c, c - 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 900; i++) { const a = i * 2.39996, r = (c - 6) * Math.sqrt((i * .618) % 1); g.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 2, 2); }
  g.strokeStyle = '#f6d98d'; g.lineWidth = s * .012; g.setLineDash([s * .03, s * .022]);
  g.beginPath(); g.arc(c, c, c * .86, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#f5cf6a'; g.beginPath(); g.arc(c - s * .02, c, s * .21, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#a77fcc'; g.beginPath(); g.arc(c + s * .1, c - s * .07, s * .18, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e7b955'; g.lineWidth = s * .008; g.setLineDash([s * .018, s * .014]);
  g.beginPath(); g.arc(c - s * .02, c, s * .195, .9, 4.6); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#5a3d58'; g.lineWidth = s * .011; g.lineCap = 'round';
  g.beginPath(); g.arc(c - s * .1, c - s * .015, s * .032, .15 * Math.PI, .85 * Math.PI); g.stroke();
  for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(c - s * (.13 - k * .025), c + s * .02); g.lineTo(c - s * (.14 - k * .03), c + s * .045); g.stroke(); }
  g.fillStyle = 'rgba(255,128,160,.75)'; g.beginPath(); g.ellipse(c - s * .15, c + s * .07, s * .032, s * .02, 0, 0, Math.PI * 2); g.fill();
};
const starSprite = (g, s) => { glow(g, s, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)'); g.fillStyle = '#fff'; star(g, s / 2, s / 2, s * .3, .5); g.fill(); };
const cloudSprite = (g, s) => {
  g.fillStyle = 'rgba(176,140,214,.55)';
  for (const [x, y, r] of [[.3, .6, .22], [.5, .5, .28], [.7, .6, .22], [.42, .66, .2], [.6, .68, .2]]) { g.beginPath(); g.arc(x * s, y * s, r * s, 0, Math.PI * 2); g.fill(); }
};

export function dressDreamDorm(T, scene, { maze, sun, quality = {}, rows = DREAM_ROWS }) {
  const root = new T.Group(); root.name = 'Dream dorm | experimental 1-0';
  scene.add(root);
  const owned = [];
  const keep = x => (owned.push(x), x);
  const toon = (color, extra = {}) => keep(new T.MeshToonMaterial({ color, ...extra }));
  const inkMat = keep(new T.MeshBasicMaterial({ color: INK, side: T.BackSide }));
  const shadows = !!quality.shadows, outlines = quality.shadows !== false;
  const place = (m, x, y, z, ry = 0, parent = root) => { m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  const cute = (geo, material, x, y, z, ry = 0, ink = .04, parent = root) => {
    const g = new T.Group(); place(g, x, y, z, ry, parent);
    const m = new T.Mesh(keep(geo), material); m.castShadow = shadows; m.receiveShadow = true; g.add(m);
    if (outlines && ink) { const o = new T.Mesh(geo, inkMat); o.scale.setScalar(1 + ink); g.add(o); }
    return g;
  };
  const roundBox = (w, h, d, r = .18) => {
    r = Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01);
    const sh = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    sh.moveTo(-x, -y - r); sh.lineTo(x, -y - r); sh.quadraticCurveTo(x + r, -y - r, x + r, -y);
    sh.lineTo(x + r, y); sh.quadraticCurveTo(x + r, y + r, x, y + r); sh.lineTo(-x, y + r);
    sh.quadraticCurveTo(-x - r, y + r, -x - r, y); sh.lineTo(-x - r, -y); sh.quadraticCurveTo(-x - r, -y - r, -x, -y - r);
    const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * .6, bevelSegments: 3, curveSegments: 6 });
    geo.center(); return geo;
  };
  const rb = (w, h, d, material, x, y, z, ry = 0, r = .18, parent = root) => cute(roundBox(w, h, d, r), material, x, y, z, ry, .04, parent);
  const ball = (r, material, x, y, z, sx = 1, sy = 1, sz = 1, parent = root) => { const g = cute(new T.SphereGeometry(r, 18, 14), material, x, y, z, 0, .06, parent); g.scale.set(sx, sy, sz); return g; };
  const cyl = (rt, rb_, h, material, x, y, z, parent = root, seg = 16) => cute(new T.CylinderGeometry(rt, rb_, h, seg), material, x, y, z, 0, .05, parent);
  const flat = (geo, material, x, y, z, a = 0, parent = root) => { const m = new T.Mesh(keep(geo), material); m.rotation.set(-Math.PI / 2, 0, a); m.receiveShadow = true; m.position.set(x, y, z); parent.add(m); return m; };
  // Upright decal facing +Z (towards the camera) for wall-mounted details.
  const decal = (geo, material, x, y, z, parent = root) => { const m = new T.Mesh(keep(geo), material); m.position.set(x, y, z); parent.add(m); return m; };

  // --- Mood: cool violet night; warm light only at the focal points.
  const night = new T.Color(0x34295f);
  scene.background = night; scene.fog = new T.Fog(night, 40, 95);
  const hemi = sun.parent?.children.find(o => o.isHemisphereLight);
  if (hemi) { hemi.color.set(0xe0d8ff); hemi.groundColor.set(0x6a5596); hemi.intensity = 1.15; }
  sun.color.set(0xd2d6ff); sun.intensity = .95;
  const hidden = [];
  sun.parent?.children.forEach(o => { if (!o.isLight && o.visible) { o.visible = false; hidden.push(o); } });

  const N = rows.length, C = Math.floor(N / 2);
  const wx = i => (i - C) * CELL;
  const walk = (c, r) => r >= 0 && c >= 0 && r < N && c < N && rows[r][c] !== '#';
  const furnitureAt = (c, r) => Object.values(FURNITURE).some(([fc, fr]) => fc === c && fr === r);
  const room = (c, r) => walk(c, r) || furnitureAt(c, r);
  const exit = maze.exit || { x: 0, z: wx(1) };
  const centre = { x: wx(5), z: (wx(2) + wx(9)) / 2 };

  // --- Palette.
  const honey = toon(0xd9a066), honeyDark = toon(0xb07a46), lav = toon(0xd9b8e4), lavDeep = toon(0xa883c9),
    rose = toon(0xf2a7bf), roseDeep = toon(0xe0829f), butter = toon(0xf6d77e), mint = toon(0xa9e3c9),
    cream = toon(0xfff1de), plum = toon(0x6e4f86), leaf = toon(0x7fbf6a), dark = toon(0x2e2346);

  // --- Floor and floating slab edge (room cells plus one cell of trim).
  const floorMat = toon(0xffffff, { map: keep(canvasTexture(T, 256, planks)) });
  const slab = toon(0x9f86c8), slabDark = toon(0x77609f);
  const platform = new Set();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (room(c, r)) platform.add(`${c},${r}`);
  for (const key of platform) {
    const [c, r] = key.split(',').map(Number);
    const tile = flat(new T.PlaneGeometry(CELL, CELL), floorMat, wx(c), .012, wx(r));
    const uv = tile.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + c) * .55, (uv.getY(i) - r) * .55);
    for (const [dc, dr, ry] of [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]]) {
      if (platform.has(`${c + dc},${r + dr}`)) continue;
      rb(CELL + .5, 1.1, .9, slab, wx(c) + dc * (HALF + .3), -.5, wx(r) + dr * (HALF + .3), ry, .3);
      rb(CELL, 1.2, .6, slabDark, wx(c) + dc * (HALF + .2), -1.5, wx(r) + dr * (HALF + .2), ry, .25);
    }
  }

  // --- Walls: low lavender-pink panels with honey rails and flower posts; the north wall is
  // tall (it faces the camera) and carries the window, bunting and door.
  const posts = new Set(), flowerMat = toon(0xf7c9d8);
  const post = (x, z, h) => {
    const k = `${x.toFixed(2)},${z.toFixed(2)}`; if (posts.has(k)) return; posts.add(k);
    rb(.8, h, .8, honey, x, h / 2, z, 0, .14);
    rb(.92, .18, .92, honeyDark, x, h + .06, z, 0, .06);
    const f = new T.Mesh(keep(new T.CircleGeometry(.24, 5)), flowerMat); f.rotation.x = -Math.PI / 2; f.position.set(x, h + .17, z); root.add(f);
  };
  const northEdges = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!room(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (room(c + dc, r + dr)) continue;
      const x = wx(c) + dc * HALF, z = wx(r) + dr * HALF, ry = dc ? Math.PI / 2 : 0;
      const tall = dr === -1 || (r <= 2 && dc !== 0) || r === 1;
      const h = tall ? 3.4 : .95;
      rb(CELL, h, .4, lav, x, h / 2, z, ry, .12);
      rb(CELL, .5, .46, lavDeep, x, .25, z, ry, .1);
      rb(CELL + .1, .16, .58, honey, x, h + .02, z, ry, .06);
      if (tall) rb(CELL, .12, .5, honey, x, 1.1, z + (dr === -1 ? .05 : 0), ry, .05);
      const ax = dc ? x : x - HALF, az = dc ? z - HALF : z, bx = dc ? x : x + HALF, bz = dc ? z + HALF : z;
      post(ax, az, h + .25); post(bx, bz, h + .25);
      if (dr === -1 && r === 2) northEdges.push({ x, z, c });
    }
  }

  // --- North wall details: round window with rose curtains, bunting, arched door.
  const wallFront = wx(2) - HALF + .22;
  const winX = wx(3) + 1.2;
  const pane = decal(new T.CircleGeometry(1.15, 32), keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, s) => { glow(g, s, '#7d6ad0', '#2f2660'); g.fillStyle = '#fff6d0'; for (let i = 0; i < 6; i++) { star(g, s * (.2 + (i * .37) % .6), s * (.2 + (i * .53) % .5), s * .025); g.fill(); } })) })), winX, 2.15, wallFront + .02);
  pane.renderOrder = 1;
  cute(new T.TorusGeometry(1.2, .14, 10, 32), honey, winX, 2.15, wallFront + .06);
  rb(2.4, .1, .14, honey, winX, 2.15, wallFront + .08, 0, .04); rb(.1, 2.3, .14, honey, winX, 2.15, wallFront + .08, 0, .04);
  rb(3.6, .14, .2, honeyDark, winX, 3.45, wallFront + .1, 0, .06);
  for (const s of [-1, 1]) {
    rb(.9, 2.6, .22, rose, winX + s * 1.55, 2.2, wallFront + .16, 0, .28);
    ball(.18, butter, winX + s * 1.5, 1.75, wallFront + .3, 1.4, .8, .8);
  }
  const flagGeo = keep(new T.BufferGeometry());
  flagGeo.setAttribute('position', new T.Float32BufferAttribute([-.32, 0, 0, .32, 0, 0, 0, -.6, 0], 3)); flagGeo.computeVertexNormals();
  const flagMats = [0xf2a7bf, 0xf6d77e, 0xa9e3c9, 0xc9b2ff].map(c => keep(new T.MeshToonMaterial({ color: c, side: T.DoubleSide })));
  for (let k = 0; k < 5; k++) { const f = new T.Mesh(flagGeo, flagMats[k % 4]); f.position.set(wx(2) - 1.6 + k * .8, 3.05 - Math.sin(k / 4 * Math.PI) * .25, wallFront + .1); root.add(f); }
  // Door: arched honey-wood door set in the exit alcove, warm light leaking underneath.
  const doorZ = exit.z - HALF + .25;
  const arch = new T.Shape(); arch.moveTo(-1, 0); arch.lineTo(-1, 2.2); arch.absarc(0, 2.2, 1, Math.PI, 0, true); arch.lineTo(1, 0); arch.lineTo(-1, 0);
  const archGeo = new T.ExtrudeGeometry(arch, { depth: .25, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 2, curveSegments: 18 });
  cute(archGeo, honeyDark, exit.x, 0, doorZ - .1, 0, .03);
  const leafShape = new T.Shape(); leafShape.moveTo(-.85, 0); leafShape.lineTo(-.85, 2.2); leafShape.absarc(0, 2.2, .85, Math.PI, 0, true); leafShape.lineTo(.85, 0); leafShape.lineTo(-.85, 0);
  cute(new T.ExtrudeGeometry(leafShape, { depth: .14, bevelEnabled: false, curveSegments: 18 }), honey, exit.x, .04, doorZ + .1, 0, .03);
  for (let k = -1; k <= 1; k++) rb(.04, 2.4, .04, honeyDark, exit.x + k * .45, 1.3, doorZ + .26, 0, .015);
  decal(new T.CircleGeometry(.22, 5), flowerMat, exit.x, 2.7, doorZ + .26);
  ball(.11, butter, exit.x + .55, 1.35, doorZ + .3);
  const leak = toon(0xffd58f, { emissive: 0xffb54a, emissiveIntensity: 1.8 });
  rb(1.7, .06, .5, leak, exit.x, .04, doorZ + .45, 0, .02);

  // --- Rug at the room centre.
  flat(new T.CircleGeometry(4.3, 48), keep(new T.MeshToonMaterial({ map: keep(canvasTexture(T, 512, rug)), transparent: true })), centre.x, .03, centre.z);

  // --- Corner furniture (solid cells), modelled after the reference.
  const at = ([c, r]) => ({ x: wx(c), z: wx(r) });
  // Bed (top-left): flower-cut headboard against the north wall, patchwork quilt, cloud pillow.
  { const p = at(FURNITURE.bed), g = new T.Group(); place(g, p.x - .2, 0, p.z + .2);
    rb(2.9, .55, 4.1, honey, 0, .45, .1, 0, .2, g);
    for (const [ox, oz] of [[-1.3, -1.9], [1.3, -1.9], [-1.3, 2.05], [1.3, 2.05]]) cyl(.17, .2, 1.05, honeyDark, ox, .52, oz, g);
    for (const s of [-1, 1]) ball(.22, honey, s * 1.3, 1.95, -1.9, 1, 1, 1, g), ball(.18, honey, s * 1.3, 1.25, 2.05, 1, 1, 1, g);
    const head = new T.Shape(); head.moveTo(-1.35, 0); head.lineTo(-1.35, 1.1); head.quadraticCurveTo(0, 1.9, 1.35, 1.1); head.lineTo(1.35, 0); head.lineTo(-1.35, 0);
    const hole = new T.Path(); hole.absarc(0, 1.05, .26, 0, Math.PI * 2, false); head.holes.push(hole);
    cute(new T.ExtrudeGeometry(head, { depth: .2, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 2 }), honey, 0, .55, -2.1, 0, .03, g);
    rb(2.7, .4, 3.9, cream, 0, .95, .15, 0, .18, g);
    const quilt = [0xc9b2ff, 0xf7c9d8, 0xfff1de, 0xd9b8e4, 0xf2a7bf, 0xfff1de];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rb(.86, .22, .92, toon(quilt[(i + j * 2) % 6]), -.88 + i * .88, 1.24, .55 + j * .94, 0, .08, g);
    const starM = toon(0xf6d77e); cute(new T.CylinderGeometry(.24, .24, .06, 5), starM, -.75, 1.38, 1.5, 0, .05, g);
    for (let k = 0; k < 4; k++) ball(.4 + (k % 2) * .08, cream, -.6 + k * .4, 1.42 + (k % 2) * .1, -1.3, 1, .85, .7, g);
    ball(.04, dark, -.22, 1.52, -1.0, 1, .4, .4, g); ball(.04, dark, .22, 1.52, -1.0, 1, .4, .4, g);
    ball(.09, rose, -.38, 1.45, -1.0, 1, .6, .4, g); ball(.09, rose, .38, 1.45, -1.0, 1, .6, .4, g);
  }
  // Wardrobe (top-right): lavender cabinet, carved crest, doors ajar with shy glowing eyes.
  { const p = at(FURNITURE.wardrobe), g = new T.Group(); place(g, p.x + .1, 0, p.z - .25);
    rb(3.2, 3.5, 1.7, lav, 0, 1.95, 0, 0, .25, g);
    for (const s of [-1, 1]) ball(.26, honey, s * 1.35, .22, .55, 1, .8, 1, g);
    const crest = new T.Shape(); crest.moveTo(-1.7, 0); crest.quadraticCurveTo(-1.1, .9, 0, .55); crest.quadraticCurveTo(1.1, .9, 1.7, 0); crest.lineTo(-1.7, 0);
    cute(new T.ExtrudeGeometry(crest, { depth: .5, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2 }), lavDeep, 0, 3.65, -.25, 0, .03, g);
    decal(new T.CircleGeometry(.22, 5), flowerMat, 0, 4.0, .28, g);
    rb(1.4, 3.1, .12, toon(0xe6c7ee), -.75, 1.9, .9, 0, .08, g);
    rb(.12, 3.0, 1.3, toon(0xe6c7ee), 1.2, 1.9, 1.35, -.6, .05, g);
    rb(.7, 2.9, .05, dark, .55, 1.9, .86, 0, .02, g);
    const eye = toon(0xfff07a, { emissive: 0xffe14a, emissiveIntensity: 1.4 });
    ball(.09, eye, .42, 2.4, .9, .6, 1.2, .5, g); ball(.09, eye, .72, 2.4, .9, .6, 1.2, .5, g);
    for (const s of [-1, 1]) ball(.08, honey, s * .15 + .1, 1.9, .98, 1, 1, 1, g);
  }
  // Bookshelf (bottom-left): arched case with ivy, plush bunny and penguin, books and gift boxes.
  { const p = at(FURNITURE.shelf), g = new T.Group(); place(g, p.x - .3, 0, p.z, Math.PI / 2);
    const a = new T.Shape(); a.moveTo(-1.5, 0); a.lineTo(-1.5, 2.6); a.absarc(0, 2.6, 1.5, Math.PI, 0, true); a.lineTo(1.5, 0); a.lineTo(-1.5, 0);
    const inner = new T.Path(); inner.moveTo(-1.25, .25); inner.lineTo(1.25, .25); inner.lineTo(1.25, 2.6); inner.absarc(0, 2.6, 1.25, 0, Math.PI, false); inner.lineTo(-1.25, .25); a.holes.push(inner);
    cute(new T.ExtrudeGeometry(a, { depth: 1.1, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2, curveSegments: 16 }), honey, 0, 0, -.55, 0, .03, g);
    rb(2.6, 3.9, .1, toon(0xe8c79a), 0, 2.0, -.5, 0, .04, g);
    for (let k = 0; k < 3; k++) rb(2.5, .12, 1, honeyDark, 0, .9 + k * 1.05, 0, 0, .04, g);
    const bookC = [0xc9b2ff, 0xf2a7bf, 0xf6d77e, 0xa9e3c9, 0xd9b8e4];
    for (let i = 0; i < 7; i++) rb(.22, .78 - (i % 3) * .08, .7, toon(bookC[i % 5]), -1.0 + i * .26, 1.38, .05, 0, .04, g);
    for (let i = 0; i < 2; i++) { cyl(.38, .38, .4, toon(i ? 0xa9e3c9 : 0xf2a7bf), -.6 + i * .9, .37 + .2, .1, g); rb(.85, .08, .1, cream, -.6 + i * .9, .79, .45, 0, .03, g); }
    const bunny = new T.Group(); place(bunny, -.45, 2.3, .15, 0, g);
    ball(.32, toon(0xf7c9d8), 0, .25, 0, 1, 1, 1, bunny); ball(.28, toon(0xf7c9d8), 0, .72, 0, 1, 1, 1, bunny);
    for (const s of [-1, 1]) ball(.09, toon(0xf7c9d8), s * .12, 1.15, 0, .8, 2.2, .6, bunny);
    ball(.035, dark, -.09, .76, .25, 1, 1, .5, bunny); ball(.035, dark, .09, .76, .25, 1, 1, .5, bunny); ball(.1, lavDeep, 0, .5, .25, 1.4, .5, .5, bunny);
    const peng = new T.Group(); place(peng, .55, 2.25, .15, 0, g);
    ball(.34, toon(0x9a7cc4), 0, .32, 0, 1, 1.1, 1, peng); ball(.22, cream, 0, .3, .18, 1, 1.2, .5, peng);
    ball(.035, dark, -.1, .52, .3, 1, 1, .5, peng); ball(.035, dark, .1, .52, .3, 1, 1, .5, peng); ball(.07, butter, 0, .44, .33, 1.2, .6, .8, peng);
    const starM = toon(0xf6d77e); cute(new T.CylinderGeometry(.24, .24, .08, 5), starM, .2, 3.45, .2, 0, .05, g).rotation.x = Math.PI / 2;
    for (let k = 0; k < 6; k++) ball(.2 + (k % 2) * .06, leaf, -1.5 + (k % 2) * .2, 3.9 - k * .5, .4, 1.2, .8, .6, g);
  }
  // Desk (bottom-right): moon lamp, book stack, chair, pinned notes.
  const desk = at(FURNITURE.desk);
  { const g = new T.Group(); place(g, desk.x + .3, 0, desk.z + .1, -Math.PI / 2);
    rb(3.0, .22, 1.7, honey, 0, 1.55, 0, 0, .1, g);
    for (const [ox, oz] of [[-1.3, -.7], [1.3, -.7], [-1.3, .7], [1.3, .7]]) cyl(.12, .1, 1.45, honeyDark, ox, .74, oz, g);
    rb(2.8, .5, .12, toon(0xe6c7ee), 0, 2.3, -.8, 0, .05, g);
    for (let k = 0; k < 3; k++) decal(new T.PlaneGeometry(.35, .4), toon([0xf2a7bf, 0xa9e3c9, 0xf6d77e][k]), -.8 + k * .5, 2.35, -.72, g);
    const bookC = [0xa9e3c9, 0xf2a7bf, 0xc9b2ff, 0xf6d77e];
    for (let i = 0; i < 5; i++) rb(1.0 - (i % 2) * .1, .2, .7, toon(bookC[i % 4]), .8, 1.77 + i * .21, .1, (i * .3) % .3 - .15, .05, g);
    const moon = toon(0xfff1a8, { emissive: 0xffd36a, emissiveIntensity: 1.5 });
    cyl(.28, .32, .14, rose, -.6, 1.73, -.2, g); rb(.08, .5, .08, honeyDark, -.6, 2.0, -.2, 0, .03, g);
    const crescent = new T.Shape(); crescent.absarc(0, 0, .5, .5, Math.PI * 2 - .5, false); crescent.absarc(.28, 0, .38, Math.PI * 2 - .9, .9, true);
    cute(new T.ExtrudeGeometry(crescent, { depth: .2, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 2, curveSegments: 20 }), moon, -.6, 2.55, -.3, 0, .04, g);
    const chair = new T.Group(); place(chair, -.3, 0, 1.4, Math.PI, g);
    rb(1.1, .14, 1.0, honey, 0, .95, 0, 0, .06, chair); rb(1.0, .16, .9, lavDeep, 0, 1.08, 0, 0, .08, chair);
    for (const [ox, oz] of [[-.45, -.4], [.45, -.4], [-.45, .4], [.45, .4]]) cyl(.07, .07, .95, honeyDark, ox, .47, oz, chair);
    const back = new T.Shape(); back.moveTo(-.5, 0); back.lineTo(-.5, .8); back.quadraticCurveTo(0, 1.25, .5, .8); back.lineTo(.5, 0); back.lineTo(-.5, 0);
    const bh = new T.Path(); bh.absarc(0, .62, .17, 0, Math.PI * 2, false); back.holes.push(bh);
    cute(new T.ExtrudeGeometry(back, { depth: .12, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), honey, 0, 1.0, .42, 0, .03, chair);
  }

  // --- Light: warm pools at the door and lamp, cool spill elsewhere; point lights on high tiers.
  const pool = (inner, size, x, z) => {
    const m = keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, s) => glow(g, s, inner, 'rgba(0,0,0,0)'))), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    const p = flat(new T.PlaneGeometry(size, size), m, x, .05, z); p.renderOrder = 2; return p;
  };
  pool('rgba(255,190,100,.85)', 9, exit.x, exit.z + 2.6);
  pool('rgba(255,184,104,.8)', 10, desk.x - 1.8, desk.z - .6);
  pool('rgba(150,150,255,.32)', 7, winX, wx(2) + 1.6);
  if (quality.shadows) {
    const door = new T.PointLight(0xffc06a, 24, 12, 1.6); door.position.set(exit.x, 1.6, exit.z + 1.2); root.add(door);
    const lamp = new T.PointLight(0xffb45a, 22, 11, 1.6); lamp.position.set(desk.x - .5, 3, desk.z); root.add(lamp);
  }

  // --- Grounding: contact shadows and wall-base occlusion.
  const blobMat = keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, n) => glow(g, n, 'rgba(46,26,72,.6)', 'rgba(46,26,72,0)'))), transparent: true, depthWrite: false }));
  for (const [key, [w, d]] of [['bed', [4.4, 5.6]], ['wardrobe', [4.2, 3]], ['shelf', [2.8, 4.2]], ['desk', [3.2, 4.4]]]) {
    const p = at(FURNITURE[key]); const m = flat(new T.PlaneGeometry(w, d), blobMat, p.x, .036, p.z); m.renderOrder = 1;
  }
  const aoTex = keep(canvasTexture(T, 64, (g, n) => { const r = g.createLinearGradient(0, 0, 0, n); r.addColorStop(0, 'rgba(60,34,86,.5)'); r.addColorStop(1, 'rgba(60,34,86,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }));
  aoTex.wrapS = aoTex.wrapT = T.ClampToEdgeWrapping;
  const aoMat = keep(new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!room(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (room(c + dc, r + dr)) continue;
      const m = new T.Mesh(keep(new T.PlaneGeometry(CELL, 1.4)), aoMat);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(-dc, -dr) + Math.PI);
      m.position.set(wx(c) + dc * (HALF - .9), .034, wx(r) + dr * (HALF - .9)); m.renderOrder = 1; root.add(m);
    }
  }

  // --- Starry void with drifting clouds (static under reduced motion).
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const starMat = keep(new T.SpriteMaterial({ map: keep(canvasTexture(T, 64, starSprite)), transparent: true, depthWrite: false, fog: false }));
  const twinkles = [];
  for (let i = 0; i < 80; i++) {
    const a = i * 2.39996, r = 24 + ((i * .618) % 1) * 40;
    const s = new T.Sprite(starMat.clone()); keep(s.material); s.material.color.set([0xfff3c4, 0xffd9ec, 0xe2d6ff][i % 3]);
    place(s, Math.cos(a) * r, -4 + (i % 9) * 1.3, Math.sin(a) * r + 4);
    const k = .6 + (i % 5) * .3; s.scale.setScalar(k); twinkles.push({ s, k, p: i * .7 });
  }
  const cloudMat = keep(new T.SpriteMaterial({ map: keep(canvasTexture(T, 128, cloudSprite)), transparent: true, depthWrite: false, fog: false }));
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + .3, r = 26 + (i % 3) * 6;
    const s = new T.Sprite(cloudMat); place(s, Math.cos(a * 2.6) * r, -5 - (i % 3), Math.sin(a * 2.6) * r + 4);
    s.scale.set(16 + (i % 3) * 4, 8 + (i % 2) * 2, 1); clouds.push({ s, x: s.position.x, p: i });
  }

  let t = 0;
  return {
    group: root,
    update(dt = 0) {
      if (calm) return;
      t += dt;
      for (const w of twinkles) w.s.scale.setScalar(w.k * (.75 + .25 * Math.sin(t * 2.2 + w.p)));
      for (const c of clouds) c.s.position.x = c.x + Math.sin(t * .08 + c.p) * 3;
    },
    dispose() {
      root.removeFromParent();
      for (const o of owned) o.dispose?.();
      for (const o of hidden) o.visible = true;
    },
  };
}
