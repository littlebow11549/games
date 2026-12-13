import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

const { Stage } = await import('../../js/combat/stage.js');
const { Party } = await import('../../js/combat/party.js');
const { HERO_ORDER } = await import('../../js/core/config.js');
const { roomAt, hitsWall, isWalkable } = await import('../../js/world/dungeon.js');
const roster = readJson('data/combat/heroes.json').heroes;

function setup(id) {
  const party = Object.create(Party.prototype);
  party.heroes = HERO_ORDER.map(name => ({ radius: roster.find(h => h.id === name).stats.radius }));
  party.idx = 0;
  const g = { party, scene: { add() {} }, levels: { [id]: readJson(`levels/${id}.dungeon.json`) } };
  party.g = g;
  g.stage = new Stage(g, id);
  g.canWalk = g.stage.canWalk.bind(g.stage);
  return { party, stage: g.stage };
}

test('1-1 直推搖桿通過斷橋與塔前折角，往返與切人都在橋面上', () => {
  const { party, stage } = setup('1-1');
  for (const [from, to, x, z, dx, dz] of [
    ['plaza', 'canal', 49, 52, 1, 0], ['canal', 'plaza', 59, 49, -1, 0],
    ['canal', 'tower', 67, 43, 0, -1], ['tower', 'canal', 69, 31, 0, 1],
  ]) {
    for (const step of [0.05, 0.1, 0.2]) {
      for (const drift of [0, -0.08, 0.08]) {
        party.place(x, z);
        for (let i = 0; i < 18 / step; i++) {
          const h = party.active;
          party.walk(h, (dx + dz * drift) * step, (dz + dx * drift) * step);
          assert.ok(isWalkable(stage.map, h.x, h.z, stage.partyRadius));
          assert.ok(!hitsWall(stage.map, h.x, h.z, stage.partyRadius));
          if (roomAt(stage.map, h.x, h.z)?.id === to) break;
          if (i % 30 === 0) {
            party.idx = (party.idx + 1) % party.heroes.length;
            party.place(h.x, h.z);
          }
        }
        const { x: endX, z: endZ } = party.active;
        assert.equal(roomAt(stage.map, endX, endZ)?.id, to, `${from} → ${to} 卡在 ${endX},${endZ}`);
      }
    }
  }
});

test('1-1 廣場貼牆及貼鎖清場後，角色能立刻退回房內', () => {
  const { party, stage } = setup('1-1');
  const h = party.active;
  for (const [x, z, dx, dz] of [[49, 48, .1, 0], [38, 42, 0, -.1], [49, 51, .1, 0]]) {
    stage.sealed = 'plaza';
    party.place(x, z);
    for (let i = 0; i < 30; i++) party.walk(h, dx, dz);
    assert.equal(roomAt(stage.map, h.x, h.z)?.id, 'plaza');
    stage.sealed = null;
    assert.ok(stage.canWalk(h.x, h.z, h.radius * .8, h));
    const before = { x: h.x, z: h.z };
    party.walk(h, -dx, -dz);
    assert.equal(h.x, before.x - dx);
    assert.equal(h.z, before.z - dz);
  }
});

for (const id of ['1-1', '1-2', '2-1', '2-2']) {
  test(`${id} 逐段走完所有通道，鎖門須解鎖、單向門禁止反走`, () => {
    const { party, stage } = setup(id);
    const h = party.active;
    function cross(link, reverse) {
      const path = reverse ? [...link.path].reverse() : link.path;
      const start = stage.map.byId[reverse ? link.b : link.a];
      const end = stage.map.byId[reverse ? link.a : link.b];
      const inside = (p, room) => ({
        x: p.x + (p.x === room.x0 ? 1 : p.x === room.x1 ? -1 : 0),
        z: p.z + (p.z === room.z0 ? 1 : p.z === room.z1 ? -1 : 0),
      });
      const source = inside(path[0], start);
      party.place(source.x, source.z);
      for (const point of [...path, inside(path.at(-1), end)]) {
        const dx = point.x - h.x, dz = point.z - h.z;
        const count = Math.ceil(Math.hypot(dx, dz) / .1);
        for (let i = 0; i < count; i++) party.walk(h, dx / count, dz / count);
        if (Math.hypot(h.x - point.x, h.z - point.z) > .001) return false;
      }
      return true;
    }
    for (const link of stage.map.links) {
      const name = link.a + ' → ' + link.b;
      if (link.lock) {
        assert.equal(cross(link, false), false, name);
        stage.openLocks.add(link.i);
      }
      assert.ok(cross(link, false), name);
      assert.equal(cross(link, true), !link.oneWay, '逆向 ' + name);
    }
  });
}
