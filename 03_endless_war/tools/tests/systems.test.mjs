// 難度、失控度、祝福效果掛鉤、召喚與喚醒資料、存檔設定。用最小的假 Game 驗證數值，整合行為由 slice-smoke 覆蓋。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

await import('../../js/version.js');
const { getDifficulty, maxConcurrent, wipeAction, LEVELS } = await import('../../js/combat/difficulty.js');
const { Overdrive } = await import('../../js/combat/overdrive.js');
const { BlessFx } = await import('../../js/combat/bless-fx.js');
const { BlessingState } = await import('../../js/combat/blessings.js');
const { Save } = await import('../../js/core/save.js');
const { setDict } = await import('../../js/core/i18n.js');
setDict(readJson('i18n/zh-Hant.json'));
const D = readJson('data/combat/difficulty.json'), ENC = readJson('data/combat/encounters.json'), RES = readJson('data/combat/resonance.json'), BLESS = readJson('data/combat/blessings.json'), BOSS = readJson('data/combat/bosses.json');

test('難度：三個等級的倍率、全滅規則、同時上場數都照 difficulty.json', () => {
  assert.deepEqual(LEVELS, Object.keys(D.levels));
  const e = getDifficulty(D, 'easy'), n = getDifficulty(D, 'normal'), h = getDifficulty(D, 'hard');
  assert.ok(e.enemyHp < n.enemyHp && n.enemyHp < h.enemyHp); assert.ok(e.enemyDmg < n.enemyDmg && n.enemyDmg < h.enemyDmg);
  assert.ok(e.windupMul > n.windupMul && n.windupMul > h.windupMul);
  assert.equal(getDifficulty(D, 'bogus').id, 'normal', '未知難度退回預設');
  assert.deepEqual([e, n, h].map(wipeAction), ['room', 'checkpoint', 'stage']);
  assert.equal(maxConcurrent(ENC, 2, n), 8); assert.equal(maxConcurrent(ENC, 2, e), 6); assert.equal(maxConcurrent(ENC, 2, h), 10);
});

test('存檔：難度、靜音、音量預設值與舊存檔補欄位', () => {
  const mem = {}; const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const s = new Save(false, st);
  assert.equal(s.data.settings.difficulty, 'normal'); assert.equal(s.data.settings.muted, false); assert.equal(s.data.settings.bgmVolume, 0.8);
  s.data.settings.difficulty = 'hard'; s.data.settings.muted = true; s.flush();
  const r = new Save(false, st); assert.equal(r.data.settings.difficulty, 'hard'); assert.equal(r.data.settings.muted, true);
  mem['endless_war.save.v1'] = JSON.stringify({ version: 1, settings: { difficulty: 'easy' }, cleared: ['1-1'] });
  const old = new Save(false, st); assert.equal(old.data.settings.difficulty, 'easy'); assert.equal(old.data.settings.sfxVolume, 0.9, '舊存檔補上新欄位');
  assert.ok(old.bondUnlocked('bond_weiyan_shenting')); assert.ok(!old.bondUnlocked('bond_weiyan_baizhi'));
  old.unlockSummon('summon_zhuyan'); old.unlockSummon('summon_zhuyan'); assert.deepEqual(old.data.summons.unlocked, ['summon_zhuyan']);
  assert.ok(new Save(true, st).bondUnlocked('bond_weiyan_baizhi'), '評測模式全開');
});

const heroes = ['weiyan', 'shenting', 'baizhi'].map((id) => ({ id, hp: 100, maxHp: 100, alive: true, def: { stats: { hp: 100 } } }));
const fakeG = (extra = {}) => {
  const party = { heroes, active: heroes[0], idx: 0, iframe: 0, dodge: null, heal(h, a) { h.hp += a; }, move() {} };
  return { data: { resonance: RES, blessings: BLESS }, party, dev: {}, stage: null, time: 0, hud: { banner() {}, toast() {} }, audio: null, mods: { dmgMul: 1 }, foes: [], fx: { telegraph: () => ({ remove() {} }), ring() {}, disc() {}, bolt() {} }, canWalk: () => true, addMeter() {}, ...extra };
};

test('失控度：區間倍率、增減、失控 6 秒後回到 40', () => {
  const g = fakeG(); const od = new Overdrive(g);
  assert.equal(od.mods(heroes[0]).dmgMul, 1);
  od.v.weiyan = 55; assert.equal(od.mods(heroes[0]).dmgMul, 1.1); od.v.weiyan = 85; assert.deepEqual(od.mods(heroes[0]), { dmgMul: 1.25, takenMul: 1.15 });
  od.v.weiyan = 0; od.gain('weiyan', 25); assert.equal(od.v.weiyan, 25);
  od.gain('shenting', 10); assert.equal(od.v.shenting, 0, '只有場上隊員累積');
  od.v.weiyan = 90; od.gain('weiyan', 10); assert.ok(od.berserk); assert.ok(od.locked); assert.ok(od.switchLocked); assert.equal(od.moveMul, 0.5);
  assert.deepEqual(od.mods(heroes[0]), { dmgMul: 1.4, takenMul: 1.2 });
  od.update(3.1); assert.ok(!od.switchLocked && od.locked); od.update(3); assert.ok(!od.berserk); assert.equal(od.v.weiyan, 40);
});

test('失控度：場下每秒 -4、場上閒置 -1.5、低血量 +2、共鳴溢出 ×0.5、沈霆倍率 1.25 與問號顯示', () => {
  const g = fakeG(); const od = new Overdrive(g);
  od.v.shenting = 40; od.v.weiyan = 40; od.update(1);
  assert.equal(od.v.shenting, 36); assert.equal(od.v.weiyan, 38.5);
  heroes[0].hp = 20; const w = od.v.weiyan; od.update(1); assert.ok(od.v.weiyan > w - 1.5 + 1.9); heroes[0].hp = 100;
  od.v.weiyan = 0; od.overflow(10); assert.equal(od.v.weiyan, 5);
  g.party.active = heroes[1]; od.v.shenting = 0; od.gain('shenting', 20); assert.equal(od.v.shenting, 25); g.party.active = heroes[0];
  assert.ok(od.hidden('shenting', '1-2')); assert.ok(!od.hidden('shenting', '3-1')); assert.ok(!od.hidden('weiyan', '1-1'));
  od.v.baizhi = 70; od.purify(40); assert.equal(od.v.baizhi, 30);
});

test('祝福效果：傷害修正、閃避三連長躍、致命傷保命、五羽、水脊擋彈', () => {
  const g = fakeG({ bless: new BlessingState(BLESS) }); const bf = new BlessFx(g);
  const give = (id, r = 'common') => g.bless.pick(g.bless.makeCard(g.bless.byId.get(id), r));
  const foe = { wet: 0, marked: 0 };
  give('bless01_a'); assert.equal(bf.dealMod(foe, { lastHit: true }).mul, 1.3); assert.equal(bf.dealMod(foe, {}).mul, 1);
  give('bless01_c'); assert.equal(bf.dealMod(foe, {}).add, 40); assert.equal(bf.dealMod(foe, {}).add, 0, '8 秒內只追加一次'); bf.update(8.1); assert.equal(bf.dealMod(foe, {}).add, 40);
  give('bless01_b'); const m = [0, 1, 2].map((i) => { g.time = i * 0.5; const r = bf.dodgeStart(heroes[0]); bf.dodgeEnd(heroes[0]); return r; });
  assert.equal(m[0].iframeAdd, 0); assert.equal(m[2].iframeAdd, 0.2); assert.ok(m[2].distMul > m[0].distMul);
  give('bless03_c', 'legendary'); const hh = heroes[0]; hh.hp = -5;
  assert.equal(bf.rescue(hh), true); assert.ok(hh.hp >= 1); hh.hp = -5; assert.equal(bf.rescue(hh), false, '每房一次'); bf.roomEnter(); hh.hp = -5; assert.equal(bf.rescue(hh), true);
  give('bless07_b'); hh.hp = -1; assert.equal(bf.rescue(hh), true, '鯥復活'); assert.ok(hh.hp >= 20); hh.hp = -1; assert.equal(bf.rescue(hh), false, '每個副本一次');
  give('bless08_a'); for (const k of ['atk', 'skill', 'dodgeSkill', 'tagin']) bf.feather(k); assert.equal(bf.featherBonus, 0); bf.feather('ult'); assert.equal(bf.featherBonus, 100);
  assert.equal(bf.dealMod(foe, {}).add >= 100, true); assert.equal(bf.featherBonus, 0);
  give('bless02_a', 'rare'); bf.skillCast({ slot: 'tap' }, { x: 0, z: 0, face: { x: 0, z: 1 }, id: 'weiyan' });
  assert.equal(bf.ridges.length, 1); assert.equal(bf.absorbs({ x: 0, z: 2, r: 0.2 }), true); assert.equal(bf.absorbs({ x: 0, z: 9, r: 0.2 }), false);
  bf.update(4.1); assert.equal(bf.ridges.length, 0);
});

test('祝福效果：技能互動（沈霆連鎖打濕潤敵人 +35%）、最大 HP、受傷減免、標記', () => {
  const g = fakeG({ bless: new BlessingState(BLESS) }); const bf = new BlessFx(g); const give = (id, r = 'common') => g.bless.pick(g.bless.makeCard(g.bless.byId.get(id), r));
  give('bless02_b'); const foe = { wet: 0, wetSlow: 0, marked: 0, stun: 0 };
  assert.equal(bf.dealMod(foe, { skillId: 'shenting_chain' }).mul, 1);
  bf.afterHit(foe, {}, heroes[1]); assert.ok(foe.wet > 0); assert.equal(foe.wetSlow, 0.1);
  assert.ok(Math.abs(bf.dealMod(foe, { skillId: 'shenting_chain' }).mul - 1.35) < 1e-9);
  heroes[0].hp = 100; give('bless05_c'); bf.refresh(); assert.equal(heroes[0].maxHp, 110); assert.equal(heroes[0].hp, 110, '最大 HP 增加的部分一併補上');
  give('bless03_d'); bf.afterHit(foe, { skill: true }, heroes[0]); assert.ok(foe.marked > 0);
  assert.ok(bf.dealMod(foe, { tagIn: true }).mul >= 1.15);
});

test('召喚與喚醒資料：朱厭可喚醒、有召喚技參數；小型巨獸與藏鏡者不可喚醒', () => {
  const z = BOSS.bosses.find((b) => b.id === 'beast01');
  assert.equal(z.awaken.holdSec, 1.5); assert.equal(z.awaken.input, 'interact');
  assert.equal(z.summon.id, 'summon_zhuyan'); assert.deepEqual([z.summon.params.slams, z.summon.params.r, z.summon.params.dmg, z.summon.params.windup], [3, 3.6, 90, 0.55]);
  assert.equal(z.summon.cd, 45); assert.equal(z.summon.unlock, '1-2');
  assert.equal(BOSS.minibosses[0].awaken, null); assert.equal(BOSS.bosses.find((b) => b.id === 'beast06').awaken, null);
});

test('合力技資料：weiyan_shenting 開局解鎖，其餘等劇情', () => {
  const b = RES.bonds.list.find((x) => x.id === 'bond_weiyan_shenting');
  assert.deepEqual(b.unlock, { stage: '1-1', event: 'start' }); assert.equal(RES.bonds.trigger.windowAfterTagInSec, 2); assert.equal(RES.bonds.trigger.meterCost, 100);
  assert.ok(RES.bonds.list.filter((x) => x.id !== b.id).every((x) => x.unlock.stage !== '1-1'));
});
