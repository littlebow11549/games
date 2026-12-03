// Experimental 1-0 dressing ("dorm adrift in a pastel dream"): visual layer only.
// Collision, spawns and the maze graph still come from the story maze; this module just
// paints around the same walkable cells. Loaded only with ?scene=claude.
const CELL = 4.6, HALF = CELL / 2;
// Locked art direction (decide before modelling, per the 4-step visual pipeline):
//   palette 60% cream-honey wood / 30% lavender / 10% mint-butter-pink accents;
//   materials: felt & plush, rounded lacquered wood, candy plastic;
//   banned: neon purple, pure black, large pure-white areas, saturated blue;
//   light: cool night fill, warm focal pools only at the desk lamp and exit door, cool moon window.
const INK = 0x4b3566; // shared cartoon outline colour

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

const planks = (g, s) => {
  const rows = 6, h = s / rows;
  for (let i = 0; i < rows; i++) {
    g.fillStyle = i % 2 ? '#f3d6b0' : '#ecca9f'; g.fillRect(0, i * h, s, h);
    g.fillStyle = 'rgba(176,112,90,.35)'; g.fillRect(0, i * h, s, 3);
    const seam = ((i * 97) % 5 + 1) * s / 6; g.fillRect(seam, i * h, 3, h);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, i * h + 4, s, 3);
  }
  g.fillStyle = 'rgba(255,170,190,.45)';
  for (let i = 0; i < 7; i++) { star(g, (i * 71) % s, (i * 113) % s, 6); g.fill(); }
};

const rug = (g, s) => {
  const c = s / 2;
  g.clearRect(0, 0, s, s);
  g.fillStyle = '#7d6bd6'; g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
  // scalloped pastel edge
  g.fillStyle = '#ffd6ea';
  for (let i = 0; i < 28; i++) { const a = i * Math.PI * 2 / 28; g.beginPath(); g.arc(c + Math.cos(a) * c * .93, c + Math.sin(a) * c * .93, c * .075, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#7d6bd6'; g.beginPath(); g.arc(c, c, c * .86, 0, Math.PI * 2); g.fill();
  const tones = ['#fff3b0', '#ffc6e0', '#b9f3e4'];
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996, r = c * (.42 + .38 * ((i * .618) % 1));
    g.fillStyle = tones[i % 3]; star(g, c + Math.cos(a) * r, c + Math.sin(a) * r, s * (.02 + (i % 3) * .008)); g.fill();
  }
  // sleepy crescent moon with blush
  g.fillStyle = '#fff1a8'; g.beginPath(); g.arc(c, c, s * .2, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7d6bd6'; g.beginPath(); g.arc(c + s * .1, c - s * .05, s * .17, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#4b3566'; g.lineWidth = s * .012; g.lineCap = 'round';
  g.beginPath(); g.arc(c - s * .1, c - s * .01, s * .025, .15 * Math.PI, .85 * Math.PI); g.stroke();
  g.beginPath(); g.arc(c - s * .06, c + s * .09, s * .03, .2 * Math.PI, .8 * Math.PI); g.stroke();
  g.fillStyle = 'rgba(255,120,160,.7)'; g.beginPath(); g.ellipse(c - s * .14, c + s * .06, s * .03, s * .018, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff3b0'; g.font = `${s * .05}px sans-serif`;
  for (const [x, y, k] of [[.7, .3, 1], [.76, .38, .7], [.82, .45, .5]]) { g.globalAlpha = k; star(g, s * x, s * y, s * .03 * k); g.fill(); }
  g.globalAlpha = 1;
};

const paper = (g, s) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(125,107,214,.35)';
  for (let i = 0; i < 7; i++) g.fillRect(s * .14, s * (.22 + i * .09), s * (.5 + ((i * 13) % 5) / 14), s * .02);
  g.strokeStyle = '#ff6f91'; g.lineWidth = s * .04; g.lineCap = 'round';
  g.beginPath(); g.moveTo(s * .7, s * .12); g.lineTo(s * .86, s * .28); g.moveTo(s * .86, s * .12); g.lineTo(s * .7, s * .28); g.stroke();
};

const glow = (g, s, inner, outer) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, inner); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, s, s);
};

const starSprite = (g, s) => {
  glow(g, s, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)');
  g.fillStyle = '#ffffff'; star(g, s / 2, s / 2, s * .3, .5); g.fill();
};

export function dressDreamDorm(T, scene, { maze, sun, quality = {}, rows }) {
  const root = new T.Group(); root.name = 'Dream dorm | experimental 1-0';
  scene.add(root);
  const owned = [];
  const keep = x => (owned.push(x), x);
  const toon = (color, extra = {}) => keep(new T.MeshToonMaterial({ color, ...extra }));
  const inkMat = keep(new T.MeshBasicMaterial({ color: INK, side: T.BackSide }));
  const shadows = !!quality.shadows;
  const outlines = quality.shadows !== false;
  const place = (m, x, y, z, ry = 0, parent = root) => { m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  // Cartoon mesh: rounded shape + inverted-hull ink outline (closed primitives only).
  const cute = (geo, material, x, y, z, ry = 0, ink = .045, parent = root) => {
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
  const rb = (w, h, d, material, x, y, z, ry = 0, r = .18) => cute(roundBox(w, h, d, r), material, x, y, z, ry);
  const ball = (r, material, x, y, z, sx = 1, sy = 1, sz = 1, parent = root) => { const g = cute(new T.SphereGeometry(r, 18, 14), material, x, y, z, 0, .06, parent); g.scale.set(sx, sy, sz); return g; };
  const flat = (geo, material, x, y, z, a = 0) => { const m = new T.Mesh(keep(geo), material); m.rotation.set(-Math.PI / 2, 0, a); m.receiveShadow = true; place(m, x, y, z); m.rotation.y = 0; m.rotation.set(-Math.PI / 2, 0, a); return m; };

  // --- Mood: pastel dream night; soft, bright fill so colours stay candy-like.
  const night = new T.Color(0x2b2458);
  scene.background = night; scene.fog = new T.Fog(night, 34, 80);
  const hemi = sun.parent?.children.find(o => o.isHemisphereLight);
  if (hemi) { hemi.color.set(0xd4d2ff); hemi.groundColor.set(0x5b4a8c); hemi.intensity = 1.05; }
  sun.color.set(0xc9d2ff); sun.intensity = .85;
  const hidden = [];
  sun.parent?.children.forEach(o => { if (!o.isLight && o.visible) { o.visible = false; hidden.push(o); } });

  const N = rows.length, C = Math.floor(N / 2);
  const wx = col => (col - C) * CELL;
  const walk = (c, r) => r >= 0 && c >= 0 && r < N && c < N && rows[r][c] !== '#';
  const start = maze.start || { x: 0, z: 0 };
  const exit = maze.exit || { x: 0, z: wx(0) };

  // --- Floating island floor with a rounded candy edge.
  const floorMat = toon(0xffffff, { map: keep(canvasTexture(T, 256, planks)) });
  const edgeMat = toon(0xb79be8), edgeDark = toon(0x8a6fcf);
  const platform = new Set();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (walk(c, r))
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) platform.add(`${c + dc},${r + dr}`);
  for (const key of platform) {
    const [c, r] = key.split(',').map(Number);
    const tile = flat(new T.PlaneGeometry(CELL, CELL), floorMat, wx(c), .012, wx(r));
    const uv = tile.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + c) * .8, (uv.getY(i) - r) * .8);
    for (const [dc, dr, ry] of [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]]) {
      if (platform.has(`${c + dc},${r + dr}`)) continue;
      rb(CELL + .3, .9, .7, edgeMat, wx(c) + dc * HALF, -.4, wx(r) + dr * HALF, ry, .3);
      rb(CELL - .2, .9, .5, edgeDark, wx(c) + dc * (HALF + .05), -1.25, wx(r) + dr * (HALF + .05), ry, .25);
    }
  }

  // --- Room outline: mint wainscot with a rounded cream cap, fairy lights and bunting.
  const wallMat = toon(0xb9a8e0), capMat = toon(0xfff1dc);
  const bulbCols = [0xffe17a, 0xff9fc6, 0x9fe8ff, 0xc9a8ff];
  const bulbMats = bulbCols.map(c => toon(c, { emissive: c, emissiveIntensity: .9 }));
  const flagMats = [0xff9fc6, 0xffe17a, 0x9fe8ff, 0xb7f0a6].map(c => keep(new T.MeshToonMaterial({ color: c, side: T.DoubleSide })));
  const bulbGeo = keep(new T.SphereGeometry(.11, 10, 8)), flagGeo = keep(new T.BufferGeometry());
  flagGeo.setAttribute('position', new T.Float32BufferAttribute([-.22, 0, 0, .22, 0, 0, 0, -.42, 0], 3)); flagGeo.computeVertexNormals();
  const bulbs = [];
  let n = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!walk(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (walk(c + dc, r + dr)) continue;
      const x = wx(c) + dc * HALF, z = wx(r) + dr * HALF, ry = dc ? Math.PI / 2 : 0;
      rb(CELL + .45, .8, .42, wallMat, x, .4, z, ry, .16);
      rb(CELL + .55, .16, .62, capMat, x, .86, z, ry, .07);
      for (let k = 0; k < 5; k++) {
        const off = (k - 2) * CELL / 5 + CELL / 10, bx = x + (dc ? 0 : off), bz = z + (dc ? off : 0);
        const bulb = new T.Mesh(bulbGeo, bulbMats[(n + k) % 4]); place(bulb, bx, 1.12 + Math.sin(k * 1.3) * .05, bz); bulbs.push(bulb);
        const flag = new T.Mesh(flagGeo, flagMats[(n + k) % 4]); place(flag, bx + (dc ? 0 : CELL / 10), 1.08, bz + (dc ? CELL / 10 : 0), ry);
      }
      n++;
    }
  }

  // --- Rug under the start cell.
  const rugMesh = flat(new T.CircleGeometry(4.2, 48), keep(new T.MeshToonMaterial({ map: keep(canvasTexture(T, 512, rug)), transparent: true })), start.x, .03, start.z);
  rugMesh.castShadow = false;

  // --- Furniture hugging the outline, tall enough to peek over the half-walls.
  const pink = toon(0xffb3d1), pinkDeep = toon(0xff86b5), cream = toon(0xfff4e2), lilac = toon(0xc9b2ff), mint = toon(0xa8ecd7),
    butter = toon(0xffe39a), sky = toon(0xa9dcff), brown = toon(0xd79a6b), brownDeep = toon(0xa86d4c), dark = toon(0x2a2050), white = toon(0xffffff);
  // Bed (west): cloud headboard, puffy quilt, cloud pillow, teddy bear.
  const bx = wx(2) + .55, bz = wx(2);
  rb(3, .8, 7.2, pink, bx, .42, bz, 0, .3);
  rb(2.9, .55, 6.4, lilac, bx, .98, bz + .35, 0, .26);
  for (let i = 0; i < 3; i++) ball(.75, lilac, bx + (i - 1) * .9, 1.15, bz + 1.6, 1, .45, 1.4);
  for (let i = 0; i < 4; i++) ball(.62 + (i % 2) * .15, cream, bx - .9 + i * .6, 2.1 + (i % 2) * .35, bz - 3.55, 1, 1, .5);
  ball(.62, cream, bx, 1.45, bz - 2.6, 1.6, .55, 1);
  const bear = new T.Group(); place(bear, bx + .55, 1.3, bz - 1.2, -.5);
  ball(.5, brown, 0, .45, 0, 1, 1.1, 1, bear); ball(.42, brown, 0, 1.15, 0, 1, 1, 1, bear);
  ball(.16, brown, -.3, 1.48, 0, 1, 1, 1, bear); ball(.16, brown, .3, 1.48, 0, 1, 1, 1, bear);
  ball(.15, cream, 0, 1.07, .34, 1.2, .9, .7, bear); ball(.05, dark, -.14, 1.22, .36, 1, 1, 1, bear); ball(.05, dark, .14, 1.22, .36, 1, 1, 1, bear);
  ball(.11, pinkDeep, 0, .9, .38, 1.6, .6, .5, bear);
  // Desk (east): moon lamp, wobbly candy book towers, smiling alarm clock.
  const dx = wx(6) - .25, dz = wx(2) - .8;
  rb(2.6, .3, 5, mint, dx, 1.5, dz, 0, .12);
  for (const [ox, oz] of [[-1, -2.1], [1, -2.1], [-1, 2.1], [1, 2.1]]) rb(.32, 1.4, .32, cream, dx + ox, .72, dz + oz, 0, .12);
  const moonLamp = toon(0xfff3a6, { emissive: 0xffd76a, emissiveIntensity: 1.2 });
  rb(.2, 1.3, .2, cream, dx + .3, 2.25, dz - 1.6, 0, .08);
  ball(.62, moonLamp, dx + .3, 3.1, dz - 1.6);
  const bookCols = [pinkDeep, sky, butter, mint, lilac];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 6 + s * 2; i++)
    rb(1.1 + (i % 2) * .15, .24, 1.4, bookCols[(i + s) % 5], dx - .4 + s * .1, 1.8 + i * .26, dz + .7 + s * 1.5, (i * .37) % .5 - .25, .06);
  const clock = new T.Group(); place(clock, dx - .55, 2.2, dz - .3, -.4);
  cute(new T.CylinderGeometry(.55, .55, .32, 22), toon(0xff8fae), 0, 0, 0, 0, .06, clock).rotation.x = Math.PI / 2;
  const face = new T.Mesh(keep(new T.CircleGeometry(.42, 22)), white); face.position.z = .17; clock.add(face);
  ball(.05, dark, -.14, .06, .19, 1, 1, .4, clock); ball(.05, dark, .14, .06, .19, 1, 1, .4, clock);
  ball(.15, butter, -.38, .5, 0, 1, 1, 1, clock); ball(.15, butter, .38, .5, 0, 1, 1, 1, clock);
  // Shelf with plush toys (south-west) and a wardrobe left ajar with shy eyes (south-east).
  const shx = wx(2) + 1, shz = wx(6) - .2;
  rb(1.3, 3, 4.2, butter, shx, 1.5, shz, 0, .2); // banned palette: no saturated blue under the cool fill
  for (let k = 0; k < 2; k++) rb(1.35, .14, 4.1, cream, shx + .05, 1.1 + k * 1.05, shz, 0, .05);
  ball(.38, pink, shx + .2, 1.55, shz - 1.1); ball(.38, butter, shx + .2, 1.55, shz + .1); ball(.38, mint, shx + .2, 2.6, shz - .5);
  ball(.12, pink, shx + .2, 1.95, shz - 1.3); ball(.12, pink, shx + .2, 1.95, shz - .9);
  const wdx = wx(6) - .75, wdz = wx(6) - .2;
  rb(1.5, 3.4, 3.8, lilac, wdx, 1.7, wdz, 0, .25);
  rb(.1, 2.9, 1.5, dark, wdx - .76, 1.75, wdz - .85, 0, .04);
  rb(.14, 2.9, 1.6, cream, wdx - 1.35, 1.75, wdz - 1.35, -.7, .06);
  const eye = toon(0xfff07a, { emissive: 0xffe14a, emissiveIntensity: 1.2 });
  ball(.12, eye, wdx - .82, 2.3, wdz - 1.05, .4, 1.3, 1); ball(.12, eye, wdx - .82, 2.3, wdz - .65, .4, 1.3, 1);

  // --- Exit door (north): rounded pastel door with warm light pouring out.
  const doorZ = exit.z - HALF + .2;
  rb(3.4, 4.2, .5, pink, exit.x, 2.1, doorZ - .35, 0, .3);
  rb(2.4, 3.5, .2, toon(0xfff6d6, { emissive: 0xffe0a0, emissiveIntensity: 1.5 }), exit.x, 1.85, doorZ - .05, 0, .12);
  rb(.2, 3.5, 2.3, butter, exit.x - 1.15, 1.85, doorZ + .9, .9, .1);
  ball(.13, pinkDeep, exit.x - .55, 1.8, doorZ + 1.75);
  const doorStar = new T.Mesh(keep(new T.CircleGeometry(.5, 5)), toon(0xffe17a, { emissive: 0xffd040, emissiveIntensity: 1 }));
  place(doorStar, exit.x, 4.55, doorZ - .05);

  // --- Window (south dead end): round moon window with candy curtains.
  const winZ = wx(N - 2) + HALF - .1;
  rb(4.2, 3.8, .4, cream, start.x, 2.4, winZ + .5, 0, .4);
  const pane = new T.Mesh(keep(new T.CircleGeometry(1.45, 32)), keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, s) => glow(g, s, '#8f86e8', '#3b2f73'))) })));
  place(pane, start.x, 2.5, winZ + .28, Math.PI);
  ball(.5, toon(0xfff3a6, { emissive: 0xffe58a, emissiveIntensity: 1.1 }), start.x + .5, 2.95, winZ + .2, 1, 1, .3);
  for (const s of [-1, 1]) { rb(.85, 3.4, .3, pink, start.x + s * 2.45, 2.25, winZ, 0, .35); ball(.2, butter, start.x + s * 2.45, 1.6, winZ - .2); }

  // --- Light pools (additive, no real-time lights).
  const pool = (inner, size, x, z) => {
    const m = keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, s) => glow(g, s, inner, 'rgba(0,0,0,0)'))), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    const p = flat(new T.PlaneGeometry(size, size), m, x, .05, z); return p;
  };
  pool('rgba(255,186,104,.78)', 11, dx - 3, dz - 1.4);
  pool('rgba(255,214,140,.8)', 8, exit.x, exit.z + 1.6);
  pool('rgba(150,170,255,.45)', 8, start.x, winZ - 2.8);
  if (quality.shadows) { // one warm point light at the desk lamp; skipped on the lowest tier
    const lamp = new T.PointLight(0xffb45a, 26, 13, 1.6); lamp.position.set(dx + .3, 3.4, dz - 1.6); root.add(lamp);
    const door = new T.PointLight(0xffd28a, 14, 9, 1.6); door.position.set(exit.x, 2.4, exit.z + .6); root.add(door);
  }

  // --- Grounding (flaw 3: floating objects): soft contact shadows and wall-base occlusion.
  const blobTex = keep(canvasTexture(T, 128, (g, n) => glow(g, n, 'rgba(38,22,64,.62)', 'rgba(38,22,64,0)')));
  const blobMat = keep(new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  const blob = (x, z, w, d, a = 0) => { const m = flat(new T.PlaneGeometry(w, d), blobMat, x, .036, z, a); m.renderOrder = 1; return m; };
  blob(bx, bz, 4.2, 8.6); blob(dx, dz, 3.6, 6.2); blob(shx, shz, 2.2, 5.2); blob(wdx, wdz, 2.4, 4.8);
  blob(exit.x, doorZ + .4, 4, 1.6); blob(start.x, winZ - .2, 5, 1.4); blob(bx + .55, bz - 1.2, 1.4, 1.4);
  const aoTex = keep(canvasTexture(T, 64, (g, n) => { const r = g.createLinearGradient(0, 0, 0, n); r.addColorStop(0, 'rgba(46,28,78,.5)'); r.addColorStop(1, 'rgba(46,28,78,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }));
  aoTex.wrapS = aoTex.wrapT = T.ClampToEdgeWrapping;
  const aoMat = keep(new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!walk(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (walk(c + dc, r + dr)) continue;
      // strip runs along the wall, dark at the wall and fading toward the room
      const m = new T.Mesh(keep(new T.PlaneGeometry(CELL, 1.3)), aoMat);
      m.rotation.set(-Math.PI / 2, 0, Math.atan2(-dc, -dr) + Math.PI);
      m.position.set(wx(c) + dc * (HALF - .85), .034, wx(r) + dr * (HALF - .85)); m.renderOrder = 1; root.add(m);
    }
  }

  // --- Floor stories (flat, no collision): papers, bunny slippers, star stickers.
  const paperMat = keep(new T.MeshToonMaterial({ map: keep(canvasTexture(T, 128, paper)), side: T.DoubleSide }));
  for (const [x, z, a] of [[-4.6, -9.6, .4], [4.2, -7.6, -.6], [-4, 6.8, 1.1], [4.4, 9.4, .2], [5.2, 2.6, 2.1]])
    flat(new T.PlaneGeometry(1.1, 1.4), paperMat, start.x + x, .04, start.z + z, a);
  for (const [ox, a] of [[-2.9, .3], [-2.1, -.2]]) {
    const sx = start.x + ox, sz = start.z + 3.8;
    ball(.3, white, sx, .14, sz, 1, .45, 1.6); ball(.09, pink, sx - .1, .38, sz - .35, .6, 1.8, .6); ball(.09, pink, sx + .1, .38, sz - .35, .6, 1.8, .6);
  }
  const stickerMat = keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 64, starSprite)), color: 0xffd36e, transparent: true, depthWrite: false }));
  for (const [x, z] of [[3.6, -3.2], [-5.2, -1.6], [2.4, 5.8], [-1.4, -6.4]]) flat(new T.PlaneGeometry(.9, .9), stickerMat, start.x + x, .05, start.z + z);

  // --- Counting sheep, chubby stars and a few loose exam papers drifting in the void.
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const drifting = [];
  const wool = toon(0xffffff), face2 = toon(0x5a4a7a);
  const sheepCount = quality.shadows ? 7 : 4;
  for (let i = 0; i < sheepCount; i++) {
    const a = i * 2.39996 + .4, r = 18 + (i % 3) * 3.5;
    const sheep = new T.Group(); place(sheep, Math.cos(a) * r, 2 + (i % 3), Math.sin(a) * r * 1.15);
    for (let k = 0; k < 5; k++) ball(.42, wool, Math.cos(k * 1.26) * .35, Math.sin(k * 2.1) * .12, Math.sin(k * 1.26) * .3, 1, 1, 1, sheep);
    ball(.28, face2, .55, .12, 0, 1.1, 1, .9, sheep);
    for (const [lx, lz] of [[-.25, -.18], [.25, -.18], [-.25, .18], [.25, .18]]) ball(.08, face2, lx, -.42, lz, 1, 1.8, 1, sheep);
    drifting.push({ o: sheep, a, r, s: .035 + (i % 3) * .012, y: sheep.position.y, bob: 1.2 + i * .3 });
  }
  const starMat = keep(new T.SpriteMaterial({ map: keep(canvasTexture(T, 64, starSprite)), transparent: true, depthWrite: false, fog: false }));
  const starTints = [0xfff3a6, 0xffc6e0, 0xb9f3e4, 0xd8c8ff];
  const twinkles = [];
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996, r = 20 + ((i * .618) % 1) * 38;
    const s = new T.Sprite(starMat.clone()); keep(s.material); s.material.color.set(starTints[i % 4]);
    place(s, Math.cos(a) * r, -3 + (i % 9) * 1.2, Math.sin(a) * r);
    const k = .7 + (i % 5) * .35; s.scale.setScalar(k); twinkles.push({ s, k, p: i * .7 });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.7 + 1, r = 21 + i * 2;
    const p = new T.Mesh(keep(new T.PlaneGeometry(1.1, 1.4)), paperMat); place(p, Math.cos(a) * r, 2 + i * .7, Math.sin(a) * r);
    drifting.push({ o: p, a, r, s: .05, y: p.position.y, bob: .9, spin: true });
  }

  let t = 0;
  return {
    group: root,
    update(dt = 0) {
      if (calm) return;
      t += dt;
      for (const d of drifting) {
        const a = d.a + t * d.s;
        d.o.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * d.bob + d.a) * .4, Math.sin(a) * d.r * 1.15);
        d.o.rotation.y = -a + (d.spin ? t : Math.PI / 2);
        if (d.spin) d.o.rotation.x = Math.sin(t + d.a) * .6;
      }
      for (const w of twinkles) w.s.scale.setScalar(w.k * (.75 + .25 * Math.sin(t * 2.2 + w.p)));
      for (let i = 0; i < bulbs.length; i++) bulbs[i].material.emissiveIntensity = .6 + .4 * (.5 + .5 * Math.sin(t * 2 + i * .9));
    },
    dispose() {
      root.removeFromParent();
      for (const o of owned) o.dispose?.();
      for (const o of hidden) o.visible = true;
    },
  };
}
