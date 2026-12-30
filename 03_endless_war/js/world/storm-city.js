import { atelier } from './atelier-industry.js';
import { industry, fittings } from './master-industry.js';
// Storm city (3-1). Islands hang on chains over the cloud sea; dungeon coordinates throughout.
import * as THREE from 'three';
import { contactShadows } from './contact-shadows.js';
import { stormModels } from './storm-models.js';
import { installShutters } from './city-layer.js';
import { finishScenery } from './maze-surfaces.js';
import { hunterMech } from './hunter-mech.js';
import { deckMaterial, hullMaterials, noiseMap } from './storm-surfaces.js';
import { Kit, INK, island, dressRoom, islet, chain, car, rotor, insulator, millTower, pad } from './storm-props.js';
import { bolts, cloudSea, gustField, rain, rushing, scud, stormFront } from './storm-sky.js';

const TRACK = [[105, 104], [105, 112], [105, 124], [105, 136], [105, 148], [98, 164], [78, 175], [44, 177], [8, 168], [-12, 146], [-14, 112], [-14, 72], [-7, 44], [14, 32], [30, 32], [44, 32], [58, 32], [72, 32], [86, 32], [104, 36], [115, 50], [116.5, 66], [116, 82], [110, 94]];
const CARS = 4, CAR = 7.2, CAR_MODEL = ['prop_stormtrain_head', 'prop_stormtrain_car'];

export function installStormArt(sys) {
  const stage = sys.s, { g, map } = stage, cfg = sys.data, root = new THREE.Group(), owned = new Set();
  const keep = o => { owned.add(o); return o; };
  root.name = 'StormCity'; g.scene.add(root);
  const clock = { time: { value: 0 }, flash: { value: 0 }, drift: { value: 0 }, gust: { value: new THREE.Vector2() } };
  const noise = keep(noiseMap()), mats = hullMaterials(keep, clock), rooms = {}, models = keep(stormModels());

  // Night key: cool moonlight, violet bounce. The previous rig returns on dispose.
  const hemi = g.scene.children.find(o => o.isHemisphereLight), before = { fog: g.scene.fog?.color.getHex(), bg: g.scene.background?.getHex?.(), sun: [g.sun?.color.getHex(), g.sun?.intensity], hemi: hemi && [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity] };
  g.scene.fog?.color.setHex(0x100f2a); g.scene.background?.setHex?.(0x0b0b20);
  g.sun?.color.setHex(0xc4ccff); if (g.sun) g.sun.intensity = 1.75;
  if (hemi) { hemi.color.setHex(0xaab4ff); hemi.groundColor.setHex(0x3b2850); hemi.intensity = 1.12; }

  // ---------- islands ----------
  // Small finishes from every fixed island share one mesh each, which keeps the draw count flat.
  const common = new Kit(), pool = (kit, roles) => { for (const role of roles) if (kit.parts[role]) { (common.parts[role] ??= []).push(...kit.parts[role]); delete kit.parts[role]; } };
  const deckGeo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  map.rooms.forEach((r, i) => {
    const kit = new Kit(true);
    if (r.id !== 'train' && r.id !== 'vault' && r.id !== 'secret' && r.id !== 'bridge') island(kit, r.x0, r.z0, r.x1, r.z1, 101 + i * 37, 5.5 + r.w * .12);
    dressRoom(kit, r);
    const deck = new THREE.Mesh(deckGeo, deckMaterial(keep, r, clock, noise));
    industry(kit, r, deck, 'sky');
    atelier(kit, r, deck, 'sky', sys, mats, keep, clock);
    if (r.id !== 'train' && r.id !== 'secret') pool(kit, ['glow', 'ceramic', 'cloth', 'wood', 'brass']);
    const group = kit.build(mats, keep, 'Island_' + r.id);
    deck.position.set(r.cx, 0, r.cz); deck.scale.set(r.w, 1, r.h); deck.receiveShadow = true; deck.name = 'Deck_' + r.id;
    group.add(deck); root.add(group); rooms[r.id] = group;
  });

  // ---------- rails, gangways, hanging chains ----------
  const cube = keep(new THREE.BoxGeometry()); cube.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
  const batch = { steel: [], brass: [], glow: [], wood: [] }, at = new THREE.Matrix4(), tint = new THREE.Color();
  const bar = (role, color, x, y, z, w, h, d, ry = 0) => batch[role].push([new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z), color]);
  const post = (x, z, h = 1.02) => { bar('steel', INK.gun, x, h / 2, z, .26, h, .26); bar('brass', INK.brass, x, h, z, .36, .08, .36); bar('glow', INK.amber, x, h * .6, z + .135, .09, .34, .03); };
  for (const w of map.walls) {
    const x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2, a = w.x1 - w.x0, b = w.z1 - w.z0, across = a > b, len = Math.max(a, b);
    const slab = (role, color, y, h, d) => bar(role, color, x, y, z, across ? len : d, h, across ? d : len);
    slab('steel', INK.dark, .12, .3, .46); slab('steel', INK.gun, .52, .1, .1); slab('steel', INK.gun, .86, .12, .16); slab('brass', INK.brass, .28, .05, .5);
    const n = Math.max(1, Math.round(len / 2.5)); for (let i = 0; i <= n; i++) { const k = (i / n - .5) * (len - .26); post(x + (across ? k : 0), z + (across ? 0 : k)); }
  }
  // Open edges carry only a broken curb and marker lamps.
  for (const e of map.edges ?? []) {
    const across = e.side === 'N' || e.side === 'S', len = e.to - e.from;
    for (let k = .5; k < len; k += 1.9) { const u = e.from + k, x = across ? u : e.at, z = across ? e.at : u, broke = Math.sin(u * 9.1) > .2; bar('steel', INK.dark, x, .06, z, across ? 1.2 : .34, .16, across ? .34 : 1.2, broke ? .16 : 0); if (!broke) { bar('glow', INK.orange, x, .17, z, .2, .08, .2); bar('steel', INK.gun, x, .06, z, .3, .2, .3); } }
  }
  const outside = (x, z) => !map.walk.some(q => x > q.x0 - .04 && x < q.x1 + .04 && z > q.z0 - .04 && z < q.z1 + .04);
  const ropes = [];
  let step = 0;
  for (const link of map.links) for (let i = 0; i < link.path.length; i++) {
    const p = link.path[i], q = link.path[i + 1];
    if (i && i < link.path.length - 1) { step++; bar('steel', 0xa9b4dc, p.x, -.1 - step % 5 * .006, p.z, 3.1, .18, 3.1); }
    if (!q) continue;
    const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz), ry = dx ? 0 : Math.PI / 2, u = dx / (len || 1), v = dz / (len || 1);
    if (len < .1) continue;
    const inset = i ? 1.55 : 0, tail = i < link.path.length - 2 ? 1.55 : 0;
    for (let k = inset + .24; k < len - tail; k += .5) { const j = Math.sin((p.x + k) * 7.7 + p.z * 3.1); bar('wood', j > .5 ? 0xb99aa0 : INK.wood, p.x + u * k, -.09 + j * .012, p.z + v * k, .4, .14, 3.02 + j * .09, ry); }
    for (const s of [-1, 1]) {
      bar('steel', INK.dark, p.x + dx / 2 - v * 1.12 * s, -.3, p.z + dz / 2 + u * 1.12 * s, len, .3, .2, ry);
      if (len - inset - tail < 1.4) continue;
      const n = Math.max(1, Math.round((len - inset - tail) / 3.4)), spot = k => [p.x + u * k - v * 1.62 * s, p.z + v * k + u * 1.62 * s];
      for (let k = 0; k <= n; k++) {
        const a = spot(inset + (len - inset - tail) * k / n); if (!outside(...a)) continue; post(...a, 1.1);
        if (k === n) continue; const b = spot(inset + (len - inset - tail) * (k + 1) / n); if (outside(...b)) ropes.push([a, b]);
      }
    }
  }
  const ropeMat = keep(new THREE.MeshStandardMaterial({ map: keep(linkMap()), alphaTest: .4, side: THREE.DoubleSide, roughness: .4, metalness: .35, color: 0xd5ddff }));
  root.add(new THREE.Mesh(keep(ropeGeometry(ropes)), ropeMat));
  for (const [role, items] of Object.entries(batch)) {
    const m = keep(new THREE.InstancedMesh(cube, mats[role], items.length)); m.name = 'Rails_' + role; m.frustumCulled = false; m.receiveShadow = role !== 'glow';
    items.forEach(([matrix, color], i) => { m.setMatrixAt(i, matrix); m.setColorAt(i, tint.set(color)); }); root.add(m);
  }

  // ---------- the ring line ----------
  const line = new THREE.CatmullRomCurve3(TRACK.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); line.arcLengthDivisions = 900;
  const total = line.getLength();
  pool(viaduct(line, total), ['glow', 'brass', 'steel']);
  let laneAt = 0; { let best = 9; for (let i = 0; i < 900; i++) { const p = line.getPointAt(i / 900), d = Math.abs(p.z - map.byId.track.z0) + Math.abs(p.x - 105) * 4; if (d < best) { best = d; laneAt = i / 900 * total; } } }
  const trainKits = [true, false].map(head => { const kit = new Kit(); car(kit, 0, 0, CAR - .4, head); return kit.build(mats, keep, head ? 'Engine' : 'Coach', false); });
  const cars = Array.from({ length: CARS }, (_, i) => { const c = models.host(CAR_MODEL[i ? 1 : 0], trainKits[i ? 1 : 0].clone()); root.add(c); return c; });
  const parked = new THREE.Group(); parked.name = 'LastTrain'; root.add(parked);
  for (const [i, x, turn] of [[0, 35.2, -Math.PI / 2], [1, 81.4, -Math.PI / 2]]) { const c = models.host(CAR_MODEL[i], trainKits[i].clone()); c.scale.setScalar(2.9); c.rotation.y = turn; c.position.set(x, -1.9, 32); parked.add(c); }

  // ---------- far islets, tower landmark, mooring chains ----------
  { const kit = new Kit(); [[36, -5, 128, 1.1], [78, -6, 130, 1.3], [88, -5, 92, .9], [36, -6, 74, 1.2], [82, -5, 48, 1], [36, -7, 14, 1.4], [84, -6, 8, 1.2], [2, -6, 98, 1.1], [44, -7, 156, 1], [74, -4, 158, .9]].forEach(([x, y, z, s], i) => islet(kit, x, y, z, s, 71 + i * 13));
    for (const [a, b] of [[[31, -.6, 110], [47, -.8, 104]], [[73, -.8, 88], [91, -1, 78]], [[47, -1, 60], [27, -.8, 74]], [[67, -1, 138], [89, -1, 121]], [[53, -1, 141], [31, -1, 122]]]) chain(kit, a, b, 2.6, 1.5);
    pool(kit, ['glow', 'steel', 'rock']); }
  const sw = cfg.switch;
  { const cover = new Kit(true); for (const [x, z, r, kind] of sys.solids) { if (kind !== 'statue') { block(cover, x, z, r, kind); continue; } const kit = new Kit(); block(kit, 0, 0, 1.5, kind); const s = models.host('prop_stormguardian', kit.build(mats, keep, 'Guardian')); s.position.set(x, 0, z); s.scale.setScalar(r / 1.5); root.add(s); } leverBase(cover, sw); pool(cover, ['glow', 'ceramic', 'wood', 'rock', 'brass']); root.add(cover.build(mats, keep, 'Cover')); }
  { const set = common.build(mats, keep, 'CityShared', false); set.children.forEach(m => { m.frustumCulled = false; }); root.add(set); }
  const beacon = tower(mats, keep); root.add(beacon);

  // ---------- movers ----------
  const mill = map.byId.mill, wheels = [[mill.x0 + 3.6, 5.05, mill.z0 - .55, 4.3], [mill.x1 - 2.6, 3.7, mill.z0 - .75, 3]].map(([x, y, z, len]) => { const kit = new Kit(); rotor(kit, len); const o = kit.build(mats, keep, 'Rotor', false); o.position.set(x, y, z); root.add(o); return o; });
  const sock = windsock(mats, keep), corner = pad(map.byId.start, 0); sock.position.set(corner.x, corner.y, corner.z); root.add(sock);
  const vane = weathervane(mats, keep), wx = map.byId.weather; vane.position.set(wx.cx, 5.7, wx.z0 - 3.4); root.add(vane);
  const crateKit = new Kit(); crateKit.box('wood', INK.wood, 0, .5, 0, 1, 1, 1); for (const y of [.12, .88]) crateKit.box('brass', INK.brass, 0, y, 0, 1.06, .1, 1.06);
  const crate = crateKit.build(mats, keep, 'LooseCrate'); root.add(crate);
  const arm = (() => { const k = new Kit(); k.beam('steel', INK.white, [0, 0, 0], [0, 1.25, 0], .13); k.ball('glow', INK.orange, 0, 1.3, 0, .2); return k.build(mats, keep, 'Lever', false); })(); arm.position.set(sw.x, .75, sw.z - .5); root.add(arm);
  const lampGeo = keep(new THREE.SphereGeometry(.17, 10, 8)), lit = keep(new THREE.MeshBasicMaterial({ color: 0x79eaff })), unlit = keep(new THREE.MeshBasicMaterial({ color: 0x40304f })), stop = keep(new THREE.MeshBasicMaterial({ color: 0x3a1a22 }));
  const stages = [0, 1, 2].map(i => { const m = new THREE.Mesh(lampGeo, unlit); m.position.set(sw.x + (i - 1) * .55, 1.12, sw.z - .12); root.add(m); return m; });
  const signal = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(.24, .24, .16, 12).rotateX(Math.PI / 2)), stop, 6), tr = map.byId.track;
  [[-1.1, 3.75, tr.z0 - .1], [0, 3.75, tr.z0 - .1], [1.1, 3.75, tr.z0 - .1], [-2.5, 1.25, tr.z1 + .3], [2.5, 1.25, tr.z1 + .3], [-2.5, 2.4, tr.z0]].forEach(([x, y, z], i) => signal.setMatrixAt(i, at.makeTranslation(105 + x, y, z))); root.add(keep(signal));
  const span = new THREE.Group(), pf = map.byId.platform; { const k = new Kit(); k.box('steel', INK.gun, 0, 0, 3.8, 4.2, .24, 7.6); for (let z = .5; z < 7.4; z += .55) k.box('wood', INK.wood, 0, .16, z, 3.8, .1, .44); for (const s of [-1, 1]) { k.box('brass', INK.brass, s * 2.1, .3, 3.8, .16, .34, 7.6); k.box('glow', INK.cyan, s * 1.98, .32, 3.8, .05, .1, 7); } span.add(k.build(mats, keep, 'Drawbridge')); }
  span.position.set(pf.cx, -.2, pf.z0 - 7.9); root.add(span);
  const lid = new Kit(), cab = map.byId.secret; lid.box('steel', INK.dark, 0, .35, 0, 1.3, .7, .9); lid.box('brass', INK.brass, 0, .72, 0, 1.4, .1, 1); lid.box('glow', INK.violet, 0, .4, .47, .5, .2, .04); const casket = lid.build(mats, keep, 'ShardCase'); casket.position.set(cab.cx, 0, cab.cz); rooms.secret.add(casket);

  // ---------- air ----------
  const sky = cloudSea(keep, clock, noise), wisps = scud(keep, clock, noise), front = stormFront(keep, clock, noise), drops = rain(keep, clock), gust = gustField(keep, clock, noise), ride = rushing(keep, clock, noise), flashes = bolts(keep);
  root.add(sky.sea, wisps, front.mesh, drops.lines, gust.mesh, ride.group, ...flashes.pool);
  const fill = new THREE.PointLight(0xffd8b4, 9, 7.5, 1.6); root.add(fill);
  const halo = new THREE.Mesh(keep(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2)), lit); root.add(halo);
  const shadows = keep(contactShadows(stage, root)), locks = new THREE.Group(); root.add(locks);
  const shutters = installShutters(stage, locks, keep), finish = finishScenery(stage, locks, keep) ?? (() => {});
  const std = hex => keep(new THREE.MeshStandardMaterial({ color: hex, roughness: .6, metalness: .2 }));
  const mech = hunterMech(keep, cube, { shell: std(0x6b76a6), joints: std(0xd39e56), lamps: keep(new THREE.MeshBasicMaterial({ color: 0xffb94f })) }, finish);
  const steleKit = new Kit(); stele(steleKit); const steleArt = steleKit.build(mats, keep, 'EchoStele');

  let afterglow = 0, next = 3, ambient = 0, rideOn = 0, bridgeDown = 0, drop = 0;
  const flash = v => { afterglow = Math.max(afterglow, g.reduceMotion ? v * .25 : v); };
  const api = {
    lane: { total, cars: CARS, car: CAR },
    actor(f) { if (f.id === 'enemy08') f.mesh.add(mech()); else if (f.id === 'prop_echostele') f.mesh.add(models.host('prop_echostele', steleArt.clone())); },
    strike(x, z, size = 1) { flashes.strike(x, z, size); flash(.62 * size); },
    update(dt) {
      const still = g.reduceMotion, h = g.party.active, focus = g.camRig.focus, t = still ? 0 : dt;
      clock.time.value += t; clock.drift.value += t * (sys.ride > 0 ? 26 : 1);
      afterglow = Math.max(0, afterglow - dt * 2.1); clock.flash.value = afterglow;
      // Distant sheet lightning, never faster than one pulse every four seconds.
      if (!still && (next -= dt) <= 0) { next = 4.2 + (ambient++ * .618 % 1) * 4.5; const near = ambient % 2 ? -1 : 1; flash(.4); beacon.userData.bolt = .55; flashes.strike(focus.x + near * (7 + ambient * .754 % 1 * 5), focus.z - 15 - ambient * .57 % 1 * 6, 1.15); }
      if (hemi) hemi.intensity = 1.12 + afterglow * 1.25;
      const w = sys.gust; clock.gust.value.set(w.blow * w.dir[0], w.blow * w.dir[1]); gust.show(w.room ?? map.byId.start, w.dir, w.warn, w.blow, w.lee);
      sky.update(dt, focus, still); drops.lines.visible = !still; drops.update(focus); front.mesh.visible = sys.frontZ < focus.z + 24; if (front.mesh.visible) front.update(sys.frontZ, focus.x); flashes.update(dt);
      fill.position.set(h.x, 3.1, h.z + .5);
      wheels.forEach((o, i) => { o.rotation.z -= t * (i ? .9 : .55 + sys.blade * 2.6); });
      sock.rotation.y += (Math.atan2(-w.dir[1], w.dir[0]) - sock.rotation.y) * Math.min(1, dt * 3); sock.children[0].rotation.z = -.65 + Math.min(1, w.warn * .4 + w.blow) * .62 + Math.sin(clock.time.value * 6) * .05;
      const aim = sys.target?.(); if (aim) vane.rotation.y = Math.atan2(aim.x - vane.position.x, aim.z - vane.position.z);
      crate.position.set(sys.crate.x, 0, sys.crate.z);
      arm.rotation.z = .7 - 1.4 * Math.min(1, ((sys.steps.weather ?? 0) + sys.hold / sw.sec) / sw.steps); stages.forEach((m, i) => { m.material = i < (sys.steps.weather ?? 0) ? lit : unlit; });
      const work = sys.station; halo.visible = !!work; if (work) { const r = 1.75 + .12 * Math.cos(clock.time.value * 3); halo.position.set(work.x, .06, work.z); halo.scale.set(r, 1, r); }
      casket.visible = !sys.caseOpen;
      const warn = sys.train.warn; stop.color.setHex(warn > 0 ? (still || Math.sin(clock.time.value * 9) > 0 ? 0xff4a2c : 0xffa63d) : sys.train.on ? 0x2f8f86 : 0x40304f);
      const docked = stage.keys.has('switch'); parked.visible = rooms.train.visible = docked;
      cars.forEach((c, i) => {
        const s = sys.train.t * cfg.train.speed, turn = cfg.train.every, open = cfg.train.speed * 5, run = s < open ? s : open + (s - open) * (total - open) / (cfg.train.speed * turn - open);
        const u = (((laneAt + run - CAR / 2 - i * CAR) / total) % 1 + 1) % 1; c.visible = !docked || s < open || turn - sys.train.t < 4; if (!c.visible) return;
        line.getPointAt(u, c.position); const d = line.getTangentAt(u); c.position.y = .06; c.rotation.y = Math.atan2(d.x, d.z);
      });
      rideOn += ((sys.ride > 0 ? 1 : 0) - rideOn) * Math.min(1, dt * 2.4); ride.set(rideOn < .01 ? 0 : rideOn);
      bridgeDown += ((sys.bridgeOpen ? 1 : 0) - bridgeDown) * Math.min(1, dt * 2); span.rotation.x = -(1 - bridgeDown) * 1.25;
      drop += ((sys.cabinDown ? 1 : 0) - drop) * Math.min(1, dt * (sys.cabinDown ? 2.2 : 1.1)); rooms.secret.position.y = -7 * drop; rooms.secret.rotation.z = drop * .3 + (sys.cabinShake && !still ? Math.sin(clock.time.value * 21) * .004 * sys.cabinShake : 0);
      // The landmark keeps a fixed bearing: north, just under the horizon line.
      beacon.position.set(focus.x + THREE.MathUtils.clamp((58 - focus.x) * .16, -7, 7), -13.6, focus.z - (g.camRig.portrait ? 42 : 34)); beacon.visible = focus.z > 44;
      beacon.userData.bolt = Math.max(0, beacon.userData.bolt - dt); beacon.userData.arc.visible = beacon.userData.bolt > 0;
      shutters(); shadows.update();
    },
    dispose() {
      root.removeFromParent(); for (const o of owned) o.dispose();
      if (before.fog != null) g.scene.fog.color.setHex(before.fog); if (before.bg != null) g.scene.background.setHex(before.bg);
      if (g.sun) { g.sun.color.setHex(before.sun[0]); g.sun.intensity = before.sun[1]; } if (hemi) { hemi.color.setHex(before.hemi[0]); hemi.groundColor.setHex(before.hemi[1]); hemi.intensity = before.hemi[2]; }
    },
  };
  return api;
}

function linkMap() {
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 64; const c = canvas.getContext('2d');
  for (const [w, col] of [[15, '#262b49'], [9, '#8f9bc8'], [3, '#e6ecff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.roundRect(12, 14, 74, 36, 18); c.stroke(); c.beginPath(); c.moveTo(74, 32); c.lineTo(140, 32); c.moveTo(-10, 32); c.lineTo(24, 32); c.stroke(); }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; return map;
}
function ropeGeometry(ropes) {
  const p = [], uv = [], n = 6;
  for (const [a, b] of ropes) for (const y of [.98, .55]) for (let i = 0; i < n; i++) {
    const at = k => { const t = k / n; return [a[0] + (b[0] - a[0]) * t, y - Math.sin(t * Math.PI) * .22, a[1] + (b[1] - a[1]) * t]; }, s = at(i), e = at(i + 1), len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.6;
    const h = .075; p.push(s[0], s[1] - h, s[2], e[0], e[1] - h, e[2], e[0], e[1] + h, e[2], s[0], s[1] - h, s[2], e[0], e[1] + h, e[2], s[0], s[1] + h, s[2]);
    const u = i / n * len, v = (i + 1) / n * len; uv.push(u, 0, v, 0, v, 1, u, 0, v, 1, u, 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
function viaduct(line, total) {
  const kit = new Kit(), n = 190, pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n % 1, p = line.getPointAt(u), d = line.getTangentAt(u); return { x: p.x, z: p.z, nx: -d.z, nz: d.x }; });
  const sweep = (role, color, a, b) => { // One ribbon between two offsets [side, y].
    const p = []; for (let i = 0; i < n; i++) { const s = pts[i], e = pts[i + 1], v = (q, [o, y]) => [q.x + q.nx * o, y, q.z + q.nz * o]; p.push(...v(s, a), ...v(e, b), ...v(e, a), ...v(s, a), ...v(s, b), ...v(e, b)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); kit.add(role, color, g);
  };
  sweep('steel', INK.gun, [1.75, -.07], [-1.75, -.07]); sweep('steel', INK.dark, [-1.75, -.07], [-1.6, -1.35]); sweep('steel', INK.dark, [1.6, -1.35], [1.75, -.07]);
  for (const s of [-.92, .92]) sweep('glow', 0xcfd9ff, [s + .055, -.045], [s - .055, -.045]);
  sweep('glow', INK.amber, [-1.77, -.42], [-1.76, -.52]); sweep('glow', INK.amber, [1.76, -.52], [1.77, -.42]); sweep('brass', INK.brass, [-1.8, -.06], [-1.8, -.26]); sweep('brass', INK.brass, [1.8, -.26], [1.8, -.06]);
  for (let i = 0; i < n; i += 6) { const p = pts[i]; kit.box('steel', INK.gun, p.x, -7.6, p.z, 1.5, 12.6, 1.5); kit.box('steel', INK.dark, p.x, -1.6, p.z, 3, .7, 2.4); kit.box('glow', INK.amber, p.x, -4, p.z + .78, .16, 2.4, .05); }
  return kit;
}
function tower(mats, keep) {
  const kit = new Kit();
  kit.lathe('steel', INK.gun, 0, 0, 0, [[3.4, -3], [2.6, 0], [1.9, 2.2], [2.3, 2.6], [1.4, 3], [1, 5.4], [1.3, 5.7], [.5, 6], [.12, 8.6]], 12);
  for (const [y, r] of [[.6, 2.5], [2.5, 2.4], [5.6, 1.4]]) kit.hoop('brass', INK.brass, 0, y, 0, r, .16);
  for (let i = -3; i < 4; i++) { const a = i * .42; kit.box('glow', i % 2 ? INK.warm : INK.violet, Math.sin(a) * 2.1, 1.5, Math.cos(a) * 2.1, .3, .7, .1, a); }
  kit.ball('glow', INK.violet, 0, 8.7, 0, .34);
  const o = kit.build(mats, keep, 'ThunderTower', false), arc = bolts(keep).pool[1]; arc.visible = false; arc.material.uniforms.life.value = .9; arc.position.y = 8.4; arc.scale.setScalar(.75); o.add(arc); o.userData = { bolt: 0, arc }; return o;
}
function windsock(mats, keep) {
  const kit = new Kit(), o = new THREE.Group(), pole = new Kit();
  for (let i = 0; i < 4; i++) kit.add('cloth', i % 2 ? INK.cream : INK.orange, new THREE.CylinderGeometry(.3 - i * .05, .35 - i * .05, .55, 10, 1, true), kit.place(.3 + i * .54, 0, 0, 0, 0, Math.PI / 2));
  const arm = kit.build(mats, keep, 'Windsock', false); arm.position.y = 3.1; o.add(arm); pole.drum('steel', INK.gun, 0, 1.6, 0, .06, .09, 3.2, 8); pole.box('steel', INK.dark, 0, .1, 0, .6, .2, .6); pole.ball('brass', INK.brass, 0, 3.25, 0, .12); o.add(pole.build(mats, keep, 'SockPole')); return o;
}
function weathervane(mats, keep) {
  const kit = new Kit(); kit.drum('brass', INK.brass, 0, .4, 0, .06, .1, 1.2, 8); kit.beam('brass', INK.brass, [0, .9, -1.5], [0, .9, 1.7], .12); kit.drum('glow', INK.amber, 0, .9, 1.95, .02, .34, .8, 4, 0, Math.PI / 2);
  kit.sheet(INK.red, [0, .95, -.7], [0, 1.5, -.9], [0, 1.45, -1.9], [0, .95, -1.7], 3); kit.ball('ceramic', INK.white, 0, .35, 0, .26); return kit.build(mats, keep, 'Weathervane', false);
}
function block(kit, x, z, r, kind) {
  fittings(kit, x, z, r, kind);
  if (kind === 'anchor') { kit.box('steel', INK.dark, x, .15, z, r * 2, .3, r * 2); kit.box('steel', INK.gun, x, .62, z, r * 1.6, .85, r * 1.6); kit.box('brass', INK.brass, x, 1.06, z, r * 1.75, .12, r * 1.75); kit.drum('steel', 0xc3d2ff, x, 1.4, z, .24, .3, .65, 10); chain(kit, [x - r, .5, z + r], [x + r, 1.5, z - r * .2], -.1, .95, 0xc3cdf4); kit.box('glow', INK.cyan, x, .6, z + r * .82, r, .1, .05); }
  else if (kind === 'mill') { millTower(kit, x, z, 1.5, r / 1.5); for (let i = 0; i < 3; i++) kit.box('wood', INK.wood, x, 1.75, z, r * 2.6, .1, .3, i * 1.05); }
  else { // Market statue: a coiled storm guardian on a lit plinth.
    kit.lathe('rock', 0xd8d3ee, x, 0, z, [[r, 0], [r, .35], [r * .82, .45], [r * .7, 1.1], [r * .85, 1.2], [r * .8, 1.35], [0, 1.36]], 8); kit.hoop('brass', INK.brass, x, .4, z, r * .9, .07);
    for (let i = 0; i < 16; i++) { const a = i * .62, q = r * (.62 - i * .026); kit.ball('ceramic', i % 2 ? 0x8fa6e8 : 0xb9c8ff, x + Math.cos(a) * q, 1.5 + i * .085, z + Math.sin(a) * q, .24 - i * .006); }
    kit.ball('ceramic', 0xd6e0ff, x, 2.95, z + .12, .3, .85); for (const s of [-1, 1]) kit.beam('brass', INK.brass, [x + s * .12, 3.1, z], [x + s * .42, 3.6, z - .2], .07); kit.ball('glow', INK.violet, x, 2.95, z + .42, .09);
  }
}
function leverBase(kit, { x, z }) {
  kit.box('steel', INK.dark, x, .12, z - .5, 2.4, .24, 1.3); kit.box('steel', INK.gun, x, .6, z - .55, 2, .8, .8); kit.box('brass', INK.brass, x, 1.02, z - .5, 2.1, .1, 1); insulator(kit, x - 1.4, 0, z - .6, 1, 4); insulator(kit, x + 1.4, 0, z - .6, 1, 4); kit.hoop('brass', INK.brass, x, .62, z - .1, .3, .06, 0, 0, 14);
}
function stele(kit) {
  kit.box('rock', 0xcac5e6, 0, .15, 0, 1.5, .3, .9); kit.box('rock', 0xe2def5, 0, 1.2, 0, 1.05, 1.9, .42); kit.box('rock', 0xcac5e6, 0, 2.2, 0, 1.25, .2, .56);
  for (const q of [.16, .3, .43]) kit.hoop('glow', INK.violet, 0, 1.35, .23, q, .024, 0, 0, 18); kit.box('brass', INK.brass, 0, .52, .22, .9, .12, .05);
}
