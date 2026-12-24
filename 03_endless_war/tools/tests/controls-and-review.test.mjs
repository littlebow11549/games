import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Input, lockTouchZoom } from '../../js/core/input.js';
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
  assert.equal(send('KeyI'), true); assert.equal(send('KeyQ'), true);
  assert.equal(send('KeyW'), false);
  assert.equal(i.move.y, 1);
  send('KeyW', { key:'w' }, 'keyup');
  assert.equal(i.move.y, 0);
  for (const [code, action] of Object.entries({KeyH:'cycleTarget',KeyU:'switch',KeyJ:'attack',KeyE:'interact',KeyR:'skill',
    KeyG:'bond',KeyK:'skill',KeyO:'ult',KeyL:'ult',KeyF:'ult',KeyT:'cycleTarget',KeyY:'cycleTarget',Tab:'switch',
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

test('評測按劇本排序接齊 24 幕、六戰，大招只供獨立試播或出招，隱藏章節另載', () => {
  const chapters = readJson('data/combat/progression.json').stageOrder.map(chapter);
  const ids = chapters.flatMap(c => [...c.scenes, ...c.ending]);
  assert.deepEqual(ids, Array.from({length:24}, (_,i) => 'cg' + String(i+1).padStart(2,'0')));
  assert.deepEqual(chapters.map(c => c.fight).filter(Boolean), [1,2,3,4,5,6]);
  const heroes = readJson('data/combat/heroes.json').heroes;
  assert.ok(chapters.every(c => !c.ult));
  const keys = [...heroes.map(h => heroUltArtKey(h.id)), 'divine'];
  assert.deepEqual([...keys, 'summon_zhuyan'].sort(), Object.keys(ULT_STYLE).sort());
  assert.equal(readFileSync(new URL('../../assets/runtime/pic/cg/cg03.webp', import.meta.url)).toString('ascii',8,12),'WEBP');
  for (const h of heroes.filter(h => h.idColor)) assert.equal(ULT_STYLE[heroUltArtKey(h.id)][3], h.idColor);
  const extra = readJson('data/story/review.zh-Hant.json');
  assert.deepEqual(extra.cgs.map(c=>c.cg), [20,21,22,23,24]);
  for (const cg of extra.cgs) {
    assert(cg.hidden);
    for (const line of cg.lines) assert(extra.text[line.key]);
    const path = new URL('../../assets/runtime/pic/chapters/cg'+cg.cg+'.webp', import.meta.url);
    const file = readFileSync(path);
    assert.equal(file.toString('ascii',8,12), 'WEBP');
    assert(file.length <= 2600000);
  }
});

test('六張招式藝術字對應繁中原文，與衛焰核准圖及英日文隔離', () => {
  const TITLE_ART = {
    shenting: '雷霆萬鈞', baizhi: '九尾天狐', yueli: '聖女的奇蹟',
    hailan: '文鰩潮嘯', shipo: '旋龜鎮岳', divine: '神炎・畢方',
  };
  const [zh, en, ja] = ['zh-Hant', 'en', 'ja'].map(lang => readJson('i18n/' + lang + '.json'));
  assert.deepEqual(Object.keys(TITLE_ART).sort(), Object.keys(ULT_STYLE).filter(k => k !== 'weiyan-bifang' && k !== 'summon_zhuyan').sort());
  for (const [id, name] of Object.entries(TITLE_ART)) {
    const key = id === 'divine' ? 'quick.divineName' : 'combat.ult.' + id + '_ult.name';
    assert.equal(zh[key], name);
    assert.notEqual(en[key], name);
    assert.notEqual(ja[key], name);
    const png = readFileSync(new URL('../../assets/runtime/pic/ui/ult-gallery/title_' + id + '_zh-Hant.png', import.meta.url));
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.ok([761,775].includes(png.readUInt32BE(16)));
    assert.equal(png.readUInt32BE(20), 316);
    assert.equal(png[25], 6); // RGBA
  }
});

test('兩指同按與長按，移動及普攻互不釋放，失去捕捉不黏鍵', t=>{
  globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  const target=Object.assign(new EventTarget(),{dataset:{act:'attack'},classList:{add(){},remove(){}}});
  const zone=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:0,bottom:350,width:180}),setPointerCapture(){}});
  const i=new Input({querySelectorAll:()=>[target]},zone,{style:{},classList:{add(){},remove(){}}},{style:{}});
  const send=(o,type,pointerId,clientX=0)=>o.dispatchEvent(Object.assign(new Event(type),{pointerId,clientX,clientY:0,pointerType:"touch"}));
  send(zone,'pointerdown',1);send(zone,'pointermove',1,46);
  send(target,'pointerdown',2);assert(i.pressed('attack'));
  send(target,'pointerdown',3);assert(!i.pressed('attack'));
  send(target,'pointerup',2);assert(i.held('attack'));
  send(target,'lostpointercapture',3);assert(!i.held('attack'));
  assert.equal(i.move.x,1);
  send(target,'pointerdown',4);
  send(window,'pointerup',4);
  assert(!i.held('attack'));
  assert.equal(i.move.x,1);
  send(target,'pointerdown',5);
  zone.contains = el => el === zone;
  target.contains = el => el === target;
  window.dispatchEvent(Object.assign(new Event('touchend'),{touches:[{target:zone}]}));
  assert(!i.held('attack'));
  assert.equal(i.move.x,1);
  send(target,'pointerdown',6);
  window.dispatchEvent(Object.assign(new Event('touchcancel'),{touches:[{target}]}));
  assert.equal(i.move.x,0);
  assert(i.held('attack'));
  send(window,'pointercancel',6);assert(!i.held('attack'));
  send(zone,'pointerdown',7);send(zone,'pointermove',7,46);
  send(zone,'pointercancel',7);assert.equal(i.move.x,0);
});

test('手機只攔截縮放，保留單指捲動、雙拇指指標、點擊及放開', () => {
  const doc = new EventTarget();
  lockTouchZoom(doc);
  const send = (name, n) => doc.dispatchEvent(Object.assign(new Event(name, {cancelable:true}), {touches:Array(n)}));
  for (const name of ['gesturestart','gesturechange','gestureend','dblclick']) assert.equal(send(name,2), false);
  assert.equal(send('touchmove',2), false);
  assert.equal(send('touchmove',1), true);
  for (const name of ['touchstart','touchend','pointerdown','pointermove','pointerup','click']) assert.equal(send(name,2),true);
});

test('場地左鍵連擊、右鍵及 Mac 次要點按閃避，選單與觸控不出招', t => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const view = new EventTarget();
  const zone = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({left:0, bottom:320, width:200}) });
  const root = {querySelector: () => view, querySelectorAll: () => []};
  const input = new Input(root, zone, {style:{}, classList:{add(){}}}, {style:{}});
  const send = (where,type,button=0,extra={}) => where.dispatchEvent(Object.assign(
    new Event(type,{cancelable:true}),{button,pointerType:'mouse',...extra}));
  send(view,'pointerdown');
  assert(input.held('attack') && input.pressed('attack'));
  send(view,'mousedown',2,{buttons:3});
  assert(input.pressed('dodge') && input.held('attack'));
  send(window,'mouseup',0);
  assert(!input.held('attack'));
  send(zone,'pointerdown',2);
  assert(input.pressed('dodge') && !input.held('attack'));
  send(window,'keydown',0,{code:'KeyW'});
  send(window,'keydown',0,{ctrlKey:true,key:'Control',code:'ControlLeft'});
  send(view,'pointerdown',0,{ctrlKey:true});
  assert(input.pressed('dodge') && !input.pressed('attack'));
  assert.equal(input.move.y,1);
  send(view,'pointerdown',0,{pointerType:'touch'});
  assert(!input.held('attack'));
  send(view,'pointerdown');
  send(window,'blur');
  assert(!input.held('attack'));
  input.canPlay = () => false;
  send(view,'pointerdown');send(view,'pointerdown',2);
  assert(!input.pressed('attack') && !input.pressed('dodge'));
  assert.equal(send(document,'contextmenu',2),false);
});

test('desktop H5 preserves portrait and limits the duel reach on large and small displays', async () => {
  const { h5Bounds } = await import('../../js/core/orientation.js');
  for (const [w,h] of [[1920,1080],[1366,768],[1024,520],[800,450],[380,700]]) {
    const portrait = h5Bounds(w,h,false), arena = h5Bounds(w,h,true);
    assert.ok(Math.abs(portrait.width/portrait.height-9/16)<.002);
    assert.ok(Math.abs(arena.width/arena.height-16/9)<.002);
    assert.ok(arena.width*arena.scale<=Math.min(864,w*.88)+1);
    assert.ok(arena.height*arena.scale<=h*.82+1);
  }
});
