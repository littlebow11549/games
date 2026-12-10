import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkDungeon} from './dungeon-check.mjs';

const example = JSON.parse(fs.readFileSync(new URL('../../.claude/skills/game-workflow/templates/dungeon-example.json', import.meta.url)));

test('the sandbox dungeon example passes every depth rule', () => {
  const r = checkDungeon(example);
  assert.deepEqual(r.problems, []);
  assert.equal(r.stats.loops, 2);
  assert.deepEqual(r.stats.criticalPath, ['start', 'gen_a', 'mid', 'central', 'gen_b', 'lift']);
});

test('a corridor that runs straight to the end fails', () => {
  const ids = ['s', 'a', 'b', 'c', 'd', 'e'];
  const linear = {start: 's', goal: 'e', rooms: ids.map((id, i) => ({id, type: i ? 'combat' : 'start', x: i * 20, y: 0, w: 12, h: 12})),
    links: ids.slice(1).map((id, i) => ({a: ids[i], b: id}))};
  const r = checkDungeon(linear);
  assert.equal(r.pass, false);
  assert.ok(r.problems.some(p => p.includes('loops 0')));
  assert.ok(r.problems.some(p => p.includes('gated by 0 key')));
});

test('a key behind its own door is reported as a soft-lock', () => {
  const d = structuredClone(example);
  d.links.find(l => l.a === 'central' && l.b === 'gen_b').needs = ['power_b'];
  const r = checkDungeon(d);
  assert.ok(r.problems.some(p => p.includes('soft-lock')));
});

test('a one-way drop into a dead end is reported as a trap', () => {
  const d = structuredClone(example);
  d.rooms.push({id: 'pit', type: 'combat', x: 90, y: 60, w: 10, h: 10});
  d.links.push({a: 'vault', b: 'pit', oneWay: true});
  const r = checkDungeon(d);
  assert.ok(r.problems.some(p => p.includes('trapped in: pit')));
});
