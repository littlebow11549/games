import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const { Stage } = await import('../../js/combat/stage.js');
const { Save } = await import('../../js/core/save.js');
const { STAGES } = await import('../../js/core/data.js');
const { setDict, hasKey } = await import('../../js/core/i18n.js');
const { buildMap, isWalkable, reachability } = await import('../../js/world/dungeon.js');
const { defaultTeam } = await import('../../js/core/team.js');
const { OPENING_SCENES, STORM_BEATS } = await import('../../js/ui/story.js');
const { stagePriority } = await import('../../js/core/preload.js');
setDict(readJson('i18n/zh-Hant.json'));
const level = () => readJson('levels/3-1.dungeon.json');

function fixture(save) {
  const h = { x: 0, z: 0, radius: .4, alive: true, hp: 100, maxHp: 100, face: { x: 0, z: 1 } }, noop = () => {};
  const g = { levels: { '3-1': level() }, flags: {}, data: { encounters: readJson('data/combat/encounters.json'), heroes: readJson('data/combat/heroes.json'), progression: readJson('data/combat/progression.json') },
    scene: new THREE.Scene(), foes: [], diff: {}, hits: [], toasts: [], prompt: false,
    party: { active: h, heroes: [h], iframe: 0, bf: { roomClear: noop, roomEnter: noop }, place(x, z) { Object.assign(h, { x, z }); },
      move(_, dx, dz) { if (g.stage.canWalk(h.x + dx, h.z, .32, h)) h.x += dx; if (g.stage.canWalk(h.x, h.z + dz, .32, h)) h.z += dz; },
      hurt(dmg, o) { g.hits.push(o.name); return true; } },
    hud: { holdPrompt(on) { g.prompt = on; }, banner: noop, toast(m) { g.toasts.push(m); }, bossBar: noop, showEnd: noop, setRoom: noop },
    input: { held: k => k === 'interact' && g.press }, fx: { ring: noop, bolt: noop, disc: noop, clear: noop, telegraph: () => ({ remove: noop }) },
    camRig: { snap: noop, setBoss: noop }, projectiles: { clear: noop }, save: save ?? { markClear(id) { g.saved = id; }, addShard(id) { g.shard = id; }, shardProgress: () => ({ have: 1, total: 10, ids: [] }) } };
  const s = g.stage = new Stage(g, '3-1');
  s.beat = (_, after) => after?.();
  s.offerBlessing = () => { g.offers = (g.offers ?? 0) + 1; };
  s.spawnNow = (id, x, z) => { const f = { x, z, id, radius: .5, hp: 100, maxHp: 100, state: 'chase', def: { tier: id.startsWith('elite') ? 'elite' : 'fodder', isProp: id.startsWith('prop') }, mesh: new THREE.Group(),
    moveBy(dx, dz) { if (s.canWalk(f.x + dx, f.z, .5, f)) f.x += dx; if (s.canWalk(f.x, f.z + dz, .5, f)) f.z += dz; }, hurt(d) { f.hp -= d; if (f.hp <= 0) f.die(); }, die() { f.dead = true; } }; g.foes.push(f); return f; };
  const enter = (id, x, z) => { const r = s.map.byId[id]; g.party.place(x ?? r.cx, z ?? r.cz); s.current = r; s.enterRoom(r); return r; };
  const tick = (sec, press = false) => { g.press = press; for (let i = 0; i < Math.round(sec * 20) && !s.done; i++) s.update(.05); };
  const kill = () => { for (const f of g.foes) if (!f.def.isProp) f.dead = true; };
  return { g, h, s, T: s.tides, enter, tick, kill };
}

test('3-1 接在 2-2 之後：正式關卡、隊伍、開場、祝福上限與難度倍率', () => {
  const d = level(), scale = readJson('data/combat/encounters.json').roomScale;
  assert.equal(STAGES[STAGES.indexOf('2-2') + 1], '3-1');
  assert.equal(d.blessingCap, 3);
  assert.deepEqual(defaultTeam({ '3-1': d }, '3-1'), ['weiyan', 'shenting', 'hailan']);
  assert.deepEqual(OPENING_SCENES['3-1'], ['plan31', 'flight', 'lastTrain']);
  assert.deepEqual(Object.values(STORM_BEATS).flat(), ['switchyard', 'carriage', 'cg09', 'promise', 'platform']);
  for (const k of ['hp', 'dmg']) { assert.ok(scale['3-1'][k] > scale['2-2'][k]); assert.ok(scale['3-1'][k] < scale['6-1'][k]); }
  assert.equal(stagePriority('3-1', 'assets/runtime/models/model05.glb'), 2);
});

test('3-1 開放邊不建牆，門口保留，鑰匙可達，機關與掩體不擋路', () => {
  const map = buildMap(level()), { s, h, T } = fixture();
  assert.deepEqual([...new Set(map.edges.map(e => e.room + e.side))].sort(), ['bridgeE', 'bridgeW', 'millS', 'millW']);
  assert.ok(reachability(map).all);
  for (const other of ['1-1', '2-1', '6-1']) assert.equal(buildMap(readJson(`levels/${other}.dungeon.json`)).edges.length, 0);
  for (const d of map.doors) {
    const r = map.byId[d.room]; s.sealed = null;
    for (const k of [.8, 1.6, 2.4]) {
      const x = d.x + (d.side === 'E' ? -k : d.side === 'W' ? k : 0), z = d.z + (d.side === 'S' ? -k : d.side === 'N' ? k : 0);
      assert.ok(isWalkable(map, x, z, .4) && T.free(x, z, .4), `${r.id} ${d.side}`);
    }
  }
  const c = T.data.switch; s.sealed = 'weather';
  assert.ok(s.canWalk(c.x, c.z + .8, h.radius, h));
  assert.equal(s.canWalk(...T.data.solids[0].slice(0, 2), .4, h), false);
  for (const [x, z] of T.data.steles) assert.ok(isWalkable(map, x, z, .8));
});

test('強風先預警再推人；錨座背風處不動；吹出橋邊扣一成血並回到橋面，且不致命', () => {
  const { g, h, s, T, enter, tick } = fixture();
  enter('bridge', 20, 74); T.nextStrike = 99;
  tick(3.6); assert.ok(T.gust.warn > 0); assert.equal(h.x, 20);
  tick(1.6); assert.ok(h.x > 21, String(h.x));
  const [ax, az] = T.data.solids[0]; T.gustT = 0; T.flip = 1; g.party.place(ax + 1.8, az); T.nextStrike = 99; tick(5.5); assert.equal(h.x, ax + 1.8);
  h.hp = 6; T.gustT = 4.2; T.flip = 1; g.party.place(24.8, 86); tick(1.4);
  assert.equal(h.hp, 1); assert.ok(h.x < 24 && s.canWalk(h.x, h.z, .4, h)); assert.ok(h.alive);
  T.gustT = 0; for (let i = 0; i < 40; i++) g.party.move(h, .1, 0); // Walking alone stops at the curb.
  assert.ok(h.x < 26 && h.hp === 1);
});

test('風車葉片把地面敵人掃下浮島，飛行敵人不受影響', () => {
  const { g, s, T, enter, tick, kill } = fixture();
  enter('mill', 26, 115.4); tick(.6); kill(); g.foes.length = 0; s.queues.mill = []; s.pending = [];
  const ground = s.spawnNow('enemy01', 12.2, 115.4), air = s.spawnNow('enemy05', 14, 115.4); ground.room = air.room = 'mill';
  T.bladeT = 8.45; tick(3.4);
  assert.ok(ground.dead); assert.ok(!air.dead);
});

test('列車每 20 秒經過：先亮燈，只撞軌道上的人，敵人受重傷', () => {
  const { g, h, s, T, enter, tick } = fixture();
  enter('track', 97, 113); T.nextStrike = 99; g.foes.length = 0;
  const f = s.spawnNow('enemy07', 105, 112); f.room = 'track';
  T.train.t = 16.7; tick(.3); assert.ok(T.train.warn > 0 && T.lane);
  tick(6); assert.ok(f.hp <= 15.1); assert.deepEqual(g.hits, []);
  f.dead = true; g.party.place(105, 113); T.train.t = 19.9; tick(1); assert.equal(g.hits.length, 1);
  assert.ok(Math.abs(h.x - 105) > .5);
});

test('轉轍器三段各 5 秒，鬆手只慢慢退；完成後解鎖末班列車', () => {
  const { g, s, T, enter, tick, kill } = fixture();
  const c = T.data.switch; enter('weather', c.x, c.z + .8);
  tick(4, true); assert.equal(T.steps.weather ?? 0, 0); assert.ok(g.prompt);
  tick(1); assert.ok(T.hold > 3.5);
  tick(1.4, true); assert.equal(T.steps.weather, 1);
  tick(10.4, true); assert.equal(T.steps.weather, 3);
  for (let i = 0; i < 20 && s.sealed; i++) { kill(); tick(1); }
  assert.ok(s.keys.has('switch')); assert.equal(g.offers, 1); assert.equal(s.checkpoint, 'weather');
  assert.ok(s.openLocks.has(s.map.links.find(l => l.lock).i));
});

test('迴音碑：假訊號不傷人，全碎後讙露出破綻，清場不需要打碑', () => {
  const { g, s, T, enter, tick } = fixture();
  enter('echo'); assert.equal(T.steles.length, 3);
  const boss = s.spawnNow('elite06', 59, 55); boss.room = 'echo';
  T.nextEcho = 0; tick(.2); assert.ok(T.echoes.length); tick(2); assert.ok(!g.hits.includes('落雷') && g.hits.length === 0);
  for (const f of T.steles) f.dead = true; tick(.1); assert.ok(boss.vuln.mul > 1);
  const b = fixture(); b.enter('echo'); for (let i = 0; i < 40 && b.s.sealed; i++) { b.kill(); b.tick(1); }
  assert.ok(b.s.rooms.echo.cleared); assert.ok(b.T.steles.every(f => f.dead));
});

test('觀景艙 20 秒限時：超時回橋上可再試，拿到碎片後離開即封閉', () => {
  const { g, h, s, T, enter, tick } = fixture(), room = s.map.byId.secret;
  s.rooms.bridge.cleared = true;
  enter('secret'); assert.equal(g.foes.length, 4);
  tick(1); assert.ok(!s.shards.length, '匣子沒開不能拿');
  g.party.place(1.6, 80); tick(19.5); assert.ok(T.cabinDown); assert.ok(h.x > room.x1 && h.hp < 100 && h.alive);
  assert.equal(s.canWalk(5, 78, .4, h), false); tick(4.2); assert.ok(!T.cabinDown);
  enter('secret', 5, 78 + 1.6); tick(2.7, true); assert.ok(T.caseOpen); g.party.place(5, 78); tick(.1); assert.deepEqual(s.shards, ['shard05']);
  g.party.place(12.5, 83); tick(.2); assert.ok(T.cabinDown); tick(6); assert.ok(T.cabinDown);
});

test('雷暴前線追上只落雷，不判失敗；列車會等，全滅後前線讓開', () => {
  const { g, h, s, T, enter, tick } = fixture();
  enter('start'); tick(.1); T.frontZ = 140; tick(5); assert.ok(g.hits.length > 0); assert.ok(!s.done);
  tick(200); assert.ok(T.frontZ >= s.map.byId.train.z1 + 12 - 1e-6);
  T.retry(); g.party.place(60, 146); tick(.05); assert.ok(T.frontZ > h.z + 20);
});

test('車廂行駛時不能下車，到站後守 60 秒，吊橋放下才過關並接 3-2', () => {
  const { g, h, s, T, enter, tick, kill } = fixture();
  s.grant('switch'); enter('train'); tick(.2); assert.ok(T.ride > 0);
  assert.equal(s.canWalk(58, 28.1, .4, h), false); tick(7.2); assert.equal(T.ride, 0); assert.ok(s.canWalk(58, 28.6, .4, h));
  enter('platform', 58, 8);
  for (let i = 0; i < 8; i++) { kill(); tick(1); }
  assert.ok(!s.done && T.guard > 0 && s.rooms.platform.active);
  for (let i = 0; i < 60 && !s.done; i++) { kill(); tick(1); }
  assert.ok(T.bridgeOpen && s.done); assert.equal(g.saved, '3-1');
});

test('舊存檔：已過 3-1 者仍保留進度與碎片；過 2-2 才開 3-1', () => {
  const data = new Map([['endless_war.save.v1', JSON.stringify({ version: 1, cleared: ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'], shards: ['shard05'] })]]);
  const store = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }, save = new Save(false, store);
  assert.ok(save.data.cleared.includes('3-2') && save.data.shards.includes('shard05'));
  const fresh = new Save(false, { getItem: () => null, setItem() {} });
  for (const id of ['1-1', '1-2', '2-1']) fresh.markClear(id);
  assert.equal(fresh.isUnlocked('3-1', STAGES), false); fresh.markClear('2-2'); assert.ok(fresh.isUnlocked('3-1', STAGES));
});

test('3-1 文字三語齊備，英日文沒有中文殘留', () => {
  const zh = readJson('i18n/zh-Hant.json'), keys = Object.keys(zh).filter(k => k.startsWith('storm.') || k === 'grant.switch');
  assert.ok(keys.length > 40); assert.ok(keys.every(k => hasKey(k)));
  for (const lang of ['en', 'ja']) { const d = readJson(`i18n/${lang}.json`); for (const k of keys) { assert.ok(d[k], lang + k); if (lang === 'en') assert.ok(!/[\u4e00-\u9fff]/.test(d[k])); } }
});
