import test from 'node:test';
import assert from 'node:assert/strict';

const c = await import('../../js/core/config.js');
const look = (search, id) => { globalThis.location = { search }; c.enterZone(id); return [c.terrainOn(), c.atelierOn(), c.relicOn(id)]; };
test('finished terrain is the release of zones 1-4 and 6; zone 5 keeps the relic look', () => {
  for (const id of ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2', '6-1']) assert.deepEqual(look('?from=game-center', id), [true, true, false], id);
  for (const id of ['5-1', '5-2']) assert.deepEqual(look('', id), [false, false, true], id);
});
test('rollback and comparison links keep their own look', () => {
  assert.deepEqual(look('?terrain=old', '3-1'), [false, false, false]);
  assert.deepEqual(look('?terrain=old', '5-1'), [false, false, true]);
  assert.deepEqual(look('?scene=old', '4-1'), [false, false, false]);
  assert.deepEqual(look('?terrain=new', '4-1'), [true, false, false]);
  assert.deepEqual(look('?terrain=atelier', '5-1'), [true, true, false]);
});
test('only the plates a player will see are fetched ahead', () => {
  const p = 'assets/runtime/pic/terrain-v1/';
  look('', ''); assert.equal(c.terrainFile(p + 'ew4_tex_forge-plate.webp'), true); assert.equal(c.terrainFile(p + 'ew5_tex_column.webp'), false);
  look('?terrain=old', ''); assert.equal(c.terrainFile(p + 'ew4_tex_forge-plate.webp'), false);
  delete globalThis.location; c.enterZone('');
});
