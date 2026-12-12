import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';
const { Party } = await import('../../js/combat/party.js');
const { heroes } = readJson('data/combat/heroes.json');
const resonance = readJson('data/combat/resonance.json');

function cast(id, { from, elapsed = 1, unlocked = true, evaluating = false, meter = 100 } = {}) {
  const cuts = [];
  const party = Object.assign(Object.create(Party.prototype), {
    idx: 0, heroes: [{ id, def: heroes.find(h => h.id === id) }],
    bf: { feather() {} }, iframe: 0, lastSwitch: from && { from, at: 0 },
    g: {
      evaluating, meter, time: elapsed, data: { resonance }, save: { bondUnlocked: () => unlocked },
      overdrive: { gain() {} }, ono() {}, pres: { cutIn: c => cuts.push(c), impact() {} },
    },
  });
  party.tryUlt();
  return { meter: party.g.meter, cuts };
}

test('Campaign solo casts spend 100 and queue the matching spirit for every hero', () => {
  for (const { id } of heroes) {
    const { meter, cuts } = cast(id);
    assert.equal(meter, 0);
    assert.equal(cuts.length, 1);
    assert.deepEqual(cuts[0].resonance, { heroes: [id], key: id });
    assert.ok(cuts[0].artKey);
  }
  assert.deepEqual(cast('weiyan', { meter: 99 }), { meter: 99, cuts: [] });
  const preview = cast('weiyan', { evaluating: true });
  assert.equal(preview.meter, 100);
  assert.equal(preview.cuts[0].resonance.key, 'weiyan');
});

test('Unlocked bonds queue the two spirits once. Locked or expired tags keep the solo art', () => {
  for (const bond of resonance.bonds.list) {
    const [from, id] = bond.heroes;
    const { meter, cuts } = cast(id, { from, elapsed: 2 });
    assert.equal(meter, 0);
    assert.equal(cuts.length, 1);
    assert.deepEqual(cuts[0].resonance, { heroes: bond.heroes, key: bond.id });
    for (const fallback of [{ unlocked: false }, { elapsed: 2.01 }]) {
      assert.equal(cast(id, { from, ...fallback }).cuts[0].resonance.key, id);
    }
  }
});
