import { withTerrainRoom, ar107FormalTerrain, ar107TargetRoom, ar107Batch2On } from './terrain-art.js';
import { ar107V2On, ar107Finish } from './ar107-atmosphere.js';
import { atelier } from './atelier-industry.js';
import { industry } from './master-industry.js';
// Wasteland mine (4-1): open-cut terraces at dusk, hunter camp, the excavator searchlight, lava light
// below the pit, the lift lighthouse, cracked walls that leak light, the miners and the sandstorm.
import * as THREE from 'three';
import { miners as minerModels } from './ar112.js';
import { mergeGeometries } from '../../vendor/three/utils/BufferGeometryUtils.js';
import { contactShadows } from './contact-shadows.js';
import { installShutters } from './city-layer.js';
import { finishScenery } from './maze-surfaces.js';
import { hunterMech } from './hunter-mech.js';
import { deckMaterial, hullMaterials, noiseMap, stream } from './storm-surfaces.js';
import { Kit, INK, chain } from './storm-props.js';
import { mineDecks } from './mine-surfaces.js';

const ROCK = 0xc9937a, ROCKDARK = 0x8a5c56, RUST = 0xc4744a, TARP = 0x7f9a8c, ORE = 0xc98bff, LAMP = 0xffe2a8, LAVA = 0xff6a1e;
const DUSK = { fog: 0x3a2030, sun: [0xffc79a, 2.1], sky: 0xc9a2c0, ground: 0x4a2a22, fill: 1.15 };

export function installMineArt(sys) {
  const stage = sys.s, { g, map } = stage, root = new THREE.Group(), owned = new Set();
  const keep = o => { owned.add(o); return o; };
  root.name = 'WastelandMine'; g.scene.add(root);
  const clock = { time: { value: 0 }, flash: { value: 0 }, gust: { value: new THREE.Vector2() } };
  const noise = keep(noiseMap()), mats = hullMaterials(keep, clock), rand = stream(4177);
  const hemi = g.scene.children.find(o => o.isHemisphereLight);
  const before = { fog: g.scene.fog?.color.getHex(), bg: g.scene.background?.getHex?.(), sun: [g.sun?.color.getHex(), g.sun?.intensity], hemi: hemi && [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity] };
  g.scene.fog?.color.setHex(DUSK.fog); g.scene.background?.setHex?.(DUSK.fog);
  g.sun?.color.setHex(DUSK.sun[0]); if (g.sun) g.sun.intensity = DUSK.sun[1];
  if (hemi) { hemi.color.setHex(DUSK.sky); hemi.groundColor.setHex(DUSK.ground); hemi.intensity = DUSK.fill; }

  const basic = (color, opacity = 1, extra = {}) => keep(new THREE.MeshBasicMaterial({ color, toneMapped: false, ...(opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}), ...extra }));
  const glow = (color, opacity) => basic(color, opacity, { blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const instances = (geo, mat, n, name, parent = root) => {
    const m = keep(new THREE.InstancedMesh(geo, mat, Math.max(1, n))); m.name = name; m.frustumCulled = false; m.count = n; parent.add(m); return m;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const set = (mesh, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) =>
    mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)));

  // ---------- ground, plinths and the land below ----------
  const deckGeo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const kits = new Map(map.rooms.map(r => [r.id, new Kit(true)]));
  for (const r of map.rooms) {
    const deck = new THREE.Mesh(deckGeo, withTerrainRoom(ar107FormalTerrain()&&ar107TargetRoom(stage.id,r.id,'pit'),()=>deckMaterial(keep, r, clock, noise, mineDecks[r.id], { wet: '0.', warm: '#6a3410' })));
    deck.position.set(r.cx, 0, r.cz); deck.scale.set(r.w, 1, r.h); deck.receiveShadow = true; deck.name = 'Deck_' + r.id; root.add(deck);
    const kit = kits.get(r.id);
    industry(kit, r, deck, 'mine');
    atelier(kit, r, deck, 'mine', sys, mats, keep, clock);
    // Stepped bedrock under each room reads as the next bench down.
    kit.box('rock', ROCK, r.cx, -.75, r.cz, r.w + .5, 1.4, r.h + .5);
    kit.box('rock', ROCKDARK, r.cx, -2.6, r.cz, r.w + 2, 2.3, r.h + 2);
    kit.box('rock', 0x5e3f48, r.cx, -5, r.cz, r.w + 4, 2.6, r.h + 4);
  }
  const land = new THREE.Mesh(deckGeo, keep(new THREE.MeshStandardMaterial({ color: 0x4a2c2c, roughness: 1 })));
  land.position.set(57, -6.3, 49); land.scale.set(220, 1, 190); root.add(land);

  const pathGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  const spans = map.links.flatMap(l => l.path.slice(1).map((q, i) => [l.path[i], q])).filter(([p, q]) => Math.hypot(q.x - p.x, q.z - p.z) > .1);
  const paths = instances(pathGeo, keep(new THREE.MeshStandardMaterial({ map: mats.wood.map, color: 0xb98c72, roughness: .9 })), spans.length, 'Causeways');
  const trims = instances(pathGeo, keep(new THREE.MeshStandardMaterial({ color: 0x3c2a2a, roughness: .7 })), spans.length * 2, 'CausewayTrim');
  spans.forEach(([p, q], i) => {
    const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    set(paths, i, (p.x + q.x) / 2, -.22, (p.z + q.z) / 2, len + 2.6, .36, 3, ry);
    for (const [k, s] of [-1, 1].entries()) set(trims, i * 2 + k, (p.x + q.x) / 2 - dz / len * 1.6 * s, -.05, (p.z + q.z) / 2 + dx / len * 1.6 * s, len, .2, .22, ry);
  });

  // ---------- rock berms along the walls ----------
  const stone = keep(new THREE.DodecahedronGeometry(.5, 0));
  const lumps = [];
  for (const w of map.walls) {
    const across = w.x1 - w.x0 > w.z1 - w.z0, len = across ? w.x1 - w.x0 : w.z1 - w.z0, n = Math.max(1, Math.round(len / .85));
    for (let i = 0; i < n; i++) {
      const k = (i + .5) / n * len;
      lumps.push([across ? w.x0 + k : (w.x0 + w.x1) / 2, across ? (w.z0 + w.z1) / 2 : w.z0 + k, .75 + rand() * .55, rand() * 6]);
    }
  }
  const berm = instances(stone, keep(new THREE.MeshStandardMaterial({ map: mats.rock.map, color: 0xe0a98a, roughness: .95, flatShading: true })), lumps.length, 'Berms');
  berm.receiveShadow = true;
  lumps.forEach(([x, z, s, ry], i) => set(berm, i, x, .2 * s, z, s, s * .85, s * .8, ry, ry * .3));

  // ---------- cover and set pieces ----------
  const kitAt = (x, z) => kits.get((map.rooms.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ?? map.rooms[0]).id);
  const pitRoom=map.byId.pit;
  for (const [x, z, q, kind] of sys.solids) prop(kitAt(x, z), x, z, q, kind, ar107V2On()&&map.rooms.some(r=>ar107TargetRoom(stage.id,r.id,'pit')&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1));
  decor(kits, map);
  for (const [id, kit] of kits) root.add(kit.build(mats, keep, 'Mine_' + id, false));

  // Excavator on the rim north-west of the pit; its searchlight sweeps the benches.
  const rig = new Kit(); excavator(rig);if(ar107V2On())ar107ExcavatorDetail(rig); const excavatorMesh = rig.build(mats, keep, 'Excavator', false); excavatorMesh.position.set(32.6, -.8, 24.6); excavatorMesh.scale.setScalar(.55); root.add(excavatorMesh);
  const beamGeo = keep(new THREE.ConeGeometry(1, 1, 24, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2));
  const beam = new THREE.Mesh(beamGeo, glow(0xfff0c4, .085)); beam.position.set(34.3, 3.6, 25.3); beam.scale.set(3.2, 3.2, 17); root.add(beam);
  const spot = new THREE.Mesh(keep(new THREE.CircleGeometry(3, 32).rotateX(-Math.PI / 2)), glow(0xffe7b0, .12)); root.add(spot);
  // The lift cage drops through its frame; its lamp column shows from across the camp.
  const cage = new Kit(); liftCage(cage); const car = cage.build(mats, keep, 'LiftCar', false); car.position.set(3.6, 0, 69); root.add(car);
  const tower = new THREE.Mesh(keep(new THREE.CylinderGeometry(.55, 1.1, 26, 12, 1, true)), glow(0xffd58a, .16)); tower.position.set(1.4, 13, 66); root.add(tower);
  const crown = new THREE.Mesh(keep(new THREE.SphereGeometry(.55, 10, 8)), basic(LAMP)); crown.position.set(3.6, 9.6, 69); root.add(crown);
  // Lava light wells up under the pit and in the gaps around it.
  const soft = document.createElement('canvas'); soft.width = soft.height = 128;
  const paint = soft.getContext('2d'), fade = paint.createRadialGradient(64, 64, 4, 64, 64, 64);
  fade.addColorStop(0, '#ffffff'); fade.addColorStop(.45, '#ffffffaa'); fade.addColorStop(1, '#ffffff00'); paint.fillStyle = fade; paint.fillRect(0, 0, 128, 128);
  const lavaGeo = keep(new THREE.CircleGeometry(1.35, 28).rotateX(-Math.PI / 2)), lavaMat = glow(LAVA, .7); lavaMat.map = keep(new THREE.CanvasTexture(soft));
  const pools = instances(lavaGeo, lavaMat, 9, 'LavaPools');
  [[9, 46, 5], [8, 30, 4], [33, 56, 6], [19, 57, 4], [42, 30, 3.5], [8, 53, 3], [44, 50, 3], [38, 26, 3], [72, 27, 4]].forEach(([x, z, q], i) => set(pools, i, x, -6.2, z, q, 1, q * .7));

  // Conveyor belt: a strip of slats that runs toward the pit.
  const [bx0, bz0, bx1, bz1, speed] = sys.data.belt, slats = Math.round((bx1 - bx0) / .7);
  const beltBed = new THREE.Mesh(deckGeo, keep(new THREE.MeshStandardMaterial({ color: 0x241c20, roughness: .6 }))); beltBed.position.set((bx0 + bx1) / 2, .02, (bz0 + bz1) / 2); beltBed.scale.set(bx1 - bx0, 1, bz1 - bz0); root.add(beltBed);
  const belt = instances(pathGeo, keep(new THREE.MeshStandardMaterial({ color: 0x8d7a72, roughness: .5, metalness: .3 })), slats, 'Belt');
  let beltShift = 0;
  const runBelt = () => { for (let i = 0; i < slats; i++) set(belt, i, bx0 + (((i * .7 - beltShift) % (bx1 - bx0)) + (bx1 - bx0)) % (bx1 - bx0), .04, (bz0 + bz1) / 2, .5, .04, bz1 - bz0 - .2); belt.instanceMatrix.needsUpdate = true; };
  runBelt();

  // ---------- cracked walls ----------
  const rockMat = keep(new THREE.MeshStandardMaterial({ map: mats.rock.map, color: 0xb9846e, roughness: .95, flatShading: true }));
  const seamMat = glow(0xffb45a, .95);
  const block = keep(new THREE.DodecahedronGeometry(.62, 0));
  const walls = [];
  const addWall = (x, z, side, id) => {
    const node = new THREE.Group(), across = side === 'N' || side === 'S'; node.position.set(x, 0, z); if (!across) node.rotation.y = Math.PI / 2;
    const rocks = instances(block, rockMat, 15, 'Crack_' + id, node);
    for (let i = 0; i < 15; i++) set(rocks, i, (i % 5 - 2) * .76 + (rand() - .5) * .2, .34 + Math.floor(i / 5) * .66, (rand() - .5) * .25, 1 + rand() * .25, .85 + rand() * .2, .75, rand() * 6, rand() * .5);
    const seams = instances(pathGeo, seamMat, 7, 'Seam', node);
    [[-.9, .7, .9], [-.55, 1.25, -.6], [.1, 1.05, .25], [.45, .62, -.85], [.85, 1.35, .7], [1.2, .85, -.3], [-1.3, 1.5, .35]].forEach(([u, y, a], i) => set(seams, i, u, y, .55, .07, .72, .05, 0, 0, a));
    root.add(node);
    const wall = { id, x, z, node, seams, gone: false }; walls.push(wall); return wall;
  };
  // The lock box reaches back into the room, so the rock is drawn on the near edge of it.
  const inward = { N: [0, .9], S: [0, -.9], E: [-.9, 0], W: [.9, 0] };
  for (const c of sys.cracks) addWall(c.x + inward[c.side][0], c.z + inward[c.side][1], c.side, c.id);
  addWall(sys.data.knock[0] - .2, sys.data.knock[1], 'W', 'knock');
  addWall(sys.data.demo[0], sys.data.demo[1] - .2, 'N', 'demo');

  // ---------- rubble and dust from a broken wall ----------
  const chips = instances(block, rockMat, 36, 'Rubble'), dustGeo = keep(new THREE.IcosahedronGeometry(1, 1));
  const dustMat = basic(0xd9b48f, .3), dust = instances(dustGeo, dustMat, 14, 'Dust');
  chips.visible = dust.visible = false;
  let burst = null;
  const burstAt = (x, z) => {
    burst = { x, z, t: 0, bits: Array.from({ length: 36 }, () => ({ a: rand() * Math.PI * 2, v: 2 + rand() * 5, up: 2 + rand() * 5, s: .15 + rand() * .4, spin: rand() * 6 })) };
    chips.visible = dust.visible = true;
  };
  const settle = dt => {
    if (!burst) return;
    const t = burst.t += dt;
    burst.bits.forEach((b, i) => { const k = Math.min(t, .9), y = Math.max(.1, .9 + b.up * k - 9 * k * k); set(chips, i, burst.x + Math.cos(b.a) * b.v * k * .55, y, burst.z + Math.sin(b.a) * b.v * k * .55, b.s * Math.max(0, 1 - Math.max(0, t - 2) * 1.5), undefined, undefined, b.spin + k * 6, k * 4); });
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, spread = 1.1 + (1 - Math.exp(-t * 2.2)) * (1.4 + i % 3 * .7); set(dust, i, burst.x + Math.cos(a) * spread, .7 + i % 4 * .35 + t * .25, burst.z + Math.sin(a) * spread * .7, .5 + t * .55); }
    dustMat.opacity = .42 * Math.max(0, 1 - t / 2.2);
    chips.instanceMatrix.needsUpdate = dust.instanceMatrix.needsUpdate = true;
    if (t > 2.6) { burst = null; chips.visible = dust.visible = false; }
  };

  // ---------- restraint rigs ----------
  const rigs = sys.data.restraints.map(([x, z]) => {
    const on = new Kit(), off = new Kit();
    on.drum('steel', INK.dark, x, .12, z, .95, 1.1, .24, 12);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; on.box('steel', INK.gun, x + Math.cos(a) * .72, .8, z + Math.sin(a) * .72, .18, 1.4, .18); on.box('glow', INK.red, x + Math.cos(a) * .72, 1.55, z + Math.sin(a) * .72, .26, .12, .26); }
    for (const y of [.55, 1.05]) on.hoop('glow', ORE, x, y, z, .72, .045, 0, Math.PI / 2, 28);
    off.drum('steel', INK.dark, x, .08, z, .95, 1.1, .16, 12);
    for (let i = 0; i < 4; i++) { const a = i * 1.7; off.box('steel', INK.gun, x + Math.cos(a) * .9, .12, z + Math.sin(a) * .9, 1.1, .14, .16, a); }
    if(ar107Batch2On()){
      for(const [k,h,r] of [[on,.19,1.01],[off,.12,1.01]])k.hoop('brass',0xb78a46,x,h,z,r,.026,0,Math.PI/2,24);
      for(let i=0;i<4;i++){const a=i*Math.PI/2+.78,px=x+Math.cos(a)*.72,pz=z+Math.sin(a)*.72;
        for(const h of [.24,1.42])on.box('brass',0xb18e55,px,h,pz,.19,.055,.19);
      }
    }
    const a = on.build(mats, keep, 'Restraint', false), b = off.build(mats, keep, 'RestraintBroken', false);
    b.visible = false; root.add(a, b); return { on: a, off: b };
  });

  // ---------- miners ----------
  const n = sys.miners.length;
  const std = hex => keep(new THREE.MeshStandardMaterial({ color: hex, roughness: .8 }));
  const coats = [0x8a5a3c, 0x55708a, 0x6f7a52, 0x8a4a52];
  const bit = (w, h, d, x, y, z, tone) => {
    const geo = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(tone), 3));
    return geo;
  };
  const parts = [bit(.14, .4, .17, -.11, .2, 0, .42), bit(.14, .4, .17, .11, .2, 0, .42), bit(.4, .42, .24, 0, .61, 0, 1), bit(.46, .1, .26, 0, .8, 0, .8),
    bit(.1, .42, .12, -.27, .6, .02, .85), bit(.1, .42, .12, .27, .6, .02, .85), bit(.28, .3, .14, 0, .63, -.19, .55)];
  const person = keep(mergeGeometries(parts)); parts.forEach(x => x.dispose());
  const coat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }));
  const bodies = instances(person, coat, n, 'MinerBodies');
  sys.miners.forEach((m, i) => bodies.setColorAt(i, new THREE.Color(coats[i % coats.length])));
  const tinted = (geo, color) => {
    const c = new THREE.Color(color), tone = new Float32Array(geo.attributes.position.count * 3);
    for (let k = 0; k < tone.length; k += 3) { tone[k] = c.r; tone[k + 1] = c.g; tone[k + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    return geo;
  };
  const skull = [tinted(new THREE.SphereGeometry(.17, 10, 8), 0xe3b592), tinted(new THREE.SphereGeometry(.19, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, .07, 0), 0xf0b83c),
    tinted(new THREE.SphereGeometry(.085, 8, 6).translate(0, .12, .2), 0xfff6d8)];
  // The lamp is the one part bright enough to bloom out of the shaft's dark.
  const lens = skull[2].attributes.color; for (let k = 0; k < lens.array.length; k++) lens.array[k] *= 3;
  const headGeo = keep(mergeGeometries(skull)); skull.forEach(x => x.dispose());
  const heads = instances(headGeo, coat, n, 'MinerHeads');
  const rays = instances(keep(new THREE.ConeGeometry(.24, 1.5, 10, 1, true).translate(0, -.75, 0).rotateX(-Math.PI / 2)), glow(LAMP, .075), n, 'MinerRays');
  const barBack = instances(deckGeo, basic(0x1a0e12, .85, { depthTest: false }), n, 'MinerBarBack');
  const barFill = instances(deckGeo, basic(0xffffff, .99, { depthTest: false }), n, 'MinerBars');
  barBack.renderOrder = 8; barFill.renderOrder = 9;
  const green = new THREE.Color(0x86e39a), red = new THREE.Color(0xff6b4a), gold = new THREE.Color(0xf0b83c);
  const marks = instances(keep(new THREE.RingGeometry(.4, .52, 20).rotateX(-Math.PI / 2)), basic(0xc6a6ff, .9), n, 'MinerMarks');
  const faces = sys.miners.map(() => Math.PI), crew = minerModels(sys.miners, root, keep), barY = crew ? 2.12 : 1.55;
  const drawMiners = (time, step) => {
    const hero = g.party.active;
    const reveal = sys.lookAt > .7 ? Math.max(0, 1 - Math.max(0, sys.lookAt - 3.4) / 1.5) : 0;
    rays.material.opacity = .075 + .17 * reveal;
    let anyBar = false, anyMark = false;
    sys.miners.forEach((m, i) => {
      if (!sys.following) { m.x = m.hx; m.z = m.hz; }
      const down = !m.alive, hiding = !sys.following;
      // Lamps point into the rock until the wall gives, then swing round to the party together.
      let want = sys.following ? m.face : Math.PI;
      if (hiding && sys.lookAt > .7) want = Math.atan2(hero.x - m.x, hero.z - m.z);
      const turn = Math.atan2(Math.sin(want - faces[i]), Math.cos(want - faces[i]));
      faces[i] += turn * Math.min(1, .12 + (hiding ? 0 : .2));
      const a = faces[i], sink = hiding && !sys.lookAt ? -.22 : 0;
      const top = down ? .2 : 1.02 + sink;
      set(bodies, i, m.x, down ? .14 : sink, m.z, 1, 1, 1, a, down ? Math.PI / 2 : 0);
      const hx = m.x + (down ? Math.sin(a) * 1 : 0), hz = m.z + (down ? Math.cos(a) * 1 : 0);
      set(heads, i, hx, top, hz, 1, 1, 1, a);
      const lit = !down && (sys.following || sys.done.shaftOpen);
      const lamp = crew?.lampOf(i);
      set(rays, i, lamp ? lamp.x : hx + Math.sin(a) * .22, lamp ? lamp.y : top + .12, lamp ? lamp.z : hz + Math.cos(a) * .22, lit ? 1 : 0, lit ? 1 : 0, lit ? 1 + reveal * 1.8 : 0, a, .22);
      const show = (sys.following && (down || m.hp < m.maxHp || stage.sealed)) || sys.marked.has(m.group), k = Math.max(.001, m.hp / m.maxHp);
      set(barBack, i, m.x, barY, m.z, show ? .66 : 0, 1, show ? .13 : 0);
      set(barFill, i, m.x - .3 * (1 - k), barY + .01, m.z, show ? .6 * k : 0, 1, show ? .08 : 0);
      barFill.setColorAt(i, m.flash > 0 ? gold : k < .4 ? red : green);
      const ring = down ? 1 + .12 * Math.sin(time * 6) : sys.marked.has(m.group) && !sys.following ? 1 : 0;
      set(marks, i, m.x, .06, m.z, ring);
      anyBar ||= !!show; anyMark ||= !!ring;
    });
    for (const mesh of [bodies, heads, rays, barBack, barFill, marks]) mesh.instanceMatrix.needsUpdate = true;
    // Instanced layers cost a draw even when every copy is scaled away, so whole layers are switched off.
    const close = sys.miners.some(m => Math.abs(m.x - hero.x) < 20 && Math.abs(m.z - hero.z) < 30);
    bodies.visible = heads.visible = close && !crew;
    if (crew) {
      crew.draw(step, faces, { following: sys.following, looking: sys.lookAt > .7, home: !!sys.done.lift }, close);
      crew.lamps(sys.following || sys.done.shaftOpen ? .9 + reveal : .15);
    }
    rays.visible = close && (sys.following || !!sys.done.shaftOpen);
    barBack.visible = barFill.visible = close && anyBar;
    marks.visible = close && anyMark;
    barFill.instanceColor.needsUpdate = true;
  };

  // ---------- falling rock ----------
  const falling = instances(block, rockMat, 6, 'Falling');
  const dropping = () => {
    for (let i = 0; i < 6; i++) {
      const k = sys.strikes[i];
      if (k) { const f = k.t / k.cfg.warn; set(falling, i, k.p.x, .5 + f * f * 9, k.p.z, 1.3, 1.1, 1.2, f * 5, f * 3); }
      else set(falling, i, 0, -20, 0, 0);
    }
    falling.instanceMatrix.needsUpdate = true;
  };

  // ---------- sandstorm ----------
  // Drawn after the scene and before the attack warnings, so warnings stay readable through it.
  const veilMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { noise: { value: noise }, time: clock.time, hero: { value: new THREE.Vector2() }, warn: { value: 0 }, blow: { value: 0 } },
    vertexShader: 'varying vec2 at; void main(){ vec4 w=modelMatrix*vec4(position,1.); at=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 at; uniform sampler2D noise; uniform float time,warn,blow; uniform vec2 hero;
      void main(){
        vec2 q=at*.055+vec2(time*.55,time*.09);
        float n=texture2D(noise,q).r*.65+texture2D(noise,q*2.7+vec2(time*.4,0.)).g*.35;
        float far=smoothstep(3.0,7.0,length((at-hero)*vec2(1.,.82))+(n-.5)*2.6);
        vec3 sand=mix(vec3(.36,.19,.12),vec3(.86,.59,.34),smoothstep(.3,.75,n));
        float a=blow*(far*.96+(1.-far)*.1*n);
        float ripple=pow(.5+.5*sin(at.y*5.2+sin(at.x*.9+time*2.)*1.8+n*7.-time*6.),9.);
        float front=ripple*warn*(1.-blow)*smoothstep(.3,.6,texture2D(noise,at*.03+vec2(time*.3,0.)).r)*.75;
        gl_FragColor=vec4(mix(sand,vec3(1.,.83,.55),front/(a+front+.001)),min(.95,a+front));
      }`,
  }));
  const veil = new THREE.Mesh(deckGeo, veilMat); veil.scale.set(90, 1, 90); veil.renderOrder = .5; veil.frustumCulled = false; veil.visible = false; root.add(veil);

  const fill = new THREE.PointLight(0xffc890, 7, 8, 1.6); root.add(fill);
  const lava = new THREE.PointLight(LAVA, 40, 22, 1.4); lava.position.set(26, 2.5, 41); root.add(lava);
  const halo = new THREE.Mesh(keep(new THREE.RingGeometry(.93, 1, 40).rotateX(-Math.PI / 2)), basic(0xffd579)); root.add(halo);
  const shadows = keep(contactShadows(stage, root)), locks = new THREE.Group(); root.add(locks);
  const shutters = installShutters(stage, locks, keep), finish = finishScenery(stage, locks, keep) ?? (() => {});
  const cube = keep(new THREE.BoxGeometry());
  const mech = hunterMech(keep, cube, { shell: std(0x8a7060), joints: std(0xd39e56), lamps: basic(0xffb94f) }, finish);

  const near = (x, z, d = 22) => Math.abs(x - g.party.active.x) < d && Math.abs(z - g.party.active.z) < d + 8;
  let flare = 0;
  const ar107=ar107Finish(stage,root,mats,clock,noise,'mine','pit',keep), originalFill=fill.intensity, originalLava=lava.intensity;
  let dustMotes=null;
  if(ar107Batch2On()){
    const geo=keep(new THREE.BufferGeometry()),arr=new Float32Array(24*3);geo.setAttribute('position',new THREE.BufferAttribute(arr,3));
    dustMotes=new THREE.Points(geo,keep(new THREE.PointsMaterial({color:0xd1a487,size:.045,transparent:true,opacity:.34,depthWrite:false})));
    dustMotes.name='AR107_B2_DriftingDust';dustMotes.frustumCulled=false;dustMotes.visible=false;root.add(dustMotes);
  }
  const api = {
    actor(f) {
      if (f.id === 'enemy08') f.mesh.add(mech());
    },
    burst: burstAt,
    strike(x, z) { g.fx.disc(x, z, 1.4, 0xd9a878, .3); g.shake?.(.3); },
    update(dt) {
      const still = g.reduceMotion, h = g.party.active, t = still ? 0 : dt;
      clock.time.value += t; const time = clock.time.value;
      if (!still) { beltShift = (beltShift + speed * dt) % (bx1 - bx0); runBelt(); }
      // Searchlight sweep and the pit glow.
      const aimX = 24 + Math.sin(time * .37) * 9, aimZ = 39 + Math.sin(time * .23) * 7;
      spot.position.set(aimX, .07, aimZ); beam.lookAt(aimX, 0, aimZ); beam.scale.z = Math.hypot(aimX - 34.3, 3.6, aimZ - 25.3);
      lavaMat.opacity = .62 + .12 * Math.sin(time * 1.3); lava.intensity = 34 + 8 * Math.sin(time * 2.1);
      tower.material.opacity = .14 + .03 * Math.sin(time * 2);
      car.position.y = sys.done.lift ? 0 : stage.sealed === 'lift' ? 9 * Math.max(0, 1 - sys.liftT / sys.data.lift.sec) : stage.rooms.lift.cleared ? 0 : 9;
      // Seams breathe with the knocking and all flare once when the quake is learned.
      flare = sys.flashCracks > 0 ? Math.min(1, sys.flashCracks) : 0;
      const knock = Math.max(0, Math.sin(time * 9)) * (time % 3.2 < 1.1 ? 1 : 0);
      seamMat.opacity = Math.min(1, .5 + .3 * knock + flare);
      for (const w of walls) {
        const gone = w.id === 'demo' ? sys.demoBroken : sys.cracks.find(c => c.id === w.id)?.open;
        w.node.visible = !gone && near(w.x, w.z);
        const s = 1 + flare * .5 * Math.abs(Math.sin(time * 7)) + knock * .06;
        w.seams.scale.set(1, s, 1);
      }
      rigs.forEach((r, i) => { const f = sys.restraints[i], broken = stage.rooms.prison.cleared || !!f?.dead; const here = near(...sys.data.restraints[i]); r.on.visible = here && !broken; r.off.visible = here && broken; });
      for (const f of sys.restraints) if (!f.dead) for (const c of f.mesh.children) if (c !== f.bar) c.visible = false;
      drawMiners(time, dt); dropping(); settle(dt);
      belt.visible = beltBed.visible = near((bx0 + bx1) / 2, (bz0 + bz1) / 2, 26);
      excavatorMesh.visible = beam.visible = spot.visible = near(28, 34, 26);
      falling.visible = sys.strikes.length > 0;
      const w = sys.storm, amount = Math.max(w.blow, w.warn);
      veil.visible = amount > 0; veil.position.set(h.x, .05, h.z - 6);
      veilMat.uniforms.hero.value.set(h.x, h.z); veilMat.uniforms.warn.value = w.warn; veilMat.uniforms.blow.value = w.blow;
      fill.position.set(h.x, 3.1, h.z + .5);
      if(dustMotes){
        const r=stage.current??stage.activeRoom;dustMotes.visible=['shaft','lift'].includes(r?.id);
        if(dustMotes.visible){const a=dustMotes.geometry.attributes.position;for(let j=0;j<a.count;j++){const q=j*.618033;
          a.setXYZ(j,r.cx+Math.sin(q*6.2+time*.21)*(r.w*.47),.35+(j%7)*.27+.12*Math.sin(time*.4+j),r.z0+.65+(j%8)*.42+.18*Math.cos(time*.3+j));}
          a.needsUpdate=true;}
      }
      if(ar107){const on=ar107.update();fill.intensity=on?originalFill*.40:originalFill;if(on)lava.intensity=originalLava*(ar107V2On()?.20:.29);beam.material.opacity=on?.052:.085;spot.material.opacity=on?.045:.12;seamMat.color.setHex(on?0xc98bff:0xffb45a);g.sun?.color.setHex(on?(ar107V2On()?0xffd7c0:0xffceab):DUSK.sun[0]);if(g.sun)g.sun.intensity=on?(ar107V2On()?2.85:2.48):DUSK.sun[1];if(hemi){hemi.color.setHex(on?(ar107V2On()?0xbec3dc:0xb7a8ca):DUSK.sky);hemi.groundColor.setHex(on?(ar107V2On()?0x55423d:0x443039):DUSK.ground);hemi.intensity=on?(ar107V2On()?1.25:.98):DUSK.fill;} }
      const work = sys.prompt; halo.visible = !!work; if (work) { const r = 1.2 + .1 * Math.cos(time * 4); halo.position.set(work.x, .08, work.z); halo.scale.set(r, 1, r); }
      shutters(); shadows.update();
    },
    dispose() {
      crew?.free();
      root.removeFromParent(); for (const o of owned) o.dispose();
      if (before.fog != null) g.scene.fog.color.setHex(before.fog); if (before.bg != null) g.scene.background.setHex(before.bg);
      if (g.sun) { g.sun.color.setHex(before.sun[0]); g.sun.intensity = before.sun[1]; } if (hemi) { hemi.color.setHex(before.hemi[0]); hemi.groundColor.setHex(before.hemi[1]); hemi.intensity = before.hemi[2]; }
    },
  };
  return api;
}

function crate(kit, x, y, z, s, ry = 0, color = INK.wood) {
  kit.box('wood', color, x, y + s / 2, z, s, s, s, ry);
  for (const dy of [.06, s - .06]) kit.box('steel', INK.dark, x, y + dy, z, s * 1.04, .1, s * 1.04, ry);
}
function ore(kit, x, y, z, s, seed) {
  for (let i = 0; i < 4; i++) kit.drum('glow', ORE, x + Math.sin(seed + i * 2) * s * .5, y + .2 * s + i % 2 * .12, z + Math.cos(seed + i * 2) * s * .35, .01, .12 * s, .55 * s, 5, i, .3 * Math.sin(i), .3 * Math.cos(i));
}
function prop(kit, x, z, r, kind, ar107Detail=false) {
  if (kind === 'tent') {
    for (const s of [-1, 1]) kit.sheet(TARP, [x, 1.75, z - r], [x, 1.75, z + r], [x + s * r * 1.15, .1, z + r], [x + s * r * 1.15, .1, z - r], 4, 0, false);
    kit.beam('wood', INK.wood, [x, 1.78, z - r - .15], [x, 1.78, z + r + .15], .1);
    for (const s of [-1, 1]) kit.box('wood', INK.wood, x, .9, z + s * r, .1, 1.8, .1);
    kit.box('glow', INK.amber, x, .45, z + r + .02, .5, .7, .03);
  } else if (kind === 'crate') { crate(kit, x - .35, 0, z, .8, .2); crate(kit, x + .45, 0, z + .2, .7, -.3); crate(kit, x, .8, z, .55, .5, 0xd89a6a); }
  else if (kind === 'tower') {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.beam('steel', INK.gun, [x + a * r * .9, 0, z + b * r * .9], [x + a * r * .4, 2.6, z + b * r * .4], .14);
    kit.box('wood', INK.wood, x, 2.65, z, r * 1.5, .12, r * 1.5);
    kit.drum('steel', INK.dark, x, 3.05, z, .34, .26, .5, 10, 0, Math.PI / 2.3); kit.ball('glow', LAMP, x, 3.02, z + .3, .2);
  } else if (kind === 'ore') { for (let i = 0; i < 6; i++) kit.ball('rock', i % 2 ? ROCKDARK : ROCK, x + Math.sin(i * 2.4) * r * .55, .25 + (i % 3) * .16, z + Math.cos(i * 2.4) * r * .5, r * (.38 + i % 3 * .08), .8); ore(kit, x, .55, z, r * .9, 1); }
  else if (kind === 'drill') { kit.box('steel', RUST, x, .5, z, r * 1.9, .7, r * 1.1); for (const s of [-1, 1]) kit.box('steel', INK.dark, x, .2, z + s * r * .65, r * 2, .4, .26); kit.beam('brass', INK.brass, [x - r * .4, .9, z], [x + r * 1.1, 1.7, z], .24); kit.drum('steel', INK.white, x + r * 1.35, 1.35, z, .24, .02, .9, 8, 0, 0, Math.PI / 5);if(ar107Detail)ar107DrillDetail(kit,x,z,r); }
  else if (kind === 'cart') { kit.box('steel', RUST, x, .62, z, r * 1.9, .62, r * 1.25); kit.box('brass', INK.brass, x, .95, z, r * 2, .08, r * 1.33); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.drum('steel', INK.dark, x + a * r * .65, .24, z + b * r * .68, .24, .24, .14, 10, 0, Math.PI / 2); ore(kit, x, .95, z, r, 3);if(ar107Detail)ar107CartDetail(kit,x,z,r); }
  else if (kind === 'cage') { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; kit.box('steel', INK.gun, x + Math.cos(a) * r * .9, .9, z + Math.sin(a) * r * .9, .09, 1.8, .09); } for (const y of [.06, 1.82]) kit.hoop('steel', INK.dark, x, y, z, r * .9, .09, 0, Math.PI / 2, 20); }
  else if (kind === 'generator') { kit.box('steel', 0x8f9a70, x, .6, z, r * 1.8, 1.1, r * 1.3); for (let i = 0; i < 4; i++) kit.box('steel', INK.dark, x - r * .6 + i * r * .4, .65, z + r * .67, .12, .7, .03); kit.box('glow', INK.amber, x, 1.2, z, r, .05, r * .5); kit.drum('steel', INK.gun, x + r * .5, 1.45, z - .2, .1, .1, .7, 8); }
  else if (kind === 'rubble') { for (let i = 0; i < 7; i++) kit.ball('rock', i % 2 ? ROCKDARK : ROCK, x + Math.sin(i * 2.1) * r * .6, .2 + i % 3 * .22, z + Math.cos(i * 2.1) * r * .55, r * (.3 + i % 3 * .1), .7); kit.beam('wood', INK.wood, [x - r, .2, z + .3], [x + r * .8, 1.3, z - .4], .2); }
  else if (kind === 'trough') { kit.box('steel', INK.gun, x, .55, z, r * 2, .2, r * 1.2); for (const s of [-1, 1]) kit.box('steel', RUST, x, .82, z + s * r * .6, r * 2, .4, .12); for (const s of [-1, 1]) kit.box('steel', INK.dark, x + s * r * .8, .25, z, .16, .5, r); ore(kit, x, .6, z, r * .8, 5); }
  else if (kind === 'rack') { for (const s of [-1, 1]) kit.box('steel', INK.dark, x + s * r, 1, z, .12, 2, .5); for (const y of [.5, 1.2, 1.9]) kit.box('steel', INK.gun, x, y, z, r * 2.1, .08, .55); crate(kit, x - .2, .55, z, .4); crate(kit, x + .25, 1.25, z, .35, .4); }
  else if (kind === 'crane') { kit.drum('steel', INK.dark, x, .35, z, r * .8, r, .7, 8); kit.drum('steel', RUST, x, 1.6, z, .22, .3, 2.4, 8); kit.beam('steel', RUST, [x, 2.8, z], [x - 3.4, 4.2, z - 1.2], .24); chain(kit, [x - 3.4, 4.2, z - 1.2], [x - 3.4, 1.6, z - 1.2], 0, .5);
    if(ar107Detail&&ar107Batch2On()){
      for(const [h,q] of [[.56,r*.84],[.75,.29],[2.67,.23]])kit.hoop('brass',0xb88752,x,h,z,q,.027,0,Math.PI/2,24);
      for(let i=0;i<7;i++){const t=i/7;kit.ball('brass',0xba9866,x-3.4*t,2.8+1.4*t,z-1.2*t+.12,.045);}
    }
  }
  else if (kind === 'cage-post') { kit.drum('steel', INK.dark, x, .2, z, r * .8, r, .4, 8); for (const s of [-.3, .3]) kit.box('steel', RUST, x + s, 4.8, z, .18, 9.6, .18); for (let y = 1; y < 9.6; y += 1.4) kit.beam('steel', INK.gun, [x - .3, y, z], [x + .3, y + .7, z], .08); }
}
function liftCage(kit) {
  kit.box('steel', INK.gun, 0, .09, 0, 3, .18, 7); kit.box('brass', INK.brass, 1.55, .2, 0, .14, .1, 7);
  for (const x of [-1.4, 1.4]) for (const z of [-3.4, 3.4]) kit.box('steel', RUST, x, 1.4, z, .16, 2.6, .16);
  for (const x of [-1.4, 1.4]) kit.box('steel', RUST, x, 2.75, 0, .16, .16, 6.9);
  for (const z of [-3.4, 3.4]) kit.box('steel', RUST, 0, 2.75, z, 2.9, .16, .16);
  for (let z = -3; z <= 3; z += .75) kit.box('steel', INK.dark, -1.4, 1.35, z, .07, 2.6, .07);
  for (const z of [-3.4, 3.4]) kit.ball('glow', LAMP, 1.4, 2.95, z, .17);
}
function excavator(kit) {
  for (const s of [-1.9, 1.9]) { kit.box('steel', INK.dark, 0, .7, s, 6, 1.3, 1.2); for (let x = -2.6; x <= 2.6; x += 1.3) kit.drum('steel', INK.gun, x, .7, s + Math.sign(s) * .62, .5, .5, .12, 10, 0, Math.PI / 2); }
  kit.box('steel', 0xd9a13c, -.4, 2.3, 0, 4.6, 1.9, 3.6); kit.box('steel', 0xb8802c, -1.4, 4, .4, 2.2, 1.6, 2.2); kit.box('glow', LAMP, -.27, 4.1, .4, .05, .8, 1.6);
  kit.beam('steel', 0xd9a13c, [1.2, 3.1, -.6], [7.4, 8.4, -.6], .6); kit.beam('steel', 0xd9a13c, [7.4, 8.4, -.6], [11.4, 3.6, -.6], .45);
  kit.drum('steel', INK.gun, 12, 3.1, -.6, 1.5, 1.5, .7, 14, 0, Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; kit.box('steel', INK.white, 12 + Math.cos(a) * 1.7, 3.1 + Math.sin(a) * 1.7, -.6, .55, .25, .8, 0, 0, a); }
  chain(kit, [-.6, 4.8, -.6], [7.4, 8.4, -.6], .2, .7);
  kit.drum('steel', INK.dark, 2.9, 8, 1, .45, .3, .6, 10, 0, Math.PI / 2.5); kit.ball('glow', LAMP, 3, 8, 1.2, .34); kit.box('steel', INK.gun, 1.8, 6.4, 1, .2, 3.2, .2);
}
function decor(kits, map) {
  const room = id => map.byId[id];
  { const k = kits.get('camp'), r = room('camp'); // Command platform and its standard behind the north wall.
    k.box('steel', INK.dark, r.cx - 7, .6, r.z0 - 1.2, 5, 1.2, 1.8); k.box('brass', INK.brass, r.cx - 7, 1.24, r.z0 - 1.2, 5.2, .1, 2);
    for (const x of [-9, -5]) { k.box('steel', INK.gun, r.cx + x, 2.4, r.z0 - 1.2, .14, 2.6, .14); k.sheet(0x9a3a34, [r.cx + x, 3.6, r.z0 - 1.2], [r.cx + x + 1.3, 3.4, r.z0 - 1.2], [r.cx + x + 1.2, 2.4, r.z0 - 1.2], [r.cx + x, 2.3, r.z0 - 1.2], 4); } }
  { const k = kits.get('conveyor'), r = room('conveyor'); // Belt gantries climbing north.
    for (let x = r.x0 + 3; x < r.x1 - 1; x += 5) { for (const s of [-.9, .9]) k.box('steel', RUST, x + s, 1.5, r.z0 - 1, .2, 3, .2); k.box('steel', INK.gun, x, 3 , r.z0 - 1, 2.4, .2, .5); }
    k.beam('steel', INK.dark, [r.x0 + 1, 1.6, r.z0 - 1.4], [r.x1 - 1, 3.6, r.z0 - 1.4], .7); }
  { const k = kits.get('pit'), r = room('pit'); // Cut benches rising north and west of the pit.
    for (let i = 0; i < 3; i++) { k.box('rock', i % 2 ? ROCKDARK : ROCK, r.x0 + 3.4, -.6 + i * .7, r.z0 - 1.4 - i * 1.3, 7.6 - i, 1.5, 1.5); k.box('rock', i % 2 ? ROCKDARK : ROCK, r.x1 - 3.6, -.6 + i * .7, r.z0 - 1.4 - i * 1.3, 7.8 - i, 1.5, 1.5); }
    for (const [x, z] of [[r.x0 + 2, r.z0 - 1.2], [r.x1 - 2, r.z0 - 1.6]]) ore(k, x, .4, z, 1.6, 2); }
  { const k = kits.get('prison'), r = room('prison'); // Watch tower.
    const x = r.x0 + 4, z = r.z0 - 1.6; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.beam('steel', INK.gun, [x + a, 0, z + b * .8], [x + a * .7, 2.6, z + b * .6], .14);
    k.box('wood', INK.wood, x, 2.65, z, 1.9, .14, 1.6); k.box('steel', INK.dark, x, 3.2, z - .7, 1.9, 1, .12); k.ball('glow', INK.red, x, 3.9, z, .18); }
  { const k = kits.get('shaft'), r = room('shaft'); // Timber sets holding the roof that did not fall.
    if(ar107Batch2On()){
      k.box('rock',0x422e29,r.cx,2.5,r.z0-2.4,r.w+.3,5,.42);
      // Tall fractured strata well behind the original north-wall boundary, not spherical blocks.
      for(let j=0;j<Math.ceil(r.w/1.4);j++){const x=r.x0+.65+j*1.4;
        const slab=new THREE.DodecahedronGeometry(1,0);slab.scale(.92+(j%3)*.12,2.6+(j%4)*.23,.72+(j%3)*.14);
        k.add('rock',[0x4d342b,0x644031,0x73503b][j%3],slab,k.place(x,2.1+(j%2)*.32,r.z0-1.75,.42*j,0,(j%3-1)*.19));
        if(j%2===0){const ledge=new THREE.DodecahedronGeometry(.83,0);ledge.scale(1.1,.55,.65);k.add('rock',0x624435,ledge,k.place(x,.35,r.z0-1.1,.61*j));}
      }
    }
    for (let x = r.x0 + 2; x < r.x1; x += 4) { for (const s of [-.9, .9]) k.box('wood', INK.wood, x + s, 1.3, r.z0 - .4, .26, 2.6, .26); k.box('wood', INK.wood, x, 2.7, r.z0 - .4, 2.4, .3, .34); k.ball('glow', LAMP, x, 2.4, r.z0 - .2, .12); ore(k, x + 1.8, .1, r.z0 - .9, 1.3, x);
      if(ar107Batch2On()){for(const side of [-.9,.9])for(const y of [.32,2.42])k.box('brass',0x987747,x+side,y,r.z0-.4,.275,.11,.275);
        k.box('brass',0xb28d59,x,2.72,r.z0-.225,2.35,.055,.05);k.hoop('brass',0xa08250,x,2.4,r.z0-.18,.17,.035,0,0,16);}
 } }
  { const k = kits.get('secret'), r = room('secret'), x = 3.5, z = r.z0 - .55; // Taotie face cut into the north rock, the fragment below its eye.
    k.box('rock', 0x9a8a70, x + 1.2, 1.5, z - .3, 6.2, 3, .6);
    for (const s of [-1, 1]) { const u = x + 1.2 + s * 1.45; k.hoop('brass', INK.brass, u, 1.8, z + .08, .62, .13, 0, 0, 20); k.ball('glow', INK.amber, u, 1.8, z + .1, .22); k.beam('brass', INK.brass, [x + 1.2 + s * .35, 2.35, z + .1], [x + 1.2 + s * 2.7, 2.9, z + .1], .2); k.beam('brass', INK.brass, [x + 1.2, .45, z + .1], [x + 1.2 + s * 2.3, .9, z + .1], .18); }
    k.box('brass', INK.brass, x + 1.2, 1.55, z + .1, .28, 1.7, .18); }
  { const k = kits.get('vault'), r = room('vault'); for (let i = 0; i < 5; i++) { const x = r.x0 + 1.2 + i * 1.9; crate(k, x, 0, r.z0 - .1, 1, i * .3, 0x9a7a62); ore(k, x, .9, r.z0 - .1, .9, i); if (i % 2) crate(k, x, 1, r.z0 - .2, .7, -.2); } }
  { const k = kits.get('plant'), r = room('plant'); // Crusher drum feeding the falling rock.
    k.box('steel', INK.dark, r.cx, 1.6, r.z0 - 2, 6, 3.2, 1.6); k.drum('steel', RUST, r.cx, 3.8, r.z0 - 2, 1.2, 1.2, 5, 12, 0, 0, Math.PI / 2); for (let i = -2; i <= 2; i++) k.hoop('brass', INK.brass, r.cx + i * 1.1, 3.8, r.z0 - 2, 1.28, .1, Math.PI / 2, 0, 20); k.box('glow', INK.orange, r.cx, 1.4, r.z0 - 1.17, 3, .5, .05); }
  { const k = kits.get('rest'), r = room('rest'), z = r.z0 - .5; // Lean-to with water drums and ration crates.
    for (const x of [r.x0 + 2, r.x1 - 2]) k.box('wood', INK.wood, x, 1.2, z - .8, .2, 2.4, .2);
    for (let i = 0; i < 8; i++) { const a = r.x0 + 1.6 + i * 1.1, b = a + 1.08; k.sheet(i % 2 ? 0xc9a06a : TARP, [a, 2.5, z - 1], [b, 2.5, z - 1], [b, 1.85 - (i % 3) * .06, z + .5], [a, 1.85 - (i % 3) * .06, z + .5], 2, 0, false); }
    k.beam('wood', INK.wood, [r.x0 + 1.5, 2.52, z - 1], [r.x1 - 1.5, 2.52, z - 1], .14);
    for (let i = 0; i < 3; i++) k.drum('steel', 0x6fa0b0, r.x0 + 2.8 + i * .8, .5, z - .2, .34, .34, 1, 10); for (let i = 0; i < 3; i++) crate(k, r.x1 - 3.2 + i * .7, 0, z - .2, .6, i); k.ball('glow', LAMP, r.cx, 1.9, z, .16); }
  { const k = kits.get('start'), r = room('start'); k.box('steel', INK.gun, r.x0 + 2.4, 1.3, r.z0 - .2, .16, 2.6, .16); k.box('wood', 0xd89a6a, r.x0 + 2.4, 2.4, r.z0 - .2, 1.8, .7, .12); k.box('glow', INK.orange, r.x0 + 2.4, 2.4, r.z0 - .12, 1.4, .16, .02);
    for (const x of [r.x1 - 2.2, r.x1 - 1.2]) crate(k, x, 0, r.z0 + .2, .6, x); }
  // Ore outcrops break the skyline beyond the far walls.
  for (const r of map.rooms) for (const s of [0, 1]) if (!['start', 'rest'].includes(r.id)) { const x = s ? r.x1 - 1.2 : r.x0 + 1.2; kits.get(r.id).ball('rock', ROCKDARK, x, -.2, r.z0 - 1.1, 1.3, .9); }
}

// Small edge wear bands and fasteners on existing bodies; exact same wheel, arm, cart footprint.
function ar107CartDetail(k,x,z,r){
  for(const s of [-1,1]){
    const zz=z+s*r*.626;
    k.box('brass',0xcd995f,x,.91,zz,r*1.84,.060,.035);
    k.box('steel',0x44505b,x,.39,zz,r*1.84,.11,.035);
    for(let i=-2;i<=2;i++){
      const xx=x+i*r*.38;k.box('steel',0x77828a,xx,.63,zz,.045,.47,.033);
      for(const yy of [.45,.82])k.ball('brass',0xbb9662,xx,yy,zz+s*.016,.031);
    }
    for(const a of [-1,1]){k.drum('brass',0x97744d,x+a*r*.65,.24,zz+s*.09,.12,.12,.055,14,0,Math.PI/2);k.ball('steel',0x657080,x+a*r*.65,.24,zz+s*.13,.07);}
  }
}
function ar107ExcavatorDetail(k){
  for(const s of [-1,1]){
    const z=s*2.48;
    for(let i=-6;i<=6;i++){const x=i*.43;k.box('steel',0x948175,x,1.30,z,.38,.08,.055);k.box('steel',0x605851,x,.10,z,.40,.10,.055);}
    for(let i=0;i<8;i++){const x=-2.28+i*.66;k.box('steel',0x534f49,x,2.26,s*1.81,.11,1.72,.045);for(const y of [1.56,2.99])k.ball('brass',0xa48258,x,y,s*1.84,.065);}
    k.box('brass',0xd39e5f,-.40,3.21,s*1.80,4.35,.10,.04);
    // Upper cab trim (window stays in exact original position).
    k.box('steel',0x343e49,-1.38,4.01,s*1.48,2.00,1.28,.035);
    k.box('brass',0x9e8259,-1.38,4.68,s*1.49,2.04,.08,.04);
    k.box('steel',0x64695e,-1.39,3.40,s*1.49,2.05,.06,.045);
  }
  for(let i=0;i<5;i++){
    const t=(i+.5)/5,x=1.2+6.2*t,y=3.1+5.3*t;
    k.box('steel',0x5f5c54,x,y,-.6,.36,.24,.60,0,0,.70);
    k.ball('brass',0xc4a36a,x,y,-.28,.11);
  }
}

function ar107DrillDetail(k,x,z,r){
  for(const s of [-1,1]){
    const zz=z+s*r*.55;
    k.box('steel',0x4b4e52,x,.40,zz,r*1.82,.16,.025);
    k.box('brass',0xb08750,x,.79,zz,r*1.83,.06,.028);
    k.box('steel',0x676866,x,.58,zz,r*1.21,.22,.032);
    for(let i=-2;i<=2;i++){const xx=x+i*r*.32;k.box('brass',0xa3855f,xx,.59,zz+s*.02,.032,.25,.022);k.ball('steel',0x8c8b82,xx,.42,zz+s*.025,.029);}
    k.beam('steel',0x615b53,[x-r*.38,1.01,z+s*.105],[x+r*1.05,1.76,z+s*.105],.065);
    k.beam('brass',0xc2995d,[x-r*.40,.93,z+s*.115],[x+r*1.07,1.70,z+s*.115],.045);
  }
}
