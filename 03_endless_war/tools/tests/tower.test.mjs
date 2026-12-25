import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const { Stage } = await import('../../js/combat/stage.js');
const { Save } = await import('../../js/core/save.js');
const { STAGES } = await import('../../js/core/data.js');
const { setDict, hasKey } = await import('../../js/core/i18n.js');
const { buildMap, isWalkable, hitsWall, reachability } = await import('../../js/world/dungeon.js');
const { defaultTeam } = await import('../../js/core/team.js');
const { OPENING_SCENES, TOWER_BEATS } = await import('../../js/ui/story.js');
const { wipeAction } = await import('../../js/combat/difficulty.js');
setDict(readJson('i18n/zh-Hant.json'));
const level = () => readJson('levels/3-2.dungeon.json');

function fixture({ team = ['weiyan', 'shenting', 'baizhi'] } = {}) {
  const noop = () => {};
  const heroes = team.map(id => ({ id, x: 0, z: 0, radius: .4, alive: true, hp: 100, maxHp: 100, face: { x: 0, z: 1 } }));
  const g = { levels: { '3-2': level() }, flags: {}, data: { encounters: readJson('data/combat/encounters.json'), heroes: readJson('data/combat/heroes.json'), progression: readJson('data/combat/progression.json') },
    scene: new THREE.Scene(), foes: [], diff: {}, hits: [], toasts: [], beats: [], prompt: false,
    party: { idx: 0, get active() { return heroes[this.idx]; }, heroes, iframe: 0, bf: { roomClear: noop, roomEnter: noop }, place(x, z) { for (const h of heroes) Object.assign(h, { x, z }); },
      move(h, dx, dz) { if (g.stage.canWalk(h.x + dx, h.z, .32, h)) h.x += dx; if (g.stage.canWalk(h.x, h.z + dz, .32, h)) h.z += dz; },
      hurt(dmg, o) { g.hits.push(o.name); return true; } },
    hud: { holdPrompt(on) { g.prompt = on; }, banner: noop, toast(m) { g.toasts.push(m); }, bossBar: noop, showEnd: noop, setRoom: noop },
    input: { held: k => k === 'interact' && g.press }, fx: { ring: noop, bolt: noop, disc: noop, clear: noop, telegraph: () => ({ remove: noop }) },
    camRig: { snap: noop, setBoss: noop }, projectiles: { clear: noop }, cityShowdown(stage) { g.duel = stage.id; },
    save: { markClear(id) { g.saved = id; }, addShard(id) { g.shard = id; }, shardProgress: () => ({ have: 1, total: 10, ids: [] }) } };
  const s = g.stage = new Stage(g, '3-2');
  s.beat = (key, after) => { g.beats.push(key); after?.(); };
  s.offerBlessing = () => { g.offers = (g.offers ?? 0) + 1; };
  s.spawnNow = (id, x, z) => { const f = { x, z, id, radius: .5, hp: 100, maxHp: 100, state: 'chase', def: { tier: id.startsWith('elite') ? 'elite' : 'fodder', isBoss: id.startsWith('beast') }, mesh: new THREE.Group(),
    moveBy(dx, dz) { if (s.canWalk(f.x + dx, f.z, .5, f)) f.x += dx; if (s.canWalk(f.x, f.z + dz, .5, f)) f.z += dz; }, hurt(d) { f.hp -= d; if (f.hp <= 0) f.die(); }, die() { f.dead = true; } }; g.foes.push(f); return f; };
  const enter = (id, x, z) => { const r = s.map.byId[id]; g.party.place(x ?? r.cx, z ?? r.cz); s.current = r; s.enterRoom(r); return r; };
  const tick = (sec, press = false) => { g.press = press; for (let i = 0; i < Math.round(sec * 20) && !s.done; i++) s.update(.05); };
  const kill = () => { for (const f of g.foes) f.dead = true; };
  const clear = () => { for (let i = 0; i < 40 && s.sealed; i++) { kill(); tick(1); } };
  return { g, s, T: s.tides, enter, tick, kill, clear, get h() { return g.party.active; } };
}

test('3-2 接在 3-1 之後：正式關卡、劇情三人隊伍、倍率在 3-1 與 6-1 之間', () => {
  const d = level(), scale = readJson('data/combat/encounters.json').roomScale;
  assert.equal(STAGES[STAGES.indexOf('3-1') + 1], '3-2');
  assert.deepEqual(defaultTeam({ '3-2': d }, '3-2'), ['weiyan', 'shenting', 'baizhi']);
  assert.deepEqual(OPENING_SCENES['3-2'], ['plan32']);
  for (const k of ['hp', 'dmg']) { assert.ok(scale['3-2'][k] > scale['3-1'][k]); assert.ok(scale['3-2'][k] < scale['6-1'][k]); }
  const script = readJson('data/story/city-review.zh-Hant.json');
  for (const id of Object.values(TOWER_BEATS).flat()) if (!/^cg\d/.test(id)) assert.ok(script[id], id);
});

test('四層塔：鑰匙可達、缺口只開三段、門口與升降台都能走', () => {
  const { s, T } = fixture(), map = s.map;
  assert.ok(reachability(buildMap(level())).all);
  assert.equal(T.floors, 4);
  assert.deepEqual([...new Set(T.lifts.map(l => [l.link.a, l.link.b].join('>')))].sort(),
    ['archive>armory', 'armory>lookout', 'balcony>armory', 'drumhall>archive', 'drumhall>balcony']);
  assert.equal(map.edges.filter(e => e.room === 'balcony').length, 3);
  assert.ok(hitsWall(map, 78, 95, .3), '缺口之間仍有護欄');
  assert.ok(!hitsWall(map, 78, 90.4, .3));
  for (const lift of T.lifts) for (const end of lift.ends) {
    assert.ok(isWalkable(map, end.x, end.z, .4), `${end.room} pad`);
    assert.ok(isWalkable(map, end.land.x, end.land.z, .4) && T.free(end.land.x, end.land.z, .4), `${end.room} landing`);
    assert.ok(!hitsWall(map, end.land.x, end.land.z, .35));
  }
  for (const d of map.doors) for (const k of [.8, 1.6, 2.4]) {
    const x = d.x + (d.side === 'E' ? -k : d.side === 'W' ? k : 0), z = d.z + (d.side === 'S' ? -k : d.side === 'N' ? k : 0);
    assert.ok(T.free(x, z, .4), `${d.room} ${d.side} 門口被掩體擋住`);
  }
});

test('沈霆站中央放連鎖閃電，三面雷鼓齊亮；清完敵人才啟動兩座升降梯', () => {
  const { g, s, T, enter, tick, clear } = fixture();
  g.party.idx = 1; const room = enter('drumhall');
  assert.equal(s.sealed, 'drumhall'); tick(.1);
  T.chain(g.party.active);
  assert.ok(T.done.drumhall);
  clear();
  assert.ok(s.rooms.drumhall.cleared && s.keys.has('lift1'));
  assert.deepEqual(g.beats, ['drums']); assert.equal(s.checkpoint, 'drumhall'); assert.ok(room);
});

test('敵人清完但鼓沒亮就不過關；不靠沈霆逐面敲也能完成', () => {
  for (const team of [['weiyan', 'yueli', 'baizhi'], ['weiyan', 'shenting', 'baizhi']]) {
    const { g, s, T, enter, tick, kill } = fixture({ team });
    const downed = g.party.heroes.find(h => h.id === 'shenting'); if (downed) downed.alive = false;
    enter('drumhall');
    for (let i = 0; i < 20; i++) { kill(); tick(1); }
    assert.equal(s.sealed, 'drumhall', '鼓沒亮不開門');
    for (const d of T.roomDrums('drumhall')) {
      g.party.place(d.x, d.z + 1.4); kill(); tick(.8, true);
      // 走到下一面鼓的時間
      tick(2.5);
    }
    assert.ok(T.done.drumhall, team.join());
    for (let i = 0; i < 10 && s.sealed; i++) { kill(); tick(1); }
    assert.ok(s.keys.has('lift1'));
  }
});

test('單面雷鼓逾時熄滅，可以重敲；太遠的鼓不會被閃電點到', () => {
  const { g, T, enter, tick } = fixture();
  enter('drumhall'); const [a] = T.roomDrums('drumhall');
  g.party.place(a.x - 3, a.z); T.chain(g.party.active);
  assert.ok(a.lit > 0); assert.ok(!T.done.drumhall); assert.ok(g.toasts.length);
  tick(11); assert.equal(a.lit, 0);
});

test('升降梯：上鎖不動，解鎖後搭乘換層並落在目的房間內', () => {
  const x = fixture(), { g, s, T } = x, lift = T.lifts.find(l => l.link.a === 'drumhall' && l.link.b === 'archive');
  s.rooms.drumhall.cleared = true; s.current = s.map.byId.drumhall;
  const [low, high] = lift.ends;
  g.party.place(low.x, low.z); x.tick(.2); assert.equal(T.ride, null);
  s.grant('lift1'); x.tick(.1); assert.ok(T.ride?.up);
  x.tick(3); assert.equal(T.ride, null); assert.equal(T.floor, 2);
  assert.equal(x.h.x, high.land.x); assert.equal(x.h.z, high.land.z); assert.equal(s.current.id, 'archive');
});

test('外環：風只往塔外推，避雷柱背風處不動，缺口墜落扣一成血且不致命', () => {
  const { g, s, T, enter, tick } = fixture();
  s.updateFight = () => {};
  enter('balcony', 68, 90.4); T.data.strikes.balcony.every = 999; T.nextStrike = 999;
  const h = g.party.active;
  tick(14); assert.ok(h.x > 70, String(h.x)); assert.equal(T.flip, 1);
  const [ax, az] = T.data.solids.find(q => q[3] === 'rod'); T.gustT = 0; g.party.place(ax + 1.6, az); tick(6.9); assert.equal(h.x, ax + 1.6);
  h.hp = 5; T.gustT = 6; g.party.place(77.2, 90.4); tick(.8);
  assert.equal(h.hp, 1); assert.ok(h.x < 77 && h.alive);
  T.gustT = 6; g.party.place(76.8, 96); tick(.9); assert.ok(h.x <= 78, '有護欄的地方不會掉');
});

test('古鐘密室：打下飛行敵人才開匣；中途離開可重來', () => {
  const x = fixture(), { g, s, T, enter, tick, kill } = x;
  enter('secret', 89.5, 92); assert.equal(T.guests.length, 3); assert.ok(T.shard.locked);
  g.party.place(82, 92); s.current = null; tick(.1); assert.equal(T.guests.length, 0);
  g.foes.length = 0; enter('secret', 89.5, 92); assert.equal(T.guests.length, 3);
  kill(); tick(.2); assert.ok(T.bellDone && !T.shard.locked);
  g.party.place(93, 92); tick(.2); assert.deepEqual(s.shards, ['shard06']);
});

test('工坊伏擊：駮衝過的鍛造台會碎；打倒後拿到頂層升降梯', () => {
  const { g, s, T, enter, clear, tick } = fixture();
  s.grant('lift1'); enter('armory');
  const forge = T.blocks.find(b => T.solids[b.i]?.[3] === 'forge');
  const elite = s.spawnNow('elite01', forge.x + 1, forge.z); elite.room = 'armory'; elite.state = 'dash';
  const count = T.blocks.length; tick(.1); assert.equal(T.blocks.length, count - 1);
  clear(); assert.ok(s.keys.has('lift2')); assert.deepEqual(g.beats, ['ambush']); assert.equal(g.offers ?? 0, 0);
});

test('觀雷台是存點與對話；塔頂沒有迷宮首領，走近祭壇就接決戰', () => {
  const { g, s, T, enter, tick, h } = fixture();
  s.grant('lift1'); s.grant('lift2');
  enter('lookout'); assert.deepEqual(g.beats, ['lookout']); assert.equal(s.checkpoint, 'lookout');
  assert.equal(wipeAction({ wipeRule: 'restart_stage' }, s), 'checkpoint');
  const top = enter('summit', 48, 26);
  assert.equal(s.sealed, null); assert.equal(g.foes.length, 0); assert.ok(h);
  tick(.3); assert.ok(!s.done);
  g.party.place(48, top.z0 + 17); tick(.3);
  assert.ok(s.done && T.arrived); assert.equal(g.beats.at(-1), 'summit'); assert.equal(g.duel, '3-2'); assert.equal(g.saved, undefined, '決戰打贏才記過關');
});

test('全滅重試：未清的雷鼓熄滅、升降與密室敵人歸零', () => {
  const { g, s, T, enter } = fixture();
  enter('drumhall'); T.light(T.roomDrums('drumhall')[0]);
  s.respawnAt('drumhall');
  assert.ok(T.roomDrums('drumhall').every(d => d.lit === 0)); assert.equal(s.sealed, null); assert.equal(T.ride, null); assert.equal(g.foes.length, 0);
});

test('舊存檔：打過 3-2 的進度與碎片保留，可直接進 3-2，4-1 仍開著', () => {
  const data = new Map([['endless_war.save.v1', JSON.stringify({ version: 1, cleared: ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2'], shards: ['shard06'] })]]);
  const store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }, progression = readJson('data/combat/progression.json');
  const save = new Save(false, store);
  assert.ok(save.canEnter('3-2', progression) && save.canEnter('4-1', progression));
  assert.deepEqual(save.data.shards, ['shard06']); assert.ok(save.data.cleared.includes('3-2'));
});

test('3-2 文字三語齊備，英日文沒有中文殘留', () => {
  const zh = readJson('i18n/zh-Hant.json'), keys = Object.keys(zh).filter(k => k.startsWith('tower.') || /^grant\.lift|end\.wipe\.drums/.test(k));
  assert.ok(keys.length > 30 && keys.every(hasKey));
  const talk = readJson('data/story/city-review.zh-Hant.json').lookout32[1];
  for (const lang of ['en', 'ja']) {
    const dict = readJson(`i18n/${lang}.json`), lines = readJson(`i18n/lines.${lang}.json`), fields = readJson(`i18n/fields.${lang}.json`);
    for (const k of keys) assert.ok(dict[k], `${lang} ${k}`);
    for (let i = 0; i < talk.length; i++) assert.ok(lines[`story.city.lookout32.${i}`], `${lang} lookout ${i}`);
    for (const r of level().rooms) assert.ok(fields[r.name], `${lang} ${r.name}`);
    if (lang === 'en') assert.ok(!keys.some(k => /[\u4e00-\u9fff]/.test(dict[k])));
  }
});
