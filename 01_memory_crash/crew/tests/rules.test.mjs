import test from 'node:test';
import assert from 'node:assert/strict';
import { Board, Combo, clearScore, stars } from '../js/rules.js';
import { LEVELS, CHAPTER, recallMax, endlessRound } from '../js/levels.js';

const make = (rows, mode = 'swap') => { const b = new Board({ side: rows.length, colors: 6, mode, seed: 1 }); b.cells = rows.join('').split('').map(c => c === '.' ? null : { id: b.nextId++, c: +c, k: null }); b.under.fill(null); return b; };

test('滑動關開局沒有現成連線且至少有一步可走', () => { for (let s = 0; s < 200; s++) { const b = new Board({ side: 7, colors: 5, mode: 'swap', seed: s }); assert.equal(b.runs().length, 0); assert.ok(b.hint()); } });
test('四連留下直線道具，五連留下同色全清，轉角留下範圍爆破', () => {
  assert.equal(make(['0000', '1212', '2121', '1212']).matches()[0].make.k, 'row');
  assert.equal(make(['00000', '12121', '21212', '12121', '21212']).matches()[0].make.k, 'color');
  assert.equal(make(['0001', '0212', '0121', '1212']).matches()[0].make.k, 'blast');
});
test('點擊關依數量給道具', () => { const r = () => .1; assert.deepEqual([4, 5, 7, 9].map(n => Board.tapPower(n, r)), [null, 'row', 'blast', 'color']); });
test('只有親手消除會踩到地雷；道具會拆除，連鎖不影響', () => {
  for (const [how, mines, disarmed, left] of [['own', 1, 0, null], ['power', 0, 1, null], ['chain', 0, 0, 'mine']]) {
    const b = make(['000', '121', '212']); b.under[1] = 'mine'; const r = b.clear([0, 1, 2], how);
    assert.equal(r.mines.length, mines); assert.equal(r.disarmed.length, disarmed); assert.equal(b.under[1], left);
  }
});
test('寶物固定在格子上，任何方式消除都會挖到', () => { for (const how of ['own', 'power', 'chain']) { const b = make(['000', '121', '212']); b.under[2] = 'treasure'; assert.equal(b.clear([0, 1, 2], how).treasures.length, 1); assert.equal(b.under[2], null); } });
test('旁邊消除會拆掉限時炸彈，且不會踩到炸彈底下的地雷', () => { const b = make(['000', '121', '212']); b.cells[4] = { id: 99, c: -1, k: 'bomb', t: 5 }; b.under[4] = 'mine'; const r = b.clear([0, 1, 2], 'own'); assert.deepEqual(r.defused, [4]); assert.equal(r.mines.length, 0); assert.equal(b.under[4], 'mine'); });
test('掉落後補滿且沒有遺漏', () => { const b = make(['012', '...', '345']); b.fall(); assert.ok(b.cells.every(Boolean)); assert.deepEqual([3, 4, 5].map(i => b.cells[i].c), [0, 1, 2]); });
test('道具互相引爆', () => { const b = make(['0123', '1230', '2301', '3012']); b.cells[0] = { id: 90, c: -1, k: 'row' }; b.cells[2] = { id: 91, c: -1, k: 'col' }; const f = b.fire([0]); assert.equal(f.beams.length, 2); assert.equal(f.cells.length, 7); });
test('旋轉四次回到原位', () => { const b = new Board({ side: 6, colors: 5, mode: 'recall', seed: 3 }); const before = b.cells.map(g => g.id); for (let k = 0; k < 4; k++) b.rotate(); assert.deepEqual(b.cells.map(g => g.id), before); });
test('記憶序列不重複，兩色至少各一顆', () => { for (let s = 0; s < 100; s++) { const q = new Board({ side: 6, colors: 5, mode: 'recall', seed: s }).sequence(5, true); assert.equal(new Set(q.map(x => x.i)).size, 5); assert.ok(q.filter(x => !x.tone).length >= 2 && q.some(x => x.tone)); } });
test('同色加兩格，滿十進入狂熱，時間到結束', () => { const c = new Combo(); let hits = 0; while (!c.hit(1)) hits++; assert.equal(hits, 5); assert.ok(c.frenzy > 0); assert.equal(c.tick(99), 'end'); c.hit(1); assert.equal(c.tick(99), 'lost'); assert.equal(c.n, 0); });
test('洗牌後一定有步可走', () => { for (const mode of ['tap', 'swap']) for (let s = 0; s < 60; s++) { const b = new Board({ side: 7, colors: 5, mode, seed: s }); assert.ok(b.shuffle()); assert.ok(b.cells.every(Boolean)); } });
test('地雷不放角落，藏的數量正確', () => { for (let s = 0; s < 100; s++) { const b = new Board({ side: 7, colors: 5, mode: 'tap', seed: s }); b.hide('mine', 3); b.hide('treasure', 5); assert.equal(b.under.filter(u => u === 'mine').length, 3); assert.equal(b.under.filter(u => u === 'treasure').length, 5); for (const i of [0, 6, 42, 48]) assert.notEqual(b.under[i], 'mine'); } });
test('分數與星等', () => { assert.ok(clearScore(6) > 2 * clearScore(3)); assert.equal(clearScore(3, 1, true), 60); assert.deepEqual([0, 10, 20].map(s => stars(s, [10, 20])), [1, 2, 3]); assert.equal(endlessRound(0).len, 3); });

test('點擊關少於三顆不能消，提示也不會給', () => {
  const b = make(['0012', '3451', '2345', '5123'], 'tap'); assert.equal(b.group(0).length, 2); assert.equal(b.moves().length, 0); assert.equal(b.hint(), null);
  for (let s = 0; s < 100; s++) { const q = new Board({ side: 7, colors: 4, mode: 'tap', seed: s }); assert.ok(q.moves().every(m => m.cells.length >= 3)); assert.ok(q.hint()); }
});
test('冰封的水晶不能點、不能換、不算連線，旁邊消除才解凍', () => {
  const b = make(['0001', '2345', '3451', '4512']); b.cells[2].ice = true; assert.equal(b.runs().length, 0); assert.equal(b.group(2).length, 0); assert.equal(b.canSwap(2, 3), false);
  const r = b.clear([0, 1], 'own'); assert.deepEqual(r.thawed, [2]); assert.equal(b.cells[2].ice, false);
});
test('上鎖的寶物要消兩次', () => { const b = make(['000', '121', '212']); b.under[1] = 'treasure'; b.lock(1); const a = b.clear([0, 1, 2], 'own'); assert.deepEqual([a.unlocked.length, a.treasures.length, b.under[1]], [1, 0, 'treasure']); b.fall(); assert.equal(b.clear([1], 'chain').treasures.length, 1); });
test('冰封後與旋轉後都還有步可走，旋轉不會多出連線', () => { for (const mode of ['tap', 'swap']) for (let s = 0; s < 80; s++) { const b = new Board({ side: 7, colors: mode === 'tap' ? 4 : 5, mode, seed: s }); b.freeze(9); assert.equal(b.cells.filter(g => g.ice).length > 5, true); assert.ok(b.hint()); b.rotate(); assert.ok(b.hint()); if (mode === 'swap') assert.equal(b.runs().length, 0); } });
test('六十關：五章十二關、三種玩法輪流、目標都做得到', () => {
  assert.equal(LEVELS.length, 60); assert.equal(CHAPTER, 12);
  LEVELS.forEach((L, i) => {
    assert.equal(L.mode, ['recall', 'tap', 'swap'][i % 3]); assert.ok(L.marks[0] < L.marks[1]); assert.ok(!L.locked || L.locked <= L.treasure);
    if (L.mode === 'recall') { assert.ok(L.marks[1] < recallMax(L)); for (const r of L.rounds) assert.ok(r.len >= 3 && !(r.two && r.reverse)); } else assert.ok(L.moves >= 8 && L.moves < 60);
  });
});
