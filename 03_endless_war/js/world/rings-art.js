import { zhulongMaster } from "./zhulong-master.js";
import { atelierOn, masterOn, studioOn } from '../core/config.js';
import { surface } from './terrain-art.js';
// Between sky and earth (5-2): two great gilt wheels in a violet dusk, the winch, the loose carriage, the gaze
// that walks the candle gallery, two singers around a sleeping heart, a street that hangs the wrong way up,
// and the torch dragon. Sky, decks, guards and day/night come from the shared Kunlun art.
import * as THREE from 'three';
import { installSkyArt, prop as marbleProp, colonnade, MARBLE, SHADE, STONE, GOLD, DARK, CYAN } from './eye-art.js';
import { ringDecks } from './ring-surfaces.js';
import { beastMaterials } from './forge-beasts.js';
import { zhulong, shade } from './ring-beasts.js';
import { zhulong as torchDragon } from './ar112.js';
import { Kit } from './storm-props.js';
import { relics, relicArms, relicCar, steleFrame, hangingCity } from './relic-art.js';

const TAU = Math.PI * 2, HUB = [104, 80], VIOLET = 0xb48cff, EMBER = 0xff8a4a, JADE = 0x6ff0c0, MOON = 0xffe6a6;
const LOOK = {
  name: 'TurningRings', seed: 5207, decks: ringDecks, prop, decor, extras, eye: false, dark: 'boss', lamp: 'start', sea: [104, 80, 460, 420],
  day: [0x8d7fb8, 0xffdcae, 2.5, 0xece2ff, 0x9a7070, 1.5], night: [0x120f30, 0xa9a8ff, .95, 0x7f7bdc, 0x221c50, 1.15],
  clouds: ['.36,.30,.60', '1.,.79,.68', '.03,.03,.13', '.20,.19,.48'],
};
export const installRingArt = sys => installSkyArt(sys, LOOK);

function prop(kit, x, z, r, kind) {
  if (kind === 'conduit') return; // They fall in the last phase, so they are built as moving pieces.
  if (kind === 'column') {
    kit.drum('ceramic', MARBLE, x, .16, z, r * 1.1, r * 1.25, .32, 10); kit.drum(surface('column') ? 'column' : 'ceramic', SHADE, x, 1.7, z, r * .7, r * .82, 2.8, 10);
    for (const y of [.5, 1.7, 3]) kit.hoop('gilt', GOLD, x, y, z, r * .86, .07, 0, Math.PI / 2, 18);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; kit.drum('ceramic', 0xfff2dc, x + Math.cos(a) * r * 1.35, .34, z + Math.sin(a) * r * 1.35, .1, .12, .5, 7); kit.drum('glow', 0xffb648, x + Math.cos(a) * r * 1.35, .74, z + Math.sin(a) * r * 1.35, .01, .09, .3, 6); }
  } else if (kind === 'winch') {
    kit.drum('ceramic', MARBLE, x, .25, z, r, r * 1.15, .5, 16); kit.hoop('gilt', GOLD, x, .52, z, r * .95, .08, 0, Math.PI / 2, 32); kit.drum('gilt', GOLD, x, 1.1, z, .34, .48, 1.2, 10); kit.ball('glow', VIOLET, x, 2.3, z, .26);
  } else if (kind === 'gear') {
    kit.drum('steel', DARK, x, .3, z, r * .6, r * .8, .6, 10); kit.drum('gilt', GOLD, x, .74, z, r * .82, r * .82, .26, 20);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; kit.box('gilt', GOLD, x + Math.cos(a) * r * .92, .74, z + Math.sin(a) * r * .92, .3, .24, .26, -a); }
    kit.drum('ceramic', SHADE, x, 1, z, .3, .4, .5, 8); kit.drum('glow', CYAN, x, 1.3, z, .16, .16, .14, 8);
  } else if (kind === 'dais') {
    for (let i = 0; i < 3; i++) kit.drum('ceramic', i % 2 ? SHADE : MARBLE, x, .18 + i * .32, z, r * (1 - i * .2), r * (1.06 - i * .2), .34, 20);
    kit.hoop('gilt', GOLD, x, 1.02, z, r * .62, .08, 0, Math.PI / 2, 32); for (const [q, y] of [[.95, .4], [.75, .72]]) kit.hoop('glow', VIOLET, x, y, z, r * q, .03, 0, Math.PI / 2, 32);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; kit.drum('ceramic', 0xc9a8ff, x + Math.cos(a) * .6, 1.35, z + Math.sin(a) * .5, .02, .22, .9 + (i % 3) * .3, 5, i, .25 * Math.sin(a), -.25 * Math.cos(a)); }
  } else if (kind === 'stele') {
    kit.box('ceramic', SHADE, x, .2, z, r * 2, .4, r * 1.7); kit.box('rock', STONE, x, 1.3, z, r * 1.25, 1.9, r * .75, 0, -.06); kit.box('gilt', GOLD, x, 2.3, z - .05, r * 1.45, .16, r * .95); for (const s of [-1, 1]) kit.drum('gilt', GOLD, x + s * r * .5, 2.6, z - .05, .02, .13, .5, 5, 0, 0, -s * .4);
  } else marbleProp(kit, x, z, r, kind);
}

function decor(kits, map, rand) {
  colonnade(kits, map, rand);
  const at = id => [kits.get(id), map.byId[id]];
  { // The broken monorail: a trestle that ends in the air.
    const [kit, r] = at('outerE');
    for (let i = 0; i < 4; i++) { const x = r.x1 + 2 + i * 3.4, y = -.4 - i * .5; kit.box('steel', DARK, x, y, 79, 3.2, .3, 2.4, 0, 0, -.12); kit.box('gilt', GOLD, x, y + .2, 78, 3.2, .1, .12, 0, 0, -.12); kit.box('gilt', GOLD, x, y + .2, 80, 3.2, .1, .12, 0, 0, -.12); }
  }
  { // Windows of the hanging city, roofs pointing down.
    const [kit, r] = at('secret');
    if (relics()) hangingCity(kit, r.cx, r.z0, rand); else
    for (let i = 0; i < 7; i++) {
      const x = r.x0 - 2.4 + i * 2.4, z = r.z0 - 2.2 - (i % 3) * 1.4, h = 3.4 + (i % 3) * 1.6, y = -h / 2 + 1.5;
      kit.box('rock', i % 2 ? STONE : DARK, x, y, z, 1.9, h, 1.8); kit.drum('rock', 0x9a3c55, x, y - h / 2 - .5, z, 1.5, .05, 1, 4, Math.PI / 4);
      for (let k = 0; k < 6; k++) kit.box('glow', rand() > .4 ? 0xffd08a : 0x8ce8ff, x - .5 + (k % 2), y + h / 2 - .6 - (k >> 1) * .9, z + .92, .42, .4, .04);
    }
  }
  { // The mirrored door behind the last cache.
    const [kit, r] = at('vault');
    kit.box('ceramic', MARBLE, r.cx, 1.2, r.z0 + .4, 3, 2.6, .4); kit.hoop('gilt', GOLD, r.cx, 1.3, r.z0 + .66, .95, .09, 0, 0, 32); kit.drum('glow', 0xb9d6ff, r.cx, 1.3, r.z0 + .62, .85, .85, .05, 28, 0, Math.PI / 2); kit.box('glow', 0x35407a, r.cx, 1.3, r.z0 + .67, .05, 1.6, .03, 0, 0, .5);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kit.box('steel', STONE, r.cx + s * 3.9, .45, r.z0 + 1.6 + i * 1.9, 1, .9, 1.3);
  }
  { // Six seats around a low table: somebody counted.
    const [kit, r] = at('rest');
    kit.drum('ceramic', MARBLE, r.x0 + 2.6, .4, r.cz, 1, 1.1, .2, 14); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; kit.drum('gilt', [EMBER, VIOLET, JADE, CYAN, GOLD, MOON][i], r.x0 + 2.6 + Math.cos(a) * 1.55, .24, r.cz + Math.sin(a) * 1.55, .3, .34, .42, 9); }
    kit.box('steel', STONE, r.x1 - 1.4, .7, r.cz, 1.2, 1.4, 1.6); kit.box('glow', 0xffd9a0, r.x1 - 1.4, 1, r.cz + .82, .9, .4, .04);
  }
}

// Violet to gold band of light, walked down the gallery by the dragon's eye.
const GAZE = `
  varying vec3 at; uniform float time,edge; uniform sampler2D noise;
  void main(){ float n=texture2D(noise,at.xz*.16+vec2(time*.4,0.)).r, k=1.-abs(at.z-edge)/1.1;
    gl_FragColor=vec4(mix(vec3(1.,.55,.18),vec3(1.,.95,.72),k)*(.8+.5*n),smoothstep(0.,.35,k)*.82); }`;

function extras({ sys, stage, map, root, keep, mats, basic, glow, instances, set, box, flat, clock, rail, noise, gem, gemMat, halos, WORLDSPACE }) {
  const { data } = sys, { g } = stage, creature = beastMaterials(keep), [hx, hz] = HUB, one = new Kit();
  if (mats.scale) creature.scale = mats.scale;
  // ---------- the two wheels ----------
  const wheels = [[80, -2.4, .9, 1], [49, -1.9, .7, -1]].map(([r, y, w, dir]) => {
    const spin = new THREE.Group(); spin.position.set(hx, y, hz);
    for (const d of [-w, w]) { const m = new THREE.Mesh(keep(new THREE.TorusGeometry(r + d, .16, 6, 180)), rail); m.rotation.x = Math.PI / 2; spin.add(m); }
    const n = Math.round(r * 1.1), slab = instances(box, mats.ceramic ? keep(new THREE.MeshStandardMaterial({ color: 0xd9d2ee, roughness: .6 })) : rail, n, 'WheelStones', spin), bead = instances(box, basic(MOON), Math.round(n / 3), 'WheelLamps', spin);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; set(slab, i, Math.cos(a) * r, -.1, Math.sin(a) * r, w * 1.7, .3, r * TAU / n * .82, -a); if (i % 3 === 0 && i / 3 < bead.count) set(bead, i / 3, Math.cos(a) * r, .14, Math.sin(a) * r, .34, .2, .34, -a); }
    root.add(spin); return { spin, dir, bead, turn: 0 };
  });
  // ---------- bridges and their three lamps ----------
  const marks = [...sys.gates.map(k => ({ x: k.at.x, z: k.at.z, across: !!k.out[0], lit: () => sys.lamps() })), ...map.links.filter(l => l.lock).map(l => ({ x: l.lock.at.x, z: l.lock.at.z, across: l.sideA === 'E' || l.sideA === 'W', lit: () => stage.openLocks.has(l.i) ? 3 : 0 }))];
  const lamps = instances(keep(new THREE.IcosahedronGeometry(.2, 1)), basic(0xffffff), marks.length * 6, 'BridgeLamps'), tone = new THREE.Color();
  marks.forEach((m, i) => { for (let k = 0; k < 6; k++) { const s = k < 3 ? -1.75 : 1.75, d = (k % 3 - 1) * .75; set(lamps, i * 6 + k, m.x + (m.across ? d : s), .75, m.z + (m.across ? s : d), 1); } });
  const planks = sys.gates.map(k => { const m = new THREE.Mesh(box, keep(new THREE.MeshStandardMaterial({ color: 0xc9b88f, roughness: .6, emissive: 0x1c1408 }))); m.scale.set(2.8, .12, 3.4); m.position.set(k.at.x, .02, k.at.z - .4); root.add(m); return m; });
  // ---------- winch arms, conduits, carriage ----------
  const arms = new Kit(); if (relics()) relicArms(arms); else for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; arms.beam('gilt', GOLD, [0, 1.5, 0], [Math.cos(a) * 2.5, 1.5, Math.sin(a) * 2.5], .16); arms.ball('ceramic', MARBLE, Math.cos(a) * 2.5, 1.5, Math.sin(a) * 2.5, .2); }
  const winch = arms.build(mats, keep, 'WinchArms', false); winch.position.set(data.winch.at[0], 0, data.winch.at[1]); root.add(winch);
  const dial = new THREE.Mesh(keep(new THREE.RingGeometry(data.winch.reach - .16, data.winch.reach, 72).rotateX(-Math.PI / 2)), basic(CYAN)); dial.position.set(winch.position.x, .07, winch.position.z); root.add(dial);
  marbleProp(one, 0, 0, .75, 'conduit'); const pipe = one.build(mats, keep, 'Conduit', false);
  const conduits = sys.solids.filter(q => q[3] === 'conduit').map(([x, z]) => { const m = pipe.clone(); m.position.set(x, 0, z); m.rotation.y = Math.atan2(x - hx, z - hz); m.rotation.order = 'YXZ'; root.add(m); return m; });
  const cab = new Kit(); if (relics()) relicCar(cab); else { cab.box('ceramic', MARBLE, 0, 1.05, 0, 3, 1.5, 1.9); cab.box('gilt', GOLD, 0, 1.86, 0, 3.2, .16, 2.1); cab.box('steel', DARK, 0, .22, 0, 2.7, .3, 1.6);
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) cab.box('glow', i === 1 ? 0x8ce8ff : 0xffd9a0, -.95 + i * .95, 1.25, s * .97, .66, .55, .04); cab.box('gilt', GOLD, 0, .55, s * .98, 3, .12, .06); }
  cab.box('glow', EMBER, -1.52, .75, 0, .04, .24, 1.2); } const car = cab.build(mats, keep, 'Carriage', false); root.add(car);
  const spot = new THREE.Mesh(keep(new THREE.RingGeometry(.88, 1, 36).rotateX(-Math.PI / 2)), basic(CYAN, .85)); root.add(spot);
  // ---------- gaze ----------
  const gazeMat = keep(new THREE.ShaderMaterial({ uniforms: { time: clock.time, noise: { value: noise }, edge: { value: 0 } }, vertexShader: WORLDSPACE, fragmentShader: GAZE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const midW = map.byId.midW, gaze = new THREE.Mesh(flat, gazeMat), shaft = new THREE.Mesh(box, glow(0xffc86a, .32)); gaze.scale.set(midW.w, 1, 2.2); shaft.scale.set(midW.w, 2.4, .12); root.add(gaze, shaft);
  const lids = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 18, 10)), basic(0xffc24a)); lids.scale.set(.25, .8, 1.5); root.add(lids);
  // ---------- singers and the sleeping heart ----------
  const singers = sys.singers.map((m, i) => {
    const k = new Kit(), c = i ? MOON : JADE; k.lathe('ceramic', i ? 0xf3e2ff : 0xd6fff0, 0, 0, 0, [[.52, 0], [.36, .55], [.2, 1.05], [.27, 1.3], [.1, 1.5]], 12); k.ball('ceramic', 0xffe3d2, 0, 1.72, 0, .22, 1.1); k.ball('ceramic', i ? 0xffe39a : 0x4aa894, 0, 1.8, -.08, .27, 1); k.lathe('ceramic', i ? 0xffe39a : 0x4aa894, 0, .75, -.2, [[.05, 0], [.24, .3], [.2, .95]], 8);
    if (i) k.hoop('glow', c, 0, 2.12, -.08, .34, .03, 0, .3, 22); else for (const s of [-1, 1]) k.drum('ceramic', 0x4aa894, s * .17, 2.08, -.05, .01, .12, .32, 5);
    for (const s of [-1, 1]) k.beam('ceramic', 0xffe3d2, [s * .22, 1.25, .05], [s * .12, 1.1, .5], .1); k.ball('glow', c, 0, 1.15, .55, .12);
    const body = k.build(mats, keep, 'Singer' + i, false), halo = new THREE.Mesh(keep(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2)), basic(c)); body.position.set(m.x, 0, m.z); body.scale.setScalar(1.15); halo.position.set(m.x, .08, m.z); root.add(body, halo); return { m, body, halo, c };
  });
  const [dx, dz] = data.solids.find(q => q[3] === 'dais'), soulMat = keep(new THREE.MeshStandardMaterial({ color: relics() ? 0x9a6cf0 : 0xcaa8ff, emissive: relics() ? 0x4c1fc4 : 0x7a3cff, emissiveIntensity: .8, roughness: .15, flatShading: true })), soul = new THREE.Mesh(keep(new THREE.OctahedronGeometry(.62, 0)), soulMat); root.add(soul);
  const waves = instances(keep(new THREE.RingGeometry(.975, 1, 72).rotateX(-Math.PI / 2)), glow(VIOLET, .55), 3, 'Pulse');
  const ghosts = [0, 1].map(() => { const m = shade(keep, creature); m.visible = false; root.add(m); return m; });
  // ---------- gravity arrows, stele glyphs, lightning bridge ----------
  const arrowGeo = keep(new THREE.ConeGeometry(.34, .9, 3).rotateX(Math.PI / 2).scale(1, .08, 1)), arrows = instances(arrowGeo, basic(0xffffff), 12, 'GravityArrows'), glyphs = instances(relics() ? steleFrame(keep) : box, basic(0xffffff), data.steles.at.length, 'SteleGlyphs');
  data.steles.at.forEach(([x, z], i) => relics() ? set(glyphs, i, x, 1.4, z + .34, 1, 1, 1, 0, -.06) : set(glyphs, i, x, 1.35, z + .34, .5, 1.1, .06, 0, -.06));
  const last = map.links.find(l => l.lock?.key === 'shenting'), path = last.path, bolts = instances(box, basic(0xd9c6ff), 48, 'LightningBridge');
  const legs = path.slice(1).map((q, i) => ({ a: path[i], b: q, len: Math.hypot(q.x - path[i].x, q.z - path[i].z) })), total = legs.reduce((s, l) => s + l.len, 0);
  const on = k => { let d = k * total; for (const l of legs) { if (d <= l.len || l === legs.at(-1)) { const s = Math.min(1, d / (l.len || 1)); return { x: l.a.x + (l.b.x - l.a.x) * s, z: l.a.z + (l.b.z - l.a.z) * s }; } d -= l.len; } };
  // ---------- the rim that turns ----------
  const rimR = data.arena.rim, rim = new THREE.Group(); rim.position.set(hx, .05, hz); root.add(rim);
  const teeth = instances(arrowGeo, basic(GOLD, .85), 24, 'RimArrows', rim);
  const flame = instances(keep(new THREE.TetrahedronGeometry(.2, 0)), basic(0xffb24a), 26, 'Embers');
  // Build the studio sculpt with the rest of the level, before the boss enters.
  const model = torchDragon(), readyDragon = model ?? (masterOn() ? zhulongMaster(keep, atelierOn()) : studioOn() ? zhulong(keep, creature) : null);
  const atelier=atelierOn() && surface('heavens');
  if (atelier && !model) {
    // Warm reflected light from the well keeps the expression legible
    // against the sunset. No extra point light or shadow pass.
    const face=readyDragon.head.getObjectByName('Face');
    if (face) face.material.emissive.setHex(0x4c281c);
  }
  let dragon = null, sway = 0;

  return {
    actor(f) { if (f.id === 'beast05') { dragon = { f, ...(readyDragon ?? zhulong(keep, creature)) }; f.mesh.add(dragon.root); f.bar.visible = false; } },
    strike() {},
    dispose() { model?.rig.free(); },
    update(dt, time, e, h, still) {
      const near = (x, z, d = 34) => Math.abs(x - h.x) < d && Math.abs(z - h.z) < d, id = stage.activeRoom?.id;
      wheels.forEach(q => { const push = q.dir > 0 && sys.inside && stage.sealed === 'outerN' ? .012 : .0025; if (!still) q.turn += dt * push * q.dir; q.spin.rotation.y = q.turn; });
      marks.forEach((m, i) => { const lit = m.lit(); for (let k = 0; k < 6; k++) lamps.setColorAt(i * 6 + k, tone.setHex(k % 3 < lit ? 0xffe28a : 0x6a2f52)); }); lamps.instanceColor.needsUpdate = true;
      planks.forEach(m => { const want = sys.aligned ? 0 : Math.PI / 2.6; m.rotation.y += (want - m.rotation.y) * Math.min(1, dt * 4); });
      const spun = sys.winch / data.winch.sec; winch.rotation.y = -spun * TAU * 2.5; dial.visible = near(dial.position.x, dial.position.z); dial.material.color.setHex(spun >= 1 ? GOLD : sys.inside ? 0xffe28a : CYAN);
      conduits.forEach((m, i) => { const want = sys.fallen ? 1.42 : 0; m.rotation.x += (want - m.rotation.x) * Math.min(1, dt * (2.2 + i * .3)); });
      car.position.set(sys.car.x, sys.car.state === 'slide' ? .08 : 0, sys.car.z); car.rotation.z = sys.car.state === 'warn' ? Math.sin(time * 40) * .03 : 0; spot.visible = sys.car.state === 'ready' && id === 'outerE'; if (spot.visible) { const s = data.car.reach * (.94 + .04 * Math.sin(time * 4)); spot.position.set(sys.car.x, .07, sys.car.z); spot.scale.set(s, 1, s); }
      const k = sys.beam; gaze.visible = shaft.visible = k.state === 'move'; lids.visible = near(midW.x1 + 3, k.z || midW.cz) && id === 'midW';
      if (gaze.visible) { gazeMat.uniforms.edge.value = k.z; gaze.position.set(midW.cx, .09, k.z); shaft.position.set(midW.cx, 1.2, k.z); }
      lids.position.set(midW.x1 + 2.4, 2.6, k.state === 'idle' ? midW.cz : k.z); lids.scale.y += ((k.state === 'idle' ? .08 : .8) - lids.scale.y) * Math.min(1, dt * 6);
      const beat = sys.heart / data.heart.sec, live = near(dx, dz);
      for (const q of singers) { const up = q.m.alive; q.body.visible = q.halo.visible = live && !sys.joined; q.body.position.y += ((up ? .06 + Math.sin(time * 2 + q.m.i) * .06 : -.55) - q.body.position.y) * Math.min(1, dt * 5); const s = .5 + .55 * (up ? q.m.hp / q.m.maxHp : q.m.p / data.singers.wake); q.halo.scale.set(s, 1, s); q.halo.material.color.setHex(up ? q.c : 0xff4a6a); }
      soul.visible = live && !sys.joined; soul.position.set(dx, 2.5 + Math.sin(time * 1.3) * .1, dz); soul.rotation.y = time * .7; const throb = Math.pow(Math.max(0, Math.sin(time * (2 + beat * 3))), 6); soul.scale.setScalar(1 + throb * .28 * (.3 + beat)); soulMat.emissiveIntensity = .5 + beat + throb;
      waves.visible = live && stage.sealed === 'midE' && beat < 1; if (waves.visible) { for (let i = 0; i < 3; i++) { const s = ((time * .5 + i / 3) % 1) * 6 + .8; set(waves, i, dx, .1, dz, s, 1, s); } waves.instanceMatrix.needsUpdate = true; }
      let n = 0; for (const q of sys.strikes) if (q.head && n < 2) { const m = ghosts[n++], s = 1 - q.t / q.cfg.warn, down = Math.max(0, (s - .82) / .18); m.visible = true; m.position.set(q.p.x, -4.5 + Math.min(1, s * 2.2) * 6.6 - down * 2.4, q.p.z - .4); m.rotation.x = -.25 + down * .5; }
      for (let i = n; i < 2; i++) ghosts[i].visible = false;
      const f = sys.flip; arrows.visible = id === 'secret' && !sys.hasShard(); if (arrows.visible) {
        const r = map.byId.secret, d = f.dir ?? [1, 0], hot = f.state === 'pull', on2 = f.state !== 'idle', ry = Math.atan2(d[0], d[1]);
        for (let i = 0; i < 12; i++) { const slide = hot ? (time * 3 % 1) * .8 : 0; set(arrows, i, r.x0 + 1.4 + (i % 4) * 2.4 + d[0] * slide, .1, r.z0 + 1.6 + Math.floor(i / 4) * 2.4 + d[1] * slide, on2 ? 1 : .5, 1, on2 ? 1 : .5, ry); arrows.setColorAt(i, tone.setHex(hot ? 0xff5a6e : on2 ? 0xffd25a : 0x8f86c8)); }
        arrows.instanceMatrix.needsUpdate = arrows.instanceColor.needsUpdate = true; }
      sys.glyphs.forEach((cd, i) => glyphs.setColorAt(i, tone.setHex(i >= data.steles.lit ? 0x4a4678 : cd > 0 ? 0x8a6a4a : [EMBER, JADE, VIOLET][i]))); glyphs.instanceColor.needsUpdate = true;
      bolts.visible = stage.openLocks.has(last.i) && near(104, 116); if (bolts.visible) { for (let i = 0; i < 48; i++) { const strand = i % 3 - 1, a = on((i / 3 | 0) / 16), b = on(((i / 3 | 0) + 1) / 16), j = still ? 0 : Math.sin(time * 9 + i * 2.7) * .22, ax = a.x + strand * .8 + j, bx = b.x + strand * .8 - j; set(bolts, i, (ax + bx) / 2, .12, (a.z + b.z) / 2, Math.hypot(bx - ax, b.z - a.z) + .1, .07, .1 + .06 * (strand === 0), Math.atan2(-(b.z - a.z), bx - ax)); } bolts.instanceMatrix.needsUpdate = true; }
      const inBoss = id === 'boss' || near(hx, hz, 26); rim.visible = inBoss && sys.fallen > 0; if (rim.visible) { const dir = sys.day ? 1 : -1; if (!still) sway += dt * dir * data.arena.drift / rimR; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + sway, r = rimR + 1.6; set(teeth, i, Math.cos(a) * r, .04, Math.sin(a) * r, .9, 1, .9, -a + (dir > 0 ? 0 : Math.PI)); } teeth.instanceMatrix.needsUpdate = true; }
      gem.visible = inBoss; gemMat.emissive.setHex(sys.day ? 0x3fb4d8 : 0x7a5cff);
      flame.visible = !!dragon && !dragon.f.dead;
      if(atelier){
        // Retract the floating orbits to the altar during combat so the
        // lower coils and telegraphs are not hidden by the rear arcs.
        const combat=flame.visible;
        halos.forEach((m,i)=>{
          m.position.y=combat ? 1.72-.35*i : 3.04+.3*i;
          m.scale.setScalar(combat ? .72 : 1.12);
        });
        if(combat)gem.position.y=2.56;
        gem.scale.set(1.65,2.67,1.65).multiplyScalar(combat ? .77 : 1);
      }
      if (dragon) {
        const { f: b, head, eyes, root: body } = dragon; if (b.dead) { dragon = null; flame.visible = false; return; }
        b.bar.visible = false;
        if (dragon.animate) dragon.animate(b,dt,time,e,still);
        else {
          const open = b.down ? .12 : 1 - e, heave = b.state === 'windup' ? Math.min(1, 1 - b.t / (b.w || 1)) : 0;
          body.position.y = Math.sin(time * 1.1) * .08 - (b.down ? .8 : 0); body.rotation.z = Math.sin(time * .7) * .02;
          head.position.set(Math.sin(time * .8) * .35, 7.6 + Math.sin(time * 1.2) * .15 - (b.down ? 4.8 : heave * .9), .55 + (b.state === 'recover' ? 1.3 : heave * -.5) + (b.down ? 2.2 : 0)); head.rotation.set((b.down ? -.2 : -.62) + heave * .4, Math.sin(time * .6) * .16, 0);
          dragon.follow?.();
          for (const m of eyes) m.scale.y = Math.max(.08, open);
        }
        for (let i = 0; i < 26; i++) { const s = (time * .35 + i / 26) % 1, a = i * 2.4 + time * .3, r = 2.6 + (i % 5) * .4; set(flame, i, b.x + Math.cos(a) * r, .4 + s * 6, b.z + Math.sin(a) * r, (1 - s) * (1 + (i % 3) * .4), undefined, undefined, a); } flame.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
