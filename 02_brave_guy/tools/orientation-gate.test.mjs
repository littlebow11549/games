import test from 'node:test';
import assert from 'node:assert/strict';
import { needsPortrait, createOrientationGate } from '../js/orientation-gate.js';

test('only mobile landscape outside active combat needs the rotate screen', () => {
  const state = { handheld: true, landscape: true };
  for (const phase of ['ready', 'opening', 'dialog', 'cinematic', 'over', 'loading', 'loading-assets']) {
    assert.equal(needsPortrait({ ...state, phase }), true, phase);
  }
  assert.equal(needsPortrait({ ...state, phase: 'playing' }), false);
  assert.equal(needsPortrait({ ...state, phase: 'ending' }), false);
  for (const key of ['opening', 'cinematic', 'menu']) {
    assert.equal(needsPortrait({ ...state, phase: 'playing', [key]: true }), true, key);
  }
  // The pause menu fits landscape, so pausing a landscape battle must not demand a rotation.
  assert.equal(needsPortrait({ ...state, phase: 'playing', paused: true }), false);
  assert.equal(needsPortrait({ ...state, landscape: false, phase: 'cinematic' }), false);
  assert.equal(needsPortrait({ ...state, handheld: false, phase: 'ready' }), false);
});

test('gate opens once, translates while open, and closes on portrait', () => {
  const calls = [];
  const root = new EventTarget();
  root.open = false;
  root.showModal = () => { root.open = true; calls.push('open'); };
  root.close = () => { root.open = false; calls.push('close'); };
  const title = {}, copy = {}, input = new EventTarget();
  const state = { handheld: true, landscape: true, phase: 'ready' };
  let lang = 'zh-Hant';
  const gate = createOrientationGate({ root, title, copy, input, getState: () => state, getLang: () => lang,
    onBlock: () => calls.push('reset') });
  assert.equal(gate.sync(), true);
  assert.equal(title.textContent, '請轉回直式');
  const key = new Event('keydown', { cancelable: true });
  input.dispatchEvent(key);
  assert.equal(key.defaultPrevented, true);
  const escape = new Event('cancel', { cancelable: true });
  root.dispatchEvent(escape);
  assert.equal(escape.defaultPrevented, true);
  lang = 'en';
  gate.sync();
  assert.equal(title.textContent, 'Turn your phone upright');
  state.landscape = false;
  assert.equal(gate.sync(), false);
  assert.deepEqual(calls, ['reset', 'open', 'close']);
  const battleKey = new Event('keydown', { cancelable: true });
  input.dispatchEvent(battleKey);
  assert.equal(battleKey.defaultPrevented, false);
});