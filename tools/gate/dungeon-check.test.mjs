import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkDungeon, checkSeries} from './dungeon-check.mjs';

const example = JSON.parse(fs.readFileSync(new URL('../../.claude/skills/game-workflow/templates/dungeon-example.json', import.meta.url)));

test('the format example passes every depth rule', () => {
  const r = checkDungeon(example);
  assert.deepEqual(r.problems, []);
  assert.equal(r.stats.loops, 2);
  assert.deepEqual(r.stats.criticalPath, ['start', 'gen_a', 'mid', 'central', 'gen_b', 'lift']);
});

test('a corridor that runs straight to the end fails', () => {
  const ids = ['s', 'a', 'b', 'c', 'd', 'e'];
  const linear = {...example, start: 's', goal: 'e', rooms: ids.map((id, i) => ({id, type: i ? 'combat' : 'start', purpose: 'x', x: i * 20, y: 0, w: 12, h: 12})),
    links: ids.slice(1).map((id, i) => ({a: ids[i], b: id})), design: {...example.design, beats: []}};
  const r = checkDungeon(linear);
  assert.equal(r.pass, false);
  assert.ok(r.problems.some(p => p.includes('loops 0')));
  assert.ok(r.problems.some(p => p.includes('without completing any objective')));
});

test('a key behind its own door is reported as a soft-lock', () => {
  const d = structuredClone(example);
  d.links.find(l => l.a === 'central' && l.b === 'gen_b').needs = ['power_b'];
  assert.ok(checkDungeon(d).problems.some(p => p.includes('soft-lock')));
});

test('a one-way drop into a dead end is reported as a trap', () => {
  const d = structuredClone(example);
  d.rooms.push({id: 'pit', type: 'combat', encounter: 'x', x: 90, y: 60, w: 10, h: 10});
  d.links.push({a: 'vault', b: 'pit', oneWay: true});
  assert.ok(checkDungeon(d).problems.some(p => p.includes('trapped in: pit')));
});

test('a level without a design brief, room purposes or rest before the climax fails', () => {
  const d = structuredClone(example);
  delete d.design.signature;
  delete d.rooms.find(r => r.id === 'loot').purpose;
  d.design.beats.find(b => b.room === 'gen_b').type = 'combat';
  const p = checkDungeon(d).problems;
  assert.ok(p.some(x => x.includes('design brief missing: signature')));
  assert.ok(p.some(x => x.includes('without a purpose') && x.includes('loot')));
  assert.ok(p.some(x => x.includes('no rest beat right before the climax')));
});

test('a reskinned copy and back-to-back structures fail across a game', () => {
  const copy = structuredClone(example);
  copy.order = 2;
  copy.rooms.forEach(r => { r.label = '換皮 ' + (r.label || r.id); });
  const s = checkSeries([{name: 'stage01', d: example}, {name: 'stage02', d: copy}]);
  assert.equal(s.pass, false);
  assert.ok(s.problems.some(p => p.includes('same layout')));
  assert.ok(s.problems.some(p => p.includes('back to back')));
});
