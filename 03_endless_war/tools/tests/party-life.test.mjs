import test from 'node:test';
import assert from 'node:assert/strict';
import { lifeBand } from '../../js/ui/hud.js';

test('HP bands use unrounded fractions and preserve one remaining hit point', () => {
  assert.deepEqual([1, .50001, .50, .25001, .25, .001, 0].map(lifeBand),
    ['normal','normal','warning','warning','critical','critical','down']);
});
