// 《無盡之戰》灰模原型入口：起點 → 有掩體的戰鬥房（摧毀核心開門）→ 巨獸首領房 → 喚醒 → 召喚技實戰一次。
import * as THREE from 'three';
import { CAM, SUMMON } from './config.js';
import { World, ROOMS, CORES } from './world.js';
import { FX } from './fx.js';
import { HUD } from './hud.js';
import { Input } from './input.js';
import { Party } from './party.js';
import { Enemies } from './enemies.js';
import { Boss, Summon } from './boss.js';
import { CameraRig } from './camera.js';
import { OrientationGate, isHandheld } from './orientation.js';

const params = new URLSearchParams(location.search);
const DEV = params.get('dev') === 'all';

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1e22);
scene.fog = new THREE.Fog(0x1c1e22, 32, 62);
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.5, 200);

scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x2c2f36, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);

const hud = new HUD();
const game = {
  scene, camera, renderer, hud,
  time: 0, hitstop: 0, meter: 0, god: false, frozenEnemies: false,
  phase: 'start', checkpoint: 0, room: 0, helpOpen: false,
  flags: {}, stats: {}, summon: null, handheld: isHandheld(), rotations: 0,
};
game.input = new Input(hud);
game.world = new World(scene);
game.fx = new FX(scene, camera, hud.el.dmgLayer, hud.el.flash);
game.enemies = new Enemies(game);
game.party = new Party(game);
game.boss = new Boss(game);
const rig = new CameraRig(camera, params.get('cam') === 'iso' ? 45 : CAM.yaw);

const gate = new OrientationGate(document.getElementById('rotate'), () => ({
  handheld: game.handheld, landscape: window.innerWidth > window.innerHeight, phase: game.phase, helpOpen: game.helpOpen,
}));
Object.defineProperty(game, 'frozen', {
  get() { return game.helpOpen || gate.blocked || ['intro', 'dead', 'done', 'awakening'].includes(game.phase); },
});
game.moveVector = () => { const m = game.input.move(); return rig.screenToWorld(m.x, m.y); };
game.canAwaken = () => {
  const h = game.party.active, b = game.boss;
  return game.phase === 'awaken' && h.alive && Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z) < 6;
};

// ---------- 流程 ----------
function resetTo(room) {
  game.fx.clear();
  game.enemies.clear();
  if (game.summon) { game.summon.dispose(); game.summon = null; }
  game.boss.reset();
  game.hud.hideOverlay();
  game.hitstop = 0; game.frozenEnemies = false;
  if (room === 0 || game.stats.start === undefined) {
    game.meter = 0;
    game.stats = { start: game.time, hits: 0, kills: 0, dealt: 0, attacks: 0, dodges: 0, skills: 0, switches: 0, ults: 0, deaths: game.stats.deaths || 0 };
  }
  game.flags = { cores: 0, awakened: false, summonUsed: false, ambushSpawned: false };
  game.checkpoint = room;
  const sp = ROOMS[room].spawn;
  game.party.reset(sp[0], sp[1]);
  game.world.setDoor('d1', true, true);
  game.world.setDoor('d2', room === 2, true);
  game.world.setDoor('d3', true, true);
  if (room <= 1) {
    for (const [x, z] of CORES) game.enemies.spawn('core', x, z, { instant: true });
  }
  if (room === 0) {
    game.enemies.spawn('dummy', 3, -2.5, { instant: true });
    game.enemies.spawn('dummy', 3.5, 2.5, { instant: true });
  }
  game.phase = room === 0 ? 'start' : room === 1 ? 'toCombat' : 'toBoss';
  game.hud.objective(room === 2 ? '進入首領房 →' : room === 1 ? '進入戰鬥房 →' : '試打假人，然後往右前進（WASD／左下拖曳）');
  rig.setBoss(false);
  rig.snap(sp[0], sp[1] + rig.focusZ);
}

function startCombat() {
  game.phase = 'combat';
  game.checkpoint = 1;
  game.world.setDoor('d1', false);
  game.hud.banner('戰鬥房', '摧毀 2 座異化核心才能開門');
  game.hud.objective('摧毀異化核心 0/2');
  const wave = [['grunt', 21, -6.5], ['grunt', 25.5, 7], ['grunt', 29, -1], ['shooter', 34, 5], ['shooter', 31.5, -7.5]];
  for (const [t, x, z] of wave) game.enemies.spawn(t, x, z);
}

game.onCoreDestroyed = () => {
  game.flags.cores++;
  if (game.flags.cores >= CORES.length) {
    game.phase = 'clear';
    game.hud.toast('核心全毀！清掉剩下的敵人', 1.4);
  } else game.hud.objective(`摧毀異化核心 ${game.flags.cores}/2`);
};

function roomCleared() {
  game.phase = 'toBoss';
  game.world.setDoor('d1', true);
  game.world.setDoor('d2', true);
  game.hud.banner('房間淨空', '東側大門開啟');
  game.hud.objective('前往首領房 →');
  game.fx.shake(0.2);
}

function startBoss() {
  game.phase = 'boss';
  game.checkpoint = 2;
  game.world.setDoor('d3', false);
  rig.setBoss(true);
  game.boss.activate();
  game.hud.banner('巨獸・朱厭', '〈西山經〉見則大兵：牠出現，就有戰爭');
  game.hud.objective('擊倒巨獸・朱厭（看地面紅色預警閃避）');
  game.fx.shake(0.5);
}

game.onBossDefeated = () => {
  game.phase = 'awaken';
  for (const e of game.enemies.list) if (e.alive) e.hurt(9999, { kx: 0, kz: 0, knock: 0 });
  game.hud.banner('朱厭倒下', '牠原本也是人：靠近喚醒牠的人性');
  game.hud.objective('靠近倒下的朱厭，按「喚醒」（E）');
};

function tryAwaken() {
  if (!game.canAwaken()) return;
  if (game.boss.awaken()) {
    game.phase = 'awakening';
    game.hud.objective('喚醒中…');
  }
}

game.onAwakened = () => {
  game.flags.awakened = true;
  game.phase = 'ambush';
  game.hud.banner('取得召喚技', `${SUMMON.name}（本副本可用一次）`, 2);
  setTimeout(() => { if (game.phase === 'ambush' && !game.flags.ambushSpawned) spawnAmbush(); }, 1300);
  game.hud.objective('殘黨來襲：按「召喚」（Q）讓朱厭助戰');
};

function spawnAmbush() {
  game.flags.ambushSpawned = true;
  game.world.setDoor('d3', false);
  const pts = [[48, -9], [48, 9], [72, -9], [72, 9], [60, -10], [60, 10], [47.5, 0], [73, 0]];
  pts.forEach(([x, z], i) => game.enemies.spawn(i >= 6 ? 'shooter' : 'grunt', x, z));
  game.hud.toast('異化兵包圍！', 1.2, 'warn');
}

function useSummon() {
  if (!game.flags.awakened || game.flags.summonUsed || game.frozen) return;
  const h = game.party.active;
  if (!h.alive) return;
  if (game.enemies.mobileCount() === 0) { game.hud.toast('附近沒有敵人，先留著召喚', 1); return; }
  game.flags.summonUsed = true;
  game.summon = new Summon(game, h.pos.x - 1.8, h.pos.z + 1.2);
  game.hud.toast('朱厭，助我一臂之力！', 1.2);
}

function finish() {
  game.phase = 'done';
  const s = game.stats, t = game.time - s.start;
  game.hud.overlay('副本完成（灰模）', `用時 ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}（遊戲時間）・被擊中 ${s.hits} 次・擊倒 ${s.kills}<br>
    閃避 ${s.dodges}・技能 ${s.skills}・切換 ${s.switches}・合力技 ${s.ults}・召喚：${game.flags.summonUsed ? '已使用' : '未使用'}`);
  document.querySelector('#overlay [data-cmd="room"]').textContent = '再打一次首領';
}

game.onWipe = () => {
  game.phase = 'dead';
  game.stats.deaths++;
  game.hud.overlay('小隊全滅', `重來會回到「${ROOMS[game.checkpoint].name}」入口，隊伍血量全滿。`);
  document.querySelector('#overlay [data-cmd="room"]').textContent = '從本房重來';
};

function begin() {
  if (game.phase !== 'intro' || gate.blocked) return;
  document.getElementById('intro').hidden = true;
  game.phase = 'start';
}

hud.onCommand = (cmd) => {
  if (cmd === 'begin') { begin(); return; }
  if (cmd === 'close') { game.helpOpen = hud.toggleHelp(false); return; }
  game.helpOpen = hud.toggleHelp(false);
  resetTo(cmd === 'start' ? 0 : game.checkpoint);
};

function flow() {
  const h = game.party.active, inp = game.input;
  if (game.phase === 'intro') { if (inp.consume('interact', 1) || inp.consume('attack', 1)) begin(); return; }
  if (inp.consume('help', 1)) game.helpOpen = hud.toggleHelp();
  if ((game.phase === 'dead' || game.phase === 'done') && inp.consume('restart', 1)) { resetTo(game.checkpoint); return; }
  if (game.helpOpen) return;
  const x = h.pos.x;
  if ((game.phase === 'start' || game.phase === 'toCombat') && x > 15) startCombat();
  else if (game.phase === 'clear' && game.enemies.mobileCount() === 0) roomCleared();
  else if (game.phase === 'toBoss' && x > 47.5) startBoss();
  else if (game.phase === 'ambush' && game.flags.ambushSpawned && game.enemies.mobileCount() === 0 && !(game.summon && !game.summon.done)) finish();
  if (game.phase === 'awaken' && inp.consume('interact', 0.3)) tryAwaken();
  if (inp.consume('summon', 0.3)) useSummon();
  if (game.phase === 'combat') game.hud.objective(`摧毀異化核心 ${game.flags.cores}/2`);
  if (game.phase === 'clear') game.hud.objective(`清除殘敵 ${game.enemies.mobileCount()}`);
}

// ---------- 遮擋：高柱擋住角色時變半透明 ----------
const ray = new THREE.Raycaster();
const _chest = new THREE.Vector3();
function updateOccluders() {
  const h = game.party.active;
  const hit = new Set();
  // 腳邊與頭頂各打一條射線：任何一條被高柱擋住就淡出
  for (const y of [0.25, 1.4]) {
    _chest.set(h.pos.x, y, h.pos.z);
    const dir = _chest.clone().sub(camera.position);
    const dist = dir.length();
    ray.set(camera.position, dir.normalize());
    ray.far = dist;
    for (const i of ray.intersectObjects(game.world.occluders, false)) hit.add(i.object);
  }
  for (const m of game.world.occluders) {
    const target = hit.has(m) ? 0.28 : 1;
    m.material.opacity += (target - m.material.opacity) * 0.25;
    m.material.depthWrite = m.material.opacity > 0.95;
  }
}

// ---------- 主迴圈 ----------
// 旋轉時只重算鏡頭與陰影範圍，遊戲狀態不動（不重載、不丟進度）
function resize() {
  const w = window.innerWidth, h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h, false);
  const wasPortrait = rig.portrait;
  if (rig.configure(w / h) && wasPortrait !== undefined && game.frames > 0) game.rotations++;
  const s = rig.p.shadow;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
  sun.shadow.camera.updateProjectionMatrix();
  document.body.classList.toggle('portrait', rig.portrait);
  gate.sync();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 60));

const _camTarget = new THREE.Vector3();
let last = performance.now();
let frames = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames++;
  game.frames = frames;
  gate.sync();
  game.input.tick(now / 1000);
  game.hitstop = Math.max(0, game.hitstop - real);
  const dt = game.frozen && game.phase !== 'awakening' ? 0 : (game.hitstop > 0 ? real * 0.06 : real);
  game.time += dt;

  flow();
  game.party.update(dt);
  game.enemies.update(dt);
  game.boss.update(dt);
  if (game.summon) { game.summon.update(dt); if (game.summon.done) game.summon = null; }
  game.world.update(real);
  game.fx.update(real, window.innerWidth, window.innerHeight);

  const h = game.party.active;
  // 首領戰時鏡頭往首領偏移（橫式 30%、最多 4 公尺；直式左右較窄，橫向偏 40%、最多 5 公尺），讓預警、角色與首領同時入鏡
  // focusZ：直式把角色放在畫面中上方，避開下方拇指區
  _camTarget.set(h.pos.x, 0, h.pos.z + rig.focusZ);
  if (game.phase === 'boss' && game.boss.state === 'intro') {
    // 首領登場：鏡頭先帶到巨獸身上
    _camTarget.set(game.boss.pos.x - 2, 0, game.boss.pos.z + rig.focusZ - 2.5);
  } else if (game.phase === 'boss' && game.boss.alive) {
    const bias = rig.p.bossBias;
    let ox = (game.boss.pos.x - h.pos.x) * bias.x, oz = (game.boss.pos.z - h.pos.z) * bias.z;
    const ol = Math.hypot(ox, oz);
    if (ol > bias.max) { ox *= bias.max / ol; oz *= bias.max / ol; }
    _camTarget.x += ox; _camTarget.z += oz;
  }
  rig.update(real, _camTarget, game.moveVector(), game.fx.trauma, now / 1000);
  scene.fog.near = rig.dist + 17; scene.fog.far = rig.dist + 47;
  sun.position.set(h.pos.x + 8, 22, h.pos.z + 10);
  sun.target.position.set(h.pos.x, 0, h.pos.z);
  updateOccluders();
  hud.update(game, real);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------- 測試入口（只給自動 QA 讀狀態；?dev=all 才有作弊功能） ----------
window.__proto = {
  version: '0.1',
  state() {
    const p = game.party, b = game.boss;
    return {
      phase: game.phase, checkpoint: game.checkpoint, portrait: rig.portrait, gate: gate.blocked, rotations: game.rotations, handheld: game.handheld, time: +game.time.toFixed(2), frames, meter: Math.floor(game.meter),
      active: p.active.def.id, activeIndex: p.index,
      party: p.members.map((m) => ({ id: m.def.id, hp: Math.round(m.hp), max: m.max, alive: m.alive, skillCd: +m.skillCd.toFixed(2) })),
      player: { x: +h0().pos.x.toFixed(2), z: +h0().pos.z.toFixed(2), state: h0().state, iframe: h0().iframe > 0, inside: game.world.walkable(h0().pos.x, h0().pos.z) },
      enemies: game.enemies.list.filter((e) => e.alive).map((e) => ({ type: e.type, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), hp: Math.round(e.hp), state: e.state })),
      boss: { state: b.state, attack: b.attack ? b.attack.kind : null, hp: Math.round(b.hp), max: b.max, x: +b.pos.x.toFixed(2), z: +b.pos.z.toFixed(2), telegraphs: b.tele.length },
      doors: Object.fromEntries(Object.entries(game.world.doors).map(([k, d]) => [k, d.open])),
      flags: { ...game.flags }, stats: { ...game.stats }, objective: hud.cache.obj,
      summonActive: !!game.summon, telegraphs: game.fx.telegraphs.size, canAwaken: game.canAwaken(),
    };
  },
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  },
};
function h0() { return game.party.active; }
if (DEV) {
  Object.assign(window.__proto, {
    goto: (room) => resetTo(room),
    fill: () => { game.meter = 100; },
    god: (on = true) => { game.god = on; },
  });
}

const startRoom = DEV ? Math.max(0, Math.min(2, Number(params.get('room') || 0))) : 0;
resetTo(startRoom);
// 開場說明：代表「戰鬥以外的畫面」，只能直式看；?dev=all 直接進戰鬥
if (!DEV || params.get('intro') === '1') { game.phase = 'intro'; document.getElementById('intro').hidden = false; }
resize();
requestAnimationFrame(frame);
