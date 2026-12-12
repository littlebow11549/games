// A small joystick step can leave the hero straddling the doorway on the frame a fight starts.
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

const { Scene } = await import('three');
const { Party } = await import('../../js/combat/party.js');
const { Stage } = await import('../../js/combat/stage.js');
const level = readJson('levels/1-1.dungeon.json');
const data = {
  heroes: readJson('data/combat/heroes.json'),
  encounters: readJson('data/combat/encounters.json'),
};

for (const [from, to] of [['start', 'plaza'], ['plaza', 'canal'], ['canal', 'tower']]) {
  test(`1-1 ${from} → ${to} 小步進門仍能前進，交戰時無法退到橋上`, (t) => {
    const game = {
      levels: { '1-1': level }, data, scene: new Scene(), foes: [], diff: {},
      hud: { setRoom() {}, banner() {}, toast() {} }, camRig: { setBoss() {} },
      fx: { telegraph: () => ({ remove() {} }) },
    };
    game.party = new Party(game);
    const stage = new Stage(game, '1-1');
    t.after(() => stage.dispose());
    game.canWalk = stage.canWalk.bind(stage);

    const link = stage.map.links.find(l => l.a === from && l.b === to);
    const door = link.pb, outside = link.path.at(-2);
    const dx = Math.sign(door.x - outside.x), dz = Math.sign(door.z - outside.z);
    const hero = game.party.active;
    game.party.place(door.x - dx, door.z - dz);

    // Cross one metre on each side of the threshold. A premature seal stops these
    // small increments even though a large step might land safely inside the room.
    const step = 0.04;
    for (let frame = 0; frame < 50; frame++) {
      game.party.move(hero, dx * step, dz * step);
      stage.update(step / hero.def.stats.speed);
    }
    assert.equal(stage.current?.id, to);
    assert.equal(stage.sealed, to);
    assert.ok(Math.hypot(hero.x - door.x - dx, hero.z - door.z - dz) < 1e-6,
      `進門後停在 (${hero.x}, ${hero.z})`);
    for (let frame = 0; frame < 50; frame++) game.party.move(hero, -dx * step, -dz * step);
    assert.ok((hero.x - door.x) * dx + (hero.z - door.z) * dz > 0, '交戰中可退回橋上');
  });
}
