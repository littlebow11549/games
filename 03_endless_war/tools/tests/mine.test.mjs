import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const { Stage } = await import('../../js/combat/stage.js');
const { Save } = await import('../../js/core/save.js');
const { STAGES } = await import('../../js/core/data.js');
const { setDict } = await import('../../js/core/i18n.js');
const { buildMap, reachability } = await import('../../js/world/dungeon.js');
const { defaultTeam, pickable, teamFor } = await import('../../js/core/team.js');
const { OPENING_SCENES, MINE_BEATS } = await import('../../js/ui/story.js');
setDict(readJson('i18n/zh-Hant.json'));
const level = () => readJson('levels/4-1.dungeon.json');

function fixture({ save } = {}) {
  const noop = () => {};
  const heroes = ['weiyan', 'baizhi', 'yueli'].map(id => ({ id, x: 0, z: 0, radius: .4, alive: true, hp: 100, maxHp: 100, face: { x: 0, z: 1 } }));
  const g = { levels: { '4-1': level() }, flags: {}, data: { encounters: readJson('data/combat/encounters.json'), heroes: readJson('data/combat/heroes.json'), progression: readJson('data/combat/progression.json') },
    scene: new THREE.Scene(), foes: [], diff: {}, hits: [], toasts: [], beats: [], prompt: false,
    party: { idx: 0, get active() { return heroes[this.idx]; }, heroes, iframe: 0, bf: { roomClear: noop, roomEnter: noop }, place(x, z) { for (const h of heroes) Object.assign(h, { x, z }); },
      move(h, dx, dz) { if (g.stage.canWalk(h.x + dx, h.z, .32, h)) h.x += dx; if (g.stage.canWalk(h.x, h.z + dz, .32, h)) h.z += dz; },
      hurt(dmg, o) { g.hits.push(o.name); return true; } },
    hud: { holdPrompt(on) { g.prompt = on; }, banner: noop, toast(m) { g.toasts.push(m); }, bossBar: noop, showEnd: noop, setRoom: noop },
    input: { held: k => k === 'interact' && g.press }, fx: { ring: noop, disc: noop, clear: noop, telegraph: () => ({ remove: noop }) },
    camRig: { snap: noop, setBoss: noop }, projectiles: { clear: noop },
    save: save ?? { markClear(id) { g.saved = id; }, addShard(id) { g.shard = id; }, shardProgress: () => ({ have: 1, total: 10, ids: [] }) } };
  const s = g.stage = new Stage(g, '4-1');
  s.beat = (key, after) => { g.beats.push(key); after?.(); };
  s.offerBlessing = () => { g.offers = (g.offers ?? 0) + 1; };
  s.spawnNow = (id, x, z) => { const f = { x, z, id, radius: .5, hp: 100, maxHp: 100, def: { isProp: id.startsWith('prop_') }, mesh: new THREE.Group(), tels: [],
    moveBy(dx, dz) { f.x += dx; f.z += dz; }, hurt(d) { f.hp -= d; if (f.hp <= 0) f.dead = true; } }; g.foes.push(f); return f; };
  const T = s.tides;
  const enter = (id, x, z) => { const r = s.map.byId[id]; g.party.place(x ?? r.cx, z ?? r.cz); s.current = r; s.enterRoom(r); return r; };
  const tick = (sec, press = false) => { g.press = press; for (let i = 0; i < Math.round(sec * 20) && !s.done; i++) s.update(.05); };
  const clear = () => { for (let i = 0; i < 90 && s.sealed; i++) { for (const f of g.foes) f.dead = true; tick(1); } };
  /** Fight through the holding cell and take the quake. */
  const quake = () => { enter('prison'); tick(1); clear(); };
  const open = id => { const c = T.cracks.find(k => k.id === id), from = c.side === 'N' ? [0, 1.4] : [c.side === 'W' ? 1.4 : -1.4, 0];
    g.party.place(c.x + from[0], c.z + from[1]); s.current = s.map.byId[c.l.a]; tick(T.data.quake.hold + .1, true); g.press = false; };
  const miners = () => { quake(); enter('pit'); clear(); open('shaft'); enter('shaft'); tick(1); clear(); };
  return { g, s, T, enter, tick, clear, quake, open, miners, get h() { return g.party.active; } };
}

test('4-1 接在 3-2 之後：正式關卡、劇情三人隊伍、沈霆不在隊上', () => {
  const d = level(), scale = readJson('data/combat/encounters.json').roomScale, heroes = readJson('data/combat/heroes.json').heroes;
  assert.equal(STAGES[STAGES.indexOf('3-2') + 1], '4-1');
  assert.deepEqual(defaultTeam({ '4-1': d }, '4-1'), ['weiyan', 'baizhi', 'yueli']);
  assert.deepEqual(OPENING_SCENES['4-1'], ['signal', 'plan41']);
  const script = readJson('data/story/city-review.zh-Hant.json');
  for (const id of Object.values(MINE_BEATS).flat()) if (!/^cg\d/.test(id)) assert.ok(script[id], id);
  for (const k of ['hp', 'dmg']) assert.ok(scale['4-1'][k] >= scale['3-2'][k] && scale['4-1'][k] < scale['6-1'][k]);
  const save = new Save(false, null);
  for (const id of ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2']) save.markClear(id);
  save.data.team = ['weiyan', 'shenting', 'baizhi'];
  assert.ok(!teamFor(save, heroes, { '4-1': d }, '4-1').includes('shenting'));
  assert.ok(!pickable(save, heroes).includes('shipo'), '石破沒有戰鬥模型，不能出擊');
});

test('舊存檔直接進 4-1，過關紀錄與碎片保留', () => {
  const data = new Map(), store = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
  const old = new Save(false, store);
  for (const id of ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2']) old.markClear(id);
  old.addShard('shard01');
  const save = new Save(false, store);
  assert.ok(save.isUnlocked('4-1', STAGES));
  assert.equal(save.data.cleared.length, 6); assert.deepEqual(save.data.shards, ['shard01']);
});

test('鑰匙可達：三面裂岩牆要在拿到震地後按住打開，拿到鑰匙不會自動開', () => {
  const { g, s, T, tick, quake, open, enter, clear } = fixture();
  const map = buildMap(level());
  assert.ok(reachability(map).all);
  const noQuake = reachability({ ...map, byId: { ...map.byId, prison: { ...map.byId.prison, grants: null } } });
  for (const id of ['shaft', 'secret', 'vault']) assert.ok(!noQuake.reached.includes(id), id);
  assert.deepEqual(T.cracks.map(c => c.id).sort(), ['secret', 'shaft', 'vault']);
  const c = T.cracks.find(k => k.id === 'shaft');
  s.current = s.map.byId.pit; g.party.place(c.x, c.z + 1.4); tick(2, true);
  assert.ok(!s.openLocks.has(c.l.i), '沒有震地打不開');
  quake();
  assert.ok(s.keys.has('quake')); assert.ok(T.demoBroken); assert.deepEqual(g.beats.at(-1), 'cell');
  for (const k of T.cracks) assert.ok(!s.openLocks.has(k.l.i), '取得震地後牆還在');
  assert.ok(!s.canWalk(c.x, c.z, .3));
  enter('pit'); clear();
  open('shaft');
  assert.ok(s.openLocks.has(c.l.i)); assert.ok(s.canWalk(c.x, c.z, .3));
  assert.ok(T.lookAt > 0, '頭燈轉向小隊');
  for (const id of ['secret', 'vault']) { open(id); assert.ok(s.openLocks.has(T.cracks.find(k => k.id === id).l.i)); }
});

test('打開礦道後小獸湧出，清完不影響礦坑已清場', () => {
  const { g, s, T, enter, tick, clear, quake, open } = fixture();
  quake(); enter('pit'); clear(); open('shaft');
  g.party.place(s.map.byId.pit.cx, s.map.byId.pit.cz); s.current = s.map.byId.pit; tick(T.data.ambush.delay + .3);
  assert.equal(s.sealed, 'pit'); tick(2);
  assert.equal(g.foes.filter(f => !f.dead && f.id === 'enemy03').length, T.data.ambush.n);
  clear();
  assert.equal(s.sealed, null); assert.ok(s.rooms.pit.cleared); tick(.2); assert.equal(T.ambush, 'done');
});

test('護送：礦工跟在後面、敵人轉攻礦工、倒地扶起不判失敗', () => {
  const { g, s, T, enter, tick, clear, miners } = fixture();
  miners();
  assert.ok(T.following); assert.ok(s.keys.has('miners')); assert.equal(T.standing(), 12);
  const h = g.party.active;
  for (let i = 0; i < 40; i++) { g.party.place(24, 12 + i * .2); tick(.05); }
  tick(3);
  assert.ok(T.miners.every(m => Math.hypot(m.x - h.x, m.z - h.z) < 12));
  s.rooms.camp.cleared = true;
  enter('camp', 45.5, 58);
  assert.equal(s.sealed, 'camp'); tick(2);
  const hunters = g.foes.filter(f => !f.dead);
  assert.deepEqual([...new Set(hunters.map(f => f.id))].sort(), ['enemy04', 'enemy07', 'enemy09']);
  assert.ok(hunters.length >= 8);
  const far = hunters[0]; far.x = 62; far.z = 75; tick(.1);
  assert.ok(far.target?.civilian, '敵人轉攻礦工');
  far.x = h.x + 1; far.z = h.z; tick(.1);
  assert.equal(far.target, null, '靠近後改打小隊');
  for (const m of T.miners) m.hurt(999);
  tick(.5);
  assert.equal(T.standing(), 0); assert.equal(s.done, false, '全部倒地也不判失敗');
  const m = T.miners[0]; g.party.place(m.x, m.z); tick(T.data.miners.hold + .2, true);
  assert.equal(T.standing(), 1);
  clear(); tick(.5);
  assert.ok(T.done.escort); assert.equal(T.standing(), 12);
  assert.notEqual(s.map.byId.camp.fight.role, 'escort');
});

test('長右聽診：打倒牠之前藏身處會被標記', () => {
  const { g, s, T, enter, tick, quake, open, clear } = fixture();
  quake(); enter('pit'); clear(); open('shaft'); enter('shaft'); tick(1);
  assert.ok(g.foes.some(f => f.id === 'elite04'));
  tick(T.data.listen.first + T.data.listen.warn + .5);
  assert.equal(T.marked.size, 1);
  const ear = g.foes.find(f => f.id === 'enemy07' && !f.dead); ear.x = 20; ear.z = 6; g.party.place(30, 16); tick(.1);
  assert.ok(T.marked.has(ear.target.group));
  clear(); assert.equal(s.sealed, null); assert.equal(g.offers, 1);
});

test('沙暴：先有沙紋再縮視野，停戰即停；升降籠從第二波開始', () => {
  const { s, T, g, enter, tick, miners } = fixture();
  enter('start'); tick(2);
  assert.ok(T.storm.warn > 0); assert.equal(T.storm.blow, 0);
  tick(T.data.storm.warn + 1.5);
  assert.equal(T.storm.warn, 0); assert.ok(T.storm.blow > .9);
  miners(); s.rooms.camp.cleared = true; T.done.escort = true; g.foes.length = 0;
  enter('rest'); tick(.5); assert.equal(T.storm.room, null);
  enter('lift'); tick(2);
  assert.equal(s.rooms.lift.wave, 0); assert.equal(T.storm.blow + T.storm.warn, 0);
  tick(T.data.lift.waves[1] + 4);
  assert.ok(s.rooms.lift.wave >= 1); assert.ok(T.storm.blow > 0);
});

test('升降籠要守滿 60 秒，清完接撤離劇情並結算', () => {
  const { g, s, T, enter, tick, miners, clear } = fixture();
  miners(); s.rooms.camp.cleared = true; T.done.escort = true; g.foes.length = 0;
  enter('rest'); enter('lift'); tick(1);
  for (let i = 0; i < 40; i++) { for (const f of g.foes) f.dead = true; tick(1); if (T.liftT < 55) assert.equal(s.sealed, 'lift'); }
  assert.ok(T.liftT < T.data.lift.sec && !s.done);
  clear(); tick(3);
  assert.equal(g.beats.at(-1), 'lift'); assert.equal(g.saved, '4-1'); assert.equal(g.result, 'win');
});

test('存點重試：升降籠全滅回休息棚，礦工補滿、守點計時與波次重來', () => {
  const { g, s, T, enter, tick, miners } = fixture();
  miners(); s.rooms.camp.cleared = true; T.done.escort = true; g.foes.length = 0;
  enter('rest'); assert.equal(s.checkpoint, 'rest');
  enter('lift'); tick(25);
  for (const m of T.miners.slice(0, 5)) m.hurt(999);
  s.respawnAt(s.checkpoint);
  assert.equal(T.standing(), 12); assert.equal(T.liftT, 0); assert.equal(s.sealed, null); assert.equal(s.rooms.lift.cleared, false);
  assert.equal(T.storm.room, null); assert.ok(T.following); assert.ok(s.keys.has('quake'));
  tick(.1);
  assert.ok(T.miners.every(m => Math.hypot(m.x - g.party.active.x, m.z - g.party.active.z) < 1), '礦工回到存點');
  enter('lift'); assert.equal(s.sealed, 'lift'); assert.equal(s.rooms.lift.wave, 0);
});

test('回營途中全滅：重進營地仍是增援戰', () => {
  const { s, T, enter, tick, miners } = fixture();
  miners(); s.rooms.camp.cleared = true;
  enter('camp'); tick(1); s.respawnAt('camp');
  assert.equal(s.rooms.camp.cleared, false);
  enter('camp');
  assert.equal(s.map.byId.camp.fight.role, 'escort'); assert.equal(s.sealed, 'camp'); assert.equal(T.done.escort, undefined);
});

test('護送戰輪流出手：同時預警的敵人不超過上限，其餘等待', () => {
  const { g, T } = fixture(), room = 'lift';
  g.foes.length = 0;
  for (let i = 0; i < 14; i++) g.foes.push({ room, state: i < 2 ? 'windup' : 'chase', gap: 0, def: {} });
  g.foes.push({ room: 'camp', state: 'chase', gap: 0, def: {} });
  T.takeTurns(room);
  assert.equal(g.foes.filter(f => f.room === room && (f.state === 'windup' || f.gap <= 0)).length, T.data.turns);
  assert.equal(g.foes.at(-1).gap, 0, '其他房間不受影響');
});

test('4-1 文字三語齊備', () => {
  const zh = readJson('i18n/zh-Hant.json'), keys = Object.keys(zh).filter(k => /^(mine\.|grant\.(quake|miners)|team\.away|combat\.obj\.prop_restraint)/.test(k));
  assert.ok(keys.length > 40);
  for (const lang of ['en', 'ja']) { const d = readJson(`i18n/${lang}.json`); for (const k of keys) { assert.ok(d[k], lang + ' ' + k); if (lang === 'en') assert.doesNotMatch(d[k], /[\u3400-\u9fff]/); } }
});
