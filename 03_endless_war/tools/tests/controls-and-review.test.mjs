import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Input } from '../../js/core/input.js';
import { chapter } from '../../js/ui/review.js';
import { ULT_STYLE } from '../../js/ui/ultimate.js';
import { heroUltArtKey } from '../../js/ui/presentation.js';
import { readJson } from './helpers.mjs';

test('注音實體鍵位、別名釋放、Command 組合、失焦重置、選單按鍵', t => {
  const win = new EventTarget();
  globalThis.window = win;
  globalThis.document = new EventTarget();
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const zone = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left:0, bottom:300, width:200 }) });
  const i = new Input({ querySelectorAll: () => [] }, zone, { style:{}, classList:{ add(){} } }, { style:{} });
  const send = (code, extra = {}, type = 'keydown') => win.dispatchEvent(Object.assign(
    new Event(type, { cancelable:true }), { code, key:'Process', isComposing:true, ...extra }));
  assert.equal(send('KeyW'), false);
  assert.equal(i.move.y, 1);
  send('KeyW', { key:'w' }, 'keyup');
  assert.equal(i.move.y, 0);
  for (const [code, action] of Object.entries({KeyJ:'attack',KeyE:'interact',KeyQ:'summon',KeyR:'skill',
    KeyK:'skill',KeyO:'ult',KeyL:'ult',KeyF:'ult',KeyT:'cycleTarget',KeyY:'cycleTarget',Tab:'switch',
    Space:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',Digit1:'switch0',Digit2:'switch1',Digit3:'switch2'})) {
    assert.equal(send(code), false);
    assert(i.pressed(action));
    send(code, {repeat:true});
    assert(!i.pressed(action));
    assert(i.held(action));
    send(code, {}, 'keyup');
    assert(!i.held(action));
  }
  send('ShiftRight'); send('Space'); send('Space', {}, 'keyup');
  assert(i.held('dodge'));
  assert.equal(send('KeyR', {metaKey:true}), true);
  assert(!i.held('dodge') && !i.pressed('skill'));
  send('KeyD'); send('KeyJ'); win.dispatchEvent(new Event('blur'));
  assert.equal(i.move.x, 0);
  assert(!i.pressed('attack') && !i.held('attack'));
  i.canPlay = () => false;
  for (const key of ['Space', 'Tab', 'ArrowUp']) assert(send(key));
});

test('評測按劇本排序接齊 24 幕、七套演出、六戰，隱藏章節另載', () => {
  const chapters = readJson('data/combat/progression.json').stageOrder.map(chapter);
  const ids = chapters.flatMap(c => [...c.scenes, ...c.ending]);
  assert.deepEqual(ids, Array.from({length:24}, (_,i) => 'cg' + String(i+1).padStart(2,'0')));
  assert.deepEqual(chapters.map(c => c.fight).filter(Boolean), [1,2,3,4,5,6]);
  const heroes = readJson('data/combat/heroes.json').heroes;
  const keys = chapters.map(c => c.ult).filter(Boolean).map(heroUltArtKey);
  assert.deepEqual(keys.sort(), Object.keys(ULT_STYLE).sort());
  for (const h of heroes.filter(h => h.idColor)) assert.equal(ULT_STYLE[heroUltArtKey(h.id)][3], h.idColor);
  const extra = readJson('data/story/review.zh-Hant.json');
  assert.deepEqual(extra.cgs.map(c=>c.cg), [20,21,22,23,24]);
  for (const cg of extra.cgs) {
    assert(cg.hidden);
    for (const line of cg.lines) assert(extra.text[line.key]);
    const path = new URL('../../assets/review/chapters/cg'+cg.cg+'.webp', import.meta.url);
    const file = readFileSync(path);
    assert.equal(file.toString('ascii',8,12), 'WEBP');
    assert(file.length <= 2600000);
  }
});
