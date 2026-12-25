import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readJson } from './helpers.mjs';
const THREE = await import('three');
const { Stage } = await import('../../js/combat/stage.js');
const { Foe } = await import('../../js/combat/foes.js');
const { Save } = await import('../../js/core/save.js');
const { STAGES } = await import('../../js/core/data.js');
const { setDict } = await import('../../js/core/i18n.js');
const { buildMap, reachability } = await import('../../js/world/dungeon.js');
const { defaultTeam } = await import('../../js/core/team.js');
const { OPENING_SCENES, RING_BEATS } = await import('../../js/ui/story.js');
const { STORY_CHAPTER_REVIEW } = await import('../../js/ui/story.js');
setDict(readJson('i18n/zh-Hant.json'));
const level = () => readJson('levels/5-2.dungeon.json');

function fixture() {
  const noop = () => {}, heroes = ['weiyan', 'baizhi', 'yueli'].map(id => ({ id, name: id, x: 0, z: 0, radius: .4, alive: true, hp: 100, maxHp: 100, face: { x: 0, z: 1 } }));
  const bosses = readJson('data/combat/bosses.json');
  const g = { levels: { '5-2': level() }, flags: {}, data: { encounters: readJson('data/combat/encounters.json'), heroes: readJson('data/combat/heroes.json'), progression: readJson('data/combat/progression.json'), bosses },
    scene: new THREE.Scene(), foes: [], diff: {}, hits: [], toasts: [], beats: [], meter: 0, joined: [], addMeter(n) { g.meter += n; }, recruit(id) { g.joined.push(id); return heroes[2]; }, cityShowdown(s) { g.duel = s.id; },
    party: { idx: 0, get active() { return heroes[this.idx]; }, heroes, iframe: 0, bf: { roomClear: noop, roomEnter: noop, foeDead: noop }, place(x, z) { for (const h of heroes) Object.assign(h, { x, z }); },
      move(h, dx, dz) { if (g.stage.canWalk(h.x + dx, h.z, .32, h)) h.x += dx; if (g.stage.canWalk(h.x, h.z + dz, .32, h)) h.z += dz; }, hurt(dmg, o) { g.hits.push(o.name); return true; }, applyHurt: noop },
    hud: { holdPrompt: noop, banner: noop, toast(m) { g.toasts.push(m); }, bossBar: noop, showEnd: noop, setRoom: noop }, input: { held: k => k === 'interact' && g.press }, fx: { ring: noop, disc: noop, clear: noop, telegraph: () => ({ remove: noop }) },
    camRig: { snap: noop, setBoss: noop }, projectiles: { clear: noop }, save: { markClear(id) { g.saved = id; }, addShard: noop, shardProgress: () => ({ have: 1, total: 10, ids: [] }) } };
  const s = g.stage = new Stage(g, '5-2'), T = s.tides;
  s.beat = (key, after) => { g.beats.push(...[].concat(key)); after?.(); }; s.offerBlessing = noop;
  s.spawnNow = (id, x, z) => { const boss = id === 'beast05' && bosses.bosses.find(b => b.id === id), f = { x, z, id, radius: boss ? .9 : .5, hp: 1000, maxHp: 1000, kv: { x: 0, z: 0 }, face: { x: 0, z: 1 }, state: 'chase', gap: 0, stun: 0, phase: 0, cds: {}, def: boss ? { ...boss, isBoss: true } : { isProp: false, speed: 3, attacks: [] }, mesh: new THREE.Group(), tels: [],
    moveBy(dx, dz) { if (s.canWalk(f.x + dx, f.z, f.radius, f)) f.x += dx; if (s.canWalk(f.x, f.z + dz, f.radius, f)) f.z += dz; }, cancel() { f.state = 'chase'; }, hurt(d) { f.hp -= d; if (f.hp <= 0) f.dead = true; }, die() { f.dead = true; } }; T.arrive(f); g.foes.push(f); return f; };
  const enter = (id, x, z) => { const r = s.map.byId[id]; g.party.place(x ?? r.cx, z ?? r.cz); s.current = r; s.enterRoom(r); return r; };
  const tick = (sec, press = false) => { g.press = press; for (let i = 0; i < Math.round(sec * 20) && !s.done; i++) s.update(.05); g.press = false; };
  const kill = () => { for (const f of g.foes) if (f.id !== 'beast05') f.dead = true; };
  const clear = () => { for (let i = 0; i < 200 && s.sealed; i++) { kill(); tick(1); } };
  const winch = () => { enter('outerN', 104, 13.4); clear(); }, sing = () => { enter('midE', 154, 82); clear(); };
  return { g, s, T, enter, tick, kill, clear, winch, sing, get h() { return g.party.active; } };
}

test('5-2 排在 5-1 之後、6-1 之前；隊伍、每段劇情、碎片與祝福都在', () => {
  assert.equal(STAGES[STAGES.indexOf('5-1') + 1], '5-2'); assert.deepEqual(defaultTeam({ '5-2': level() }, '5-2'), ['weiyan', 'baizhi', 'yueli']);
  const script = readJson('data/story/city-review.zh-Hant.json'), all = [...OPENING_SCENES['5-2'], ...Object.values(RING_BEATS).flat()];
  for (const e of all) { const id = e.split(':')[0]; if (!/^cg\d/.test(id)) assert.ok(script[id], id); }
  const cuts = all.filter(e => e.startsWith('thunderBridge')).map(e => e.split(':').slice(1).map(Number)); assert.deepEqual(cuts.map(c => c[0]), [0, cuts[0][1], cuts[1][1]]); assert.equal(cuts[2][1], script.thunderBridge[1].length);
  assert.ok(reachability(buildMap(level())).all);
  const scale = readJson('data/combat/encounters.json').roomScale; for (const k of ['hp', 'dmg']) assert.ok(scale['5-2'][k] >= scale['5-1'][k] && scale['5-2'][k] <= scale['6-1'][k]);
  const data = new Map(), store = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }, old = new Save(false, store); for (const id of STAGES.slice(0, STAGES.indexOf('5-2'))) old.markClear(id); assert.ok(new Save(false, store).isUnlocked('5-2', STAGES));
});

test('掩體、車廂終點與會消失的地面都不擋門', () => {
  const f = fixture(), { s, T } = f;
  for (const mode of ['day', 'night', 'moved']) {
    T.day = mode !== 'night'; if (mode === 'moved') { T.car.state = 'spent'; [T.car.x, T.car.z] = T.data.car.to; T.reblock(); }
    for (const r of s.map.rooms) {
      const doors = s.map.doors.filter(k => k.room === r.id), seen = new Set(), probe = { id: 'probe' }, ok = (i, j) => { const x = i / 2, z = j / 2; return x > r.x0 + .3 && x < r.x1 - .3 && z > r.z0 + .3 && z < r.z1 - .3 && !T.solid(x, z, .7, probe); };
      const queue = [], [a0, b0] = [Math.round(doors[0].x * 2), Math.round(doors[0].z * 2)]; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (ok(a0 + a, b0 + b)) { queue.push([a0 + a, b0 + b]); seen.add((a0 + a) + ',' + (b0 + b)); }
      while (queue.length) { const [i, j] = queue.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (!seen.has(k) && ok(i + a, j + b)) { seen.add(k); queue.push([i + a, j + b]); } } }
      for (const p of doors) assert.ok([...seen].some(k => { const [i, j] = k.split(',').map(Number); return Math.hypot(i / 2 - p.x, j / 2 - p.z) < 1.6; }), `${r.id} ${mode} ${p.side}`);
    }
  }
});

test('起點轉橋：三盞燈全亮才進得去，走進橋上永遠出得來', () => {
  const f = fixture(), { T, g, s } = f, step = (dx, dz) => { for (let i = 0; i < 60; i++) g.party.move(f.h, dx * .1, dz * .1); };
  g.party.place(106, 151); s.current = s.map.byId.start; T.clock = 7.5; assert.ok(T.lamps() < 3); step(0, -1); assert.ok(f.h.z > 148);
  T.clock = 1; assert.equal(T.lamps(), 3); step(0, -1); assert.ok(f.h.z < 147); T.clock = 7.5; step(0, 1); step(0, 1); assert.ok(f.h.z > 150);
});

test('絞盤：圈內 20 秒才轉到位，離開會倒退；敵人清光仍要轉完，完成後兩座轉橋都開', () => {
  const f = fixture(), { T, s, g } = f; f.enter('outerN', 104, 13.4); f.tick(5); assert.ok(Math.abs(T.winch - 5) < .2); assert.match(T.objective(), /守住絞盤/);
  g.party.place(96, 10); f.tick(3); assert.ok(T.winch < 3.5 && T.winch > 2.5); for (let i = 0; i < 40; i++) { f.kill(); f.tick(1); } assert.equal(T.winch, 0); assert.equal(s.sealed, 'outerN');
  g.party.place(104, 13.4); f.clear(); assert.ok(s.keys.has('ring1')); assert.ok(g.beats.includes('rings')); assert.equal(s.map.links.filter(l => l.lock?.key === 'ring1' && s.openLocks.has(l.i)).length, 2); assert.equal(T.goalRoom(), 'midE');
});

test('車廂只能推一次，撞到軌道上的敵人，停下後變成掩體', () => {
  const f = fixture(), { T, s, g } = f; f.enter('outerE', 189.2, 80.6); f.kill(); f.tick(.5); f.kill(); const foe = s.spawnNow('enemy09', 184, 79), off = s.spawnNow('enemy09', 184, 86); foe.room = off.room = 'outerE'; foe.stun = off.stun = 9;
  f.tick(.9, true); assert.equal(T.car.state, 'warn'); foe.x = 184; foe.z = 79; off.x = 184; off.z = 86; f.tick(1.8); assert.equal(T.car.state, 'spent'); assert.ok(foe.hp < 1000 && off.hp === 1000);
  assert.ok(T.solid(...T.data.car.to, .4, f.h)); g.party.place(181, 79); f.tick(1, true); assert.equal(T.car.state, 'spent');
});

test('眼光掃過迴廊：照到受傷並定身 1 秒，躲在柱子西側沒事', () => {
  const f = fixture(), { T, g, s } = f, sweep = () => { T.beam = { state: 'idle', t: .01, dir: 1, z: 0, hit: false }; g.hits.length = 0; T.rootT = 0; let rooted = 0; for (let i = 0; i < 20 * 7; i++) { f.kill(); s.sealed = 'midW'; T.sweep(.05, s.map.byId.midW, f.h); if (T.speed() < .1) rooted += .05; } return rooted; };
  f.enter('midW', 56, 80); const rooted = sweep(); assert.deepEqual(g.hits, ['燭龍的眼光']); assert.ok(Math.abs(rooted - 1) < .15, String(rooted));
  g.party.place(56.6, 76.6); assert.equal(sweep(), 0); assert.equal(g.hits.length, 0); g.party.place(59.6, 76.6); assert.ok(sweep() > .5, '柱子東側照得到');
});

test('共鳴台：兩人的歌聲累積心跳，停一人變慢，站在身邊 2 秒扶起；完成後沈霆歸隊只一次', () => {
  const f = fixture(), { T, g, s } = f; f.winch(); f.enter('midE', 154, 83); assert.ok(g.beats.includes('resonator')); T.headT = 99; f.tick(4); const both = T.heart; assert.ok(Math.abs(both - 4) < .2);
  T.singers[1].hurt(9999); assert.ok(!T.singers[1].alive); f.tick(4); assert.ok(Math.abs(T.heart - both - 2) < .25); assert.match(T.objective(), /月璃/);
  g.party.place(T.singers[1].x + .8, T.singers[1].z + .8); f.tick(2.2); assert.ok(T.singers[1].alive); g.party.place(154, 83);
  const foes = g.foes.filter(x => !x.dead); assert.ok(foes.length); T.aim(); assert.ok(foes.some(x => T.singers.includes(x.target)));
  T.headT = 99; for (let i = 0; i < 90 && s.sealed; i++) { f.kill(); T.headT = 99; f.tick(1); } assert.ok(s.keys.has('shenting')); assert.deepEqual(g.joined, ['shenting']); T.welcome(); assert.equal(g.joined.length, 1);
  assert.ok(!s.openLocks.has(s.map.links.find(l => l.lock?.key === 'shenting').i), '雷橋要等碑林清完'); f.enter('midS'); f.clear(); assert.ok(s.openLocks.has(s.map.links.find(l => l.lock?.key === 'shenting').i)); assert.equal(T.goalRoom(), 'rest');
});

test('燭龍分身的落點先預警，會打到站在那裡的人與歌者', () => {
  const f = fixture(), { T, g } = f; f.enter('midE', 154, 83); T.headT = .01; f.tick(.1); assert.equal(T.strikes.length, 1); assert.ok(T.strikes[0].head); f.tick(1.7); assert.deepEqual(g.hits, ['燭龍分身']);
  T.headN = 2; T.headT = .01; const was = T.singers[0].hp; f.tick(1.9); assert.ok(T.singers[0].hp < was);
});

test('獸魂碑：亮的三座補共鳴，有冷卻；另外兩座沒有', () => {
  const f = fixture(), { T, g } = f; f.enter('midS', 96.5, 126.2); f.tick(1); assert.equal(g.meter, T.data.steles.meter); f.tick(2); assert.equal(g.meter, T.data.steles.meter); g.party.place(99, 132.4); f.tick(1); assert.equal(g.meter, T.data.steles.meter);
});

test('倒懸的城市：先有箭頭才拉人，撞牆只扣一次且不致死；拿到碎片就停', () => {
  const f = fixture(), { T, g, s } = f; f.enter('secret', 5, 54); assert.equal(g.foes.filter(x => x.id === 'enemy05').length, 4); f.tick(T.data.flip.first + .2); assert.equal(T.flip.state, 'warn'); assert.equal(f.h.x, 5); f.tick(1.3); assert.ok(f.h.x > 5.2);
  f.h.x = 9.4; const hp = f.h.hp = 9; f.tick(1.2); assert.ok(f.h.hp < hp && f.h.hp >= 1); f.h.hp = 1; f.tick(20); assert.equal(f.h.hp, 1); s.pickups.find(p => p.kind === 'shard').got = true; f.tick(.1); assert.equal(T.flip.state, 'idle');
});

test('燭龍三階段：白晝、黑夜、每 8 秒交替；第三階段導管倒下、外圈轉動；夜行突襲只在黑夜', () => {
  const f = fixture(), { T, g, s } = f; f.enter('boss', 104, 92.4); const b = s.boss; f.tick(20); assert.ok(T.day); assert.ok(!T.soon);
  const pick = Foe.prototype.pick, foe = { def: { isBoss: true, phases: [{ moves: ['a'] }], attacks: [{ id: 'a', nightOnly: true, telegraph: { shape: 'circle', r: 3 } }] }, phase: 0, cds: {}, g: { stage: { tides: T } }, reachOf: () => 9 }; assert.equal(pick.call(foe, 2), null); 
  b.phase = 1; f.tick(.5); assert.ok(T.soon && T.day, '入夜前先預警'); f.tick(2.5); assert.ok(!T.day); assert.equal(pick.call(foe, 2).id, 'a'); f.tick(20); assert.ok(!T.day);
  assert.ok(T.solid(111.7, 84.45, .4, f.h)); b.phase = 2; f.tick(.1); assert.equal(T.strikes.length, 6); assert.ok(!T.solid(111.7, 84.45, .4, f.h)); const n = T.turns; f.tick(24.2); assert.equal(T.turns - n, 3);
  g.party.place(104, 92); T.left = 6; const x = f.h.x; f.tick(1); assert.ok(Math.abs(f.h.x - x) > 1.2, '外圈帶著人走'); b.down = true; f.tick(4); assert.ok(T.day, '倒地後回到白晝');
});

test('白芷的治療碰到燭龍三次，人性浮現；其他人不算', () => {
  const f = fixture(), { T, s } = f; f.enter('boss', 104, 92.4); const b = s.boss, near = id => ({ id, x: b.x, z: b.z + 2 }); T.purify(near('yueli'), 4); assert.equal(T.purified, 0); for (let i = 0; i < 4; i++) T.purify(near('baizhi'), 4); assert.equal(T.purified, 3); assert.equal(b.vuln.mul, b.def.awaken.humanity.reward.dmgTakenMul);
});

test('喚醒燭龍後進第五場決戰；全滅重來時共鳴台與首領重置、鑰匙與沈霆保留', () => {
  const f = fixture(), { T, s, g } = f; f.winch(); f.sing(); f.enter('midS'); f.clear(); f.enter('rest'); assert.equal(T.goalRoom(), 'boss'); assert.ok(g.beats.includes('oath'));
  f.enter('boss', 104, 92.4); s.boss.phase = 2; f.tick(9); s.respawnAt('rest'); assert.ok(T.day && !T.fallen && !T.strikes.length); assert.ok(s.keys.has('shenting')); assert.equal(T.winch, T.data.winch.sec); assert.equal(T.heart, T.data.heart.sec); assert.equal(g.joined.length, 1);
  f.enter('boss', 104, 92.4); assert.ok(g.beats.includes('boss_intro')); s.awakenFoe = s.boss; s.awaken(); assert.equal(g.duel, '5-2');
  const src = readFileSync(new URL('../../js/core/game.js', import.meta.url), 'utf8'); assert.match(src, /'5-2': 5/);
  assert.deepEqual(RING_BEATS.after_duel.filter(x => /^cg/.test(x)), ['cg17', 'cg18', 'cg19']); assert.ok(STORY_CHAPTER_REVIEW['5-2']);
});

test('5-2 三語文字齊全，參數一致', () => {
  const code = ['js/world/rings.js', 'js/world/sky.js'].map(p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8')).join(''), zh = readJson('i18n/zh-Hant.json');
  const used = [...code.matchAll(/'((?:ring|eye)\.[\w.]*\w)'/g)].map(m => m[1]), made = [...['outerN', 'midE', 'midS', 'rest', 'boss', 'dragon.0', 'dragon.1', 'dragon.2', 'revive.baizhi', 'revive.yueli'].map(x => 'ring.obj.' + x), 'ring.hushed.baizhi', 'ring.hushed.yueli', 'ring.push.hold', 'ring.dawn', 'ring.dusk', 'grant.ring1', 'grant.shenting'];
  for (const k of [...used, ...made]) assert.ok(zh[k], k); for (const l of ['en', 'ja']) { const d = readJson(`i18n/${l}.json`); for (const k of Object.keys(zh).filter(k => k.startsWith('ring.'))) { assert.ok(d[k], l + k); assert.deepEqual((d[k].match(/\{\w+\}/g) ?? []).sort(), (zh[k].match(/\{\w+\}/g) ?? []).sort(), k); } }
});
