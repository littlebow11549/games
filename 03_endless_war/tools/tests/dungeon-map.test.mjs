// dungeon.json -> 灰盒地圖：房間、連線數一致；鎖門、單向門、碎片、祝福、首領齊全；所有房間可達不死鎖。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readJson } from './helpers.mjs';

const { buildMap, reachability, isWalkable, roomAt } = await import('../../js/world/dungeon.js');
const { resolveDef } = await import('../../js/combat/foes.js');
const { STAGES } = await import('../../js/core/data.js');
const combat = Object.fromEntries(['enemies', 'bosses'].map((k) => [k, readJson(`data/combat/${k}.json`)]));

for (const stage of STAGES) {
  const d = readJson(`levels/${stage}.dungeon.json`);
  const map = buildMap(d);
  test(`${stage} 房間數與連線數和 dungeon.json 一致`, () => {
    assert.equal(map.rooms.length, d.rooms.length);
    assert.equal(map.links.length, d.links.length);
    assert.equal(map.doors.length, d.links.length * 2);
    assert.ok(map.links.every((l) => l.segs.length >= 1));
    assert.equal(map.walk.length, d.rooms.length + map.links.reduce((a, l) => a + l.segs.length, 0));
    assert.ok(map.walls.length >= d.rooms.length * 4 - map.doors.length);
  });
  test(`${stage} 鎖門、單向門數與資料一致`, () => {
    assert.equal(map.links.filter((l) => l.lock).length, d.links.filter((l) => l.needs).length);
    assert.equal(map.links.filter((l) => l.gate).length, d.links.filter((l) => l.oneWay).length);
  });
  test(`${stage} 起點、目標、碎片、祝福`, () => {
    assert.equal(map.byId[map.start].type, 'start');
    assert.equal(map.byId[map.goal].type, ['2-1', '3-1', '4-1', '5-1'].includes(stage) ? 'objective' : 'boss');
    assert.equal(map.rooms.filter((r) => r.shard).length, 1, '每關一片碎片');
    assert.ok(map.rooms.some((r) => r.bless && r.bless.pool.length === 3), '至少一間三選一祝福房');
    assert.ok(isWalkable(map, map.byId[map.start].cx, map.byId[map.start].cz));
    assert.equal(roomAt(map, map.byId[map.goal].cx, map.byId[map.goal].cz).id, map.goal);
  });
  test(`${stage} 所有房間在鑰匙順序下可達（不死鎖）`, () => {
    const r = reachability(map);
    assert.ok(r.all, `未到達：${map.rooms.filter((x) => !r.reached.includes(x.id)).map((x) => x.id)}`);
    for (const l of map.links) if (l.needs) assert.ok(r.keys.includes(l.needs[0]), `鑰匙 ${l.needs[0]} 取不到`);
  });
  test(`${stage} 遭遇中的敵人都能由 data/combat 解析`, () => {
    for (const r of map.rooms) for (const w of r.fight?.waves ?? []) for (const e of w) {
      const id = e.id === 'enemy06' && r.type === 'boss' ? 'miniboss01' : e.id;
      assert.ok(resolveDef(combat, id).hp > 0, id);
    }
    const goal = d.rooms.find(r => r.id === d.goal);
    if (stage === '2-1') {
      assert.equal(goal.id, 'lighthouse');
      assert.equal(goal.elite, 'elite02');
      assert.ok(goal.fight.waves.flat().some(e => e.id === goal.elite));
    } else if (stage === '4-1') {
      assert.equal(goal.id, 'lift');
      assert.equal(goal.fight.waves.length, 3);
    } else if (stage === '5-1') {
      assert.equal(goal.id, 'core');
      assert.equal(goal.fight.waves.length, 3);
    } else if (stage === '3-1') {
      assert.equal(goal.id, 'platform');
      assert.equal(goal.fight.waves.length, 3);
    } else {
      assert.ok(resolveDef(combat, goal.boss.id === 'minibeast' ? 'miniboss01' : goal.boss.id).isBoss);
    }
  });
}
test('1-1 目標是巢核、1-2 依序 valve1 -> valve2 -> card', () => {
  const m11 = buildMap(readJson('levels/1-1.dungeon.json')), m12 = buildMap(readJson('levels/1-2.dungeon.json'));
  assert.equal(m11.links.find((l) => l.lock).lock.key, 'floodlight');
  assert.deepEqual(m12.links.filter((l) => l.lock).map((l) => l.lock.key).sort(), ['card', 'valve1', 'valve2']);
  assert.deepEqual(['westplant', 'valve2', 'cooling'].map((id) => m12.byId[id].grants), ['valve1', 'valve2', 'card']);
});
