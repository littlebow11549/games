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
    super(); this.dataset = {}; this.tagName = tag; this.ownerDocument = doc; this.children = [];
    this.attributes = new Map(); this.open = false; this.hidden = true;
  }
  append(...items) { for (const child of items) { this.children = this.children.filter(n => n !== child); this.children.push(child); } }
  setAttribute(k, v) { this.attributes.set(k, v); }
}
function fixture(enabled, onEnter, review, onBoss) {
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
  mountQuickPass({ root, title, enabled, onEnter, onBoss, game, levels, order, stageLabel: id => id });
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
    ['世界地圖', '劇情聯播', '進入關卡', '巨靈戰鬥', '一鍵過關']);
  const [story, , battle] = panel.children.find(n => n.className === 'ew-quick-actions').children;
  selects[0].value = '1-2';
  game.phase = 'menu';
  story.dispatchEvent(new Event('click'));
  game.phase = 'combat';
  battle.dispatchEvent(new Event('click'));
  assert.deepEqual(runs, [['1-2', false], ['1-2', true]]);
});

test('評測地圖以最後選取為準，延後的 toggle 不能覆寫關卡或開放未製作的首領', () => {
  const visits = [];
  const { root, game, doc } = fixture(true, null, {}, id => visits.push(id));
  game.phase = 'menu';
  const details = root.children[0].children[0], body = details.children[1];
  const select = body.children.find(n => n.tagName === 'select');
  const boss = body.children.find(n => n.className === 'ew-quick-actions').children.find(n => n.dataset.quickAction === 'boss');
  const pick = id => {
    details.open = true;
    select.value = id;
    select.dispatchEvent(new Event('change'));
    details.dispatchEvent(new Event('toggle'));
    assert.equal(select.value, id);
  };
  const click = () => boss.dispatchEvent(new Event('click'));
  pick('2-1');
  assert.equal(boss.textContent, '跳到菁英');
  click();
  assert.equal(details.open, false);
  pick('2-2'); // This fixture lists it for story playback only.
  assert.equal(boss.hidden, true);
  click();
  pick('1-2');
  assert.equal(boss.textContent, '跳到首領');
  doc.loading.hidden = false;
  click();
  doc.loading.hidden = true;
  game.storyOn = true;
  click();
  game.storyOn = false;
  click();
  assert.deepEqual(visits, ['2-1', '1-2']);
});

test('迷宮中評測直達採當關，首領已擊敗或進入喚醒時不再提供', () => {
  const visits = [];
  const { root, game } = fixture(true, null, {}, id => visits.push(id));
  const details = root.children[0].children[0], body = details.children[1];
  const select = body.children.find(n => n.tagName === 'select');
  const boss = body.children.find(n => n.className === 'ew-quick-actions').children.find(n => n.dataset.quickAction === 'boss');
  for (const flag of [null, 'bossDead', 'awakenFoe']) {
    game.stage.bossDead = flag === 'bossDead';
    game.stage.awakenFoe = flag === 'awakenFoe';
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    select.value = '2-1';
    select.dispatchEvent(new Event('change'));
    assert.equal(boss.hidden, !!flag);
    boss.dispatchEvent(new Event('click'));
  }
  assert.deepEqual(visits, ['1-1']);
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

test('評測抬頭從遊戲目錄取圖，切換關卡後同步更新提示', () => {
  const { root } = fixture(true, null, {}, () => {});
  const details = root.children[0].children[0], panel = details.children[1];
  const select = panel.children.find(x => x.tagName === 'select');
  const hint = panel.children.find(x => x.className === 'ew-quick-info');
  const style = new Map();
  panel.style = { setProperty: (key, value) => style.set(key, value) };
  details.open = true;
  details.dispatchEvent(new Event('toggle'));
  assert.ok(style.get('--stage-art').startsWith('url("https://example.test/03_endless_war/assets/runtime/pic/bg/keyart_1-1.webp'));
  assert.match(hint.textContent, /迷宮/);
  select.value = '2-2';
  select.dispatchEvent(new Event('change'));
  assert.match(style.get('--stage-art'), /keyart_2-2\.webp/);
  assert.match(hint.textContent, /劇情/);
});
