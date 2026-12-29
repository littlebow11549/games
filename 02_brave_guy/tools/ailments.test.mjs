import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AILMENTS, afflict, tickAilments, ailSpeed, ailHurt, shownAilment } from '../js/ailments.js';
const mob = (hp = 100) => ({ def: {}, hp, maxHp: hp, stun: 0 }), boss = () => ({ def: { boss: true }, hp: 5000, maxHp: 5000, stun: 0 });
const run = (e, s) => { let lost = 0; for (let i = 0; i < s * 30; i++) { const n = tickAilments(e, 1 / 30); e.hp -= n; lost += n; } return lost; };
test('five ailments, one per item, named in three languages', () => {
  assert.equal(Object.keys(AILMENTS).length, 5); for (const a of Object.values(AILMENTS)) assert.ok(a.name.length === 3 && a.name.every(Boolean));
  const src = fs.readFileSync(new URL('../js/field-items.js', import.meta.url), 'utf8'), used = [...src.matchAll(/ail: '(\w+)'/g)].map(m => m[1]).sort();
  assert.deepEqual(used, Object.keys(AILMENTS).sort());
});
test('slow halves speed and wears off', () => { const e = mob(); afflict(e, 'slow'); assert.equal(ailSpeed(e), .5); run(e, 3.1); assert.equal(ailSpeed(e), 1); assert.equal(e.ail, null); });
test('worry bites but never lands the last blow', () => { const e = mob(); afflict(e, 'worry'); const lost = run(e, 4); assert.ok(lost >= 20 && lost <= 24, lost); const weak = mob(3); afflict(weak, 'worry'); run(weak, 4); assert.equal(weak.hp, 1); });
test('dizzy and slip stun; slip leaves them slow', () => { const e = mob(); afflict(e, 'dizzy'); assert.equal(e.stun, 1.2); const s = mob(); afflict(s, 'slip'); assert.equal(shownAilment(s), 'slip'); run(s, 1.6); assert.equal(shownAilment(s), 'slow'); assert.equal(ailSpeed(s), .5); });
test('exposed takes more; hitting again refreshes instead of stacking', () => { const e = mob(); afflict(e, 'open'); afflict(e, 'open'); assert.equal(ailHurt(e), 1.3); run(e, 4.1); assert.equal(ailHurt(e), 1); });
test('bosses are never stunned and everything on them is milder', () => {
  const b = boss(); for (const id of Object.keys(AILMENTS)) afflict(b, id);
  assert.equal(b.stun, 0); assert.equal(ailSpeed(b), .8); assert.equal(ailHurt(b), 1.15); assert.ok(run(b, 4) <= 130);
});
