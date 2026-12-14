import {Input} from "../../js/core/input.js";
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readJson} from './helpers.mjs';
import {setDict} from '../../js/core/i18n.js';
import {bondGauge} from '../../js/ui/hud.js';

const resonance = readJson('data/combat/resonance.json');
function fixture() {
  const heroes = ['weiyan','shenting','baizhi'].map(id => ({id,alive:true}));
  return {data:{resonance}, party:{active:heroes[0], heroes, lastSwitch:{at:10}}, time:10.5,
    meter:60, save:{bondUnlocked:id => id==='bond_weiyan_shenting'}};
}
test('合體表只標示已解鎖且仍存活的搭檔，能量與個人共鳴共享', () => {
  const g = fixture();
  assert.equal(bondGauge(g,null).value,'60%'); assert.ok(bondGauge(g,null).fill<1);
  g.meter = 100;
  assert.deepEqual(bondGauge(g,null).pairs.map(b=>b.id),['bond_weiyan_shenting']);
  g.party.heroes[1].alive=false;
  assert.equal(bondGauge(g,null).phase,'locked');
  assert.equal(g.meter,100);
});
test('可用時倒數隨遊戲時間和規則，暫停不倒數，施放時收起', () => {
  const g = fixture(), b = resonance.bonds.list[0];
  g.meter=100;
  for (const lang of ['zh-Hant','en','ja']) {
    setDict(readJson('i18n/'+lang+'.json'));
    const a = bondGauge(g,b);
    assert.equal(a.phase,'window');
    assert.equal(a.fill,1);
    assert.match(a.value,/1\.5/);
    assert.deepEqual(bondGauge(g,b),a);
  }
  g.party.cast={};
  assert.notEqual(bondGauge(g,b).phase,'window');
  g.party.cast=null;
  g.meter=99;
  assert.equal(bondGauge(g,b).value,'99%');
  g.meter=100;
  g.time=12.1;
  assert.equal(bondGauge(g,null).phase,'swap'); assert.ok(bondGauge(g,null).fill<1);
});

test('合體技黑框未閉合不預存觸控、輔助點擊或 G，閉合後三者可以觸發', t => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  t.after(()=>{delete globalThis.window; delete globalThis.document;});
  const button = Object.assign(new EventTarget(),{dataset:{act:'bond'},classList:{add(){},remove(){}},disabled:true});
  const zone = Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:0,bottom:350,width:180})});
  const input = new Input({querySelector:()=>button,querySelectorAll:()=>[button]},zone,
    {style:{},classList:{add(){},remove(){}}},{style:{}});
  const send=(to,type,attrs)=>to.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),attrs));
  for(const usable of [false,true]){
    button.disabled=!usable;
    send(window,'keydown',{code:'KeyG'});
    assert.equal(input.pressed('bond'),usable);
    send(window,'keyup',{code:'KeyG'});
    send(button,'click',{detail:0});
    assert.equal(input.pressed('bond'),usable);
    send(button,'pointerdown',{button:0,pointerId:9,pointerType:'touch'});
    assert.equal(input.pressed('bond'),usable);
    assert.equal(input.held('bond'),usable);
    send(window,'pointerup',{pointerId:9});
  }
});
