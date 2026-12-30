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

test('an unused ultimate hint disappears together with its button and can return', () => {
  for (const touch of [true, false]) {
    const { known, coach } = setup(['brave']);
    const ready = { ...base, stage: 2, touch, form: 'brave', ultReady: true };
    const lesson = LESSONS.find(l => l.id === 'ult');
    const line = touch ? lesson.text : lesson.pc;
    assert.equal(coach.tick(ready, .25), line);
    // Silence and loss of transformation both make the action unavailable.
    assert.equal(coach.tick({ ...ready, ultReady: false }, 0), null);
    assert.equal(coach.tick(ready, 0), line);
    assert.equal(coach.tick({ ...ready, form: 'normal', ultReady: false }, 30), null);
    assert(!known.has('ult'));
    assert.equal(coach.tick(ready, .25), line);
    assert.equal(coach.tick({ ...ready, ultReady: false, ultUsed: true }, 0), null);
    assert(known.has('ult'));
    assert.equal(coach.tick(ready, 1), null);
  }
});

test('a notice or an interrupted lesson does not pin stale transformation instructions', () => {
  const { known, coach } = setup();
  const normal = { ...base, stage: 2, canTransform: true };
  const brave = { ...normal, form: 'brave' };
  assert.equal(coach.tick({ ...normal, courageFull: true }, .25), LESSONS[0].text);
  assert.equal(coach.tick(normal, .25), null);
  assert(!known.has('transform'));
  assert.equal(coach.tick(brave, .25), LESSONS.find(l => l.id === 'brave').text);
  assert.equal(coach.tick(normal, 10), null);
  assert(!known.has('brave'));
  coach.tick({ ...brave, ultReady: true }, .25);
  const notice = ['暫停', 'Pause', '一時停止'];
  coach.notice(notice, 1);
  assert.equal(coach.tick(normal, .25), notice);
  assert.equal(coach.tick(normal, 1), null);
  assert(!known.has('ult'));
});
