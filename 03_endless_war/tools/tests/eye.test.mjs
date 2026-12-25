import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const { Stage } = await import('../../js/combat/stage.js');
const { Foe, resolveDef } = await import('../../js/combat/foes.js');
const { Save } = await import('../../js/core/save.js');
const { STAGES } = await import('../../js/core/data.js');
const { setDict } = await import('../../js/core/i18n.js');
const { buildMap, reachability } = await import('../../js/world/dungeon.js');
const { defaultTeam } = await import('../../js/core/team.js');
const { OPENING_SCENES, EYE_BEATS } = await import('../../js/ui/story.js');
setDict(readJson('i18n/zh-Hant.json'));
const level = () => readJson('levels/5-1.dungeon.json');

function fixture() {
  const noop = () => {};
  const heroes = ['weiyan', 'baizhi', 'yueli'].map(id => ({ id, x: 0, z: 0, radius: .4, alive: true, hp: 100, maxHp: 100, face: { x: 0, z: 1 } }));
  const g = { levels: { '5-1': level() }, flags: {}, data: { encounters: readJson('data/combat/encounters.json'), heroes: readJson('data/combat/heroes.json'), progression: readJson('data/combat/progression.json'), bosses: readJson('data/combat/bosses.json') },
    scene: new THREE.Scene(), foes: [], diff: {}, hits: [], toasts: [], beats: [], radiation: 0,
    party: { idx: 0, get active() { return heroes[this.idx]; }, heroes, iframe: 0, bf: { roomClear: noop, roomEnter: noop }, place(x, z) { for (const h of heroes) Object.assign(h, { x, z }); },
      move(h, dx, dz) { if (g.stage.canWalk(h.x + dx, h.z, .32, h)) h.x += dx; if (g.stage.canWalk(h.x, h.z + dz, .32, h)) h.z += dz; },
      hurt(dmg, o) { g.hits.push(o.name); return true; }, applyHurt(d) { g.radiation += d; } },
    hud: { holdPrompt: noop, banner: noop, toast(m) { g.toasts.push(m); }, bossBar: noop, showEnd: noop, setRoom: noop },
    input: { held: k => k === 'interact' && g.press }, fx: { ring: noop, disc: noop, clear: noop, telegraph: () => ({ remove: noop }) },
    camRig: { snap: noop, setBoss: noop }, projectiles: { clear: noop },
    save: { markClear(id) { g.saved = id; }, addShard(id) { g.shard = id; }, shardProgress: () => ({ have: 1, total: 10, ids: [] }) } };
  const s = g.stage = new Stage(g, '5-1');
  s.beat = (key, after) => { g.beats.push(key); after?.(); };
  s.offerBlessing = () => {};
  s.spawnNow = (id, x, z) => { const f = { x, z, id, radius: .5, hp: 1000, maxHp: 1000, kv: { x: 0, z: 0 }, face: { x: 0, z: 1 }, state: 'chase', gap: 0, stun: 0, cds: {}, def: { isProp: id.startsWith('prop_'), speed: 3, attacks: [{ id: 'elite05_spikes' }, { id: 'x' }] }, mesh: new THREE.Group(), tels: [],
    moveBy(dx, dz) { if (s.canWalk(f.x + dx, f.z, f.radius, f)) f.x += dx; if (s.canWalk(f.x, f.z + dz, f.radius, f)) f.z += dz; }, cancel() { f.state = 'chase'; }, hurt(d) { f.hp -= d; if (f.hp <= 0) f.dead = true; }, die() { f.dead = true; } };
    s.tides.arrive(f); g.foes.push(f); return f; };
  const T = s.tides;
  const enter = (id, x, z) => { const r = s.map.byId[id]; g.party.place(x ?? r.cx, z ?? r.cz); s.current = r; s.enterRoom(r); return r; };
  const tick = (sec, press = false) => { g.press = press; for (let i = 0; i < Math.round(sec * 20) && !s.done; i++) s.update(.05); g.press = false; };
  const clear = () => { for (let i = 0; i < 90 && s.sealed; i++) { for (const f of g.foes) f.dead = true; tick(1); } };
  const sky = day => { if (T.day !== day) T.turn(); T.left = 30; };
  const office = () => { enter('office', 61, 91); tick(1); for (const k of T.data.office.terminals) { g.party.place(...k); tick(T.data.office.sec + .2); } clear(); };
  const altar = () => { enter('eyealtar', 61, 70); tick(1); clear(); };
  return { g, s, T, enter, tick, clear, sky, office, altar, get h() { return g.party.active; } };
}
const walk = (f, from, to) => { f.g.party.place(...from); f.s.current = null; const h = f.h; for (let i = 0; i < 200; i++) { const dx = to[0] - h.x, dz = to[1] - h.z, d = Math.hypot(dx, dz); if (d < .2) return true; f.g.party.move(h, dx / d * .1, dz / d * .1); } return false; };

test('5-1 接在 4-2 之後：隊伍、開場與每段劇情都存在，孟槐前後兩段合起來是整場', () => {
  assert.equal(STAGES[STAGES.indexOf('4-2') + 1], '5-1');
  assert.deepEqual(defaultTeam({ '5-1': level() }, '5-1'), ['weiyan', 'baizhi', 'yueli']);
  const script = readJson('data/story/city-review.zh-Hant.json');
  for (const e of [...OPENING_SCENES['5-1'], ...Object.values(EYE_BEATS).flat()]) { const id = e.split(':')[0]; if (!/^cg\d/.test(id)) assert.ok(script[id], id); }
  assert.equal(EYE_BEATS.spikes[0].split(':')[2], EYE_BEATS.truce[0].split(':')[1]);
  assert.equal(script.porcupine[1].length, +EYE_BEATS.truce[0].split(':')[2]);
  assert.ok(reachability(buildMap(level())).all);
  const scale = readJson('data/combat/encounters.json').roomScale;
  for (const k of ['hp', 'dmg']) assert.ok(scale['5-1'][k] >= scale['4-2'][k] && scale['5-1'][k] <= scale['6-1'][k]);
});
test('舊存檔打過 4-2 就能進 5-1', () => {
  const data = new Map(), store = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }, old = new Save(false, store);
  for (const id of STAGES.slice(0, STAGES.indexOf('5-1'))) old.markClear(id);
  assert.ok(new Save(false, store).isUnlocked('5-1', STAGES));
});

test('會消失的地面不壓到門、掩體與固定座標；晝夜都走得到每一扇門', () => {
  const f = fixture(), { s, T } = f, d = T.data;
  for (const day of [true, false]) {
    f.sky(day);
    for (const id of ['observatory', 'lightbridge', 'eyealtar', 'core', 'crystal', 'shadowpath', 'office', 'elite']) {
      const r = s.map.byId[id], doors = s.map.doors.filter(k => k.room === id), seen = new Set(), probe = { id: 'probe' };
      const ok = (x, z) => x > r.x0 + .3 && x < r.x1 - .3 && z > r.z0 + .3 && z < r.z1 - .3 && !T.solid(x, z, .7, probe);
      const start = [Math.round(doors[0].x * 2), Math.round(doors[0].z * 2)], inside = (i, j) => ok(i / 2, j / 2);
      const queue = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (inside(start[0] + a, start[1] + b)) { queue.push([start[0] + a, start[1] + b]); seen.add(start[0] + a + ',' + (start[1] + b)); }
      while (queue.length) { const [i, j] = queue.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (!seen.has(k) && inside(i + a, j + b)) { seen.add(k); queue.push([i + a, j + b]); } } }
      for (const p of doors) assert.ok([...seen].some(k => { const [i, j] = k.split(',').map(Number); return Math.hypot(i / 2 - p.x, j / 2 - p.z) < 1.6; }), `${id} ${day ? '晝' : '夜'} 到不了 ${p.side}`);
    }
  }
  for (const [x, z] of [...d.office.terminals, d.altar.at, ...d.floats, d.shardAt, ...d.reactor.guards, d.fall.back.lightbridge]) assert.ok(Weatherless(T, x, z), `${x},${z}`);
});
const Weatherless = (T, x, z) => !T.inShift(x, z) && !T.solids.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] + .3);

test('入口看天色：白晝進光橋、黑夜進影廊，出來永遠放行', () => {
  const f = fixture(), { T, s } = f;
  const bridge = [[70.5, 140], [77, 140]], shadow = [[35.3, 121], [35.3, 113]];
  f.sky(true); assert.ok(walk(f, ...bridge)); T.lastRoom = 'observatory'; assert.ok(!walk(f, [59, 129.5], [59, 121.5]), '白晝影廊入口封住');
  f.sky(false); assert.ok(!walk(f, ...bridge), '黑夜光橋入口斷開'); assert.ok(walk(f, [59, 129.5], [59, 121.5])); assert.ok(walk(f, ...shadow));
  f.sky(true); assert.ok(walk(f, [59, 121.5], [59, 129.5]), '白晝從影廊那側仍能出來');
  assert.ok(T.waypoint('observatory', 'office').x > 70, '白晝指向東側光橋');
  f.sky(false); assert.ok(T.waypoint('observatory', 'office').x < 70, '黑夜指向北側影廊');
});

test('晝夜 40 秒一換、前 5 秒預警；祭壇 8 秒、中樞 10 秒', () => {
  const f = fixture(), { T } = f; f.enter('start');
  const flips = []; let was = T.day, warned = 0;
  for (let i = 0; i < 20 * 100; i++) { f.tick(.05); if (T.soon) warned += .05; if (T.day !== was) { flips.push([i * .05, warned]); warned = 0; was = T.day; } }
  assert.ok(Math.abs(flips[1][0] - flips[0][0] - 40) < .2); assert.ok(Math.abs(flips[1][1] - 5) < .3, String(flips[1][1]));
  f.s.sealed = 'eyealtar'; assert.equal(T.period(), 8); f.s.sealed = 'core'; assert.equal(T.period(), 10); f.s.sealed = null;
});

test('踩在光橋上入夜：受傷回南端；站在旁邊只被推開；敵人也會掉', () => {
  const f = fixture(), { g, T, s } = f; f.sky(true);
  f.enter('lightbridge', 90, 102); const foe = s.spawnNow('enemy07', 90, 114); foe.room = 'lightbridge';
  T.turn();
  assert.deepEqual([f.h.x, f.h.z], T.data.fall.back.lightbridge); assert.equal(g.hits.length, 1);
  assert.ok(foe.hp < 1000 && !T.inShift(foe.x, foe.z));
  f.sky(true); g.hits.length = 0; g.party.place(85.95, 102); T.turn();
  assert.equal(g.hits.length, 0); assert.ok(!T.solid(f.h.x, f.h.z, .4, f.h));
  for (const a of [0, .5, 1, 2, 4]) { f.sky(true); g.party.place(28 + Math.cos(a) * 8.3, 12 + Math.sin(a) * 8.3); s.current = s.map.byId.core; T.turn(); assert.ok(!T.solid(f.h.x, f.h.z, .4, f.h), 'core ' + a); }
});

test('玻璃隔牆只在白晝擋人擋子彈，黑夜的影溝只擋人', () => {
  const { T, sky } = fixture(), who = { id: 'enemy07' };
  sky(true); assert.ok(T.solid(54, 134.7, .05)); assert.ok(!T.solid(54, 133.6, .05)); assert.ok(!T.solid(54, 136, .5, who));
  sky(false); assert.ok(!T.solid(54, 134.7, .05)); assert.ok(T.solid(54, 136, .5, who)); assert.ok(!T.solid(54, 136, .5, { id: 'enemy05' }));
});

test('核心守衛：正面擋下，側背、揮盾後、暈眩與大招有效；轉身有速度上限', () => {
  const f = fixture(), guard = f.s.spawnNow('enemy10', 60, 60);
  guard.face = { x: 0, z: 1 };
  assert.ok(guard.parry({ dir: { x: 0, z: -1 } })); assert.ok(!guard.parry({ dir: { x: 0, z: 1 } })); assert.ok(!guard.parry({ dir: { x: 1, z: 0 } }));
  assert.ok(!guard.parry({ dir: { x: 0, z: -1 }, ult: true })); assert.ok(!guard.parry({}));
  guard.state = 'recover'; assert.ok(!guard.parry({ dir: { x: 0, z: -1 } })); guard.state = 'chase'; guard.stun = 1; assert.ok(!guard.parry({ dir: { x: 0, z: -1 } }));
  const turn = Foe.prototype.toward.call({ face: { x: 0, z: 1 }, turnRate: guard.turnRate }, { x: 0, z: -1 }, .1);
  assert.ok(Math.abs(Math.acos(turn.z) - guard.turnRate * .1) < 1e-6);
  const to = { x: 0, z: -1 }; assert.equal(Foe.prototype.toward.call({ face: { x: 0, z: 1 } }, to, .1), to, '其他敵人照舊');
  let hurt = 0; const body = { hp: 100, vuln: { t: 0 }, def: { takenMul: 1, height: 2 }, parry: () => true, g: { fx: { number: () => hurt++ } }, z: 0, x: 0 };
  Foe.prototype.hurt.call(body, 50, {}); assert.equal(body.hp, 100); assert.equal(hurt, 1);
});

test('研究室：三台終端各站滿 4 秒才算，敵人清光也不放行；讀到一半離開會保留', () => {
  const f = fixture(), { s, g, T } = f; f.enter('office', 61, 91); f.tick(1);
  assert.deepEqual(g.beats, ['shadowway']);
  const [a] = T.data.office.terminals; g.party.place(...a); f.tick(2); g.party.place(61, 91); f.tick(1); assert.ok(T.terminals[0].p > 1.9 && !T.terminals[0].read);
  for (let i = 0; i < 40; i++) { for (const x of g.foes) x.dead = true; f.tick(1); } assert.equal(s.sealed, 'office');
  for (const k of T.data.office.terminals) { g.party.place(...k); f.tick(4.2); } f.clear();
  assert.ok(s.keys.has('trace')); assert.ok(g.beats.includes('archive')); assert.equal(T.goalRoom(), 'eyealtar');
});

test('瞳鏡：過關後自動鎖白晝，祭壇按住切換；白晝開天梯與密庫，黑夜開舊反應爐', () => {
  const f = fixture(), { s, g, T } = f; f.office(); f.altar();
  assert.ok(s.keys.has('mirror')); assert.equal(T.locked, 'day'); f.tick(90); assert.ok(T.day, '鎖住就不再變');
  const shut = (a, b) => T.shut(T.gates.find(k => k.from === a && k.to === b));
  assert.ok(!shut('eyealtar', 'elite') && !shut('crystal', 'vault') && shut('eyealtar', 'secret'));
  s.current = s.map.byId.eyealtar; g.party.place(...T.data.altar.at); f.tick(T.data.altar.hold + .1, true);
  assert.equal(T.locked, 'night'); f.tick(.2); assert.ok(!T.day); assert.ok(shut('eyealtar', 'elite') && !shut('eyealtar', 'secret'));
  assert.match(T.objective(), /祭壇/);
});

test('舊反應爐持續扣血，拿到碎片就停', () => {
  const f = fixture(), { s, g, T } = f; f.enter('secret', 82, 62); f.tick(3.1);
  assert.equal(g.radiation, 3 * T.data.reactor.dmg); assert.equal(g.foes.filter(x => x.id === 'enemy10').length, 2);
  s.pickups.find(p => p.kind === 'shard').got = true; const was = g.radiation; f.tick(3); assert.equal(g.radiation, was);
});

test('孟槐：刺標最多三枚，靠近才豎起，踩中變慢並引他回頭；倒下後全部消失', () => {
  const f = fixture(), { s, g, T } = f; f.office(); f.altar(); f.enter('elite', 30, 68); f.tick(1.2);
  const boss = g.foes.find(x => !x.dead && x.id === 'elite05'); assert.ok(boss); assert.ok(!boss.def.attacks.some(a => a.id === 'elite05_spikes'));
  g.party.place(38, 68); boss.x = 30; boss.z = 60; T.spikes.length = 0;
  let most = 0; for (let i = 0; i < 12; i++) { boss.x = 27 + i % 5; f.tick(1); most = Math.max(most, T.spikes.length); } assert.ok(most > 0 && most <= 3, String(most));
  const k = T.spikes[0]; g.hits.length = 0; g.party.place(k.x, k.z); boss.gap = 5; f.tick(.7); assert.ok(g.hits.length >= 1); assert.ok(T.speed() < 1); assert.ok(boss.gap <= 0);
  boss.dead = true; f.tick(.1); assert.equal(T.spikes.length, 0);
});

test('中樞清場直接接父女過場並過關；全滅重來保留鑰匙、讀過的紀錄與鎖定', () => {
  const f = fixture(), { s, g, T } = f; f.office(); f.altar();
  s.respawnAt('start'); assert.ok(s.keys.has('mirror')); assert.equal(T.locked, 'day'); assert.ok(T.terminals.every(k => k.read));
  f.enter('elite', 30, 68); f.tick(1); f.clear(); assert.ok(g.beats.includes('truce')); f.enter('rest'); assert.equal(T.goalRoom(), 'core');
  f.enter('core', 28, 21); f.tick(12); assert.ok(T.turns > 0, '中樞不受瞳鏡鎖定'); f.clear();
  assert.ok(g.beats.includes('father')); assert.equal(g.saved, '5-1');
});

test('三語文字齊全，沒有缺字或漏翻的參數', () => {
  const code = ['js/world/eye.js', 'js/ui/storm-gauge.js'].map(p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8')).join('');
  const zh = readJson('i18n/zh-Hant.json'), used = [...code.matchAll(/'(eye\.[\w.]+[\w])'/g)].map(m => m[1]);
  for (const k of [...used, ...['office', 'eyealtar', 'elite', 'rest', 'core'].map(x => 'eye.obj.' + x), 'eye.log.1', 'eye.log.2', 'eye.log.3', 'grant.trace', 'grant.mirror']) assert.ok(zh[k], k);
  for (const l of ['en', 'ja']) { const d = readJson(`i18n/${l}.json`); for (const k of Object.keys(zh).filter(k => k.startsWith('eye.'))) { assert.ok(d[k], l + k); assert.deepEqual(d[k].match(/\{\w+\}/g), zh[k].match(/\{\w+\}/g), k); } }
  assert.ok(resolveDef({ enemies: readJson('data/combat/enemies.json'), bosses: readJson('data/combat/bosses.json') }, 'prop_spike').isProp);
});
