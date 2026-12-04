import test from 'node:test';
import assert from 'node:assert/strict';
import {palmTarget} from '../js/push-palm.js';

test('palm reaches the front arc and respects walls and shut battle gates', () => {
  const center = {x: 0, z: 0};
  const target = (x, z, pathClear = () => true, gates = []) =>
    palmTarget(center, {x, z}, 0, .45, pathClear, gates);
  assert.equal(target(0, 2), true);
  assert.equal(target(0, -1), false);
  assert.equal(target(2, 0), false);
  assert.equal(target(0, 4), false);
  assert.equal(target(0, 2, () => false), false);
  const gate = {axis: 'z', at: 1, lo: -1, hi: 1, open: false};
  assert.equal(target(0, 2, undefined, [gate]), false);
  assert.equal(target(0, 2, undefined, [{...gate, open: true}]), true);
});
