// 祝福規則（blessings.json）：三選一、稀有度、疊加、欄位互斥、上限、雙精靈和鳴。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

const { BlessingState } = await import('../../js/combat/blessings.js');
const D = readJson('data/combat/blessings.json');
const seeded = (seed = 7) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const mk = (seed) => new BlessingState(D, seeded(seed));
const card = (s, id, rarity = 'common') => s.makeCard(s.byId.get(id), rarity);

test('三選一：三張卡、來自不同精靈、房間 pool 的精靈優先', () => {
  const s = mk(); const pool = ['bless01', 'bless05', 'bless03'];
  for (let i = 0; i < 40; i++) {
    const c = s.offer(pool); assert.equal(c.length, 3);
    assert.equal(new Set(c.map((x) => x.spiritId)).size, 3);
    assert.deepEqual(c.map((x) => x.spiritId).sort(), [...pool].sort());
  }
});

test('pool 不足 3 隻時從其他精靈補滿', () => {
  const c = mk().offer(['bless02']); assert.equal(c.length, 3);
  assert.equal(c[0].spiritId, 'bless02'); assert.equal(new Set(c.map((x) => x.spiritId)).size, 3);
});

test('稀有度：值為 0 的稀有度不出現（bless03_c 只有傳說、bless02_a 不出一般）', () => {
  const s = mk(3);
  for (let i = 0; i < 60; i++) {
    assert.equal(s.rollRarity(s.byId.get('bless03_c')), 'legendary');
    assert.notEqual(s.rollRarity(s.byId.get('bless02_a')), 'common');
  }
});

test('稀有度權重 70／25／5，房間強度高於 3 時傳說權重加 2', () => {
  const s = mk(11), b = s.byId.get('bless01_a'), n = 6000, cnt = { common: 0, rare: 0, legendary: 0 };
  for (let i = 0; i < n; i++) cnt[s.rollRarity(b)]++;
  assert.ok(Math.abs(cnt.common / n - 0.7) < 0.03 && Math.abs(cnt.rare / n - 0.25) < 0.03 && Math.abs(cnt.legendary / n - 0.05) < 0.02, JSON.stringify(cnt));
  const hi = { common: 0, rare: 0, legendary: 0 };
  for (let i = 0; i < n; i++) hi[s.rollRarity(b, { intensity: 5 })]++;
  assert.ok(hi.legendary > cnt.legendary * 1.4, '強度 5 傳說權重 5+4=9');
});

test('金庫房最低稀有（vaultMinRarity）', () => {
  const s = mk(5);
  for (let i = 0; i < 50; i++) for (const b of ['bless01_a', 'bless04_b']) assert.notEqual(s.rollRarity(s.byId.get(b), { minRarity: D.rarity.vaultMinRarity }), 'common');
});

test('卡片數值＝稀有度基礎值，描述代入 {v}', () => {
  const s = mk(); const c = card(s, 'bless01_a', 'rare');
  assert.equal(c.value, 45); assert.ok(c.desc.includes('+45%')); assert.equal(c.level, 1);
});

test('疊加：同一個祝福再選到 = 等級 +1（最多 3），數值＝基礎 + perLevel×(等級−1)', () => {
  const s = mk();
  s.pick(card(s, 'bless01_a')); assert.equal(s.v('bless01_a'), 30);
  s.pick(card(s, 'bless01_a')); assert.equal(s.level('bless01_a'), 2); assert.equal(s.v('bless01_a'), 40);
  s.pick(card(s, 'bless01_a')); assert.equal(s.level('bless01_a'), 3); assert.equal(s.v('bless01_a'), 50);
  s.pick(card(s, 'bless01_a')); assert.equal(s.level('bless01_a'), 3, '上限 3');
});

test('更高稀有度：保留等級、換成高稀有度基礎值', () => {
  const s = mk();
  s.pick(card(s, 'bless01_a')); s.pick(card(s, 'bless01_a'));
  const up = card(s, 'bless01_a', 'rare'); assert.equal(up.level, 2);
  s.pick(up); assert.equal(s.level('bless01_a'), 2); assert.equal(s.v('bless01_a'), 45 + 10);
  s.pick(card(s, 'bless01_a', 'common')); assert.equal(s.owned.get('bless01_a').rarity, 'rare', '低稀有度不降級');
});

test('欄位互斥：attack／skill／dodge／tagIn／ult 只能有一個，選新的取代舊的並在卡上標出', () => {
  const s = mk();
  s.pick(card(s, 'bless01_a')); // attack
  const n = card(s, 'bless02_b'); // 另一個 attack
  assert.deepEqual(n.replaces, { id: 'bless01_a', name: s.byId.get('bless01_a').nameZh });
  assert.equal(s.pick(n).replaced, 'bless01_a');
  assert.ok(!s.has('bless01_a') && s.has('bless02_b'));
  s.pick(card(s, 'bless01_b')); s.pick(card(s, 'bless04_a')); // dodge 互斥
  assert.ok(!s.has('bless01_b') && s.has('bless04_a'));
});

test('被動可以同時有多個，不同欄位互不取代', () => {
  const s = mk();
  for (const id of ['bless01_c', 'bless04_b', 'bless05_b', 'bless08_c']) s.pick(card(s, id));
  assert.equal(s.ids.length, 4);
});

test('數值類別上限：受傷減免 0.3、移動 0.3、冷卻 0.5、持續傷害減免 1.0', () => {
  const s = mk();
  s.pick(card(s, 'bless08_c', 'legendary')); assert.ok(Math.abs(s.dmgTakenMul() - 0.88) < 1e-9);
  s.owned.get('bless08_c').level = 3; assert.ok(s.dmgTakenMul() >= 0.7 - 1e-9);
  s.pick(card(s, 'bless04_b', 'legendary')); s.pick(card(s, 'bless02_c', 'legendary'));
  assert.ok(s.moveBonus(true) <= 0.3 + 1e-9 && s.moveBonus(false) < s.moveBonus(true) + 1e-9);
  s.pick(card(s, 'bless04_c', 'legendary')); assert.equal(s.dotMul(), 0, '傳說 100% 免疫');
  s.pick(card(s, 'bless05_b', 'legendary')); assert.ok(Math.abs(s.cdr('switch') - 0.5) < 1e-9);
});

test('雙精靈和鳴：兩隻精靈各有一個祝福後，以傳說卡出現在三選一', () => {
  const s = mk(2);
  assert.ok(!s.offer(['bless01', 'bless08', 'bless02']).some((c) => c.duo));
  s.pick(card(s, 'bless01_a')); s.pick(card(s, 'bless08_c'));
  const c = s.offer(['bless03', 'bless04', 'bless05']);
  const duo = c.find((x) => x.duo); assert.ok(duo); assert.equal(duo.id, 'duo01'); assert.equal(duo.rarity, 'legendary');
  assert.equal(c.length, 3); s.pick(duo); assert.ok(s.has('duo01'));
  assert.ok(!s.offer(['bless03', 'bless04', 'bless05']).some((x) => x.id === 'duo01'), '拿過就不再出現');
});

test('clear 清空；卡片附角色技能互動說明', () => {
  const s = mk(); s.pick(card(s, 'bless01_a')); s.clear(); assert.equal(s.ids.length, 0);
  const c = card(s, 'bless02_b'); assert.ok(c.interactions.some((x) => x.skill === 'shenting_chain'));
});
