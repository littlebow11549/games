import { withTerrainRoom, ar107FormalTerrain, ar107TargetRoom, ar107Batch2On } from './terrain-art.js';
import { ar107On, ar107V2On, ar107Finish, ar107Crucible } from './ar107-atmosphere.js';
import { atelier } from './atelier-industry.js';
import { industry, fittings } from './master-industry.js';
// Core furnace (4-2): basalt ring around the crucible, the two core pipes, molten channels with lit
// edges, nozzle smoke and fire, pump wheels, cooling towers, the ore track and the furnace creatures.
import * as THREE from 'three';
import { contactShadows } from './contact-shadows.js';
import { installShutters } from './city-layer.js';
import { finishScenery } from './maze-surfaces.js';
import { hunterMech } from './hunter-mech.js';
import { deckMaterial, hullMaterials, noiseMap, stream } from './storm-surfaces.js';
import { Kit, INK } from './storm-props.js';
import { forgeDecks } from './forge-surfaces.js';
import { beastMaterials, paoxiao, yanlie } from './forge-beasts.js';
import { yanlie as yanlieModel } from './ar112.js';

const ROCK = 0xa9746a, ROCKDARK = 0x6e4648, DEEP = 0x46303a, IRON = 0x8d7f8a, EDGE = 0xfff0c2, PIPE = 0xff3b2e, WATER = 0x8fe4ff;
const AIR = { fog: 0x2c1418, sun: [0xffc9a8, 1.9], sky: 0xd4a7b4, ground: 0x5a2418, fill: 1.2 };
const MOLTEN = `
  varying vec3 at; uniform sampler2D noise; uniform float time, fade;
  void main(){
    float a=texture2D(noise,at.xz*.07+vec2(time*.02,time*.035)).r;
    float b=texture2D(noise,at.xz*.19-vec2(time*.05,time*.012)).g;
    float crust=smoothstep(.5,.66,a*.72+b*.38);
    vec3 hot=mix(vec3(.95,.20,.02),vec3(1.,.72,.16),smoothstep(.25,.75,b));
    vec3 col=mix(hot,vec3(.20,.04,.03),crust*.9);
    gl_FragColor=vec4(col,fade);
  }`;
// Arena pool detail only: flowing narrow hot veins inside the original animated hazard surface.
const MOLTEN_B2 = `
  varying vec3 at; uniform sampler2D noise; uniform float time,fade;
  float f(vec2 p){return texture2D(noise,p).r*.54+texture2D(noise,p*2.13+.27).g*.28+texture2D(noise,p*4.37-.18).b*.18;}
  void main(){
    vec2 p=at.xz*.17+vec2(time*.027,time*.018);
    float a=f(p*.53),b=f(p*.82+vec2(a*.44,-a*.29)),d=f(p*2.5+vec2(b*.45,a*.19));
    float vein=pow(1.-abs(sin(b*16.+d*4.8)),4.4);
    float crust=smoothstep(.54,.75,a*.83+d*.24);
    vec3 hot=mix(vec3(.82,.13,.006),vec3(1.,.52,.018),smoothstep(.27,.73,d));
    hot=mix(hot,vec3(1.,.93,.31),vein*.88);
    vec3 col=mix(hot,vec3(.17,.025,.012),crust*.86);
    col+=vec3(.56,.30,.018)*vein*(1.-crust*.84);
    gl_FragColor=vec4(col,fade);
  }`;
const WORLDSPACE = `
  varying vec3 at;
  void main(){
    vec4 w=vec4(position,1.);
    #ifdef USE_INSTANCING
      w=instanceMatrix*w;
    #endif
    w=modelMatrix*w; at=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
  }`;

export function installForgeArt(sys) {
  const stage = sys.s, { g, map } = stage, root = new THREE.Group(), owned = new Set();
  const keep = o => { owned.add(o); return o; };
  root.name = 'CoreFurnace'; g.scene.add(root);
  const clock = { time: { value: 0 }, flash: { value: 0 }, gust: { value: new THREE.Vector2() } };
  const noise = keep(noiseMap()), mats = hullMaterials(keep, clock), rand = stream(5281), creature = beastMaterials(keep);
  const hemi = g.scene.children.find(o => o.isHemisphereLight);
  const before = { fog: g.scene.fog?.color.getHex(), bg: g.scene.background?.getHex?.(), sun: [g.sun?.color.getHex(), g.sun?.intensity], hemi: hemi && [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity] };
  g.scene.fog?.color.setHex(AIR.fog); g.scene.background?.setHex?.(AIR.fog);
  g.sun?.color.setHex(AIR.sun[0]); if (g.sun) g.sun.intensity = AIR.sun[1];
  if (hemi) { hemi.color.setHex(AIR.sky); hemi.groundColor.setHex(AIR.ground); hemi.intensity = AIR.fill; }

  const basic = (color, opacity = 1, extra = {}) => keep(new THREE.MeshBasicMaterial({ color, toneMapped: false, ...(opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}), ...extra }));
  const glow = (color, opacity) => basic(color, opacity, { blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const instances = (geo, mat, n, name, parent = root) => {
    const m = keep(new THREE.InstancedMesh(geo, mat, Math.max(1, n))); m.name = name; m.frustumCulled = false; m.count = n; parent.add(m); return m;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const set = (mesh, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) =>
    mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)));
  const near = (x, z, d = 24) => Math.abs(x - g.party.active.x) < d && Math.abs(z - g.party.active.z) < d + 10;
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), deckGeo = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const molten = (fade = { value: 1 },detail=false) => keep(new THREE.ShaderMaterial({
    uniforms: { noise: { value: noise }, time: clock.time, fade }, vertexShader: WORLDSPACE, fragmentShader: detail?MOLTEN_B2:MOLTEN, transparent: true, depthWrite: false,
  }));

  // ---------- ground, plinths and the sea of slag below ----------
  const kits = new Map(map.rooms.map(r => [r.id, new Kit(true)]));
  for (const r of map.rooms) {
    const deck = new THREE.Mesh(deckGeo, withTerrainRoom(ar107FormalTerrain()&&ar107TargetRoom(stage.id,r.id,'boss'),()=>deckMaterial(keep, r, clock, noise, forgeDecks[r.id], { wet: '0.', warm: '#7a2c10' })));
    deck.position.set(r.cx, 0, r.cz); deck.scale.set(r.w, 1, r.h); deck.receiveShadow = true; deck.name = 'Deck_' + r.id; root.add(deck);
    const kit = kits.get(r.id);
    industry(kit, r, deck, 'forge');
    atelier(kit, r, deck, 'forge', sys, mats, keep, clock);
    kit.box('rock', ROCK, r.cx, -.75, r.cz, r.w + .5, 1.4, r.h + .5);
    kit.box('rock', ROCKDARK, r.cx, -2.6, r.cz, r.w + 1.6, 2.3, r.h + 1.6);
    kit.box('rock', DEEP, r.cx, -5, r.cz, r.w + 3, 2.6, r.h + 3);
    // Lit lip on every ledge: where the floor ends is never a colour change alone.
    for (const s of [-1, 1]) {
      kit.box('glow', 0xb8663a, r.cx, -.12, r.cz + s * (r.h / 2 + .27), r.w, .07, .07);
      kit.box('glow', 0xb8663a, r.cx + s * (r.w / 2 + .27), -.12, r.cz, .07, .07, r.h);
    }
  }
  const sea = new THREE.Mesh(deckGeo, molten()); sea.position.set(56, -6.2, 70); sea.scale.set(240, 1, 240); sea.renderOrder = -3; root.add(sea);
  sea.material.transparent = false; sea.material.depthWrite = true;

  const spans = map.links.flatMap(l => l.path.slice(1).map((q, i) => [l.path[i], q])).filter(([p, q]) => Math.hypot(q.x - p.x, q.z - p.z) > .1);
  const paths = instances(box, keep(new THREE.MeshStandardMaterial({ map: mats.steel.map, color: 0xa98f94, roughness: .6, metalness: .3 })), spans.length, 'Gantries');
  const trims = instances(box, keep(new THREE.MeshStandardMaterial({ color: 0xc08a58, roughness: .5, metalness: .3, emissive: 0x2a1408 })), spans.length * 2, 'GantryRails');
  spans.forEach(([p, q], i) => {
    const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    set(paths, i, (p.x + q.x) / 2, -.22, (p.z + q.z) / 2, len + 2.6, .36, 3, ry);
    for (const [k, s] of [-1, 1].entries()) set(trims, i * 2 + k, (p.x + q.x) / 2 - dz / len * 1.6 * s, -.05, (p.z + q.z) / 2 + dx / len * 1.6 * s, len, .2, .2, ry);
  });

  // ---------- furnace stone along the walls ----------
  const stone = keep(new THREE.DodecahedronGeometry(.5, 0)), lumps = [];
  for (const w of map.walls) {
    const across = w.x1 - w.x0 > w.z1 - w.z0, len = across ? w.x1 - w.x0 : w.z1 - w.z0, n = Math.max(1, Math.round(len / .9));
    for (let i = 0; i < n; i++) {
      const k = (i + .5) / n * len;
      lumps.push([across ? w.x0 + k : (w.x0 + w.x1) / 2, across ? (w.z0 + w.z1) / 2 : w.z0 + k, .7 + rand() * .45, rand() * 6]);
    }
  }
  const berm = instances(stone, keep(new THREE.MeshStandardMaterial({ map: mats.rock.map, color: 0xc49088, roughness: .95, flatShading: true })), lumps.length, 'Berms');
  berm.receiveShadow = true;
  lumps.forEach(([x, z, s, ry], i) => set(berm, i, x, .2 * s, z, s, s * .85, s * .8, ry, ry * .3));

  // ---------- cover and set pieces ----------
  const kitAt = (x, z) => kits.get((map.rooms.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ?? map.rooms[0]).id);
  for (const [x,z,q,kind] of sys.solids)prop(kitAt(x,z),x,z,q,kind,ar107Batch2On()&&map.rooms.some(r=>['arena','forge'].includes(r.id)&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1));
  decor(kits, map);
  if(ar107On())root.add(ar107Crucible(keep,clock,noise,map.byId.boss));
  for (const [id, kit] of kits) root.add(kit.build(mats, keep, 'Forge_' + id, false));

  // ---------- the two core pipes ----------
  const pipes = Object.fromEntries(Object.entries({
    pipeA: [[[1, 84.8], [19, 84.8]], [[19, 84.8], [35.2, 84.8]], [[35.2, 108], [35.2, 84.8]], [[35.2, 84.8], [35.2, 26]], [[35.2, 26], [45, -2]]],
    pipeB: [[[97, 62.8], [79, 62.8]], [[79, 62.8], [64.8, 84.8]], [[64.8, 108], [64.8, 84.8]], [[64.8, 84.8], [64.8, 26]], [[64.8, 26], [55, -2]]],
  }).map(([key, runs]) => {
    const skin = keep(new THREE.MeshStandardMaterial({ color: 0x6d3434, roughness: .45, metalness: .5, emissive: PIPE, emissiveIntensity: .9 }));
    const tube = instances(keep(new THREE.CylinderGeometry(.34, .34, 1, 9).rotateZ(Math.PI / 2)), skin, runs.length, 'Pipe_' + key);
    const bands = instances(keep(new THREE.TorusGeometry(.44, .09, 6, 14).rotateY(Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ color: 0x8a6a4a, metalness: .6, roughness: .4 })), runs.length, 'PipeBands_' + key);
    runs.forEach(([[x0, z0], [x1, z1]], i) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
      set(tube, i, (x0 + x1) / 2, 1.25, (z0 + z1) / 2, len, 1, 1, ry); set(bands, i, x1, 1.25, z1, 1, 1, 1, ry);
    });
    return [key, skin];
  }));

  // ---------- molten ground ----------
  const pools = Object.entries(sys.data.arena.pools).map(([key, [x0, z0, x1, z1]]) => {
    const fade = { value: 1 }, mesh = new THREE.Mesh(deckGeo, molten(fade,ar107Batch2On())); mesh.position.set((x0 + x1) / 2, .035, (z0 + z1) / 2); mesh.scale.set(x1 - x0, 1, z1 - z0); mesh.renderOrder = -1; root.add(mesh);
    const rim = instances(box, basic(EDGE), 4, 'PoolRim_' + key);
    [[x0, (z0 + z1) / 2, .16, z1 - z0], [x1, (z0 + z1) / 2, .16, z1 - z0], [(x0 + x1) / 2, z0, x1 - x0, .16], [(x0 + x1) / 2, z1, x1 - x0, .16]]
      .forEach(([x, z, w, d], i) => set(rim, i, x, .08, z, w, .12, d));
    return { key, mesh, fade, rim };
  });
  // Cell field for lava that changes shape: flooding pumps, the climbing crevice and the crucible rim.
  const fields = ['satW', 'secret', 'boss'].map(id => map.byId[id]);
  const cellMax = fields.reduce((n, r) => n + Math.round(r.w * r.h), 0);
  const flat = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const cells = instances(flat, molten(), cellMax, 'LavaCells'); cells.renderOrder = -1;
  const soonMat = basic(0xffb03a, .34), soon = instances(flat, soonMat, cellMax, 'LavaWarning');
  const lips = instances(box, basic(EDGE), cellMax, 'LavaEdges');
  let shape = '';
  const paintLava = () => {
    const key = `${sys.pump.level}:${sys.pump.warn > 0}:${sys.climb.level}:${sys.climb.t > sys.data.climb.every - 1.4}`;
    if (key === shape) return;
    shape = key;
    let a = 0, b = 0, c = 0;
    for (const r of fields) for (let x = r.x0 + .5; x < r.x1; x++) for (let z = r.z0 + .5; z < r.z1; z++) {
      const v = sys.lava(x, z);
      if (!v) continue;
      if (v === 1) set(cells, a++, x, .03, z); else set(soon, b++, x, .045, z, .9, 1, .9);
      // A bright bar on every side that borders safe ground.
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < r.x0 || nx > r.x1 || nz < r.z0 || nz > r.z1 || sys.lava(nx, nz) === v || (v === 2 && sys.lava(nx, nz) === 1) || c >= cellMax) continue;
        set(lips, c++, x + dx * .47, v === 1 ? .08 : .06, z + dz * .47, dx ? .09 : 1, v === 1 ? .12 : .05, dz ? .09 : 1);
      }
    }
    cells.count = a; soon.count = b; lips.count = c;
    for (const m of [cells, soon, lips]) m.instanceMatrix.needsUpdate = true;
  };

  // ---------- nozzles: smoke first, then fire ----------
  const grey = basic(0xe8dcd8, .42), flame = glow(0xff7a1e, .72), core = glow(0xffe39a, .8);
  const puffs = instances(keep(new THREE.IcosahedronGeometry(.42, 0)), grey, 72, 'VentSmoke');
  const fireGeo = keep(new THREE.ConeGeometry(.5, 1, 7, 1, true).translate(0, .5, 0));
  const fire = instances(fireGeo, flame, 48, 'VentFire'), heart = instances(fireGeo, core, 48, 'VentHeart');
  const arm = new Kit(); arm.box('steel', INK.dark, 0, 1.15, 0, .5, .4, 2.6); arm.box('brass', INK.brass, 0, .82, 0, .34, .34, 2.4); for (let k = -1; k <= 1; k++) arm.box('steel', INK.gun, 0, .45, k * .8, .2, .55, .2);
  const sorter = arm.build(mats, keep, 'SorterArm', false); root.add(sorter);
  const drawVents = time => {
    let s = 0, f = 0, sweeping = null;
    for (const v of sys.vents) {
      if (v.state === 'idle') continue;
      const w = v.x1 - v.x0, n = Math.round(w / 1.3), zm = (v.z0 + v.z1) / 2;
      if (v.sweep) sweeping = v;
      for (let i = 0; i < n; i++) {
        const x = v.x0 + (i + .5) * w / n, z = zm + (i % 2 ? .3 : -.3) * (v.z1 - v.z0) * .5;
        if (v.state === 'smoke' && s < 72) {
          const k = (time * 1.4 + i * .37) % 1;
          set(puffs, s++, x, .25 + k * 1.5, z, .35 + k * .75 * Math.min(1, v.p / .5), undefined, undefined, i);
        } else if (v.state === 'jet' && f < 48 && !v.sweep) {
          const h = 1.6 + .5 * Math.sin(time * 21 + i * 2.1);
          set(fire, f, x, .05, z, 1.15, h, 1.15); set(heart, f, x, .05, z, .55, h * .65, .55); f++;
        }
      }
    }
    puffs.count = s; fire.count = heart.count = f;
    puffs.visible = s > 0; fire.visible = heart.visible = f > 0;
    for (const m of [puffs, fire, heart]) m.instanceMatrix.needsUpdate = true;
    sorter.visible = !!sweeping;
    if (sweeping) {
      const k = sweeping.state === 'jet' ? Math.min(1, (sweeping.p - sweeping.warn) / sweeping.burn) : 0;
      sorter.position.set(sweeping.x0 + (sweeping.x1 - sweeping.x0) * k, 0, (sweeping.z0 + sweeping.z1) / 2);
    }
  };

  // ---------- valve wheels and ore carts ----------
  const wheelGeo = () => {
    const k = new Kit();
    k.hoop('glow', 0xff8a50, 0, 0, 0, .52, .09, 0, Math.PI / 2, 18);
    for (let i = 0; i < 3; i++) k.box('glow', 0xffc58a, 0, 0, 0, 1, .07, .09, i * Math.PI / 3);
    return k;
  };
  const wheels = (list, tag) => list.map(([x, z], i) => {
    const post = new Kit(); post.drum('steel', INK.dark, 0, .42, 0, .13, .2, .84, 8);
    if(ar107Batch2On()){for(const [y,r] of [[.10,.19],[.72,.14]])post.hoop('brass',0xbe9456,0,y,0,r,.025,0,Math.PI/2,18);post.drum('steel',0x5b5147,0,.82,0,.12,.14,.12,12);}
    const node = post.build(mats, keep, tag + i, false);
    const k = wheelGeo(), mat = basic(0xffffff, 1, { vertexColors: true }), wheel = k.build({ glow: mat }, keep, tag + 'Wheel' + i, false);
    wheel.position.y = .92; node.add(wheel); node.position.set(x, 0, z); root.add(node); return { node, wheel, mat };
  });
  const pumpWheels = wheels(sys.data.pump.valves, 'PumpValve'), coolWheels = wheels(sys.data.cool.valves, 'CoolValve');
  const carts = sys.data.chase.carts.map((c, i) => {
    const k = new Kit();
    k.box('steel', IRON, 0, .72, 0, 1.3, .7, 1.1); k.box('brass', INK.brass, 0, 1.1, 0, 1.4, .1, 1.2); k.box('glow', 0xc77bff, 0, 1.18, 0, .9, .12, .7);
    for (const x of [-.5, .5]) for (const z of [-.56, .56]) k.drum('steel', INK.dark, x, .3, z, .26, .26, .12, 10, 0, Math.PI / 2);
    if(ar107Batch2On()){
      for(const side of [-1,1]){
        for(const y of [.40,1.06])k.box('brass',0xb89355,0,y,side*.55,1.27,.048,.022);
        for(const x of [-.58,0,.58]){k.box('steel',0x746453,x,.72,side*.55,.07,.62,.026);for(const y of [.47,.99])k.ball('brass',0xd2b071,x,y,side*.563,.028);}
      }
      for(const x of [-.5,.5])for(const z of [-.56,.56])k.drum('brass',0x80633a,x,.3,z+Math.sign(z)*.061,.105,.105,.035,10,0,Math.PI/2);
    }
    const node = k.build(mats, keep, 'OreCart' + i, false); root.add(node); return { node, at: c.at, to: c.to, x: c.at[0] };
  });
  // Cooling water pours from a tower into the pipe.
  const streams = sys.data.cool.valves.map(([x]) => { const m = new THREE.Mesh(box, glow(WATER, .5)); m.position.set(x, 1.9, 67); m.scale.set(.5, 2.6, .5); m.visible = false; root.add(m); return m; });

  // ---------- steam ----------
  const veilMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { noise: { value: noise }, time: clock.time, hero: { value: new THREE.Vector2() }, warn: { value: 0 }, blow: { value: 0 } },
    vertexShader: 'varying vec2 at; void main(){ vec4 w=modelMatrix*vec4(position,1.); at=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 at; uniform sampler2D noise; uniform float time,warn,blow; uniform vec2 hero;
      void main(){
        float n=texture2D(noise,at*.07+vec2(time*.05,-time*.11)).r*.65+texture2D(noise,at*.17+vec2(-time*.08,0.)).g*.35;
        float far=smoothstep(2.8,6.5,length((at-hero)*vec2(1.,.82))+(n-.5)*3.);
        float a=blow*(far*(.55+.4*n)+(1.-far)*.1*n)+warn*(1.-blow)*smoothstep(.55,.75,n)*.3;
        gl_FragColor=vec4(mix(vec3(.62,.70,.76),vec3(.95,.97,1.),n),min(.9,a));
      }`,
  }));
  const veil = new THREE.Mesh(deckGeo, veilMat); veil.scale.set(70, 1, 70); veil.renderOrder = .5; veil.frustumCulled = false; veil.visible = false; root.add(veil);

  // ---------- the serpent, the maw and the man ----------
  const scales = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4, metalness: .35, emissive: 0x1a0c24 }));
  const coils = instances(keep(new THREE.IcosahedronGeometry(.82, 1)), scales, 16, 'BasheCoils');
  const belly = instances(keep(new THREE.TorusGeometry(.8, .11, 6, 18)), basic(0xffc13a), 16, 'BasheBelly');
  for (let i = 0; i < 16; i++) coils.setColorAt(i, new THREE.Color(i % 4 === 2 ? 0xa3283c : i % 2 ? 0x2b2450 : 0x3a2f66));
  const crest = new Kit();
  crest.ball('steel', 0x241d47, 0, 0, 0, .72, .8); crest.ball('steel', 0x2f2658, 0, -.08, .55, .46, .62);
  for (const s of [-1, 1]) { crest.ball('glow', 0xffd23c, s * .32, .2, .72, .12); crest.box('brass', INK.brass, s * .4, .5, .1, .12, .5, .5, 0, -.5, s * .3); crest.box('glow', 0xfff4dc, s * .18, -.34, .92, .07, .3, .07); }
  crest.box('glow', 0xff3b4e, 0, -.26, 1.18, .07, .05, .6);
  const serpentHead = crest.build(mats, keep, 'BasheHead', false); serpentHead.scale.setScalar(1.45); root.add(serpentHead);
  const trail = [];
  const drawSerpent = time => {
    const f = sys.serpent;
    coils.visible = belly.visible = serpentHead.visible = !!f;
    if (!f) { trail.length = 0; return; }
    for (const c of f.mesh.children) if (c !== f.bar) c.visible = false;
    f.bar.position.y = 3.6;
    const last = trail[0];
    if (!last) for (let i = 0; i < 110; i++) trail.push(sys.trackPoint(sys.chase.angle - i * .022));
    else if (Math.hypot(f.x - last.x, f.z - last.z) > .12) { trail.unshift({ x: f.x, z: f.z }); trail.length = Math.min(trail.length, 110); }
    const load = f.loaded ?? 1;
    let k = 0, run = 0, prev = { x: f.x, z: f.z };
    let heading = Math.atan2(f.face.x, f.face.z);
    for (let i = 0; i < trail.length && k < 16; i++) {
      const dx = prev.x - trail[i].x, dz = prev.z - trail[i].z;
      run += Math.hypot(dx, dz); if (dx || dz) heading = Math.atan2(dx, dz); prev = trail[i];
      if (run < .9 + k * .72) continue;
      const taper = 1 - k / 24, bulge = k === 4 || k === 8 ? 1.3 : 1, y = .7 + Math.sin(time * 6 - k * .8) * .14 + (k < 3 ? (3 - k) * .3 : 0);
      set(coils, k, prev.x, y, prev.z, taper * bulge);
      // Gold bands every other coil: brighter and wider the more it still carries.
      const band = k % 2 ? 0 : taper * bulge * (.9 + .14 * load + .05 * Math.sin(time * 5 + k));
      set(belly, k, prev.x, y, prev.z, band, band, band, heading);
      k++;
    }
    coils.count = belly.count = k;
    coils.instanceMatrix.needsUpdate = belly.instanceMatrix.needsUpdate = true;
    serpentHead.position.set(f.x, 2.0 + Math.sin(time * 4) * .08 - (f.state === 'windup' ? .25 : 0), f.z);
    serpentHead.rotation.y = Math.atan2(f.face.x, f.face.z);
  };

  let maw = null;
  const actor = yanlieModel(root), figure = actor ? actor.root : yanlie(keep, creature); if (!actor) figure.scale.setScalar(2); figure.visible = false; root.add(figure);
  const climbers = instances(box, glow(0xff6a14, .95), 48, 'LavaClimb'); climbers.visible = false;
  // The beast core he swallows: carried from his hand up to his mouth before the lava starts to climb.
  const swallowed = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(.42, 1)), glow(0xd66bff, 1)); swallowed.visible = false; root.add(swallowed);
  const flash = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 16, 12)), glow(0xffd08a, .5)); flash.visible = false; root.add(flash);
  const suction = instances(box, glow(0xff9a2e, .75), 36, 'DevourFlow');
  const drawBoss = time => {
    const b = stage.boss, live = maw && b && !b.dead;
    if (maw && maw.head) {
      maw.head.rotation.x = b?.state === 'windup' ? -.22 + Math.sin(time * 14) * .03 : b?.down ? .7 : Math.sin(time * 1.6) * .05;
      maw.tail.rotation.y = Math.sin(time * 1.8) * .18;
      maw.root.rotation.x = b?.down ? .2 : 0;
    }
    const m = sys.morph, k = m ? Math.min(1, m.t / m.sec) : 1;
    figure.visible = !!m && k < .68 && !!live;
    climbers.visible = !!m && k < .68 && !!live;
    swallowed.visible = !!m && k < .24 && !!live;
    flash.visible = !!m && k > .6 && k < .92 && !!live;
    if (live) maw.root.scale.setScalar(m ? (k < .66 ? .001 : .35 + .7 * Math.min(1, (k - .66) / .3)) : 1.05);
    if (m && live) {
      const bow = actor && figure.visible ? 1 - .19 * actor.draw(k) : 1;
      figure.position.set(b.x, 0, b.z); figure.rotation.y = Math.sin(time * 18) * .05 * k;
      const lift = Math.min(1, k / .22);
      swallowed.position.set(b.x + 1.9 * (1 - lift), 2.6 + lift * 3.2, b.z + .5 + Math.sin(lift * Math.PI) * .9);
      swallowed.scale.setScalar(1 - Math.max(0, k - .2) * 16);
      // Molten seams climb the front of the body from a pool at his feet, the newest one brightest and fattest.
      const rise = Math.max(0, Math.min(1, (k - .2) / .4));
      for (let i = 0; i < 48; i++) {
        if (i < 12) { const a = i / 12 * Math.PI * 2 + time * .4, r = 1.3 + (i % 3) * .35; set(climbers, i, b.x + Math.cos(a) * r * .8, .08 + i * .004, b.z + Math.sin(a) * r * .8, 1.1 * Math.min(1, k * 4), .05, .8 * Math.min(1, k * 4), -a); continue; }
        const f = (i - 12) / 36, y = .3 + f * 5.6, legs = y < 2.6, lit = f < rise;
        const x = legs ? (i % 2 ? .6 : -.6) + Math.sin(i * 7.3) * .3 : Math.sin(i * 2.4) * (y > 5 ? .45 : 1.1);
        const front = legs ? .56 : y > 5 ? .66 : .7, fat = lit && rise - f < .12 ? 1.8 : 1;
        set(climbers, i, b.x + x, y * bow, b.z + front, lit ? .09 * fat : .001, lit ? .55 * fat : .001, .08, 0, 0, Math.sin(i * 4.1) * .8);
      }
      climbers.instanceMatrix.needsUpdate = true;
      flash.position.set(b.x, 2.6, b.z); const f = Math.sin(Math.max(0, Math.min(1, (k - .6) / .32)) * Math.PI); flash.scale.set(3 * f, 4 * f, 3 * f);
    }
    const inhale = live && b.atk?.id === 'paoxiao_devour' && b.state === 'windup';
    suction.visible = !!inhale;
    if (inhale) {
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * Math.PI * 2 + (i % 3) * .05, run = (time * .75 + (i % 6) / 6) % 1, d = 9.5 - run * 7.5;
        set(suction, i, b.x + Math.cos(a) * d, .1, b.z + Math.sin(a) * d, .5 + run * 1.1, .05, .1, -a);
      }
      suction.instanceMatrix.needsUpdate = true;
    }
  };

  const fill = new THREE.PointLight(0xffd0a8, 7, 8, 1.6); root.add(fill);
  const heat = new THREE.PointLight(0xff5a1e, 46, 24, 1.4); heat.position.set(50, 3, 98); root.add(heat);
  const halo = new THREE.Mesh(keep(new THREE.RingGeometry(.93, 1, 40).rotateX(-Math.PI / 2)), basic(0xffd579)); root.add(halo);
  const shadows = keep(contactShadows(stage, root)), locks = new THREE.Group(); root.add(locks);
  const shutters = installShutters(stage, locks, keep), finish = finishScenery(stage, locks, keep) ?? (() => {});
  const cube = keep(new THREE.BoxGeometry());
  const mech = hunterMech(keep, cube, { shell: keep(new THREE.MeshStandardMaterial({ color: 0xa8875e, roughness: .7 })), joints: keep(new THREE.MeshStandardMaterial({ color: 0x8a2f28, roughness: .6 })), lamps: basic(0x63ffd8) }, finish);
  const orbGeo = keep(new THREE.IcosahedronGeometry(.55, 1)), orbMat = basic(0xd04bff), cageGeo = keep(new THREE.TorusGeometry(.72, .07, 6, 18)), cageMat = basic(0xffd27a);

  const ar107=ar107Finish(stage,root,mats,clock,noise,'forge','boss',keep);
  return {
    actor(f) {
      if (f.id === 'enemy08') f.mesh.add(mech());
      if (f.id === 'beast04' && f.sculpt) maw = f.sculpt;
      else if (f.id === 'beast04') { maw = paoxiao(keep, creature); f.mesh.add(maw.root); }
      if (f.id === 'prop_beastcore') {
        const orb = new THREE.Mesh(orbGeo, orbMat); orb.position.y = .85;
        for (const rx of [0, Math.PI / 2]) { const ringMesh = new THREE.Mesh(cageGeo, cageMat); ringMesh.rotation.x = rx; orb.add(ringMesh); }
        f.mesh.add(orb);
      }
    },
    pour(i) { streams[i].visible = true; },
    strike() {},
    update(dt) {
      const still = g.reduceMotion, h = g.party.active;
      clock.time.value += still ? 0 : dt; const time = clock.time.value;
      for (const [key, skin] of Object.entries(pipes)) skin.emissiveIntensity = stage.keys.has(key) ? .04 : .8 + .25 * Math.sin(time * 3 + (key === 'pipeA' ? 0 : 1.6));
      for (const p of pools) {
        const left = 1 - sys.drain[p.key];
        p.fade.value = Math.min(1, left * 1.6); p.mesh.visible = left > 0; p.mesh.position.y = .035 - (1 - left) * .02;
        // Drained pools keep a dim stone lip so the low ground stays readable.
        p.rim.material.color.setHex(left > 0 ? EDGE : 0x9a7a66);
      }
      paintLava(); soonMat.opacity = .2 + .2 * Math.abs(Math.sin(time * 7));
      drawVents(time); drawSerpent(time); drawBoss(time);
      pumpWheels.forEach((w, i) => { const shut = sys.pump.closed[i]; w.wheel.rotation.y = shut ? Math.PI * 1.25 : 0; w.mat.color.setHex(shut ? 0x7a8a90 : 0xffffff); w.node.visible = near(w.node.position.x, w.node.position.z); });
      coolWheels.forEach((w, i) => { const open = sys.cool.open[i]; w.wheel.rotation.y = open ? Math.PI * 1.25 : 0; w.mat.color.setHex(open ? 0x8fe4ff : 0xffffff); w.node.visible = near(w.node.position.x, w.node.position.z); });
      streams.forEach((m, i) => { m.visible = sys.cool.open[i] && !stage.keys.has('pipeB') && near(m.position.x, m.position.z); if (m.visible) m.scale.x = m.scale.z = .45 + .1 * Math.sin(time * 17 + i); });
      carts.forEach((c, i) => {
        const s = sys.chase.carts[i], want = s.state === 'set' ? c.to[0] : c.at[0];
        c.x += (want - c.x) * Math.min(1, dt * 7);
        c.node.position.set(c.x, 0, c.at[1]); c.node.visible = s.state !== 'gone' && near(c.x, c.at[1]);
      });
      const c = sys.cool, amount = Math.max(c.blow, c.warn);
      veil.visible = amount > 0; veil.position.set(h.x, .05, h.z - 5);
      veilMat.uniforms.hero.value.set(h.x, h.z); veilMat.uniforms.warn.value = c.warn; veilMat.uniforms.blow.value = c.blow;
      fill.position.set(h.x, 3.1, h.z + .5);
      const room = stage.activeRoom ?? map.byId.arena; heat.position.set(room.cx, 3.2, room.cz - 2); heat.intensity = 34 + 9 * Math.sin(time * 2.1);
      if(ar107){const on=ar107.update();if(on)heat.intensity=(ar107V2On()?12:9)+2*Math.sin(time*2.1);g.sun?.color.setHex(on?(ar107V2On()?0xffeadb:0xe8dfdc):AIR.sun[0]);if(g.sun)g.sun.intensity=on?(ar107V2On()?2.28:2.0):AIR.sun[1];if(hemi){hemi.color.setHex(on?(ar107V2On()?0xbcc2d2:0xb7b4c8):AIR.sky);hemi.groundColor.setHex(on?0x48302b:AIR.ground);hemi.intensity=on?(ar107V2On()?1.0:.91):AIR.fill;}}
      const work = sys.prompt; halo.visible = !!work; if (work) { const r = 1.1 + .1 * Math.cos(time * 4); halo.position.set(work.x, .1, work.z); halo.scale.set(r, 1, r); }
      shutters(); shadows.update();
    },
    dispose() {
      actor?.free(); root.removeFromParent(); for (const o of owned) o.dispose();
      if (before.fog != null) g.scene.fog.color.setHex(before.fog); if (before.bg != null) g.scene.background.setHex(before.bg);
      if (g.sun) { g.sun.color.setHex(before.sun[0]); g.sun.intensity = before.sun[1]; } if (hemi) { hemi.color.setHex(before.hemi[0]); hemi.groundColor.setHex(before.hemi[1]); hemi.intensity = before.hemi[2]; }
    },
  };
}

function prop(kit, x, z, r, kind,detail=false) {
  fittings(kit, x, z, r, kind);
  if (kind === 'support') {
    kit.drum('rock', ROCK, x, .2, z, r, r * 1.2, .4, 8);
    kit.drum('steel', INK.gun, x, 1.2, z, r * .45, r * .55, 2.0, 8);
    kit.hoop('glow', PIPE, x, 1.85, z, r * .62, .07, 0, Math.PI / 2, 16);
    kit.box('brass', INK.brass, x, 2.3, z, r * 1.5, .16, r * .7);
  } else if (kind === 'pump') {
    kit.box('steel', INK.dark, x, .55, z, r * 1.9, 1.1, r * 1.6);
    kit.drum('brass', INK.brass, x, 1.4, z, r * .55, r * .55, .7, 10);
    kit.drum('steel', INK.gun, x + r * .5, 1.9, z, .14, .14, 1.0, 6);
    kit.box('glow', PIPE, x, .8, z + r * .82, r * 1.1, .12, .05);
  } else if (kind === 'ore') {
    for (let i = 0; i < 5; i++) kit.drum('glow', 0xc98bff, x + Math.sin(i * 2.4) * r * .55, .45 + i % 2 * .15, z + Math.cos(i * 2.4) * r * .45, .02, .26, .9, 5, i, .3 * Math.sin(i), .3 * Math.cos(i));
    kit.drum('rock', ROCKDARK, x, .2, z, r * .9, r * 1.1, .4, 7);
  } else if (kind === 'anvil') {
    kit.drum('rock', ROCKDARK, x, .18, z, r, r * 1.1, .36, 8);
    kit.box('steel', INK.dark, x, .55, z, .6, .45, .5);
    kit.box('steel', IRON, x, .9, z, 1.55, .3, .75);
    kit.drum('steel', IRON, x + 1.0, .9, z, .02, .17, .5, 6, 0, 0, -Math.PI / 2);
    kit.box('glow', 0xffa03c, x - .2, 1.08, z, .7, .06, .3);
    if(detail){for(const y of [.12,.29])kit.hoop('brass',0xa8783e,x,y,z,r*(y>.2?1.005:1.08),.025,0,Math.PI/2,20);
      for(const a of [-1,1])kit.box('brass',0x8e6031,x,.80,z+a*.375,1.43,.05,.027);
      for(const a of [-1,1])for(const q of [-.64,.64])kit.ball('steel',0xbc9773,x+q,.975,z+a*.327,.045);}

  } else if (kind === 'tower') {
    kit.drum('rock', ROCK, x, .3, z, r, r * 1.15, .6, 10);
    kit.lathe('steel', 0x9fb4c8, x, .6, z, [[r * .8, 0], [r * .55, 1.1], [r * .72, 2.3]], 12);
    kit.hoop('glow', WATER, x, 2.92, z, r * .72, .08, 0, Math.PI / 2, 20);
    kit.box('steel', INK.dark, x, 1.0, z + r * .9, .3, .3, .7);
  } else if (kind === 'pillar') {
    kit.drum('rock', ROCKDARK, x, .3, z, r * 1.05, r * 1.25, .6, 8);
    kit.drum('rock', ROCK, x, 1.7, z, r * .8, r * .95, 2.6, 8);
    for (const y of [1.0, 2.5]) kit.hoop('brass', INK.brass, x, y, z, r * .94, .09, 0, Math.PI / 2, 16);
    kit.drum('glow', 0xff7a2a, x, 3.1, z, r * .5, r * .7, .25, 8);
  }
}

// A taotie mask: brows, eyes, fangs. It watches from the furnace walls.
function mask(kit, x, y, z, s = 1) {
  kit.box('rock', ROCKDARK, x, y, z, 2.6 * s, 1.7 * s, .4 * s);
  for (const k of [-1, 1]) {
    kit.box('brass', INK.brass, x + k * .62 * s, y + .5 * s, z + .25 * s, .9 * s, .18 * s, .14 * s, 0, 0, k * .3);
    kit.box('glow', 0xffa43c, x + k * .55 * s, y + .18 * s, z + .24 * s, .36 * s, .26 * s, .08 * s);
    kit.drum('brass', INK.cream, x + k * .5 * s, y - .62 * s, z + .24 * s, .12 * s, .01, .5 * s, 4);
    kit.hoop('brass', INK.brass, x + k * 1.05 * s, y - .05 * s, z + .2 * s, .34 * s, .08 * s, 0, 0, 10);
  }
  kit.box('brass', INK.brass, x, y - .22 * s, z + .26 * s, .34 * s, .6 * s, .16 * s);
}
function decor(kits, map) {
  const at = id => [kits.get(id), map.byId[id]];
  for (const id of ['start', 'arena', 'ore', 'satE', 'secret', 'courier', 'rest', 'boss']) {
    const [kit, r] = at(id);
    for (const s of [-1, 1]) mask(kit, r.cx + s * Math.min(r.w * .32, 8), .9, r.z0 - .4, id === 'boss' ? 1.6 : .8);
  }
  {
    // The great crucible beyond the last wall, fed by both pipes.
    const [kit, r] = at('boss');
    kit.lathe('steel', INK.dark, r.cx, -2, r.z0 - 9, [[3, 0], [6.2, 2], [6.8, 5], [6.2, 5.4], [5.6, 4.6]], 24);
    kit.hoop('brass', INK.brass, r.cx, 3, r.z0 - 9, 6.8, .3, 0, Math.PI / 2, 40);
    if(!ar107On())kit.drum('glow', 0xff8a1e, r.cx, 2.5, r.z0 - 9, 5.7, 5.7, .1, 24);
    if(ar107V2On())ar107VesselDetails(kit,r.cx,r.z0-9);
  }
  {
    // Rest room observation window looking north over the crucible.
    const [kit, r] = at('rest');
    for (const x of [-4.6, -3, 3, 4.6]) kit.box('steel', INK.gun, r.cx + x, 1.0, r.z0 + .2, .16, 2, .16);
    for (const s of [-1, 1]) { kit.box('steel', INK.gun, r.cx + s * 3.8, 2.0, r.z0 + .2, 1.9, .14, .18); kit.box('glow', 0xff8a3c, r.cx + s * 3.8, .5, r.z0 + .12, 1.6, .7, .04); }
    kit.box('wood', INK.wood, r.x0 + 1.4, .35, r.cz + 1.6, 1.2, .7, 1.2);
    kit.drum('glow', 0x7dffb0, r.x0 + 1.4, .95, r.cz + 1.6, .16, .16, .5, 6);
  }
  {
    // The registry: every core has a number; the column for its name is blank.
    const [kit, r] = at('vault');
    kit.box('wood', INK.wood, r.cx, .55, r.z0 + 1.1, 2.2, 1.1, .7);
    for (const s of [-1, 1]) { kit.box('glow', 0xe9ddc8, r.cx + s * .48, 1.16, r.z0 + 1.1, .9, .05, .6); for (let i = 0; i < 4; i++) kit.box('glow', 0x5a4038, r.cx + s * .48 - .22, 1.2, r.z0 + .9 + i * .13, .36, .01, .04); }
    for (let i = 0; i < 6; i++) { kit.box('steel', INK.dark, r.x1 - .6, .35 + (i % 2) * .65, r.z0 + 1.2 + (i >> 1) * 1.3, .6, .55, .9); kit.box('glow', 0xc77bff, r.x1 - .92, .35 + (i % 2) * .65, r.z0 + 1.2 + (i >> 1) * 1.3, .04, .24, .4); }
  }
  {
    // Nozzle heads along the gallery walls, level with their grates.
    const [kit, r] = at('forge');
    for (const z of [111, 99, 93.6]) for (const s of [-1, 1]) {
      const x = s < 0 ? r.x0 + .2 : r.x1 - .2;
      kit.box('steel', INK.dark, x, .75, z, .8, .9, 1.7); kit.drum('brass', INK.brass, x - s * .55, .75, z, .26, .38, .6, 8, 0, 0, Math.PI / 2); kit.box('glow', 0xff6a1e, x - s * .88, .75, z, .08, .3, .3);
    }
  }
}

// Existing crucible mouth is unchanged (6.8 outer radius, 5.7 liquid radius). Add tightly
// attached, low-profile trim and rivets to the original vessel exterior, not its silhouette.
function ar107VesselDetails(k,x,z){
  // Raised double-line bronze Taotie ornaments follow the original cylindrical shell.
  ar107Taotie(k,x,z);
  for(const [y,q] of [[2.76,6.77],[2.98,6.75],[1.60,6.43]]){
    k.hoop('brass',0x9f7746,x,y,z,q,.045,0,Math.PI/2,48);
    for(let i=0;i<20;i++){const a=i*Math.PI/10,px=x+Math.cos(a)*q,pz=z+Math.sin(a)*q;k.ball('brass',0xb08b53,px,y,pz,.055);}
  }
}

function ar107Taotie(k,x,z){
  // Actual shell radius by height from the original lathe profile.
  const R=y=>y<0?3+3.2*(y+2)/2:6.2+.6*y/3;
  const at=(u,y)=>{const rad=R(y)+.032,a=u/rad;return[x+Math.sin(a)*rad,y,z+Math.cos(a)*rad];};
  const trace=(pts,w=.095,col=0xc19754)=>{
    for(let i=1;i<pts.length;i++)k.beam('brass',col,at(pts[i-1][0],pts[i-1][1]),at(pts[i][0],pts[i][1]),w);
  };
  for(const s of [-1,1]){
    const mirror=p=>p.map(([a,b])=>[a*s,b]);
    trace(mirror([[.12,1.72],[.44,1.86],[1.08,1.89],[1.72,1.71],[2.30,1.80],[2.43,1.53],[2.14,1.30],[1.66,1.24],[1.42,1.02],[.82,1.04],[.61,1.20],[.29,1.19]]),.12,0xcc9b58);
    trace(mirror([[.28,1.58],[.66,1.65],[1.16,1.64],[1.70,1.47],[2.04,1.55]]),.064,0xe4ba75);
    const eye=[];for(let i=0;i<=12;i++){const a=i*Math.PI/6;eye.push([s*(.91+Math.cos(a)*.32),1.34+Math.sin(a)*.20]);}trace(eye,.085,0xd6a963);
    trace(mirror([[.22,1.13],[.42,.94],[.72,.96],[.78,.68],[1.18,.64],[1.46,.76],[1.75,.76],[1.81,1.04],[2.28,1.10]]),.10,0xbd8d4d);
    trace(mirror([[.30,.86],[.24,.49],[.52,.40],[.96,.48],[1.16,.61]]),.092,0xc69a59);
    trace(mirror([[1.51,.42],[1.80,.43],[2.03,.60],[2.27,.58]]),.07,0xae8045);
  }
  trace([[0,1.80],[0,1.21],[.12,.96],[0,.80],[-.12,.96],[0,1.21]],.12,0xd2a45f);
  trace([[-.29,.62],[-.15,.56],[0,.63],[.15,.56],[.29,.62]],.10,0xe0b36c);
}
