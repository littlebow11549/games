import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('the relic look is the release of zone five only and ?scene=old rolls it back', async () => {
  const { relicOn } = await import('../../js/core/config.js');
  for (const [search, on] of [['', true], ['?from=game-center&lang=en', true], ['?scene=ar111', true], ['?scene=old', false], ['?scene=ar107-prior', false], ['?terrain=atelier', false]]) {
    globalThis.location = { search };
    assert.equal(relicOn(), on); assert.equal(relicOn('5-1'), on); assert.equal(relicOn('4-2'), false);
  }
  delete globalThis.location;
});
test('its sheets are shipped, small and fetched first for zone five only', async () => {
  const { stagePriority } = await import('../../js/core/preload.js'), list = read('data/asset-list.js');
  for (const name of ['floor', 'marble', 'props']) {
    const path = `assets/runtime/pic/ar111/${name}.webp`;
    assert.ok(list.includes(path)); assert.ok(readFileSync(new URL('../../' + path, import.meta.url)).length < 160e3);
    assert.equal(stagePriority('5-1', path), 1); assert.equal(stagePriority('5-2', path), 1); assert.equal(stagePriority('4-1', path), 6);
  }
});
test('the relic art draws every approved machine and touches no rules', () => {
  const art = read('js/world/relic-art.js');
  for (const kind of ['orrery', 'crystal', 'winch', 'dais', 'stele']) assert.match(art, new RegExp(`kind === '${kind}'`));
  assert.match(art, /export function relicCar/);
  assert.doesNotMatch(art, /solids\.push|\.walls\b|data\/combat/);
});
