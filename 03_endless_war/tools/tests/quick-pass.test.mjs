import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { readJson } from './helpers.mjs';
import { setDict } from '../../js/core/i18n.js';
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
function fixture(enabled, onEnter, review) {
  setDict(readJson('i18n/zh-Hant.json'));
  const doc = Object.assign(new EventTarget(), {
    defaultView:new EventTarget(),
    location: new URL('https://example.test/03_endless_war/' + (enabled ? '?quickpass=1' : '')),
    createElement(tag) { return new FakeNode(tag, this); },
    getElementById(id) { return this[id]; }, story: null, loading: { hidden: true }, overlay: { hidden: true },
  });
  doc.head = doc.createElement('head');
  const root = doc.createElement('body'), title = doc.createElement('section');
  const order = ['1-1', '1-2', '2-1', '2-2'], levels = {'1-1':{}, '1-2':{}, '2-1':{}};
  const launches = [];
  const game = { phase: 'combat', review, pres: { cutActive: false },
    stage: { id:'1-1', clearForQuickPass() { this.done = true; } }, storyOn: false, storySeen: new Set(['old']),
    startStage(id, options) { launches.push([id, options]); this.stage.id = id; } };
  mountQuickPass({ root, title, enabled, onEnter, game, levels, order, stageLabel: id => id });
  return { doc, title, root, game, launches };
}
test('normal mode exposes no visible testing controls or writes', () => {
  const { title, root, launches } = fixture(false);
  assert.equal(root.children.length, 0);
  assert.equal(title.children.length, 0);
  assert.deepEqual(launches, []);
});
test('快速評測只選已製作關卡，演出與載入時禁止結算', () => {
  const { doc, root, game, launches } = fixture(true);
  const [details] = root.children[0].children;
  const [, select, actions, clear, exit] = details.children[1].children;
  const [go] = actions.children;
  const click = n => n.dispatchEvent(new Event('click'));
  assert.deepEqual(select.children.map(c => c.value), ['1-1','1-2','2-1']);
  details.open = true;
  details.dispatchEvent(new Event('toggle'));
  assert.equal(select.value, '1-1');
  select.value = '2-1';
  game.storyOn = true;
  click(clear); click(go);
  game.storyOn = false;
  doc.loading.hidden = false;
  click(clear); click(go);
  assert.deepEqual(launches, []);
  assert.ok(!game.stage.done);
  doc.loading.hidden = true;
  click(go);
  assert.equal(game.storySeen, null);
  select.value = '2-2';
  click(go);
  assert.deepEqual(launches, [['2-1',{briefing:false}]]);
  assert.doesNotMatch(exit.href, /quickpass/);
  game.pres.cutActive = true;
  click(clear);
  assert.ok(!game.stage.done);
  game.pres.cutActive = false;
  click(clear);
  assert.equal(game.stage.done, true);
});
test('地圖及戰鬥評測只留關卡選單，劇情與巨獸戰使用所選關卡', () => {
  const runs = [];
  const { root, game } = fixture(true, null, { run: (...args) => runs.push(args) });
  const panel = root.children[0].children[0].children[1];
  const nodes = panel.children.flatMap(n => [n, ...n.children]);
  const selects = nodes.filter(n => n.tagName === 'select');
  assert.equal(selects.length, 1);
  assert.deepEqual(nodes.filter(n => n.tagName === 'button').map(n => n.textContent),
    ['世界地圖', '進入關卡', '劇情連播', '巨獸戰', '一鍵過關']);
  const [, story, battle] = panel.children.find(n => n.className === 'ew-quick-actions').children;
  selects[0].value = '1-2';
  game.phase = 'menu';
  story.dispatchEvent(new Event('click'));
  game.phase = 'combat';
  battle.dispatchEvent(new Event('click'));
  assert.deepEqual(runs, [['1-2', false], ['1-2', true]]);
});

test('main wires quick mode to memory-only Save, without changing storage in normal mode', async () => {
  const main = await readFile(new URL('../../js/main.js', import.meta.url), 'utf8');
  assert.match(main, /const quickPass = q.get\('quickpass'\) === '1';/);
  assert.match(main, /new Save\(flags\.dev \|\| flags\.quickPass, flags\.quickPass \? null : undefined\)/);
  assert.match(main, /briefing: !flags\.dev && !flags\.quickPass/);
  const version = await readFile(new URL('../../js/version.js', import.meta.url), 'utf8');
  assert.ok(version.includes("'ui/quick-pass.js'"));
});

test('title hold requires five seconds and positive confirmation, movement cancels', ctx => {
  ctx.mock.timers.enable({apis:['setTimeout']});
  let url;
  const {title,doc}=fixture(false, href=>{ url=href; });
  title.closest=()=>null;
  title.setPointerCapture=()=>{};
  doc.title=title;
  title.hidden=false;
  doc['review-confirm']=new FakeNode('dialog',doc);
  const modal=doc['review-confirm'];
  modal.showModal=()=>{ modal.open=true; };
  const pointer=(type,x=0)=>title.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{
    pointerId:1,isPrimary:true,button:0,clientX:x,clientY:10,
  }));
  for (const cancel of ['pointerup','pointercancel','pointermove','lostpointercapture']) {
    pointer('pointerdown');
    ctx.mock.timers.tick(4999);
    pointer(cancel,17);
    ctx.mock.timers.tick(2);
    assert.equal(modal.open,false);
  }
  for (const answer of ['cancel','enter']) {
    pointer('pointerdown');
    ctx.mock.timers.tick(5000);
    assert.equal(modal.open,true);
    assert.equal(url,undefined);
    modal.returnValue=answer;
    modal.open=false;
    modal.dispatchEvent(new Event('close'));
  }
  assert.match(url,/quickpass=1$/);
});
