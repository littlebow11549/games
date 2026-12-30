import {sunCourt,cornice,detail,marquetry,altarFlare} from './kunlun-atelier.js';
import { atelierOn, masterOn } from '../core/config.js';
import { capital, threshold, sightline } from './kunlun-master.js';
import { skyMaterial, polishDeck, grounding, burnish, refractCrystal, crown, enamel, lightSilk, glowWell } from './kunlun-finish.js';
import { surface, clad, cutCrystal } from './terrain-art.js';
// Kunlun core (5-1): marble terraces over a sea of cloud, the dragon's eye that opens and shuts below it,
// floors made of light, gilded core guards, the mirror altar and the great crystal.
import { relics, relicMaterials, relicProp, relicPost, relicSky, relicDeck, relicRing, gilding, finishFloor, setTwilight, resetRelics } from './relic-art.js';
import { guard as coreModel } from './ar112.js';
import * as THREE from 'three';
import { contactShadows } from './contact-shadows.js';
import { installShutters } from './city-layer.js';
import { finishScenery } from './maze-surfaces.js';
import { hunterMech } from './hunter-mech.js';
import { deckMaterial, hullMaterials, noiseMap, stream } from './storm-surfaces.js';
import { Kit } from './storm-props.js';
import { eyeDecks } from './eye-surfaces.js';

export const MARBLE = 0xe4e2ee, SHADE = 0x9aa2c4, STONE = 0x6f789f, GOLD = 0xffd58a, DARK = 0x3b4470, CYAN = 0x7fe9ff, LEAF = 0x86d8a0, RED = 0xff3b4e, ROCK = 0x8088b0;
// Two skies: [fog, sun, sun strength, sky, ground, fill].
const DAY = [0x8b8fae, 0xffe6bd, 2.5, 0xe9e6ff, 0x9c8166, 1.5], NIGHT = [0x0d1330, 0x9fb8ff, .95, 0x7186d8, 0x1c2350, 1.15];
const WORLDSPACE = `
  varying vec3 at;
  void main(){
    vec4 w=vec4(position,1.);
    #ifdef USE_INSTANCING
      w=instanceMatrix*w;
    #endif
    w=modelMatrix*w; at=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
  }`;
const clouds = ([d0, d1, n0, n1]) => `
  varying vec3 at; uniform sampler2D noise; uniform float time,night,lid; uniform vec2 hero;
  void main(){
    float a=texture2D(noise,at.xz*.012+vec2(time*.004,time*.002)).r, b=texture2D(noise,at.xz*.037-vec2(time*.007,0.)).g;
    float puff=smoothstep(.40,.66,a*.62+b*.45);
    vec3 day=mix(vec3(${d0}),vec3(${d1}),puff), dusk=mix(vec3(${n0}),vec3(${n1}),puff);
    vec3 col=mix(day,dusk,night);
    ${surface('jade-floor') ? `
    // Use the same noise sheet as the animated sky. No extra geometry.
    vec2 drift=at.xz*.058+vec2(.004,-.002)*time;
    vec4 bank=texture2D(noise,drift);
    float curl=texture2D(noise,drift*2.65+bank.rg*.18).g;
    float mass=.52*a+.28*b+.14*bank.g+.06*curl;
    float edge=smoothstep(.455,.545,mass);
    float ridge=smoothstep(.47,.55,mass)*(1.-smoothstep(.545,.625,mass));
    vec3 shadow=mix(day*.69,dusk*.57,night);
    vec3 pearl=mix(vec3(1.,.91,.84),vec3(.24,.31,.56),night);
    col=mix(shadow,pearl,edge*(.58+.4*curl))+ridge*vec3(.16,.11,.06);
    ` : ''}
    // The eye: lids close over it as night comes, so the sky itself is the clock.
    vec2 p=(at.xz-hero)/vec2(15.,8.2); float open=max(.02,lid), arch=(1.-p.x*p.x)*open;
    float inside=smoothstep(.0,.05,arch-abs(p.y))*step(abs(p.x),1.);
    float iris=length(p*vec2(1.75,1.)), slit=smoothstep(.02,.10,abs(p.x)-.10*(1.-min(1.,abs(p.y)*1.3)));
    vec3 gold=mix(vec3(1.,.90,.45),vec3(.92,.26,.05),smoothstep(.1,.95,iris+(b-.5)*.35));
    gold*=.92+.10*sin(atan(p.y,p.x*1.75)*22.+a*9.)*smoothstep(.15,.5,iris);
    vec3 ball=mix(gold*slit,vec3(.30,.07,.05),smoothstep(.92,1.02,iris));
    col=mix(col,ball,inside*.92);
    float rim=smoothstep(.10,.0,abs(arch-abs(p.y)))*step(abs(p.x),1.02);
    col+=vec3(1.,.55,.20)*rim*mix(.55,.8,night);
    gl_FragColor=vec4(col,1.);
  }`;
// A floor of light by day; at night the same outline opens on the drop.
const SHIFT = `
  varying vec3 at; uniform sampler2D noise; uniform float time,night,soon;
  void main(){
    vec2 q=at.xz; float n=texture2D(noise,q*.11+vec2(0.,time*.03)).r;
    float plank=smoothstep(.06,.0,abs(fract(q.x*.8)-.5)-.44), seam=smoothstep(.05,.0,abs(fract(q.y*.55)-.5)-.46);
    vec3 light=mix(vec3(.98,.80,.44),vec3(1.,.97,.86),n)*(.80+.2*plank*seam);
    float glint=smoothstep(.86,1.,sin((q.x+q.y)*.55-time*1.6)*.5+.5); light+=glint*.22;
    float blink=soon*(.5+.5*sin(time*13.)); light=mix(light,vec3(.30,.52,.95),blink*.7);
    vec2 cell=floor(q*2.2); float h=fract(sin(dot(cell,vec2(12.9,78.2)))*43758.5);
    float star=step(.93,h)*smoothstep(.34,.0,length(fract(q*2.2)-.5))*(.5+.5*sin(time*2.+h*40.));
    vec3 pit=mix(vec3(.012,.018,.06),vec3(.07,.09,.26),smoothstep(.45,.75,n))+star*vec3(.6,.8,1.);
    gl_FragColor=vec4(mix(light,pit,smoothstep(.15,.85,night)),mix(.80,.985,night));
  }`;

const KUNLUN = { name: 'KunlunCore', seed: 9051, day: DAY, night: NIGHT, clouds: ['.36,.40,.62', '1.,.86,.70', '.025,.04,.13', '.17,.23,.46'], sea: [46, 84, 260, 300], decks: eyeDecks, decor, prop, eye: true, dark: 'shadowpath', lamp: 'observatory' };
export const installEyeArt = sys => installSkyArt(sys, KUNLUN);

/** Shared by 5-1 and 5-2. `look` carries the palette, decks and props; `look.extras` adds a stage's own moving parts. */
export function installSkyArt(sys, look) {
  const { day: DAY, night: NIGHT } = look, spikes = () => sys.spikes ?? [], beams = sys.beams ?? [], terminals = sys.terminals ?? [];
  const stage = sys.s, { g, map } = stage, root = new THREE.Group(), owned = new Set(), data = sys.data;
  const keep = o => { owned.add(o); return o; };
  root.name = look.name; g.scene.add(root);
  const clock = { time: { value: 0 }, flash: { value: 0 }, gust: { value: new THREE.Vector2() } }, sky = { night: { value: 0 }, soon: { value: 0 }, lid: { value: 1 }, hero: { value: new THREE.Vector2() } };
  const noise = keep(noiseMap()), mats = hullMaterials(keep, clock), rand = stream(look.seed);
  mats.gilt = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .12, emissive: 0x4a2e08, emissiveIntensity: .8 }));
  if (surface('gilt-bronze')) {
    clad(keep, mats.gilt, 'gilt-bronze', .32, .32, true);
    mats.gilt.roughness = .28;
    mats.gilt.metalness = .24;
  }
  if (surface('column')) mats.column = clad(keep, keep(mats.ceramic.clone()), 'column', 1, .5);
  if (surface('scale-red')) mats.scale = clad(keep, keep(new THREE.MeshStandardMaterial({roughness:.32, metalness:.16})), 'scale-red', 1, .125);
  const relic = relics(); if (relic) { relicMaterials(keep, mats); setTwilight(!look.eye); resetRelics(); }
  const atlas=surface('heavens'), master=atlas && masterOn();
  const atelier=atlas && atelierOn(), court=atelier && keep(sunCourt(g));
  if(atlas){
    mats.gold=keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.26}));
    mats.turquoise=keep(new THREE.MeshStandardMaterial({roughness:.2}));
    mats.jasper=keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.57}));
    mats.well=keep(new THREE.MeshBasicMaterial());
    glowWell(mats.well,sky.night,!look.eye);
    enamel(mats.turquoise);enamel(mats.jasper,true);
    burnish(mats.gold);burnish(mats.gilt);
    mats.alabaster=clad(keep,keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.34})), 'jade-floor',.078,.078,true);
  }
  const hemi = g.scene.children.find(o => o.isHemisphereLight);
  const before = { fog: g.scene.fog?.color.getHex(), bg: g.scene.background?.getHex?.(), sun: [g.sun?.color.getHex(), g.sun?.intensity], hemi: hemi && [hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity] };
  const tone = i => [new THREE.Color(DAY[i]), new THREE.Color(NIGHT[i])], fogs = tone(0), suns = tone(1), skies = tone(3), grounds = tone(4);

  const basic = (color, opacity = 1, extra = {}) => keep(new THREE.MeshBasicMaterial({ color, toneMapped: false, ...(opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}), ...extra }));
  const glow = (color, opacity) => basic(color, opacity, { blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const instances = (geo, mat, n, name, parent = root) => {
    const m = keep(new THREE.InstancedMesh(geo, mat, Math.max(1, n))); m.name = name; m.frustumCulled = false; m.count = n; parent.add(m); return m;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const set = (mesh, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) =>
    mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)));
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), flat = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

  // ---------- terraces and the sea of cloud ----------
  const kits = new Map(map.rooms.map(r => [r.id, new Kit(true)]));
  for (const r of map.rooms) {
    const deck = new THREE.Mesh(flat, deckMaterial(keep, r, clock, noise, look.decks[r.id], { wet: '0.', warm: '#5a4a68',
      finish: atlas ? c => { grounding(c,r,sys.solids); if(master) threshold(c,r); if(atelier) marquetry(c,r,!look.eye); } : relic ? c => finishFloor(c, r, sys.solids, stream(r.x0 * 31 + r.z0 * 7 + 911)) : null }));
    if (relic) relicDeck(deck.material, sky.night, r.id === 'shadowpath', !look.eye);
    if(atlas) polishDeck(deck.material,sky.night,r.id==='shadowpath',!look.eye);
    deck.position.set(r.cx, 0, r.cz); deck.scale.set(r.w, 1, r.h); deck.receiveShadow = true; deck.name = 'Deck_' + r.id; root.add(deck);
    const kit = kits.get(r.id);
    kit.box('ceramic', MARBLE, r.cx, -.55, r.cz, r.w + .5, 1.0, r.h + .5);
    kit.box('gilt', GOLD, r.cx, -1.15, r.cz, r.w + .9, .22, r.h + .9);
    kit.box('rock', ROCK, r.cx, -2.6, r.cz, r.w - .6, 2.8, r.h - .6);
    kit.box('rock', STONE, r.cx, -5, r.cz, r.w * .72, 2.6, r.h * .72);
    for (const s of [-1, 1]) {
      kit.box('glow', 0xf0c47a, r.cx, -.1, r.cz + s * (r.h / 2 + .27), r.w, .07, .07);
      kit.box('glow', 0xf0c47a, r.cx + s * (r.w / 2 + .27), -.1, r.cz, .07, .07, r.h);
    }
  }
  const seaMat = keep(new THREE.ShaderMaterial({ uniforms: { noise: { value: noise }, time: clock.time, night: sky.night, lid: sky.lid, hero: { value: eyeAt } }, vertexShader: WORLDSPACE, fragmentShader: clouds(look.clouds) }));
  const env=atlas && skyMaterial(keep,atlas,seaMat,!look.eye,sky.night);
  if (relic) relicSky(keep, seaMat, !look.eye, sky.night);
  const sea = new THREE.Mesh(flat, seaMat); sea.position.set(look.sea[0], -7, look.sea[1]); sea.scale.set(look.sea[2], 1, look.sea[3]); sea.renderOrder = -3; root.add(sea);

  const spans = map.links.flatMap(l => l.path.slice(1).map((q, i) => [l.path[i], q, l.i])).filter(([p, q]) => Math.hypot(q.x - p.x, q.z - p.z) > .1);
  const skyOf = i => sys.gates.find(k => k.link === i)?.sky, lit = spans.filter(s => skyOf(s[2]) === 'day'), solid = spans.filter(s => skyOf(s[2]) !== 'day');
  const lay = (list, mesh, trims) => list.forEach(([p, q], i) => {
    const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    set(mesh, i, (p.x + q.x) / 2, -.2, (p.z + q.z) / 2, len + 2.6, .32, 3, ry);
    for (const [k, s] of [-1, 1].entries()) set(trims, i * 2 + k, (p.x + q.x) / 2 - dz / len * 1.6 * s, -.04, (p.z + q.z) / 2 + dx / len * 1.6 * s, len, .18, .16, ry);
  });
  const rail = keep(new THREE.MeshStandardMaterial({ color: 0xe2b768, roughness: .4, metalness: .35, emissive: 0x33230c }));
  if (atlas) burnish(rail); else if (relic) gilding(rail);
  lay(solid, instances(box, keep(new THREE.MeshStandardMaterial({ map: mats.rock.map, color: 0xf0eefc, roughness: .7 })), solid.length, 'Walks'), instances(box, rail, solid.length * 2, 'WalkRails'));
  const span = basic(0xffe2a0, .8);
  lay(lit, instances(box, span, lit.length, 'LightSpans'), instances(box, rail, lit.length * 2, 'LightRails'));

  // ---------- parapets ----------
  const posts = [];
  for (const w of map.walls) {
    const across = w.x1 - w.x0 > w.z1 - w.z0, len = across ? w.x1 - w.x0 : w.z1 - w.z0, n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i < n; i++) { const k = (i + .5) / n * len; posts.push([across ? w.x0 + k : (w.x0 + w.x1) / 2, across ? (w.z0 + w.z1) / 2 : w.z0 + k, across, len / n]); }
  }
  const curb = instances(box, clad(keep,keep(new THREE.MeshStandardMaterial({ color: 0xd8d8ea, roughness: .5 })), 'wall-frieze', .55, 2.2, true), posts.length, 'Parapets'), caps = instances(box, rail, posts.length, 'ParapetCaps');
  curb.receiveShadow = true;
  posts.forEach(([x, z, across, w], i) => { set(curb, i, x, .22, z, across ? w * .92 : .42, .44, across ? .42 : w * .92); set(caps, i, x, .48, z, across ? w * .96 : .5, .08, across ? .5 : w * .96); });

  // ---------- cover and set pieces ----------
  const kitAt = (x, z) => kits.get((map.rooms.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ?? map.rooms[0]).id);
  for (const [x, z, q, kind] of sys.solids) {
    const room=kitAt(x,z);
    if (!relic || !relicProp(room, x, z, q, kind)) look.prop(room,x,z,q,kind);
    if(atelier && (kind!=='conduit'||look.eye)) detail(room,x,z,q,kind);
  }
  look.decor(kits, map, rand);
  for (const [id, kit] of kits) {
    const group=kit.build(mats, keep, look.name + '_' + id, false);
    if(master) for(const m of group.children) m.castShadow=m.material!==mats.glow;
    root.add(group);
  }

  // ---------- floors of light ----------
  const shiftMat = keep(new THREE.ShaderMaterial({ uniforms: { noise: { value: noise }, time: clock.time, night: sky.night, soon: sky.soon }, vertexShader: WORLDSPACE, fragmentShader: SHIFT, transparent: true, depthWrite: false }));
  if(atlas)lightSilk(shiftMat,data.ring.center);
  const rects = Object.values(data.shift).flat(), planks = instances(flat, shiftMat, rects.length, 'LightFloors'); planks.renderOrder = -1;
  rects.forEach(([x0, z0, x1, z1], i) => set(planks, i, (x0 + x1) / 2, .03, (z0 + z1) / 2, x1 - x0, 1, z1 - z0));
  const { center: [cx, cz], r0, r1, cross } = data.ring, arcs = [];
  // Four arcs whose straight ends match the fixed crossings exactly.
  for (let k = 0; k < 4; k++) {
    const shape = new THREE.Shape(), a0 = Math.asin(cross / r1), b0 = Math.asin(cross / r0), pts = [];
    for (let i = 0; i <= 16; i++) { const a = a0 + (Math.PI / 2 - a0 * 2) * i / 16; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    for (let i = 16; i >= 0; i--) { const a = b0 + (Math.PI / 2 - b0 * 2) * i / 16; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    const m = new THREE.Mesh(keep(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)), shiftMat); m.position.set(cx, .03, cz); m.rotation.y = k * Math.PI / 2; m.renderOrder = -1; root.add(m);
    arcs.push(...pts.map(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length], c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2), at = (a, b) => [cx + a * c - b * s, cz - a * s - b * c]; return [at(x, y), at(u, v)]; }));
  }
  const edges = [...rects.flatMap(([x0, z0, x1, z1]) => [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]), ...arcs];
  const lipMat = basic(0xfff0c4), lips = instances(box, lipMat, edges.length, 'LightEdges');
  edges.forEach(([[ax, az], [bx, bz]], i) => set(lips, i, (ax + bx) / 2, .06, (az + bz) / 2, Math.hypot(bx - ax, bz - az) + .08, .1, .12, Math.atan2(-(bz - az), bx - ax)));
  const glass = instances(box, basic(0xd8f6ff, .34, { side: THREE.DoubleSide }), data.panes.length, 'DayGlass'), glassTop = instances(box, basic(0xffffff), data.panes.length, 'DayGlassEdge');
  const curtainMat = { day: basic(0xffdf9a, .5, { side: THREE.DoubleSide }), night: basic(0x3a5bd8, .5, { side: THREE.DoubleSide }) };
  const curtains = sys.gates.map(k => { const m = new THREE.Mesh(box, k.sky === 'night' ? curtainMat.day : curtainMat.night); m.position.set(k.at.x, .8, k.at.z); m.scale.set(k.out[0] ? .12 : 3, 1.6, k.out[0] ? 3 : .12); root.add(m); return { m, k }; });

  // ---------- beams, terminals, altar, crystal ----------
  const rays = instances(box, glow(0xffe9a6, .95), beams.length, 'Beams');
  const screens = terminals.map((q, i) => { const [x, z] = data.solids.filter(s => s[3] === 'terminal')[i], m = new THREE.Mesh(box, basic(CYAN)); m.position.set(x, 1.45, z + (z < q.z ? .3 : -.3)); m.scale.set(1.1, .7, .05); m.rotation.x = -.35; root.add(m); return m; });
  const dial = new THREE.Mesh(keep(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2)), basic(0xffd579)); root.add(dial);
  const spots = instances(keep(new THREE.RingGeometry(.9, 1, 32).rotateX(-Math.PI / 2)), basic(CYAN, .8), 3, 'ReadSpots');
  const mirror = new THREE.Group(), hoopGeo = keep(new THREE.TorusGeometry(.62, .08, 8, 28)), face = new THREE.Mesh(keep(new THREE.CircleGeometry(.58, 28)), basic(0xffe9a8, 1, { side: THREE.DoubleSide })), slit = new THREE.Mesh(box, basic(0x4a1c10));
  slit.scale.set(.1, .8, .04); slit.position.z = .02; mirror.add(new THREE.Mesh(hoopGeo, rail), face, slit); mirror.position.set(61, 2.3, 60.4); mirror.rotation.x = -.5; if (data.altar) root.add(mirror);
  const gemGeo = keep(new THREE.OctahedronGeometry(1, 0)), gemMat = keep(new THREE.MeshStandardMaterial({ color: 0xbdf3ff, emissive: 0x3fb4d8, emissiveIntensity: .75, roughness: .12, metalness: .1, flatShading: true }));
  if(env)refractCrystal(gemMat,env,noise,!look.eye,sky.night);
  else cutCrystal(gemMat);
  if(master) for(const m of [gemMat,rail,mats.turquoise])sightline(m,sky.hero);
  const gem = new THREE.Mesh(gemGeo, gemMat); gem.position.set(cx, 4, cz); gem.scale.set(1.35, 2.6, 1.35);
  if(atelier)altarFlare(root,keep,cx,cz,sky.night,!look.eye);
  if(master) { gem.castShadow=true; if(!look.eye)gem.scale.set(1.65,2.67,1.65); } root.add(gem);
  const halos = [2.1, 2.7, 3.3].map((r, i) => { const m = new THREE.Mesh(keep(new THREE.TorusGeometry(r, atlas ? (atelier ? [.066,.091,.103][i] : [.047,.064,.092][i]) : .07, atlas ? 10 : 6, atlas ? 80 : 48)), rail); m.position.set(cx, (atelier && !look.eye ? 3.04 : 3.6) + i * .3, cz); root.add(m); return m; });
  if(atlas){
    if(master) for (const m of halos) {
      m.castShadow=true;
      if (!look.eye) m.scale.setScalar(atelier?1.12:1.13);
    }
    const sockets=keep(new THREE.SphereGeometry(.21,20,12));
    const rims=keep(new THREE.TorusGeometry(.21,.048,7,28));
    for(const side of [-1,1]) {
      const jewel=new THREE.Mesh(sockets,mats.turquoise);
      const band=new THREE.Mesh(rims,rail);
      jewel.scale.z=.81;
      for(const m of [jewel,band]){m.position.set(side*3.3,0,0);halos[2].add(m);}
    }
  }
  const orrery = [1.1, 1.5].map(r => { const m = relic ? relicRing(mats, keep, r) : new THREE.Mesh(keep(new THREE.TorusGeometry(r, .06, 6, 36)), rail); m.position.set(59, 2, 140); if (data.altar) root.add(m); return m; });

  // ---------- the dark corridor ----------
  const veilMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { noise: { value: noise }, time: clock.time, hero: sky.hero, dark: { value: 0 } },
    vertexShader: 'varying vec2 at; void main(){ vec4 w=modelMatrix*vec4(position,1.); at=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 at; uniform sampler2D noise; uniform float time,dark; uniform vec2 hero;
      void main(){ float n=texture2D(noise,at*.08+vec2(time*.02,0.)).r, d=length((at-hero-vec2(0.,-.4))*vec2(1.,.86));
        gl_FragColor=vec4(.01,.018,.06,dark*.84*smoothstep(3.2,8.4,d+(n-.5)*1.6)); }`,
  }));
  const veil = new THREE.Mesh(flat, veilMat); veil.scale.set(80, 1, 80); veil.renderOrder = .5; veil.frustumCulled = false; root.add(veil);
  const embers = instances(keep(new THREE.IcosahedronGeometry(.17, 0)), basic(RED, .98, { depthTest: false }), 24, 'DarkCores'); embers.renderOrder = 2;

  const fill = new THREE.PointLight(0xfff0d8, 6, 8, 1.6); root.add(fill);
  const lamp = new THREE.PointLight(0xffd79a, 26, 24, 1.4); root.add(lamp);
  const shadows = keep(contactShadows(stage, root)), locks = new THREE.Group(); root.add(locks);
  const shutters = installShutters(stage, locks, keep), finish = finishScenery(stage, locks, keep) ?? (() => {});
  const mech = hunterMech(keep, keep(new THREE.BoxGeometry()), { shell: keep(new THREE.MeshStandardMaterial({ color: 0x8c93b8, roughness: .6 })), joints: keep(new THREE.MeshStandardMaterial({ color: 0x3f466c, roughness: .6 })), lamps: basic(0xff8a5a) }, finish);
  const guard = coreGuard(mats, keep), spikeKit = new Kit();
  for (let i = 0; i < 5; i++) { const a = i * 2.4; spikeKit.drum('steel', i % 2 ? 0xb01c38 : 0x7a1230, Math.cos(a) * .2, .5, Math.sin(a) * .2, .01, .11, 1 + (i % 3) * .2, 5, 0, Math.sin(a) * .35, -Math.cos(a) * .35); }
  spikeKit.hoop('glow', RED, 0, .08, 0, .42, .045, 0, Math.PI / 2, 18);
  const thorn = spikeKit.build(mats, keep, 'SpikeMarker', false), guards = [], models = [];
  let wave = 0;
  const more = look.extras?.({ sys, stage, map, root, keep, mats, basic, glow, instances, set, box, flat, clock, rail, noise, gem, gemMat, halos, WORLDSPACE });

  return {
    actor(f) {
      if (f.id === 'enemy08') f.mesh.add(mech());
      if (f.id === 'prop_spike') { f.mesh.add(thorn.clone()); f.bar.visible = false; }
      more?.actor?.(f);
      if (f.id === 'enemy10') { const model = coreModel(f, stage); if (model) { models.push(model); return; } const body = guard(); f.mesh.add(body.root); guards.push({ f, ...body }); }
    },
    turned() { wave = 1; },
    strike(x, z) { more?.strike?.(x, z); },
    update(dt) {
      const still = g.reduceMotion, h = g.party.active, k = sys.night, e = k * k * (3 - 2 * k);
      clock.time.value += still ? 0 : dt; const time = clock.time.value;
      wave = Math.max(0, wave - dt * 1.6);
      sky.night.value = e; sky.soon.value = sys.soon && !still ? 1 : 0;
      const want = sys.day ? (sys.soon ? .25 + .75 * sys.left / sys.warning() : 1) : (sys.soon ? .28 * (1 - sys.left / sys.warning()) : 0);
      sky.lid.value += (want - sky.lid.value) * Math.min(1, dt * 5);
      if(court)court.cast(h);
      sky.hero.value.set(h.x, h.z); look.eye ? eyeAt.set(h.x * .9 + 5, h.z - 15) : eyeAt.set(1e6, 1e6);
      const mix = pair => shade.copy(pair[0]).lerp(pair[1], e);
      g.scene.fog?.color.copy(mix(fogs)); g.scene.background?.copy?.(shade);
      if (g.sun) { g.sun.color.copy(mix(suns)); g.sun.intensity = DAY[2] + (NIGHT[2] - DAY[2]) * e + wave * .8; }
      if (hemi) { hemi.color.copy(mix(skies)); hemi.groundColor.copy(mix(grounds)); hemi.intensity = DAY[5] + (NIGHT[5] - DAY[5]) * e; }
      lipMat.color.setHex(sys.soon && Math.sin(time * 13) > 0 ? 0x6fa8ff : sys.day ? 0xfff0c4 : 0x7fc4ff);
      span.opacity = .82 - .55 * e;
      const up = 1 - e; glass.visible = glassTop.visible = up > .02;
      data.panes.forEach(([x0, z0, x1, z1], i) => { set(glass, i, (x0 + x1) / 2, .8 * up, (z0 + z1) / 2, x1 - x0, 1.6 * up, z1 - z0); set(glassTop, i, (x0 + x1) / 2, 1.6 * up, (z0 + z1) / 2, x1 - x0, .06, .12); });
      glass.instanceMatrix.needsUpdate = glassTop.instanceMatrix.needsUpdate = true;
      for (const { m, k: q } of curtains) { const l = map.links[q.link]; m.visible = sys.shut(q) && (!l.lock || stage.openLocks.has(l.i)) && Math.abs(q.at.x - h.x) < 24 && Math.abs(q.at.z - h.z) < 30; }
      curtainMat.day.opacity = .42 + .12 * Math.sin(time * 3); curtainMat.night.opacity = .38 + .1 * Math.sin(time * 3);
      let n = 0;
      for (const b of beams) if (b.state === 'flash') { const len = Math.hypot(b.b.x - b.a.x, b.b.z - b.a.z), w = data.beams.w * (1 + b.t / data.beams.burn * .8); set(rays, n++, (b.a.x + b.b.x) / 2, .7, (b.a.z + b.b.z) / 2, len, .5, Math.max(.05, w), Math.atan2(-(b.b.z - b.a.z), b.b.x - b.a.x)); }
      rays.count = n; rays.visible = n > 0; rays.instanceMatrix.needsUpdate = true;
      let s = 0; const reading = stage.sealed === 'office';
      terminals.forEach((q, i) => { screens[i].material.color.setHex(q.read ? 0xffd579 : CYAN); if (reading && !q.read) { const z = data.office.reach * (.92 + .05 * Math.sin(time * 4)); set(spots, s++, q.x, .07, q.z, z); } });
      spots.count = s; spots.visible = s > 0; spots.instanceMatrix.needsUpdate = true;
      const work = sys.prompt; dial.visible = !!work; if (work) { const r = 1.1 + .1 * Math.cos(time * 4); dial.position.set(work.x, .1, work.z); dial.scale.set(r, 1, r); }
      mirror.rotation.y = Math.sin(time * .8) * .25; mirror.position.y = 2.3 + Math.sin(time * 1.4) * .08; slit.scale.x = sys.locked === 'night' || (!sys.locked && !sys.day) ? .5 : .1;
      face.material.color.setHex(sys.locked === 'night' ? 0x6d8cff : 0xffe9a8);
      gem.rotation.y = time * .35 + (atelier && look.eye?.32:0); gem.position.y = (master && !look.eye ? (atelier?2.92:3.32) : 4) + Math.sin(time * .9) * .14; gemMat.emissiveIntensity = .6 + .35 * Math.sin(time * 2) + wave * .8;
      halos.forEach((m, i) => { m.rotation.set(Math.PI / 2 + (atlas ? (master ? (look.eye ? (atelier?-.21:-.30) : (atelier?-.11:.12)) : -.43) : 0) + Math.sin(time * .5 + i) * (atlas ? .12 : .22), 0, time * .3 * (i % 2 ? 1 : -1)); }); orrery.forEach((m, i) => m.rotation.set(time * .5 + i, time * .3 * (i ? 1 : -1), 0));
      const room = stage.activeRoom, dark = room?.id === look.dark ? e : 0;
      veilMat.uniforms.dark.value += (dark - veilMat.uniforms.dark.value) * Math.min(1, dt * 4); veil.visible = veilMat.uniforms.dark.value > .02; veil.position.set(h.x, .05, h.z - 5);
      let d = 0; if (veil.visible) for (const f of g.foes) if (!f.dead && !f.def.isProp && f.room === look.dark && d < 24) f.def.isBoss ? set(embers, d++, f.x + f.face.x * 1.6, 4.1, f.z + f.face.z * 1.6, 3.2 + .4 * Math.sin(time * 5)) : set(embers, d++, f.x, f.def.height * .62, f.z, .8 + f.radius * .6);
      embers.count = d; embers.visible = d > 0; embers.instanceMatrix.needsUpdate = true;
      for (let i = models.length; i--;) if (!models[i].tick(dt, still)) models.splice(i, 1);
      for (let i = guards.length; i--;) {
        const q = guards[i], open = q.f.open();
        if (q.f.dead) { guards.splice(i, 1); continue; }
        // The shield swings wide after a blow: that, and the red core behind it, is the opening.
        q.swing += ((open ? 1 : 0) - q.swing) * Math.min(1, dt * 11); q.f.clang = Math.max(0, (q.f.clang ?? 0) - dt);
        q.shield.position.set(-.95 * q.swing, .02, .66 - .5 * q.swing - q.f.clang * .8); q.shield.rotation.y = -1.25 * q.swing; q.core.scale.setScalar(.6 + q.swing * .8);
        const push = q.f.state === 'windup' ? .12 : 0; q.shield.position.z -= push; q.root.position.y = .05 + Math.abs(Math.sin(time * 4 + i)) * .04 * (q.f.state === 'chase' ? 1 : 0);
      }
      for (const q of spikes()) { const m = q.f.mesh.children.at(-1); m.scale.setScalar(q.tel ? 1.7 : 1 + .05 * Math.sin(time * 6 + q.x)); }
      fill.position.set(h.x, 3.1, h.z + .5); fill.intensity = 5 + 6 * e; const at = room ?? map.byId[look.lamp]; lamp.position.set(at.cx, 3.4, at.cz - 2); lamp.color.setHex(sys.day ? 0xffd79a : 0x86a8ff); lamp.intensity = 22;
      more?.update(dt, time, e, h, still); shutters(); shadows.update();
    },
    dispose() {
      more?.dispose?.(); models.forEach(m => m.free());
      root.removeFromParent(); for (const o of owned) o.dispose();
      if (before.fog != null) g.scene.fog.color.setHex(before.fog); if (before.bg != null) g.scene.background.setHex(before.bg);
      if (g.sun) { g.sun.color.setHex(before.sun[0]); g.sun.intensity = before.sun[1]; } if (hemi) { hemi.color.setHex(before.hemi[0]); hemi.groundColor.setHex(before.hemi[1]); hemi.intensity = before.hemi[2]; }
    },
  };
}
const shade = new THREE.Color(), eyeAt = new THREE.Vector2();

// A gilded sentinel with a ring behind the head, folded wings and a tower shield marked with the eye. Faces +z.
function coreGuard(mats, keep) {
  let master;
  return () => {
    if (!master) {
      const body = new Kit(), plate = new Kit(), heart = new Kit();
      for (const s of [-1, 1]) {
        body.box('ceramic', MARBLE, s * .22, .42, 0, .28, .8, .34); body.box('gilt', GOLD, s * .22, .1, .08, .34, .2, .5);
        body.ball('gilt', GOLD, s * .56, 1.46, 0, .27, .85); body.box('ceramic', SHADE, s * .62, 1.08, .08, .2, .6, .24);
        for (let i = 0; i < 3; i++) body.box('gilt', i ? 0xe9bd70 : GOLD, s * (.5 + i * .24), 1.62 - i * .16, -.36, .15, 1.15 - i * .2, .07, 0, .1, -s * (.5 + i * .24));
      }
      body.drum('ceramic', MARBLE, 0, 1.2, 0, .44, .33, .82, 8); body.drum('gilt', GOLD, 0, .8, 0, .36, .42, .16, 8); body.box('gilt', GOLD, 0, 1.46, .2, .66, .24, .34);
      body.ball('ceramic', MARBLE, 0, 1.86, 0, .23, 1.15); body.box('glow', 0xffe08a, 0, 1.87, .21, .28, .06, .05); body.drum('gilt', GOLD, 0, 2.12, 0, .02, .16, .34, 6);
      body.hoop('gilt', GOLD, 0, 1.98, -.22, .48, .04, 0, 0, 26); heart.ball('glow', RED, 0, 1.22, .4, .15);
      plate.box('ceramic', MARBLE, 0, 1.02, 0, .74, 1.62, .1); for (const s of [-1, 1]) plate.box('ceramic', SHADE, s * .5, 1.02, -.07, .34, 1.46, .1, s * .45);
      plate.box('gilt', GOLD, 0, 1.84, .01, .84, .1, .14); plate.box('gilt', GOLD, 0, .2, .01, .84, .1, .14); plate.hoop('gilt', GOLD, 0, 1.12, .07, .27, .045, 0, 0, 22);
      plate.box('glow', 0xffc24a, 0, 1.12, .09, .07, .38, .03); plate.box('gilt', GOLD, 0, .55, .07, .08, .5, .05);
      master = { body: body.build(mats, keep, 'CoreGuard', false), shield: plate.build(mats, keep, 'CoreGuardShield', false), core: heart.build(mats, keep, 'CoreGuardHeart', false) };
    }
    const root = new THREE.Group(), body = master.body.clone(), shield = master.shield.clone(), core = master.core.clone();
    // Scale the heart about itself, not about the floor.
    core.children[0].position.set(0, -1.22, -.4); core.position.set(0, 1.22, .4);
    root.add(body, shield, core); return { root, shield, core, swing: 0 };
  };
}

export function prop(kit, x, z, r, kind) {
  if (kind === 'pillar') {
    kit.drum('ceramic', MARBLE, x, .16, z, r * 1.05, r * 1.2, .32, 10); kit.drum(surface('column') ? 'column' : 'ceramic', MARBLE, x, 1.5, z, r * .62, r * .74, 2.4, 10);
    for (const y of [.46, 2.6]) kit.hoop('gilt', GOLD, x, y, z, r * .8, .07, 0, Math.PI / 2, 18); kit.drum('glow', 0xffe9b0, x, 2.86, z, .04, r * .5, .5, 6);
  } else if (kind === 'crystal') {
    kit.drum('rock', STONE, x, .2, z, r * .9, r * 1.1, .4, 7);
    for (let i = 0; i < 6; i++) kit.drum(i % 2 ? 'glow' : 'ceramic', i % 2 ? 0x9fe4ff : 0xcfefff, x + Math.sin(i * 2.4) * r * .5, .85 + (i % 3) * .28, z + Math.cos(i * 2.4) * r * .4, .02, .27, 1.5 + (i % 3) * .5, 5, i, .3 * Math.sin(i), .3 * Math.cos(i));
  } else if (kind === 'rock') {
    if(surface('heavens')){
      if(masterOn())for(let i=0;i<6;i++){
        const a=i*Math.PI/3+1, u=Math.sin(a)*r, v=Math.cos(a)*r;
        kit.beam('gold',GOLD,[x+u*.74,.95,z+v*.74],[x+.1+u*.308,2.33,z+v*.308],.021);
        kit.drum('turquoise',CYAN,x+u*1.057,.18,z+v*1.057,.068,.052,.135,5);
      }
      kit.drum('jasper',STONE,x,.5,z,r*.75,r*1.1,1,7);
      kit.drum('jasper',DARK,x+.1,1.6,z,r*.3,r*.72,1.5,6,1);
      for(const [y,a] of [[.16,1.04],[.94,.77],[2.34,.3]])
        kit.hoop('gilt',GOLD,x+(y>1?.1:0),y,z,r*a,.027,1,Math.PI/2,6);
      kit.box('glow',0x57d8c0,x,.1,z+r,.5,.05,.06);
      return;
    }
    kit.drum('rock', STONE, x, .5, z, r * .75, r * 1.1, 1, 7); kit.drum('rock', DARK, x + .1, 1.6, z, r * .3, r * .72, 1.5, 6, 1); kit.box('glow', 0x57d8c0, x, .1, z + r, .5, .05, .06);
  } else if (kind === 'terminal') {
    kit.box('ceramic', SHADE, x, .5, z, 1.3, 1, .7); kit.box('gilt', GOLD, x, 1.02, z, 1.4, .08, .8); kit.box('steel', DARK, x, 1.45, z, 1.25, .85, .16, 0, -.2);
  } else if (kind === 'desk') {
    kit.box('ceramic', MARBLE, x, .78, z, 2, .12, 1); for (const s of [-1, 1]) kit.box('steel', DARK, x + s * .8, .38, z, .14, .76, .8);
    kit.drum('glow', CYAN, x - .5, 1.05, z, .1, .1, .42, 7); kit.box('glow', 0xf7ecd2, x + .35, .86, z + .1, .7, .02, .46, .2); kit.box('wood', 0xb58a62, x + .1, .95, z - .3, .5, .2, .3);
  } else if (kind === 'shelf') {
    kit.box('steel', DARK, x, .9, z, 1.8, 1.8, .6); for (let i = 0; i < 3; i++) { kit.box('gilt', GOLD, x, .35 + i * .55, z + .3, 1.8, .06, .08); kit.box('glow', i % 2 ? 0x8ce8ff : 0xffd9a0, x - .4 + i * .3, .6 + i * .5, z + .31, .5, .28, .04); }
  } else if (kind === 'altar') {
    for (let i = 0; i < 3; i++) kit.drum(surface('column') ? 'column' : 'ceramic', i % 2 ? SHADE : MARBLE, x, .2 + i * .34, z, r * (1 - i * .22), r * (1.08 - i * .22), .34, 12);
    kit.hoop('gilt', GOLD, x, 1.1, z, r * .55, .07, 0, Math.PI / 2, 24); kit.drum('glow', 0xffe0a0, x, 1.22, z, r * .4, r * .4, .06, 16);
  } else if (kind === 'truck') {
    kit.box('steel', STONE, x, .85, z, 2.1, 1.1, 1.6); kit.box('ceramic', MARBLE, x, 1.45, z, 2, .16, 1.5); kit.box('glow', 0xffb05a, x + 1.06, .8, z, .04, .22, 1); for (const a of [-.7, .7]) for (const b of [-.8, .8]) kit.drum('steel', DARK, x + a, .34, z + b, .34, .34, .2, 10, 0, Math.PI / 2);
  } else if (kind === 'gate') {
    kit.box('ceramic', SHADE, x, .9, z, 1.7, 1.8, .7); kit.box('gilt', GOLD, x, 1.86, z, 1.9, .14, .9); kit.box('glow', 0xff8a5a, x, 1.2, z + .37, 1.1, .14, .04);
  } else if (kind === 'orrery') {
    kit.drum('ceramic', MARBLE, x, .22, z, r, r * 1.1, .44, 14); kit.hoop('gilt', GOLD, x, .48, z, r * .9, .07, 0, Math.PI / 2, 28); kit.drum('gilt', GOLD, x, 1.1, z, .12, .22, 1.2, 8); kit.ball('glow', 0xffdf96, x, 2, z, .42);
  } else if (kind === 'conduit') {
    if(surface('heavens')){
      kit.drum(surface('column') ? 'column' : 'ceramic',MARBLE,x,.9,z,r*.76,r,1.8,24);
      for(const [y,a] of [[.1,.99],[.32,.96],[1.49,.84],[1.77,.8]])kit.hoop('gold',GOLD,x,y,z,r*a,.068,0,Math.PI/2,28);
      kit.drum('gold',GOLD,x,1.81,z,r*.84,r*.81,.12,24);
      kit.ball('turquoise',CYAN,x,1.87,z,r*.61,.89);
      return;
    }
    kit.drum(surface('column') ? 'column' : 'ceramic', MARBLE, x, .9, z, r * .72, r, 1.8, 9); kit.hoop('gilt', GOLD, x, 1.3, z, r * .9, .08, 0, Math.PI / 2, 18); kit.drum('glow', CYAN, x, 1.95, z, r * .5, r * .5, .3, 9);
  } else if (kind === 'heart') {
    if(surface('heavens'))return crown(kit,x,z,r);
    for (let i = 0; i < 3; i++) kit.drum(surface('column') ? 'column' : 'ceramic', i % 2 ? SHADE : MARBLE, x, .25 + i * .45, z, r * (1 - i * .24), r * (1.02 - i * .24), .5, 24);
    for (let i = 0; i < 3; i++) kit.hoop('gilt', GOLD, x, .5 + i * .45, z, r * (1 - i * .24), .08, 0, Math.PI / 2, 40);
    kit.drum('glow', 0xffe9b0, x, 1.45, z, 1.1, 1.1, .08, 20);
  }
}

export function colonnade(kits, map, rand) {
  // Colonnade along every north side, with a broken arch and vines; it never covers a door.
  for (const r of map.rooms) {
    const kit = kits.get(r.id), doors = map.doors.filter(d => d.room === r.id && d.side === 'N').map(d => d.x), z = r.z0 - .9, n = Math.max(2, Math.round(r.w / 4));
    let last = null;
    for (let i = 0; i <= n; i++) {
      const x = r.x0 + r.w * i / n; if (doors.some(d => Math.abs(d - x) < 2.4)) { last = null; continue; }
      const h = 2.2 + rand() * 1.6;
      if (relics()) relicPost(kit, x, h, z);
      else { kit.drum(surface('column') ? 'column' : 'ceramic', MARBLE, x, h / 2 - .4, z, .26, .32, h, 8); kit.box('gilt', GOLD, x, h - .36, z, .8, .14, .8); }
      if(masterOn() && surface('heavens')) {
        capital(kit,x,h,z);
        if(atelierOn())cornice(kit,r,x,h,z,last,i);
      }
      if(surface('heavens'))for(const y of [.03,h-.52,h-.74])kit.hoop('gold',GOLD,x,y,z,.31,.038,0,Math.PI/2,16);
      for (let k = 0; k < 4; k++) {
        const a=x+(rand()-.5)*.7, b=.3+rand()*h*.8, radius=.16+rand()*.14;
        kit.ball('ceramic',LEAF,a,b,z+.3,radius,.7);
        if(surface('heavens'))kit.hoop('gilt',GOLD,a,b,z+.3,radius*.89,.029,0,Math.PI/2,12);
      }
      if (last && rand() > .35) { const top = Math.min(h, last.h); kit.beam('ceramic', SHADE, [last.x, top - .1, z], [x, top - .1, z], .3); kit.beam('gilt', GOLD, [last.x, top + .12, z], [x, top + .12, z], .1); }
      last = { x, h };
    }
  }
}
function decor(kits, map, rand) {
  colonnade(kits, map, rand);
  const at = id => [kits.get(id), map.byId[id]];
  { // The great ring that holds the core, seen past the last wall.
    const [kit, r] = at('core');
    for (const [rad, y] of [[13, -1.5], [10, .4], [7, 2]]) { kit.hoop(atelierOn() && surface('heavens')?'jasper':'ceramic', MARBLE, r.cx, y, r.z0 - 13, rad, .5, 0, Math.PI / 2, 56); kit.hoop('gilt', GOLD, r.cx, y + .5, r.z0 - 13, rad, .14, 0, Math.PI / 2, 56); }
    kit.drum('glow', 0xfff0c0, r.cx, 1, r.z0 - 13, .5, 2.4, 9, 10);
  }
  { // Cable-car window, facing the light of the core.
    const [kit, r] = at('rest');
    for (const x of [-4.8, -3, 3, 4.8]) kit.box('ceramic', MARBLE, r.cx + x, 1, r.z0 + .2, .18, 2, .18);
    for (const s of [-1, 1]) { kit.box('gilt', GOLD, r.cx + s * 3.9, 2, r.z0 + .2, 2, .14, .2); kit.box('glow', 0xbfefff, r.cx + s * 3.9, .55, r.z0 + .12, 1.7, .8, .04); }
    kit.box('wood', 0xb58a62, r.x0 + 1.5, .32, r.cz + 1.6, 2, .5, .7); kit.box('steel', STONE, r.x1 - 1.6, .7, r.cz + 1.4, 1.3, 1.4, 1.6); kit.box('glow', 0xffd9a0, r.x1 - 1.6, 1.0, r.cz + 2.22, 1, .4, .04);
  }
  { // The photograph: he kept it where only a clearance card could reach.
    const [kit, r] = at('vault');
    kit.box('ceramic', MARBLE, r.cx, .55, r.z0 + 1.2, 1.8, 1.1, .7); kit.box('gilt', GOLD, r.cx, 1.3, r.z0 + 1.2, .74, .56, .06, 0, -.35); kit.box('glow', 0xf7e6c4, r.cx, 1.31, r.z0 + 1.24, .62, .44, .05, 0, -.35);
    for (let i = 0; i < 6; i++) { kit.box('steel', STONE, r.x1 - .7, .4 + (i % 2) * .7, r.z0 + 1.6 + (i >> 1) * 1.6, .7, .6, 1.2); kit.box('glow', CYAN, r.x1 - 1.07, .4 + (i % 2) * .7, r.z0 + 1.6 + (i >> 1) * 1.6, .04, .1, .5); }
  }
  { // Reactor one: the cracked shell that kept half a city's wards alive.
    const [kit, r] = at('secret');
    kit.lathe('steel', DARK, 88.6, .05, 59.6, [[1.1, 0], [1.3, .9], [.9, 1.9], [.5, 2.1]], 10); kit.hoop('gilt', GOLD, 88.6, 1.05, 59.6, 1.3, .08, 0, Math.PI / 2, 20);
    for (let i = 0; i < 7; i++) kit.drum('glow', 0xc78bff, r.x0 + 1.4 + i * 1.25, .4, i % 2 ? r.z0 + .7 : r.z1 - .7, .02, .2, .8 + (i % 3) * .3, 5, i, .3, .2);
  }
}
