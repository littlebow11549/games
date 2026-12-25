import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const { Stage } = await import('../../js/combat/stage.js');
const { Save } = await import('../../js/core/save.js');
const { STAGES } = await import('../../js/core/data.js');
const { setDict } = await import('../../js/core/i18n.js');
const { buildMap, reachability } = await import('../../js/world/dungeon.js');
const { defaultTeam } = await import('../../js/core/team.js');
const { OPENING_SCENES, FORGE_BEATS } = await import('../../js/ui/story.js');
setDict(readJson('i18n/zh-Hant.json'));
const level = () => readJson('levels/4-2.dungeon.json');

function fixture() {
  const noop = () => {};
  const heroes = ['weiyan', 'baizhi', 'yueli'].map(id => ({ id, x: 0, z: 0, radius: .4, alive: true, hp: 100, maxHp: 100, face: { x: 0, z: 1 } }));
  const g = { levels: { '4-2': level() }, flags: {}, data: { encounters: readJson('data/combat/encounters.json'), heroes: readJson('data/combat/heroes.json'), progression: readJson('data/combat/progression.json'), bosses: readJson('data/combat/bosses.json') },
    scene: new THREE.Scene(), foes: [], diff: {}, hits: [], toasts: [], beats: [], banners: [], prompt: false,
    party: { idx: 0, get active() { return heroes[this.idx]; }, heroes, iframe: 0, bf: { roomClear: noop, roomEnter: noop }, place(x, z) { for (const h of heroes) Object.assign(h, { x, z }); },
      move(h, dx, dz) { if (g.stage.canWalk(h.x + dx, h.z, .32, h)) h.x += dx; if (g.stage.canWalk(h.x, h.z + dz, .32, h)) h.z += dz; },
      hurt(dmg, o) { g.hits.push(o.name); return true; } },
    hud: { holdPrompt(on) { g.prompt = on; }, banner(a) { g.banners.push(a); }, toast(m) { g.toasts.push(m); }, bossBar: noop, showEnd: noop, setRoom: noop },
    input: { held: k => k === 'interact' && g.press }, fx: { ring: noop, disc: noop, clear: noop, telegraph: () => ({ remove: noop }) },
    camRig: { snap: noop, setBoss: noop }, projectiles: { clear: noop }, damageHero(d) { g.hits.push(d); },
    save: { markClear(id) { g.saved = id; }, addShard(id) { g.shard = id; }, shardProgress: () => ({ have: 1, total: 10, ids: [] }) } };
  const s = g.stage = new Stage(g, '4-2');
  s.beat = (key, after) => { g.beats.push(key); after?.(); };
  s.offerBlessing = () => {};
  s.spawnNow = (id, x, z) => { const f = { x, z, id, radius: .5, hp: 1000, maxHp: 1000, kv: { x: 0, z: 0 }, state: 'chase', gap: 0, def: { isProp: id.startsWith('prop_'), speed: 3, attacks: [] }, mesh: new THREE.Group(), tels: [],
    get hpFrac() { return this.hp / this.maxHp; }, moveBy(dx, dz) { f.x += dx; f.z += dz; }, cancel() { f.state = 'chase'; }, hurt(d) { f.hp -= d; if (f.hp <= 0) f.dead = true; }, die() { f.dead = true; } }; g.foes.push(f); return f; };
  const T = s.tides;
  const enter = (id, x, z) => { const r = s.map.byId[id]; g.party.place(x ?? r.cx, z ?? r.cz); s.current = r; s.enterRoom(r); return r; };
  const tick = (sec, press = false) => { g.press = press; for (let i = 0; i < Math.round(sec * 20) && !s.done; i++) s.update(.05); g.press = false; };
  const kill = () => { for (const f of g.foes) f.dead = true; };
  const clear = () => { for (let i = 0; i < 90 && s.sealed; i++) { kill(); tick(1); } };
  const hold = ([x, z], sec) => { g.party.place(x, z); tick(sec, true); };
  const west = () => { enter('satW'); tick(1); for (const v of T.data.pump.valves) hold(v, T.data.pump.hold + .1); clear(); };
  const east = () => { enter('satE'); tick(1); for (const v of T.data.cool.valves) hold(v, T.data.cool.hold + .1); clear(); };
  const arena = () => { enter('arena', 50, 109); tick(1); clear(); };
  return { g, s, T, enter, tick, kill, clear, hold, west, east, arena, get h() { return g.party.active; } };
}

test('4-2 接在 4-1 之後：正式關卡、沿用 4-1 隊伍、石破不出擊', () => {
  assert.equal(STAGES[STAGES.indexOf('4-1') + 1], '4-2');
  assert.deepEqual(defaultTeam({ '4-2': level() }, '4-2'), ['weiyan', 'baizhi', 'yueli']);
  assert.deepEqual(OPENING_SCENES['4-2'], ['plan42']);
  const script = readJson('data/story/city-review.zh-Hant.json');
  for (const entry of Object.values(FORGE_BEATS).flat()) { const id = entry.split(':')[0]; if (!/^cg\d/.test(id)) assert.ok(script[id], id); }
  assert.equal(script.ledger[1].length, +FORGE_BEATS.boss_awaken[0].split(':')[2], '回收單前後兩段合起來是整場');
  const scale = readJson('data/combat/encounters.json').roomScale;
  for (const k of ['hp', 'dmg']) assert.ok(scale['4-2'][k] >= scale['4-1'][k] && scale['4-2'][k] <= scale['6-1'][k]);
});

test('舊存檔直接進 4-2，過關紀錄與碎片保留', () => {
  const data = new Map(), store = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
  const old = new Save(false, store);
  for (const id of STAGES.slice(0, STAGES.indexOf('4-2'))) old.markClear(id);
  old.addShard('shard01');
  const save = new Save(false, store);
  assert.ok(save.isUnlocked('4-2', STAGES));
  assert.equal(save.data.cleared.length, 7); assert.deepEqual(save.data.shards, ['shard01']);
  assert.ok(reachability(buildMap(level())).all);
});

for (const order of [['west', 'east'], ['east', 'west']]) {
  test(`切管順序 ${order.join(' → ')}：每切一條競技場換一次場，兩條都切才開北閘`, () => {
    const f = fixture(), { g, s, T, tick, arena } = f, gate = s.activeLocks.find(l => l.needs?.length === 2);
    arena(); assert.ok(s.rooms.arena.cleared);
    const pool = { west: [44.5, 98], east: [55.5, 98] }, hero = g.party.active;
    for (const side of order) assert.ok(!s.canWalk(...pool[side], .4, hero), side + ' 尚未退去');
    const [a, b] = order, key = { west: 'pipeA', east: 'pipeB' };
    f[a]();
    assert.ok(s.keys.has(key[a])); assert.ok(!s.openLocks.has(gate.i), '只切一條不開北閘');
    f.enter('arena', 50, 109); assert.equal(s.sealed, 'arena');
    tick(T.data.arena.drain + .5);
    assert.ok(s.canWalk(...pool[a], .4, hero), '退去的一側可以走');
    assert.ok(!s.canWalk(...pool[b], .4, hero), '另一側仍是熔岩');
    const first = T.data.arena.waves[key[a]].flat().map(e => e.id);
    assert.ok(g.foes.filter(x => !x.dead).every(x => first.includes(x.id)), '換成這一側的敵人');
    f.clear();
    f[b]();
    assert.ok(s.openLocks.has(gate.i), '兩條都切了開北閘');
    arena(); tick(1);
    assert.ok(s.canWalk(...pool[b], .4, hero)); assert.ok(T.fought.has('pipeA') && T.fought.has('pipeB'));
    assert.ok(g.beats.includes('pumps'));
    assert.equal(T.goalRoom(hero), 'courier');
  });
}

test('熔岩不困人：池子是牆不是傷害，漲起來的地面走得出去且踏板相連', () => {
  const f = fixture(), { g, s, T, enter, tick, hold } = f;
  // 競技場未切管時，走道仍能從南門走到北門與左右四個門。
  const r = s.map.byId.arena, step = .5, seen = new Set(), queue = [[50, 110]];
  while (queue.length) { const [x, z] = queue.pop(), k = x + ',' + z; if (seen.has(k) || x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1 || !s.canWalk(x, z, .32, g.party.active)) continue; seen.add(k); queue.push([x + step, z], [x - step, z], [x, z + step], [x, z - step]); }
  for (const d of s.map.doors.filter(d => d.room === 'arena')) assert.ok([...seen].some(k => { const [x, z] = k.split(',').map(Number); return Math.hypot(x - d.x, z - d.z) < 1.5; }), d.side + ' 門可達');
  // 泵站漲滿後：閥、門口、平台都在安全面上；踩進熔岩會痛但走得出來。
  enter('satW'); tick(1);
  for (const v of T.data.pump.valves) hold(v, T.data.pump.hold + .1);
  tick(T.data.pump.warn * 3 + .5);
  assert.equal(T.pump.level, 3);
  for (const [x, z] of [...T.data.pump.valves, [10, 95], [19.4, 95], [10, 103.4]]) assert.equal(T.lava(x, z), 0, `${x},${z}`);
  assert.equal(T.lava(2, 96), 0 + 1);
  g.hits.length = 0; g.party.place(1.5, 95); f.kill(); tick(1.2);
  assert.ok(g.hits.length >= 1); assert.ok(s.canWalk(2.5, 95, .32, g.party.active), '熔岩不是牆');
  // 裂隙：每 5 秒漲一格，踏點從門口連到碎片。
  f.clear(); enter('secret', 105, 72);
  assert.equal(g.foes.filter(x => !x.dead && x.id === 'enemy05').length, 3);
  tick(T.data.climb.every * T.data.climb.levels + 1);
  assert.equal(T.climb.level, T.data.climb.levels);
  const [sx, sz] = T.data.shardAt;
  for (let x = 104.3; x < sx; x += .25) assert.ok(T.data.climb.safe.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z0 <= 71.5 && z1 >= 70.5 || (x >= x0 && x <= x1 && x > 109 && z0 <= sz && z1 >= sz)), 'x=' + x);
  assert.equal(T.lava(sx, sz), 0); assert.equal(T.lava(105, 72), 0); assert.equal(T.lava(106, 75), 1);
});

test('噴口先冒煙才傷人，預警結束前不會打到', () => {
  const { g, T, enter, tick } = fixture();
  const v = T.vents.find(x => x.room === 'start');
  enter('start', 50, (v.z0 + v.z1) / 2);
  tick(v.warn - .1);
  assert.equal(v.state, 'smoke'); assert.equal(g.hits.length, 0);
  tick(.3);
  assert.equal(v.state, 'jet'); assert.equal(g.hits.length, 1);
  tick(1); assert.equal(g.hits.length, 1, '一次噴發只算一下');
});

function chaseFixture() {
  const f = fixture(); f.s.keys.add('pipeA'); f.s.keys.add('pipeB'); f.T.fought.add('pipeA'); f.T.fought.add('pipeB');
  f.enter('courier', 50, 67); f.tick(1);
  f.snake = f.g.foes.find(x => x.id === 'elite07');
  for (const x of f.g.foes) if (x !== f.snake) x.dead = true;
  return f;
}

test('追擊：兩圈沒打倒不判失敗，巴蛇再繞一次，代價是首領變硬', () => {
  const f = chaseFixture(), { g, s, T, tick, snake } = f;
  const at = () => [snake.x, snake.z], before = at(); tick(2);
  assert.ok(Math.hypot(at()[0] - before[0], at()[1] - before[1]) > 2, '沿軌道移動');
  const c = T.data.chase; assert.ok(Math.abs(((snake.x - c.center[0]) / c.rx) ** 2 + ((snake.z - c.center[1]) / c.rz) ** 2 - 1) < .01);
  g.party.place(50, 60); tick(50);
  assert.equal(T.deliveries, 1); assert.equal(s.done, false); assert.equal(s.sealed, 'courier');
  assert.ok(T.chase.lap < c.laps, '重新起算');
  tick(200); assert.equal(T.deliveries, c.maxDeliveries, '代價有上限');
  snake.hp = snake.maxHp * .2; tick(.2);
  assert.ok(s.pickups.filter(p => p.kind === 'supply').length >= 1, '受傷吐核');
  for (let i = 0; i < 6; i++) { f.kill(); tick(1); }
  assert.ok(s.rooms.courier.cleared); assert.ok(g.beats.includes('courier'));
});

test('礦車推上軌道撞巴蛇，之後礦車會回來', () => {
  const f = chaseFixture(), { T, tick, hold, snake } = f, cart = T.data.chase.carts[0];
  hold(cart.at, T.data.chase.hold + .1);
  assert.equal(T.chase.carts[0].state, 'set');
  T.chase.angle = Math.PI - .2; const hp = snake.hp;
  tick(1);
  assert.ok(snake.hp < hp); assert.ok(snake.stun > 0);
  tick(T.data.chase.back + 1);
  assert.equal(T.chase.carts[0].state, 'ready');
});

test('存點重試：觀測室重來，管線與北閘保留；未清的房間閥門、熔岩重置', () => {
  const f = fixture(), { g, s, T, enter, tick, hold, west, arena } = f;
  arena(); west(); arena();
  enter('satE'); tick(1); hold(T.data.cool.valves[0], T.data.cool.hold + .1);
  s.respawnAt('satE');
  assert.deepEqual(T.cool.open, [false, false]); assert.ok(T.pump.closed.every(Boolean), '清過的泵站不重置');
  assert.ok(s.keys.has('pipeA')); assert.equal(s.rooms.satE.cleared, false);
  enter('satE'); assert.equal(s.sealed, 'satE'); f.kill(); s.respawnAt('arena');
  f.east(); arena(); enter('rest'); assert.equal(s.checkpoint, 'rest'); assert.ok(g.beats.includes('order'));
  enter('boss', 50, 25); tick(1); s.respawnAt(s.checkpoint);
  assert.equal(s.sealed, null); assert.equal(s.boss, null); assert.equal(T.morphed, false); assert.equal(T.cores.length, 0);
  assert.ok(s.openLocks.has(s.activeLocks.find(l => l.needs?.length === 2).i));
});

test('泵站重試：全滅後熔岩退回、閥要重關', () => {
  const { s, T, enter, tick, hold } = fixture();
  enter('satW'); tick(1); hold(T.data.pump.valves[0], T.data.pump.hold + .1); tick(T.data.pump.warn + .2);
  assert.equal(T.pump.level, 1);
  s.respawnAt('satW');
  assert.equal(T.pump.level, 0); assert.deepEqual(T.pump.closed, [false, false, false]);
});

test('首領：吞食往嘴裡拉、背上三核打碎露出人性、召來自爆獸', () => {
  const f = fixture(), { g, s, T, enter, tick, h } = f;
  enter('boss', 50, 25);
  const b = s.boss;
  Object.assign(b, { id: 'beast04', radius: 1.9, phase: 0, face: { x: 0, z: 1 }, def: { ...b.def, isBoss: true, speed: 0, awaken: readJson('data/combat/bosses.json').bosses.find(x => x.id === 'beast04').awaken, attacks: structuredClone(readJson('data/combat/bosses.json').bosses.find(x => x.id === 'beast04').moves) } });
  s.sealed = 'boss'; s.rooms.boss.active = true;
  tick(T.data.boss.morph + .2); assert.equal(T.morph, null);
  const devour = b.def.attacks.find(a => a.id === 'paoxiao_devour');
  Object.assign(b, { atk: devour, state: 'windup' }); g.party.place(b.x, b.z + 9);
  const far = g.party.active.z - b.z; tick(1);
  assert.ok(g.party.active.z - b.z < far - .8, '被吸向中心');
  g.party.place(b.x, b.z + 15); b.state = 'recover'; b.openAfter = devour.opening; tick(.1);
  assert.equal(b.openAfter, devour.opening, '什麼都沒吞到就噎住');
  b.state = 'chase'; b.hp = b.maxHp * .6; b.phase = 1; tick(.2);
  assert.equal(g.foes.filter(x => !x.dead && x.id === 'enemy04').length, 3);
  assert.equal(T.cores.length, 3);
  for (const c of T.cores) c.dead = true; tick(.1);
  assert.equal(b.vuln.mul, 2);
});

test('撞不到的東西：熔岩只擋身體，不擋子彈', () => {
  const { s } = fixture();
  assert.ok(s.canWalk(44.5, 98, .05), '投射物越過熔岩池');
});

test('4-2 文字三語齊備', () => {
  const zh = readJson('i18n/zh-Hant.json'), keys = Object.keys(zh).filter(k => /^(forge\.|grant\.pipe|story\.beast04|combat\.obj\.prop_beastcore)/.test(k));
  assert.ok(keys.length > 45);
  for (const lang of ['en', 'ja']) { const d = readJson(`i18n/${lang}.json`); for (const k of keys) { assert.ok(d[k], lang + ' ' + k); if (lang === 'en') assert.doesNotMatch(d[k], /[\u3400-\u9fff]/); } }
  for (const lang of ['en', 'ja']) { const d = readJson(`i18n/fields.${lang}.json`); for (const r of level().rooms) assert.ok(d[r.name], lang + ' ' + r.name); }
  // 程式用到的鍵都查得到。
  const used = new Set();
  for (const file of ['js/world/forge.js', 'js/ui/storm-gauge.js']) for (const [, k] of readFileSync(new URL('../../' + file, import.meta.url), 'utf8').matchAll(/['"](forge\.[a-zA-Z.]+)['"]/g)) used.add(k);
  for (const k of used) assert.ok(zh[k] || zh[k + '.hold'] || k.endsWith('.'), k);
});
