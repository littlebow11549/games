import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { mountQuickPass, quickPassHref, quickPassStage } from '../../js/ui/quick-pass.js';

test('mode entry and exit preserve only harmless display parameters', () => {
  const src = 'https://example.test/games/03_endless_war/?lang=ja&reduce=1&dev=all&stage=6-2#combat';
  assert.equal(quickPassHref(src, true), 'https://example.test/games/03_endless_war/?lang=ja&reduce=1&quickpass=1');
  assert.equal(quickPassHref(quickPassHref(src, true), false), 'https://example.test/games/03_endless_war/?lang=ja&reduce=1');
});
test('next or explicit stage is constrained to the playable level order', () => {
  const rows = ['1-1', '1-2', '2-1'];
  assert.equal(quickPassStage('1-1', rows), '1-2');
  assert.equal(quickPassStage('2-1', rows), null);
  assert.equal(quickPassStage('not-a-stage', rows), null);
  assert.equal(quickPassStage('1-1', rows, '2-1'), '2-1');
  assert.equal(quickPassStage('1-1', rows, '__proto__'), null);
});
class FakeNode extends EventTarget {
  constructor(tag, doc) {
    super(); this.tagName = tag; this.ownerDocument = doc; this.children = [];
    this.attributes = new Map(); this.open = false; this.hidden = true;
  }
  append(...items) { this.children.push(...items); }
  setAttribute(k, v) { this.attributes.set(k, v); }
}
function fixture(enabled) {
  const doc = {
    location: new URL('https://example.test/03_endless_war/' + (enabled ? '?quickpass=1' : '')),
    createElement(tag) { return new FakeNode(tag, this); },
    getElementById(id) { return this[id]; }, story: null, loading: { hidden: true },
  };
  doc.head = doc.createElement('head');
  const root = doc.createElement('body'), title = doc.createElement('section');
  const order = ['1-1', '1-2', '2-1', '2-2'], levels = {'1-1':{}, '1-2':{}, '2-1':{}};
  const launches = [];
  const game = { stage: { id:'1-1' }, storyOn: false, storySeen: new Set(['old']),
    startStage(id, options) { launches.push([id, options]); this.stage.id = id; } };
  mountQuickPass({ root, title, enabled, game, levels, order, lang: 'zh-Hant', stageLabel: id => id });
  return { doc, title, root, game, launches };
}
test('normal mode adds only a labeled opt-in link, with no combat controls or writes', () => {
  const { title, root, launches } = fixture(false);
  assert.equal(root.children.length, 0);
  assert.equal(title.children[0].className, 'ew-quick-entry');
  assert.match(title.children[0].href, /quickpass=1$/);
  assert.deepEqual(launches, []);
});
test('test controls can select or skip, exclude absent stages, and guard active cutscenes', () => {
  const { doc, root, game, launches } = fixture(true);
  const details = root.children[0], panel = details.children[1];
  const select = panel.children[1], [go, skip] = panel.children[2].children;
  const click = n => n.dispatchEvent(new Event('click'));
  const open = () => { details.open = true; details.dispatchEvent(new Event('toggle')); };
  assert.equal(select.children.length, 3);
  open();
  assert.equal(select.value, '1-1');
  game.storyOn = true;
  click(skip); assert.deepEqual(launches, []);
  game.storyOn = false; doc.loading.hidden = false;
  click(skip); assert.deepEqual(launches, []);
  doc.loading.hidden = true;
  click(skip); assert.deepEqual(launches, [['1-2',{briefing:false}]]);
  assert.equal(game.storySeen, null);
  open(); select.value = '2-1'; click(go);
  assert.deepEqual(launches[1], ['2-1',{briefing:false}]);
  open(); assert.equal(skip.disabled, true);
  click(skip); assert.equal(launches.length, 2);
  select.value = '2-2'; click(go); assert.equal(launches.length, 2);
  assert.doesNotMatch(panel.children[3].href, /quickpass/);
});
test('main wires quick mode to memory-only Save, without changing storage in normal mode', async () => {
  const main = await readFile(new URL('../../js/main.js', import.meta.url), 'utf8');
  assert.match(main, /const quickPass = q.get\('quickpass'\) === '1';/);
  assert.match(main, /new Save\(flags\.dev \|\| flags\.quickPass, flags\.quickPass \? null : undefined\)/);
  assert.match(main, /briefing: !flags\.dev && !flags\.quickPass/);
  const version = await readFile(new URL('../../js/version.js', import.meta.url), 'utf8');
  assert.ok(version.includes("'ui/quick-pass.js'"));
});
