import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CARDS, GROUPS, POINTS, NONE, cleanBoons, count, owed, deal, take, effects, separateRecords } from '../js/boons.js';
import { RunRecords } from '../js/run-records.js';
import { createBond } from '../js/companion-assist.js';

test('nine cards, three groups, every word in three languages', () => {
  assert.equal(Object.keys(CARDS).length, 9);
  for (const g of Object.keys(GROUPS)) assert.equal(Object.values(CARDS).filter(c => c.group === g).length, 3);
  for (const c of Object.values(CARDS)) { assert.equal(c.how.length, c.max); for (const l of [c.name, ...c.how]) { assert.equal(l.length, 3); assert.ok(l.every(Boolean)); } }
});
test('every deal offers three different cards that can still be taken, one per group while it lasts', () => {
  for (let run = 0; run < 400; run++) {
    const b = cleanBoons(null);
    for (const at of POINTS) {
      const ids = deal(b); assert.equal(new Set(ids).size, 3);
      for (const id of ids) assert.ok((b.picks[id] || 0) < CARDS[id].max);
      const groups = Object.keys(GROUPS).filter(g => Object.keys(CARDS).some(id => CARDS[id].group === g && (b.picks[id] || 0) < CARDS[id].max));
      for (const g of groups) assert.ok(ids.some(id => CARDS[id].group === g));
      take(b, ids[run % 3], at);
    }
    assert.equal(count(b), 4); assert.equal(owed(b, POINTS), null);
  }
});
test('a finished region owes exactly one pick, in order, and a closed page keeps the same offer', () => {
  const b = cleanBoons(null); assert.equal(owed(b, ['1-0', '1-1']), null); assert.equal(owed(b, ['1-4']), '1-4');
  b.offer = { at: '1-4', ids: deal(b) }; assert.deepEqual(cleanBoons(JSON.parse(JSON.stringify(b))), b);
  take(b, b.offer.ids[0], '1-4'); assert.equal(b.offer, null); assert.equal(owed(b, ['1-4', '2-1']), null); assert.equal(owed(b, ['1-4', '2-2', '3-4']), '2-2');
});
test('broken saves never break the game', () => {
  for (const raw of [undefined, null, 3, 'x', { picks: { nope: 4, dash: 99, thick: -1, split: '1' }, at: ['9-9', '1-4', '1-4'], offer: { at: '1-4', ids: ['nope', 'dash', 'thick'] } }, { picks: null, at: 'x', offer: 5 }, { picks: { constructor: 2 } }]) {
    const b = cleanBoons(raw); assert.ok(Object.entries(b.picks).every(([id, n]) => n >= 1 && n <= CARDS[id].max)); assert.equal(b.offer, null); effects(b);
  }
});
test('effects are the numbers on the cards', () => {
  assert.equal(effects(cleanBoons(null)), NONE);
  const e = effects({ picks: { dash: 2, split: 2, quake: 2, thick: 1, breath: 1, quick: 1, longer: 1, pocket: 1, bond: 1 } });
  assert.deepEqual({ ...e }, { dash: 2, split: 5, quake: 1.5, hurt: .88, heal: .2, dodge: .75, extra: 4, items: 2, bond: 1.25 });
  assert.equal(effects({ picks: { split: 1 } }).split, 3); assert.equal(effects({ picks: { quake: 1 } }).quake, 1.25);
});
test('runs with cards never touch the old tables', () => {
  const data = new Map(), store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }; let on = false;
  const runs = separateRecords(new RunRecords(store), () => on);
  runs.start(0, 1); runs.tick(50); assert.equal(runs.clear(0, false).rank, 1);
  on = true; runs.start(1, 1); runs.tick(40); const stage = runs.clear(1, true); assert.equal(stage.ranked, false); assert.equal(stage.boons, true);
  assert.equal(runs.result.ranked, true, 'the journey itself still ranks'); assert.equal(runs.result.seconds, 90);
  assert.deepEqual([...data.keys()].sort(), ['braveguy.records.v2.stage.1.0', 'braveguy.records.v4.total.1']);
  on = false; runs.reset(); runs.start(0, 1); runs.tick(80); runs.clear(0, true);
  assert.ok(data.has('braveguy.records.v3.total.1'), 'time attack without cards keeps the old table');
});
test('a faster bond scales gains, not losses', () => {
  const b = createBond(); b.gain = 1.25; b.add('hit', 40); assert.equal(b.value, 50); b.add('hurt'); assert.equal(b.value, 45);
});
test('the cards are in the release; review pages stay free of them unless asked', () => {
  const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.match(main, /const BOONS_ON = DEV_ALL \? pickParam === 'on' : pickParam !== 'off'/); assert.match(main, /const journey = BOONS_ON && selectedCharacter === 'brave'/);
  assert.match(main, /if \(BOONS_ON\) import\('\.\/pick-check\.js/); assert.doesNotMatch(main, /^import .*pick-check/m);
});
