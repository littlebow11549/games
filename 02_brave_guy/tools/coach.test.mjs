import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, createCoach } from '../js/coach.js';

function setup(seen = []) {
  const known = new Set(seen);
  return { known, coach: createCoach({ known: id => known.has(id), learn: id => known.add(id) }) };
}
const base = { stage: 0, form: 'normal', canTransform: false, courageFull: false, guilt: 0, kills: 0, combo: 0, dodges: 0, perfects: 0, touch: true };

test('every lesson has three languages', () => {
  for (const l of LESSONS) for (const text of [l.text, l.pc].filter(Boolean)) {
    assert.equal(text.length, 3, l.id);
    assert.ok(text.every(Boolean), l.id);
  }
});

test('punch lesson stays until done, then dodge follows, wording matches the device', () => {
  const { known, coach } = setup();
  assert.equal(coach.tick(base, 1), LESSONS.find(l => l.id === 'hit').text);
  assert.equal(coach.tick({ ...base, touch: false }, 60), LESSONS.find(l => l.id === 'hit').pc);
  const next = coach.tick({ ...base, kills: 3, enemyNear: true }, 1);
  assert.ok(known.has('hit'));
  assert.equal(next, LESSONS.find(l => l.id === 'dodge').text);
});

test('urgent lesson interrupts and learned lessons never return', () => {
  const { known, coach } = setup();
  coach.tick(base, 1);
  const full = { ...base, canTransform: true, courageFull: true };
  assert.equal(coach.tick(full, 1), LESSONS.find(l => l.id === 'transform').text);
  coach.tick({ ...full, form: 'brave' }, 1);
  assert.ok(known.has('transform'));
  assert.equal(setup(LESSONS.map(l => l.id)).coach.tick(full, 1), null);
});

test('a notice takes priority and expires', () => {
  const { coach } = setup();
  const text = ['a', 'b', 'c'];
  coach.notice(text, 2);
  assert.equal(coach.tick(base, 1), text);
  assert.notEqual(coach.tick(base, 1.5), text);
});
