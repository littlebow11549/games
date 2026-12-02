// Experimental 1-0 dressing ("dorm adrift in the dark"): visual layer only. Collision,
// spawns and the maze graph still come from the story maze; this module just paints
// around the same walkable cells. Loaded only with ?scene=claude.
const CELL = 4.6, HALF = CELL / 2;

function canvasTexture(T, size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
  return t;
}

const planks = (g, s) => {
  const rows = 8, h = s / rows;
  for (let i = 0; i < rows; i++) {
    const tone = 0.9 + ((i * 37) % 7) / 40;
    g.fillStyle = `rgb(${Math.round(226 * tone)},${Math.round(178 * tone)},${Math.round(128 * tone)})`;
    g.fillRect(0, i * h, s, h);
    g.fillStyle = 'rgba(120,70,45,.22)';
    for (let k = 0; k < 5; k++) g.fillRect(0, i * h + 4 + k * (h / 5), s, 1.2);
    g.fillStyle = 'rgba(70,38,32,.55)'; g.fillRect(0, i * h, s, 2.4);
    const seam = ((i * 97) % 5 + 1) * s / 6; g.fillRect(seam, i * h, 2.4, h);
  }
};

const rug = (g, s) => {
  const c = s / 2;
  g.clearRect(0, 0, s, s);
  g.fillStyle = '#3b2f6b'; g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#f2c96b'; g.lineWidth = s * .025; g.beginPath(); g.arc(c, c, c * .9, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(242,201,107,.45)'; g.lineWidth = s * .012; g.beginPath(); g.arc(c, c, c * .78, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#ffe39a';
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, r = c * (.18 + .55 * ((i * .618) % 1)), x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, k = s * (.012 + (i % 3) * .006);
    g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? k * .42 : k * 1.4, aa = j * Math.PI / 4; g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } g.fill();
  }
  g.fillStyle = '#fff1c2'; g.beginPath(); g.arc(c, c, s * .06, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3b2f6b'; g.beginPath(); g.arc(c + s * .03, c - s * .015, s * .055, 0, Math.PI * 2); g.fill();
};

const paper = (g, s) => {
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(80,90,140,.35)';
  for (let i = 0; i < 9; i++) g.fillRect(s * .12, s * (.18 + i * .08), s * (.5 + ((i * 13) % 5) / 14), s * .018);
  g.strokeStyle = '#e04a4a'; g.lineWidth = s * .035; g.lineCap = 'round';
  g.beginPath(); g.moveTo(s * .7, s * .12); g.lineTo(s * .88, s * .3); g.moveTo(s * .88, s * .12); g.lineTo(s * .7, s * .3); g.stroke();
  g.beginPath(); g.arc(s * .25, s * .78, s * .08, 0, Math.PI * 2); g.stroke();
};

const glow = (g, s, inner, outer) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, inner); r.addColorStop(1, outer);
  g.fillStyle = r; g.fillRect(0, 0, s, s);
};

export function dressDreamDorm(T, scene, { maze, sun, quality = {}, rows }) {
  const root = new T.Group(); root.name = 'Dream dorm | experimental 1-0';
  scene.add(root);
  const owned = [];
  const keep = x => (owned.push(x), x);
  const mat = (o) => keep(new T.MeshToonMaterial(o));
  const shadows = !!quality.shadows;
  const add = (geo, material, x, y, z, ry = 0, parent = root) => {
    const m = new T.Mesh(keep(geo), material); m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = shadows; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d, material, x, y, z, ry = 0) => add(new T.BoxGeometry(w, h, d), material, x, y, z, ry);

  // --- Mood: indigo night with a warm desk lamp as the key light.
  const night = new T.Color(0x14122b);
  scene.background = night; scene.fog = new T.Fog(night, 30, 70);
  const hemi = sun.parent?.children.find(o => o.isHemisphereLight);
  if (hemi) { hemi.color.set(0xfff0e0); hemi.groundColor.set(0x4a3a6a); hemi.intensity = 1.35; }
  sun.color.set(0xd6dcff); sun.intensity = 1.35;
  // Hide the generic themed floor and props of buildWorld; keep its lights.
  const hidden = [];
  sun.parent?.children.forEach(o => { if (!o.isLight && o.visible) { o.visible = false; hidden.push(o); } });

  const N = rows.length, C = Math.floor(N / 2);
  const wx = col => (col - C) * CELL;
  const walk = (c, r) => r >= 0 && c >= 0 && r < N && c < N && rows[r][c] !== '#';

  // --- Floating platform: one cell beyond the walkable outline, edged like a cut slab.
  const plankTex = keep(canvasTexture(T, 256, planks, 1));
  const floorMat = mat({ map: plankTex });
  const slabMat = mat({ color: 0x4a2f3f });
  const platform = new Set();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (walk(c, r))
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) platform.add(`${c + dc},${r + dr}`);
  for (const key of platform) {
    const [c, r] = key.split(',').map(Number);
    const tile = add(new T.PlaneGeometry(CELL, CELL), floorMat, wx(c), 0.012, wx(r));
    tile.rotation.x = -Math.PI / 2; tile.castShadow = false;
    const uv = tile.geometry.attributes.uv; // world-aligned planks across tiles
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + c) * 0.9, (uv.getY(i) - r) * 0.9);
    for (const [dc, dr, ry] of [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]]) {
      if (platform.has(`${c + dc},${r + dr}`)) continue;
      const edge = add(new T.BoxGeometry(CELL, 1.6, .5), slabMat, wx(c) + dc * HALF, -.8, wx(r) + dr * HALF, ry);
      edge.castShadow = false;
    }
  }

  // --- Room outline: low half-walls exactly on the collision edges.
  const wallMat = mat({ color: 0xa8705a }), capMat = mat({ color: 0xfff1dc }), trimMat = mat({ color: 0x8f6fb3 }), skirt = mat({ color: 0x6e4438 });
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!walk(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (walk(c + dc, r + dr)) continue;
      const x = wx(c) + dc * HALF, z = wx(r) + dr * HALF, ry = dc ? Math.PI / 2 : 0;
      box(CELL + .5, .8, .44, wallMat, x, .4, z, ry);
      box(CELL + .56, .16, .56, skirt, x, .08, z, ry);
      box(CELL + .62, .1, .6, capMat, x, .85, z, ry);
      for (let k = -2; k <= 2; k++) { const off = k * CELL / 5; box(.06, .5, .5, skirt, x + (dc ? 0 : off), .45, z + (dc ? off : 0), ry); }
    }
  }

  // --- Rug under the start cell: the calm centre of the room.
  const start = maze.start || { x: 0, z: 0 };
  const rugMesh = add(new T.CircleGeometry(4.3, 48), keep(new T.MeshToonMaterial({ map: keep(canvasTexture(T, 512, rug)), transparent: true })), start.x, .03, start.z);
  rugMesh.rotation.x = -Math.PI / 2; rugMesh.castShadow = false;

  // --- Furniture sits in the wall cells, outside the walkable outline.
  const wood = mat({ color: 0x8a5a44 }), woodDark = mat({ color: 0x5b3a35 }), quilt = mat({ color: 0x6f7fd8 }),
    quiltHi = mat({ color: 0x9fb1ff }), pillow = mat({ color: 0xfff4dc }), metal = mat({ color: 0x8a8fa8 });
  // Bed (west), a rumpled quilt rising in waves.
  const bx = wx(2) + .3, bz = wx(2);
  box(3.4, .7, 7.4, wood, bx, .35, bz);
  box(3.2, .5, 7.1, pillow, bx, .95, bz);
  for (let i = 0; i < 5; i++) {
    const wave = add(new T.CylinderGeometry(.62, .62, 3.25, 12, 1, false, 0, Math.PI), i % 2 ? quiltHi : quilt, bx, 1.15, bz + .6 + (i - 2) * 1.1);
    wave.rotation.set(0, 0, Math.PI / 2); wave.scale.set(1, 1, .55 + (i % 3) * .12);
  }
  box(2.2, .45, 1.1, pillow, bx, 1.35, bz - 3);
  box(.35, 1.9, 7.4, woodDark, bx - 1.75, .95, bz);

  // Desk (east) with lamp, book towers and an alarm clock.
  const dx = wx(6) - .1, dz = wx(2) - 1;
  box(3, .2, 5.2, wood, dx, 1.55, dz);
  for (const [ox, oz] of [[-1.3, -2.4], [1.3, -2.4], [-1.3, 2.4], [1.3, 2.4]]) box(.22, 1.5, .22, woodDark, dx + ox, .75, dz + oz);
  const shade = mat({ color: 0xffe2a0, emissive: 0xffb84d, emissiveIntensity: 1.1 });
  box(.18, 1.2, .18, metal, dx + .6, 2.25, dz - 1.6);
  add(new T.ConeGeometry(.75, .8, 18, 1, true), shade, dx + .3, 2.8, dz - 1.6).rotation.z = .5;
  const bookCols = [0xe0605a, 0x5aa0e0, 0xf2c14e, 0x6cc18a, 0xb07ad8];
  for (let s = 0; s < 3; s++) for (let i = 0; i < 5 + s * 2; i++)
    box(1.1 + (i % 2) * .2, .22, 1.5, mat({ color: bookCols[(i + s) % 5] }), dx - .6 + s * .2, 1.77 + i * .23, dz + .6 + s * 1.3, (i * .37) % .4 - .2);
  const clock = add(new T.CylinderGeometry(.55, .55, .3, 20), mat({ color: 0xff6b6b }), dx - .2, 2.35, dz - .2);
  clock.rotation.set(Math.PI / 2, 0, .3);
  // Bookshelf (south-west) and wardrobe left ajar (south-east): the dark gap is the fear.
  const shx = wx(2) + .9, shz = wx(6) - .2;
  box(1.4, 3.2, 4.4, wood, shx, 1.6, shz);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++)
    box(.9, .75, .3, mat({ color: bookCols[(i + k * 2) % 5] }), shx + .15, .75 + k * 1.02, shz - 1.9 + i * .47);
  const wdx = wx(6) - .7, wdz = wx(6) - .2;
  box(1.6, 3.6, 4, woodDark, wdx, 1.8, wdz);
  box(.1, 3.2, 1.7, mat({ color: 0x0b0918 }), wdx - .82, 1.8, wdz - .9);
  const ajar = box(.12, 3.2, 1.8, wood, wdx - 1.4, 1.8, wdz - 1.35, -.7);
  ajar.castShadow = shadows;
  const eyes = mat({ color: 0xff5b6b, emissive: 0xff2a3a, emissiveIntensity: 1.4 });
  box(.05, .14, .14, eyes, wdx - .9, 2.4, wdz - .7); box(.05, .14, .14, eyes, wdx - .9, 2.4, wdz - .35);

  // --- Exit door (north): warm light spills from the gap, the way out of the dream.
  const exit = maze.exit || { x: 0, z: wx(0) };
  const doorZ = exit.z - HALF + .2;
  box(3.4, 4.2, .4, woodDark, exit.x, 2.1, doorZ - .3);
  box(2.4, 3.6, .2, mat({ color: 0xfff1c9, emissive: 0xffd68a, emissiveIntensity: 1.6 }), exit.x, 1.8, doorZ - .05);
  const doorLeaf = box(.18, 3.6, 2.3, wood, exit.x - 1.15, 1.8, doorZ + .9, .9);
  doorLeaf.castShadow = shadows;

  // --- Window (south dead end): moonlight in cool blue.
  const winZ = wx(N - 2) + HALF - .1;
  box(4.4, 3.8, .3, mat({ color: 0xf1e3cf }), start.x, 2.4, winZ + .5);
  const sky = add(new T.PlaneGeometry(3.6, 3), keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, s) => glow(g, s, '#4b5aa8', '#1a1840'))) })), start.x, 2.4, winZ + .3, Math.PI);
  sky.castShadow = false;
  add(new T.CircleGeometry(.62, 24), keep(new T.MeshBasicMaterial({ color: 0xfff6cf })), start.x + .7, 3.1, winZ + .28, Math.PI).castShadow = false;
  box(.2, 3.8, .45, trimMat, start.x - 2.2, 2.4, winZ + .3); box(.2, 3.8, .45, trimMat, start.x + 2.2, 2.4, winZ + .3);
  const curtain = mat({ color: 0xc46a8f });
  box(.8, 3.6, .25, curtain, start.x - 2.6, 2.3, winZ); box(.8, 3.6, .25, curtain, start.x + 2.6, 2.3, winZ);

  // --- Light pools on the floor (additive, no real-time lights).
  const pool = (inner, size, x, z) => {
    const m = keep(new T.MeshBasicMaterial({ map: keep(canvasTexture(T, 128, (g, s) => glow(g, s, inner, 'rgba(0,0,0,0)'))), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    const p = add(new T.PlaneGeometry(size, size), m, x, .05, z); p.rotation.x = -Math.PI / 2; p.castShadow = false; return p;
  };
  pool('rgba(255,190,110,.55)', 9, dx - 3.4, dz - 1.2);
  pool('rgba(255,214,140,.6)', 7, exit.x, exit.z + 1.2);
  pool('rgba(140,170,255,.4)', 7, start.x, winZ - 2.6);

  // --- Floor clutter: exam papers near the edges, never in the fighting lanes' centre.
  const paperTex = keep(canvasTexture(T, 128, paper));
  const paperMat = keep(new T.MeshToonMaterial({ map: paperTex, side: T.DoubleSide }));
  const litter = [[-4.6, -9.6, .4], [4.2, -7.4, -.6], [-3.9, 6.8, 1.1], [4.4, 9.4, .2], [-8.4, 1.2, -.3], [8.6, -1.4, .7], [5.2, 2.6, 2.1]];
  for (const [x, z, a] of litter) { const p = add(new T.PlaneGeometry(1.1, 1.4), paperMat, start.x + x, .04, start.z + z); p.rotation.set(-Math.PI / 2, 0, a); p.castShadow = false; }


  // Flat floor stories (no collision): slippers, a dropped backpack, a sock trail.
  const flat = (w, d, color, x, z, a) => { const m = add(new T.PlaneGeometry(w, d), mat({ color }), start.x + x, .045, start.z + z); m.rotation.set(-Math.PI / 2, 0, a); m.castShadow = false; return m; };
  flat(.5, 1, 0x6fb7a8, -2.8, 3.6, .3); flat(.5, 1, 0x6fb7a8, -2.1, 3.9, -.2);
  flat(1.4, 1.1, 0xd0574f, 3.6, -3.4, .5);
  for (let i = 0; i < 4; i++) flat(.35, .55, i % 2 ? 0xf2c14e : 0xffffff, 1.2 + i * .9, 5.4 + (i % 2) * .4, i * .7);
  const mat2 = add(new T.PlaneGeometry(3.2, 2), mat({ color: 0xc8574f }), exit.x, .035, exit.z + 3.4); mat2.rotation.x = -Math.PI / 2; mat2.castShadow = false;

  // --- Drifting papers and stars in the void around the room.
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const drifting = [];
  const flyers = (quality.shadows ? 16 : 9);
  for (let i = 0; i < flyers; i++) {
    const a = i * 2.39996, r = 19 + (i % 4) * 3.2;
    const p = add(new T.PlaneGeometry(1.2, 1.5), paperMat, Math.cos(a) * r, 1.5 + (i % 5) * 1.1, Math.sin(a) * r * 1.15);
    p.castShadow = false; drifting.push({ p, a, r, s: .05 + (i % 3) * .02, y: p.position.y, spin: .3 + (i % 4) * .2 });
  }
  const starGeo = keep(new T.BufferGeometry());
  const pts = [];
  for (let i = 0; i < 420; i++) { const a = i * 2.39996, r = 24 + ((i * .618) % 1) * 46; pts.push(Math.cos(a) * r, -6 - (i % 7), Math.sin(a) * r); }
  starGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const stars = new T.Points(starGeo, keep(new T.PointsMaterial({ color: 0xfff3c8, size: .28, sizeAttenuation: true, transparent: true, opacity: .9, fog: false })));
  root.add(stars);

  let t = 0;
  return {
    group: root,
    update(dt = 0) {
      if (calm) return;
      t += dt;
      for (const d of drifting) {
        const a = d.a + t * d.s;
        d.p.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * .8 + d.a) * .45, Math.sin(a) * d.r * 1.15);
        d.p.rotation.set(Math.sin(t * d.spin + d.a) * .6, a, Math.cos(t * d.spin) * .4);
      }
      stars.rotation.y = t * .01;
    },
    dispose() {
      root.removeFromParent();
      for (const o of owned) o.dispose?.();
      for (const o of hidden) o.visible = true;
    },
  };
}
