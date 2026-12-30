import { withTerrainRoom, ar107FormalTerrain, ar107TargetRoom, ar107Batch2On } from './terrain-art.js';
import { ar107On, ar107V2On, ar107Finish, ar107Clouds, v2Mist } from './ar107-atmosphere.js';
import { atelier } from './atelier-industry.js';
import { industry, tackDrum } from './master-industry.js';
// Thunder tower (3-2). Each floor is a terrace of war drums on concentric galleries round one drum
// column; only the floor the party stands on is drawn, and the lifts carry the view between them.
import * as THREE from 'three';
import { contactShadows } from './contact-shadows.js';
import { installShutters } from './city-layer.js';
import { finishScenery } from './maze-surfaces.js';
import { hunterMech } from './hunter-mech.js';
import { deckMaterial, hullMaterials, noiseMap } from './storm-surfaces.js';
import { Kit, INK, insulator, chain } from './storm-props.js';
import { bolts, gustField, rain } from './storm-sky.js';
import { towerDecks, towerSky, vortex } from './tower-surfaces.js';

const AXIS = 45;
// Per floor: gallery radius, gallery centre z, and the light that brightens toward the summit.
const FLOORS = [
  { radius: 30, z: 139, fog: 0x08202a, sun: [0xbdeee8, 1.45], sky: 0x9fd8d4, ground: 0x18303a, fill: .98 },
  { radius: 27, z: 98, fog: 0x122a40, sun: [0xd2efff, 1.7], sky: 0xaedaf0, ground: 0x2a2f4a, fill: 1.08 },
  { radius: 21, z: 64, fog: 0x2a2c55, sun: [0xe2e2ff, 1.88], sky: 0xc2c4ff, ground: 0x44304a, fill: 1.18 },
  { radius: 19, z: 22, fog: 0x4c4480, sun: [0xfff2e8, 2.15], sky: 0xd8d0ff, ground: 0x5a4466, fill: 1.32 },
];
// Drum columns stand just outside a north wall, so they never hide the floor being fought on.
const COLUMNS = [[[50, 143.3, 1.4, 1], [47.6, 117.6, 2.5]], [[43, 83.4, 2.4], [71, 79.5, 2]], [[53, 49.4, 2.6]], [[43.4, 30.6, 1.6, 1], [33, -2.5, 2.6], [63, -2.5, 2.6]]];
const STONE = 0xb7d4d2, LACQUER = 0x4f8f8c, PLUM = 0x8a6f96, TEAL = 0x7ff2ff;

export function installTowerArt(sys) {
  const stage = sys.s, { g, map } = stage, cfg = sys.data, root = new THREE.Group(), owned = new Set();
  const keep = o => { owned.add(o); return o; };
  root.name = 'ThunderTower'; g.scene.add(root);
  const clock = { time: { value: 0 }, flash: { value: 0 }, gust: { value: new THREE.Vector2() } };
  const noise = keep(noiseMap()), mats = hullMaterials(keep, clock), rooms = {};
  const hemi = g.scene.children.find(o => o.isHemisphereLight), before = { fog: g.scene.fog?.color.getHex(), bg: g.scene.background?.getHex?.(), sun: [g.sun?.color.getHex(), g.sun?.intensity], hemi: hemi && [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity] };

  const floors = FLOORS.map((_, i) => { const group = new THREE.Group(); group.name = 'Floor' + (i + 1); root.add(group); return { group, kit: new Kit(true), bars: { rock: [], brass: [], glow: [], steel: [] } }; });
  const floorAt = z => z > 117 ? 0 : z > 79 ? 1 : z > 49 ? 2 : 3;
  const deckGeo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  // ---------- drum terraces ----------
  for (const r of map.rooms) {
    const f = floors[sys.floorOf[r.id] - 1], deck = new THREE.Mesh(deckGeo, withTerrainRoom(ar107FormalTerrain()&&ar107TargetRoom(stage.id,r.id,'summit'),()=>deckMaterial(keep, r, clock, noise, towerDecks[r.id], { wet: r.id === 'balcony' || r.id === 'summit' ? '.55' : r.id === 'drumhall' ? '.2' : '0.', warm: '#274a4a' })));
    deck.position.set(r.cx, 0, r.cz); deck.scale.set(r.w, 1, r.h); deck.receiveShadow = true; deck.name = 'Deck_' + r.id;
    f.group.add(deck); rooms[r.id] = deck;
    drumBody(f.kit, r, sys.floorOf[r.id] === 4 ? PLUM : LACQUER);
    industry(f.kit, r, deck, 'tower');
    atelier(f.kit, r, deck, 'tower', sys, mats, keep, clock);
  }

  // ---------- galleries round the axis, far below the decks ----------
  FLOORS.forEach((tier, i) => {
    const { kit } = floors[i], upper = i === 3;
    for (const [k, y] of [[1, -5.5], [1.42, -10.5]]) {
      const q = tier.radius * k;
      kit.lathe('rock', upper ? 0xc3b8e0 : 0x8fb6b8, AXIS, y, tier.z, [[q - 2, -1.1], [q - 2, 0], [q + .6, 0], [q + .6, -.5], [q, -1.6]], 48);
      for (const d of [-2, .6]) kit.hoop('brass', INK.brass, AXIS, y + .06, tier.z, q + d, .14, 0, Math.PI / 2, 48);
      kit.hoop('glow', TEAL, AXIS, y + .05, tier.z, q - 1.1, .05, 0, Math.PI / 2, 48);
      for (let n = 0; n < 36; n++) {
        const a = n / 36 * Math.PI * 2, x = AXIS + Math.sin(a) * (q + .35), z = tier.z + Math.cos(a) * (q + .35);
        kit.box('glow', TEAL, x, y - 2.6, z, .16, 2.6, .16, a); kit.box('rock', upper ? 0xa79cc8 : 0x6f9a9e, x, y - 3.2, z, .8, 4.6, .5, a);
      }
    }
    for (const [x, z, q, short] of COLUMNS[i]) column(kit,x,z,q,short?5:8.4,upper?PLUM:LACQUER,ar107Batch2On()&&!upper);
  });

  // ---------- balustrades ----------
  const cube = keep(new THREE.BoxGeometry()); cube.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
  const bar = (f, role, color, x, y, z, w, h, d, ry = 0) => floors[f].bars[role].push([new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z), color]);
  for (const w of map.walls) {
    const x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2, a = w.x1 - w.x0, b = w.z1 - w.z0, across = a > b, len = Math.max(a, b), f = floorAt(z);
    const slab = (role, color, y, h, d) => bar(f, role, color, x, y, z, across ? len : d, h, across ? d : len);
    slab('rock', STONE, .13, .3, .5); slab('brass', INK.brass, .66, .09, .2); slab('glow', TEAL, .3, .05, .53);
    const n = Math.max(1, Math.round(len / 2.2));
    for (let i = 0; i <= n; i++) {
      const k = (i / n - .5) * (len - .3), px = x + (across ? k : 0), pz = z + (across ? 0 : k);
      bar(f, 'rock', STONE, px, .42, pz, .3, .78, .3); bar(f, 'brass', INK.brass, px, .86, pz, .4, .1, .4);
    }
  }
  // Open edges: a broken curb with amber markers, the one warm warning colour here.
  for (const e of map.edges) {
    const across = e.side === 'N' || e.side === 'S', len = e.to - e.from, f = floorAt(across ? e.at : (e.from + e.to) / 2);
    for (let k = .4; k < len; k += 1.3) {
      const u = e.from + k, x = across ? u : e.at, z = across ? e.at : u;
      bar(f, 'rock', 0x6f8f94, x, .05, z, across ? .7 : .3, .14, across ? .3 : .7, Math.sin(u * 7.3) * .18); bar(f, 'glow', INK.orange, x, .15, z, .18, .07, .18);
    }
  }

  // ---------- causeways and lift platforms ----------
  const liftLinks = new Set(sys.lifts.map(l => l.link));
  const way = (f, p, q) => {
    const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz); if (len < .1) return;
    const ry = dx ? 0 : Math.PI / 2, u = dx / len, v = dz / len;
    bar(f, 'rock', 0x8fb0b2, p.x + dx / 2, -.2, p.z + dz / 2, len + 1.4, .34, 2.9, ry);
    bar(f, 'glow', TEAL, p.x + dx / 2, -.015, p.z + dz / 2, len, .02, .09, ry);
    for (const s of [-1, 1]) {
      bar(f, 'brass', INK.brass, p.x + dx / 2 - v * 1.42 * s, -.02, p.z + dz / 2 + u * 1.42 * s, len, .08, .12, ry);
      bar(f, 'rock', 0x5f868c, p.x + dx / 2 - v * 1.3 * s, -1, p.z + dz / 2 + u * 1.3 * s, len, 1.2, .2, ry);
    }
  };
  for (const link of map.links) if (!liftLinks.has(link)) for (let i = 0; i < link.path.length - 1; i++) way(sys.floorOf[link.a] - 1, link.path[i], link.path[i + 1]);
  const lit = keep(new THREE.MeshBasicMaterial({ color: TEAL }));
  const lampGeo = keep(new THREE.CylinderGeometry(.24, .24, .34, 10)), discGeo = keep(new THREE.RingGeometry(1.05, 1.35, 40).rotateX(-Math.PI / 2));
  const lampMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), on = new THREE.Color(TEAL), off = new THREE.Color(0x3d3458);
  const spots = floors.map(() => ({ lamps: [], rings: [] }));
  const pads = sys.lifts.flatMap(lift => lift.ends.map((end, i) => {
    const f = sys.floorOf[end.room] - 1, { kit } = floors[f], up = sys.floorOf[lift.ends[1 - i].room] > f + 1;
    way(f, end.door, end);
    kit.drum('rock', 0x9cc0c0, end.x, -.3, end.z, 1.75, 1.75, .5, 24); kit.drum('rock', 0x5f868c, end.x, -1.3, end.z, 1.6, .5, 1.6, 12);
    kit.hoop('brass', INK.brass, end.x, -.03, end.z, 1.68, .11, 0, Math.PI / 2, 32);
    // Guide cables run the way the platform travels.
    for (const sx of [-1, 1]) chain(kit, [end.x + sx * 1.85, up ? -.2 : -12, end.z], [end.x + sx * 1.85, up ? 8 : 1.2, end.z], 0, .8);
    const from = spots[f].lamps.length;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = end.x + sx * 1.42, z = end.z + sz * 1.42;
      kit.drum('steel', INK.dark, x, .22, z, .12, .16, .5, 8); kit.hoop('brass', INK.brass, x, .48, z, .27, .05, 0, Math.PI / 2, 12);
      spots[f].lamps.push([x, .66, z]);
    }
    spots[f].rings.push([end.x, .03, end.z]);
    return { lift, f, from, ring: spots[f].rings.length - 1, open: null };
  }));
  const instances = (parent, geo, mat, at, name) => {
    const m = keep(new THREE.InstancedMesh(geo, mat, at.length)), place = new THREE.Matrix4(); m.name = name; m.frustumCulled = false;
    at.forEach(([x, y, z], i) => m.setMatrixAt(i, place.makeTranslation(x, y, z))); parent.add(m); return m;
  };
  const lamps = spots.map((q, f) => q.lamps.length && { posts: instances(floors[f].group, lampGeo, lampMat, q.lamps, 'PadLamps'), rings: instances(floors[f].group, discGeo, lampMat, q.rings, 'PadRings') });

  // ---------- room pieces ----------
  const forges = [];
  sys.solids.forEach(([x, z, q, kind], i) => {
    if (kind === 'forge') forges.push({ x, z, q, i });
    else prop(floors[floorAt(z)].kit, x, z, q, kind, i);
  });
  // The forges break one by one, so they are instances: one draw per material, a smashed one scaled away.
  const forgeKit = new Kit(), forgeSet = new THREE.Group(), place = new THREE.Matrix4(), gone = new THREE.Matrix4().makeScale(0, 0, 0);
  prop(forgeKit, 0, 0, forges[0].q, 'forge', 0);
  for (const part of forgeKit.build(mats, keep, 'Forge').children) {
    const m = keep(new THREE.InstancedMesh(part.geometry, part.material, forges.length)); m.frustumCulled = false; m.receiveShadow = true; forgeSet.add(m);
  }
  floors[floorAt(forges[0].z)].group.add(forgeSet);
  let standing = -1;
  decor(floors, map);

  floors.forEach((f, i) => {
    f.group.add(f.kit.build(mats, keep, 'Terrace' + (i + 1), false));
    for (const [role, items] of Object.entries(f.bars)) {
      if (!items.length) continue;
      const m = keep(new THREE.InstancedMesh(cube, mats[role], items.length)), tint = new THREE.Color(); m.name = 'Rails_' + role; m.frustumCulled = false; m.receiveShadow = role !== 'glow';
      items.forEach(([matrix, color], k) => { m.setMatrixAt(k, matrix); m.setColorAt(k, tint.set(color)); }); f.group.add(m);
    }
  });

  // ---------- thunder drums ----------
  const drumKit = new Kit(); thunderDrum(drumKit, cfg.drum.r);
  const headGeo = keep(new THREE.CircleGeometry(cfg.drum.r * .86, 28).rotateX(-Math.PI / 2));
  const skin = keep(new THREE.MeshStandardMaterial({ color: 0xc9ad80, roughness: .75 })), live = keep(new THREE.MeshBasicMaterial({ color: 0xbdf4ff, toneMapped: false }));
  const haloGeo = keep(new THREE.RingGeometry(1.15, 1.3, 40).rotateX(-Math.PI / 2));
  const drumParts = drumKit.build(mats, keep, 'ThunderDrum').children, drumSets = [];
  // AR107 second batch: fine alloy trim inside the original barrel/base footprint.
  let ar107DrumParts=[];
  if(ar107Batch2On()){
    const k=new Kit(),r=cfg.drum.r;
    for(const y of [.36,1.12]){
      k.hoop('brass',0xd0a872,0,y,0,r*(y>1?.94:.90),.034,0,Math.PI/2,28);
      for(let j=0;j<20;j++){const a=j*Math.PI/10,q=r*(y>1?.93:.90);k.ball('brass',0xb69258,Math.cos(a)*q,y+.032,Math.sin(a)*q,.027);}
    }
    for(const y of [.63,.76])k.hoop('wood',0x332b34,0,y,0,r*1.051,.013,0,Math.PI/2,28);
    ar107DrumParts=k.build(mats,keep,'AR107_B2_DrumTrim',false).children;
  }
  floors.forEach((f, i) => {
    const list = sys.drums.filter(d => floorAt(d.z) === i); if (!list.length) return;
    const at = y => list.map(d => [d.x, y, d.z]);
    for (const part of drumParts) instances(f.group, part.geometry, part.material, at(0), 'Drum').receiveShadow = true;
    const chosen=list.filter(d=>d.room==='drumhall');
    if(chosen.length)for(const part of ar107DrumParts)instances(f.group,part.geometry,part.material,chosen.map(d=>[d.x,0,d.z]),'AR107_B2_DrumTrim').receiveShadow=true;
    drumSets.push({ list, dull: instances(f.group, headGeo, skin, at(1.19), 'DrumSkin'), bright: instances(f.group, headGeo, live, at(1.19), 'DrumLive'), mark: instances(f.group, haloGeo, lit, at(.06), 'DrumHalo') });
  });
  const pose = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const drumState = () => {
    for (const set of drumSets) {
      set.list.forEach((d, i) => {
        const on = sys.done[d.room] || d.lit > 0, k = sys.done[d.room] ? 1 : .7 + .3 * d.lit / cfg.drum.sec;
        set.dull.setMatrixAt(i, on ? none : pose.makeTranslation(d.x, 1.19, d.z));
        set.bright.setMatrixAt(i, on ? pose.makeTranslation(d.x, 1.19, d.z) : none);
        // The halo shrinks as a single drum runs out of time.
        set.mark.setMatrixAt(i, on ? pose.makeScale(k, 1, k).setPosition(d.x, .06, d.z) : none);
      });
      for (const m of [set.dull, set.bright, set.mark]) m.instanceMatrix.needsUpdate = true;
    }
  };

  // ---------- air ----------
  const sky = towerSky(keep, clock, noise), eye = vortex(keep, clock, noise), drops = rain(keep, clock), gust = gustField(keep, clock, noise), flashes = bolts(keep);
  eye.position.set(48, 9, -1); eye.scale.set(34, 1, 30);
  // Speed rings stream past the platform while it travels.
  const shaftGeo = keep(new THREE.TorusGeometry(2.5, .07, 6, 40).rotateX(Math.PI / 2)), shaft = new THREE.Group(), shaftMat = keep(new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  for (let i = 0; i < 6; i++) shaft.add(new THREE.Mesh(shaftGeo, shaftMat));
  shaft.visible = false;
  root.add(sky.sea, eye, drops.lines, gust.mesh, shaft, ...flashes.pool);
  const fill = new THREE.PointLight(0xffdcb8, 8, 7.5, 1.6); root.add(fill);
  const halo = new THREE.Mesh(keep(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2)), lit); root.add(halo);
  const veil = g.root?.querySelector('#hud') ? document.createElement('div') : null;
  if (veil) { veil.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0;background:linear-gradient(#0b1630,#123a4a 55%,#0b1630)'; g.root.querySelector('#hud').prepend(veil); }
  const shadows = keep(contactShadows(stage, root)), locks = new THREE.Group(); root.add(locks);
  const shutters = installShutters(stage, locks, keep), finish = finishScenery(stage, locks, keep) ?? (() => {});
  const std = hex => keep(new THREE.MeshStandardMaterial({ color: hex, roughness: .6, metalness: .2 }));
  const mech = hunterMech(keep, cube, { shell: std(0x6b76a6), joints: std(0xd39e56), lamps: keep(new THREE.MeshBasicMaterial({ color: 0xffb94f })) }, finish);

  // Distant decoration only: far outside the playable tower and below its summit.
  const ar107 = ar107Finish(stage, root, mats, clock, noise, 'tower', 'summit', keep);
  let farTower,farMist;
  if(ar107){
    ar107Clouds(sky,ar107.state);
    const f=new Kit(), r=map.byId.summit, x=r.cx+7, z=r.z0-26;
    if(ar107V2On())ar107FarTower(f,x,z);else{
    for(const [y,q] of [[-16,10],[-12,8],[-8,6]]){
      f.lathe('rock',0x4d527b,x,y,z,[[q-1,0],[q-1,.8],[q+.3,.8],[q+.3,0],[q,-.9]],32);f.drum('rock',0x3e4668,x,y+.27,z,q-.8,q-.8,.7,36);f.lathe('wood',0x50516b,x,y-2.45,z,[[q*.43,0],[q*.51,.6],[q*.51,2.4],[q*.46,2.8]],26);for(let j=0;j<12;j++){const a=j*Math.PI/6;f.box('glow',0x4d8ec8,x+Math.cos(a)*q*.52,y-1.0,z+Math.sin(a)*q*.52,.13,1.2,.16);}
      f.hoop('brass',0x8d704d,x,y+.85,z,q,.10,0,Math.PI/2,36);
      f.hoop('glow',0x5a99ce,x,y+.65,z,q-.9,.06,0,Math.PI/2,36);
      for(let i=0;i<12;i++){const a=i*Math.PI/6, px=x+Math.cos(a)*q*.83,pz=z+Math.sin(a)*q*.83;f.drum('rock',0x394361,px,y-1.3,pz,.42,.56,3.2,10);f.hoop('brass',0x795b39,px,y-.05,pz,.47,.09,0,Math.PI/2,14);f.box('glow',0x4da0e3,px,y-1.1,pz-.45,.16,1.6,.07);}
    }
    for(let i=0;i<15;i++){const a=-2.82+i*.10,b=a+.10,q=19,y=-12+i*.15;const p=[x+Math.cos(a)*q,y,z+Math.sin(a)*q], v=[x+Math.cos(b)*q,y+.15,z+Math.sin(b)*q];f.beam('rock',0x414868,p,v,1.1);f.beam('brass',0x8b6746,[p[0],p[1]+.4,p[2]],[v[0],v[1]+.4,v[2]],.12);if(i%3===0)f.box('rock',0x40456a,p[0],y-3,p[2],.6,6,.6);}
    }
    farTower=f.build(mats,keep,'AR107_DistantTower',false);if(ar107V2On()){farTower.position.set(-1.5,-2.1,1.9);farMist=v2Mist(keep,clock,noise,r,ar107.state);farMist.visible=false;root.add(farMist);}farTower.visible=false;for(const mesh of farTower.children){const original=mesh.material,mat=keep(original.clone());mat.onBeforeCompile=original.onBeforeCompile;mat.customProgramCacheKey=()=>original.customProgramCacheKey()+'|AR107-far';mat.fog=false;if(ar107V2On()&&mat.isMeshStandardMaterial){mat.emissive.setHex(0x20284e);mat.emissiveIntensity=.26;}mesh.material=mat;}root.add(farTower);
  }
  let afterglow = 0, next = 2.5, ambient = 0, shown = 0, lifting = 0;
  const flash = v => { afterglow = Math.max(afterglow, g.reduceMotion ? v * .25 : v); };
  const light = floor => {
    const k = FLOORS[floor - 1];
    g.scene.fog?.color.setHex(k.fog); g.scene.background?.setHex?.(k.fog);
    g.sun?.color.setHex(k.sun[0]); if (g.sun) g.sun.intensity = k.sun[1];
    if (hemi) { hemi.color.setHex(k.sky); hemi.groundColor.setHex(k.ground); hemi.intensity = k.fill; }
  };
  const api = {
    actor(f) { if (f.id === 'enemy08') f.mesh.add(mech()); },
    strike(x, z, size = 1) { flashes.strike(x, z, size); flash(.6 * size); },
    update(dt) {
      const still = g.reduceMotion, h = g.party.active, focus = g.camRig.focus, t = still ? 0 : dt, floor = sys.floor;
      clock.time.value += t; afterglow = Math.max(0, afterglow - dt * 2.1); clock.flash.value = afterglow;
      if (floor !== shown) { shown = floor; light(floor); floors.forEach((f, i) => { f.group.visible = i === floor - 1; }); eye.visible = floor === 4; drops.lines.visible = floor > 1 && !still; }
      // Sheet lightning comes more often the higher the party stands.
      if (!still && floor > 1 && (next -= dt) <= 0) { next = 9 - floor * 1.5 + (ambient++ * .618 % 1) * 3; flash(.14 + floor * .07); flashes.strike(focus.x + (ambient % 2 ? -1 : 1) * (7 + ambient * .754 % 1 * 5), focus.z - 16, 1.1); }
      if (hemi) hemi.intensity = FLOORS[floor - 1].fill + afterglow;
      if(ar107){const on=ar107.update();const summit=(stage.current?.id??stage.activeRoom?.id)==='summit';farTower.visible=on&&summit;if(farMist)farMist.visible=on&&summit;const k=FLOORS[floor-1];
        g.sun?.color.setHex(on?(ar107V2On()?0xd8d9ff:0xc2c9ff):k.sun[0]);if(g.sun)g.sun.intensity=on?(ar107V2On()?2.18:2.45):k.sun[1];
        if(hemi){hemi.color.setHex(on?0x9492d9:k.sky);hemi.groundColor.setHex(on?0x382548:k.ground);hemi.intensity=on?(ar107V2On()?.92:1.02)+afterglow:k.fill+afterglow;}
      }
      const ride = sys.ride, k = ride ? ride.t / cfg.lift.ride : 0, way = ride ? (ride.up ? -1 : 1) : 0;
      // The floor being left slides away under the platform, then the next one settles into place.
      lifting = !ride || still ? 0 : k < .6 ? way * (k / .6) ** 2 * 9 : -way * (1 - (k - .6) / .4) ** 2 * 6;
      floors[floor - 1].group.position.y = lifting;
      if (veil) veil.style.opacity = ride ? String(Math.max(0, 1 - Math.abs(k - .6) / .17)) : '0';
      shaft.visible = !!ride && !still;
      if (shaft.visible) { shaft.position.set(h.x, 0, h.z); shaft.children.forEach((o, i) => { const p = ((i / 6 + way * clock.time.value * 1.1) % 1 + 1) % 1; o.position.y = -6 + p * 12; }); shaftMat.opacity = .55 * Math.sin(Math.PI * Math.min(1, k)); }
      const w = sys.gust; clock.gust.value.set(w.blow * w.dir[0], w.blow * w.dir[1]); gust.show(w.room ?? map.byId.start, w.dir, w.warn, w.blow, w.lee);
      sky.update(focus, (floor - 1) / 3); drops.update(focus); flashes.update(dt);
      fill.position.set(h.x, 3.1, h.z + .5);
      for (const pad of pads) {
        const open = sys.liftOpen(pad.lift); if (open === pad.open) continue;
        pad.open = open; const set = lamps[pad.f], tone = open ? on : off;
        for (let i = 0; i < 4; i++) set.posts.setColorAt(pad.from + i, tone);
        set.rings.setColorAt(pad.ring, tone); set.posts.instanceColor.needsUpdate = set.rings.instanceColor.needsUpdate = true;
      }
      drumState();
      if (standing !== sys.broken.size) {
        standing = sys.broken.size;
        for (const m of forgeSet.children) { forges.forEach((f, k) => m.setMatrixAt(k, sys.broken.has(f.i) ? gone : place.makeTranslation(f.x, 0, f.z))); m.instanceMatrix.needsUpdate = true; }
      }
      const work = sys.station; halo.visible = !!work; if (work) { const r = 1.5 + .1 * Math.cos(clock.time.value * 3); halo.position.set(work.x, .07, work.z); halo.scale.set(r, 1, r); }
      shutters(); shadows.update();
    },
    dispose() {
      root.removeFromParent(); veil?.remove(); for (const o of owned) o.dispose();
      if (before.fog != null) g.scene.fog.color.setHex(before.fog); if (before.bg != null) g.scene.background.setHex(before.bg);
      if (g.sun) { g.sun.color.setHex(before.sun[0]); g.sun.intensity = before.sun[1]; } if (hemi) { hemi.color.setHex(before.hemi[0]); hemi.groundColor.setHex(before.hemi[1]); hemi.intensity = before.hemi[2]; }
    },
  };
  return api;
}

/** Barrel under a deck: bulging lacquer body, gold rims, V lacing and tacks, like a war drum. */
function drumBody(kit, r, color) {
  const n = 40, cx = r.cx, cz = r.cz;
  const at = (i, k, y) => {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return [cx + Math.sign(c) * Math.abs(c) ** .24 * (r.w / 2) * k, y, cz + Math.sign(s) * Math.abs(s) ** .24 * (r.h / 2) * k];
  };
  const strip = (role, tone, y0, k0, y1, k1) => {
    const p = [];
    for (let i = 0; i < n; i++) { const a = at(i, k0, y0), b = at(i + 1, k0, y0), c = at(i + 1, k1, y1), d = at(i, k1, y1); p.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); geo.computeVertexNormals();
    kit.add(role, tone, geo);
  };
  strip('brass', INK.brass, -.05, 1.0, -.45, 1.035);
  strip('wood', color, -.45, 1.02, -2.1, 1.085); strip('wood', color, -2.1, 1.085, -3.8, 1.0);
  strip('brass', INK.brass, -3.8, 1.02, -4.25, 1.0); strip('rock', 0x4d7078, -4.25, .97, -6, .45);
  for (let i = 0; i < n; i += 2) {
    kit.beam('brass', INK.cream, at(i, 1.05, -.5), at(i + 1, 1.1, -2.6), .09); kit.beam('brass', INK.cream, at(i + 1, 1.1, -2.6), at(i + 2, 1.05, -.5), .09);
    const [x, y, z] = at(i + 1, 1.08, -3.1); kit.ball('brass', INK.brass, x, y, z, .17);
    if (i % 4 === 0) { const [gx, , gz] = at(i, 1.09, -2.6); kit.box('glow', TEAL, gx, -2.7, gz, .14, 1.1, .14); }
  }
}
/** The drum column: stacked barrels with a live core showing between them. */
function column(kit, x, z, r, top, color,detail=false) {
  for (let y = -12; y < top; y += 3) {
    kit.lathe('wood', color, x, y, z, [[r * .86, 0], [r * 1.04, .7], [r * 1.04, 1.6], [r * .86, 2.3]], 14);
    for (const q of [0, 2.3]) kit.hoop('brass', INK.brass, x, y + q, z, r * .9, .12, 0, Math.PI / 2, 20);
    kit.drum('glow', TEAL, x, y + 2.65, z, r * .5, r * .5, .7, 10);
    if(detail){
      for(const q of [.1,2.2])kit.hoop('brass',0xc09350,x,y+q,z,r*.91,.045,0,Math.PI/2,28);
      for(const q of [.73,1.48])kit.hoop('wood',0x233441,x,y+q,z,r*1.04,.018,0,Math.PI/2,28);
      for(let j=0;j<10;j++){const a=j*Math.PI/5;kit.box('brass',0xb48b4f,x+Math.cos(a)*r*.87,y+2.28,z+Math.sin(a)*r*.87,.15,.12,.15,a);}
    }
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; kit.beam('brass', INK.cream, [x + Math.sin(a) * r * .92, y + .1, z + Math.cos(a) * r * .92], [x + Math.sin(a + .42) * r * 1.07, y + 2.2, z + Math.cos(a + .42) * r * 1.07], .07); }
  }
  kit.lathe('brass', INK.brass, x, top + .1, z, [[r * .9, 0], [r * .7, .4], [.15, .9]], 14); kit.ball('glow', 0xcfe8ff, x, top + 1.3, z, r * .22);
}
function thunderDrum(kit, r) {
  tackDrum(kit, r);
  kit.lathe('wood', 0x9a7f8e, 0, .3, 0, [[r * .82, 0], [r * 1.05, .28], [r * 1.05, .6], [r * .9, .88]], 14);
  for (const y of [.3, 1.18]) kit.hoop('brass', INK.brass, 0, y, 0, r * (y > 1 ? .92 : .86), .08, 0, Math.PI / 2, 22);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; kit.beam('brass', INK.cream, [Math.sin(a) * r * .95, .32, Math.cos(a) * r * .95], [Math.sin(a + .5) * r, 1.14, Math.cos(a + .5) * r], .06); }
  kit.box('rock', STONE, 0, .12, 0, r * 2, .24, r * .7); kit.box('rock', STONE, 0, .12, 0, r * .7, .24, r * 2);
}
function prop(kit, x, z, r, kind, i) {
  if (kind === 'pillar') { kit.lathe('rock', STONE, x, 0, z, [[r, 0], [r, .25], [r * .72, .4], [r * .66, 1.9], [r * .9, 2.05], [0, 2.1]], 10); for (const y of [.45, 1.7]) kit.hoop('brass', INK.brass, x, y, z, r * .72, .06, 0, Math.PI / 2, 14); kit.box('glow', TEAL, x, 1.1, z + r * .68, .1, .8, .03); }
  else if (kind === 'bunk') { for (const y of [.42, 1.3]) { kit.box('wood', INK.wood, x, y, z, r * 1.9, .14, r * 1.1); kit.box('cloth', y > 1 ? 0x6fa8a4 : 0x9c86b0, x + .1, y + .13, z, r * 1.6, .12, r * .95); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box('steel', INK.gun, x + sx * r * .9, .8, z + sz * r * .5, .1, 1.6, .1); }
  else if (kind === 'rack') { kit.box('wood', INK.wood, x, .9, z, .2, .14, r * 2.2); for (const s of [-1, 1]) kit.box('steel', INK.dark, x, .45, z + s * r, .3, .9, .14); for (let k = -2; k <= 2; k++) { kit.beam('steel', INK.white, [x + .28, 0, z + k * .3], [x - .08, 1.75, z + k * .3], .07); kit.drum('glow', TEAL, x - .1, 1.86, z + k * .3, .01, .09, .26, 6); } }
  else if (kind === 'rod') { kit.drum('steel', INK.dark, x, .14, z, r * .85, r, .28, 10); insulator(kit, x, .2, z, 1.1, 4); kit.drum('brass', INK.brass, x, 2, z, .05, .1, 2.2, 8); kit.ball('glow', TEAL, x, 3.14, z, .13); }
  else if (kind === 'shelf') {
    kit.box('wood', 0x8f766e, x, .72, z, r * 2.05, 1.44, r * 1.1); kit.box('brass', INK.brass, x, 1.47, z, r * 2.1, .08, r * 1.18);
    for (const [y, seed] of [[.45, 1], [1.02, 2]]) for (let k = 0; k < 5; k++) kit.box('ceramic', [0x5fa8a0, 0x9a7fb4, 0xd8b06a, 0x6c86b8, 0xc9c1a8][(i + k * seed) % 5], x - .5 + k * .25, y, z + r * .56, .18, .4 - (k + i) % 3 * .05, .05);
  }
  else if (kind === 'desk') { kit.drum('wood', INK.wood, x, .72, z, r, r, .12, 16); kit.drum('steel', INK.gun, x, .34, z, .2, .34, .68, 10); kit.box('ceramic', INK.cream, x - .25, .81, z, .45, .04, .32, .2); kit.box('ceramic', INK.cream, x + .22, .81, z + .1, .45, .04, .32, -.3); kit.ball('glow', TEAL, x + .1, .96, z - .35, .12); }
  else if (kind === 'forge') { kit.box('rock', 0x8fa6b0, x, .34, z, r * 1.6, .68, r * 1.3); kit.box('steel', INK.gun, x, .82, z, r * 1.8, .26, r * .8); kit.drum('steel', INK.dark, x + r * .75, 1.02, z, .02, .24, .5, 6, 0, 0, -Math.PI / 2); kit.box('glow', INK.amber, x, .36, z + r * .67, r * .8, .2, .04); for (const s of [-.4, .1, .6]) kit.beam('brass', INK.brass, [x + s * r, .95, z - .15], [x + s * r + .1, 1.9, z - .2], .05); }
  else if (kind === 'bell') { // The same patterned bronze as the old bell in the mirror depths.
    for (const s of [-1, 1]) kit.box('wood', INK.wood, x + s * 1.1, 1.3, z, .2, 2.6, .2); kit.box('wood', INK.wood, x, 2.65, z, 2.7, .22, .28);
    kit.lathe('brass', 0x9fc8a8, x, .85, z, [[.72, 0], [.6, .2], [.48, .9], [.36, 1.25], [.1, 1.4]], 18); for (const [y, q] of [[1.08, .62], [1.6, .5]]) kit.hoop('glow', TEAL, x, y, z, q, .025, 0, Math.PI / 2, 24); kit.box('brass', INK.brass, x, 2.4, z, .12, .4, .12);
    if(ar107Batch2On()){
      for(const side of [-1,1])for(const h of [.26,1.92,2.58])kit.box('brass',0xb79458,x+side*1.1,h,z,.215,.08,.215);
      kit.box('brass',0x9d773e,x,2.65,z,.32,.235,.29);
      for(const [h,q] of [[.93,.69],[1.29,.56],[1.85,.41]])kit.hoop('brass',0xdfbb70,x,h,z,q,.032,0,Math.PI/2,28);
      for(let j=0;j<12;j++){const a=j*Math.PI/6,xx=Math.cos(a),zz=Math.sin(a);kit.beam('brass',0xd2ad5b,[x+xx*.55,1.27,z+zz*.55],[x+Math.cos(a+.17)*.46,1.73,z+Math.sin(a+.17)*.46],.025);}
    }
  }
}
function decor(floors, map) {
  const room = id => map.byId[id];
  { const { kit } = floors[1], b = room('balcony'); for (let z = b.z0 + 5; z < b.z1 - 3; z += 6) { kit.box('steel', INK.gun, b.x0 - .5, 1.5, z, .14, 3, .14); kit.sheet(0x6fb8b4, [b.x0 - .45, 2.9, z], [b.x0 + 1.2, 2.7, z], [b.x0 + 1.1, 2, z], [b.x0 - .45, 1.9, z], 5); } }
  { const { kit } = floors[2], v = room('vault'); for (let i = 0; i < 4; i++) { const x = v.x0 + 1.6 + i * 2.2; kit.box('steel', INK.dark, x, .9, v.z0 + .7, 1.7, 1.8, .5); kit.box('glow', i === 1 ? INK.violet : TEAL, x, 1.2, v.z0 + .97, 1.3, .7, .04); } }
  { const { kit } = floors[3], l = room('lookout'); for (const s of [-1, 1]) { const x = l.cx + s * 4; kit.box('wood', INK.wood, x, .45, l.cz, .8, .14, 3); for (const k of [-1.2, 1.2]) kit.box('steel', INK.dark, x, .2, l.cz + k, .7, .4, .18); }
    kit.drum('steel', INK.gun, l.x1 - 2, .6, l.z0 + 2, .08, .2, 1.2, 8); kit.drum('brass', INK.brass, l.x1 - 2, 1.35, l.z0 + 1.7, .16, .26, 1.2, 10, 0, Math.PI / 2.4); }
  { const { kit } = floors[3], s = room('summit'); kit.hoop('brass', INK.brass, s.cx, .06, s.z0 + 12, 4.65, .14, 0, Math.PI / 2, 64); kit.hoop('glow', TEAL, s.cx, .05, s.z0 + 12, 5.1, .04, 0, Math.PI / 2, 64);
    // Cut drum ropes hang off the altar rim.
    for (const [a, b] of [[[s.x0 - 1, 3.5, s.z0 + 3], [s.x0 + 3, .2, s.z0 + 9]], [[s.x1 + 1, 3.5, s.z0 + 3], [s.x1 - 3, .2, s.z0 + 9]]]) chain(kit, a, b, 1.4, 1); }
}

// Same far placement, exclusively non-colliding. Nested rings, railings, columns, warm bronze
// mouldings and dark inner shafts use the real camera, parallax and stage lights.
function ar107FarTower(f,x,z){
  for(const [y,q] of [[-16.1,10],[-12.2,8],[-8.3,6]]){
    f.drum('rock',0x627395,x,y+.20,z,q-.65,q-.65,.66,40);
    f.lathe('rock',0x687e9c,x,y-.20,z,[[q-1.04,0],[q-.30,0],[q+.1,.24],[q+.22,.42],[q+.05,.60],[q-.65,.61],[q-.76,.51]],40);
    // Cast-beaten warm rims, thin light line in the blue shaft.
    f.hoop('brass',0xe0b464,x,y+.56,z,q+.02,.10,0,Math.PI/2,48);
    f.hoop('brass',0x957751,x,y-.17,z,q-.34,.16,0,Math.PI/2,48);
    f.hoop('glow',0x53b7df,x,y+.43,z,q-.59,.055,0,Math.PI/2,48);
    f.lathe('wood',0x65708f,x,y-2.36,z,[[q*.36,0],[q*.51,.38],[q*.53,2.48],[q*.43,2.78]],32);
    f.hoop('brass',0x9e8256,x,y-2.03,z,q*.52,.12,0,Math.PI/2,40);
    f.hoop('brass',0xb89a65,x,y-.40,z,q*.52,.14,0,Math.PI/2,40);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=a+Math.PI/8,px=x+Math.cos(a)*q*.84,pz=z+Math.sin(a)*q*.84,ux=x+Math.cos(b)*q*.84,uz=z+Math.sin(b)*q*.84;
      f.drum('rock',0x8490ae,px,y-1.2,pz,.32,.49,3.0,10);
      f.drum('brass',0xaa8b54,px,y-.02,pz,.50,.59,.24,12);
      f.drum('brass',0x9c8254,px,y-2.58,pz,.46,.60,.18,12);
      f.beam('brass',0xc3a26b,[px,y-.20,pz],[ux,y-.20,uz],.16);
      f.beam('rock',0x445b80,[px,y-1.5,pz],[(px+ux)/2,y-.28,(pz+uz)/2],.14);
      f.beam('rock',0x445b80,[ux,y-1.5,uz],[(px+ux)/2,y-.28,(pz+uz)/2],.14);
      const a2=a+Math.PI/16,ix=x+Math.cos(a2)*q*.54,iz=z+Math.sin(a2)*q*.54;
      f.box('glow',0x70d6fd,ix,y-1.02,iz,.13,1.25,.14);
      // rail posts follow existing terrace circumference, no readable lettering or new passage.
      const rx=x+Math.cos(a)*q*.99,rz=z+Math.sin(a)*q*.99,tx=x+Math.cos(b)*q*.99,tz=z+Math.sin(b)*q*.99;
      f.box('brass',0x9d8053,rx,y+.80,rz,.19,.52,.19);
      f.beam('brass',0xc3a775,[rx,y+1.04,rz],[tx,y+1.04,tz],.12);
    }
  }
  // Vaulted short pagoda-like crown, bronze eaves and cyan-lit upper windows.
  f.lathe('steel',0x3c4968,x,-7.8,z,[[2.9,0],[2.9,.62],[2.2,1.05],[2.15,2.00],[1.74,2.20]],28);
  f.lathe('brass',0xbba06c,x,-5.82,z,[[3.1,0],[3.45,.12],[2.40,.45],[1.28,1.16],[.45,1.63],[.15,1.95]],32);
  f.hoop('glow',0x70d9ff,x,-6.15,z,2.4,.06,0,Math.PI/2,32);
  for(let i=0;i<10;i++){const a=i*Math.PI/5;f.box('glow',0x7ce0ff,x+Math.cos(a)*2.86,-6.60,z+Math.sin(a)*2.86,.15,.60,.12);}
  // Curved trussed ring walkway, between buttresses in the distance.
  for(let i=0;i<17;i++){
    const a=-2.96+i*.105,b=a+.105,q=19,y=-12+i*.15;
    const p=[x+Math.cos(a)*q,y,z+Math.sin(a)*q],v=[x+Math.cos(b)*q,y+.15,z+Math.sin(b)*q];
    f.beam('rock',0x6b7d9a,p,v,1.04);
    f.beam('brass',0x9d8155,[p[0],p[1]+.34,p[2]],[v[0],v[1]+.34,v[2]],.14);
    f.beam('glow',0x4ab0da,[p[0],p[1]-.16,p[2]],[v[0],v[1]-.16,v[2]],.045);
    f.beam('rock',0x405573,[p[0],p[1]-.55,p[2]],[v[0],v[1]-.55,v[2]],.25);
    if(i%3===0){f.drum('rock',0x65748e,p[0],p[1]-3.15,p[2],.40,.62,5.9,10);f.drum('brass',0xaa8754,p[0],p[1]-.70,p[2],.51,.59,.30,12);}
  }
}
