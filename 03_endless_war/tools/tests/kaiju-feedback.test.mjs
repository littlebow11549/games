import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { KaijuBattle } = await import('../../js/kaiju/stage.js');
const { createMatch, planClash, resolveClash, endRound, chooseAction, resolveAttack, encounterSupports, useSupport } = await import('../../js/kaiju/rules.js');
const data = JSON.parse(readFileSync(new URL('../../data/combat/kaiju.json', import.meta.url)));

function element() {
  const classes = new Set();
  return {
    children:[], append(node) { this.children.push(node); }, remove() {}, setAttribute() {},
    style:{setProperty(){}}, getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
    classList:{toggle(c,on=!classes.has(c)){ if(on)classes.add(c);else classes.delete(c);return on; },
      contains:c=>classes.has(c),remove:c=>classes.delete(c),add:c=>classes.add(c)},
  };
}

test('Confirmed hits burst individually. Misses, decoys, expired and duplicate taps give no impact', t => {
  let ms=0, shake=0, buzz=0, sound=0;
  const mock = (key,value) => {
    const original=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>{ if(original) Object.defineProperty(globalThis,key,original); else delete globalThis[key]; });
  };
  mock('performance',{ now:()=>ms });
  mock('document',{ createElement:element });
  mock('matchMedia',()=>({matches:false}));
  mock('navigator',{vibrate:()=>buzz++});
  const b=new KaijuBattle({data,audio:{play:(id,opts)=>{ assert.equal(id,'sfx_duel_green_orb'); assert.equal(opts.vol,.55); sound++; }}});
  const field=element();
  b.v={field,world:{animate:()=>shake++},el:{querySelector:()=>null}};
  b.m={};b.clock=5;
  const ents=Array.from({length:9},()=>({shown:true,el:element(),tg:{endMs:1000}}));
  b.cur={ents,start:0,fakeHits:0};
  ents[0].shown=false; ents[1].tg.fake=true; ents[2].tg.endMs=4;
  const counts=()=>[field.children.length,shake,buzz,sound];
  for(const target of [...ents.slice(0,3),{...ents[3]}]) b.hitTarget(target);
  assert.deepEqual(counts(),[0,0,0,0]);
  assert.equal(b.cur.fakeHits,1);
  b.hitTarget(ents[3]);b.hitTarget(ents[3]);b.hitTarget(ents[4]);
  assert.deepEqual(counts(),[2,1,1,1]);
  assert.ok(field.children.every(n=>n.children.length===11 && n.children[0].className.includes('kj-orb-afterimage')));
  ms=80;b.hitTarget(ents[5]);assert.deepEqual(counts(),[3,1,1,2]);
  ms=150;b.hitTarget(ents[6]);assert.deepEqual(counts(),[4,2,1,2]);
  ms=250;b.hitTarget(ents[7]);assert.deepEqual(counts(),[5,2,2,3]);
  ms=600;b.reduce=true;b.hitTarget(ents[8]);assert.deepEqual(counts(),[6,2,2,4]);
  assert.equal(field.children.at(-1).children.length,10);
});

test('Support closes on selection, calls the matching spirit once and stays used next round',async()=>{
  const b=new KaijuBattle({data,root:null});
  b.m=createMatch({data,kaijuIndex:0,seed:41});
  b.k=data.kaiju[0];
  b.v={sup:element(),supBtn:element(),hint:element(),el:{dataset:{}}};
  b.ui='ready';b.refresh=()=>{};
  b.support('delay');assert.equal(b.m.supportUsed,false);
  b.keyAction('Space');b.keyAction('Digit4');
  assert.equal(b.m.mods.extraMs,1000);
  b.alive = true;
  const calls = [];
  b.v.el = element();
  b.v.say = () => {};
  let decode;
  b.v.prepareSupport = () => new Promise(resolve => { decode = resolve; });
  b.v.supportBanner = (hero,line) => { calls.push([hero,line]); return {style:{}, remove:()=>calls.push('removed')}; };
  const pending = b.cut(b.pendingCut);
  const tick = async ms => {
    b.clock += ms;
    b.timers = b.timers.filter(timer => { if (timer.at>b.clock) return true; timer.res(); return false; });
    await new Promise(resolve=>setImmediate(resolve));
  };
  await tick(2500);
  assert.deepEqual(calls,[]);
  decode(); await tick(0); await tick(16);
  await tick(1400); assert.equal(calls.length,1);
  await tick(250); await pending;
  assert.deepEqual(calls.map(x=>Array.isArray(x)?x[0]:x),['hailan','removed']);
  assert.equal(b.v.sup.classList.contains('on'),false);
  planClash(b.m);resolveClash(b.m,[],{cHits:[],fakeHits:0});
  if(b.m.phase==='choose'){chooseAction(b.m,'wait');resolveAttack(b.m,'none');}
  endRound(b.m);
  b.toggleSupport();assert.equal(b.v.sup.classList.contains('on'),false);
  assert.equal(b.m.supportUsed,true);
});

test('Same board: first claimant breaks an orb; CPU never scores twice or takes a decoy', t => {
  const old = Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:element}});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document;});
  const b=new KaijuBattle({data,reduce:true});
  b.v={field:element(),fc:element(),el:{classList:element().classList}};
  b.m={}; const orb=()=>({el:element(),shown:true,cpuAt:350,tg:{endMs:600}});
  const first=orb(), late=orb(), fake=orb(), expired=orb();
  fake.tg.fake=true; expired.tg.endMs=360;
  b.cur={start:0,ents:[first,late,fake,expired]};
  b.clock=270; b.hitTarget(first);
  b.clock=400; for(const e of b.cur.ents)b.claimCpuOrb(e);
  b.hitTarget(late); b.claimCpuOrb(late);
  assert.equal(first.hit,true); assert.notEqual(first.cpu,true);
  assert.equal(late.cpu,true); assert.notEqual(late.hit,true);
  assert.notEqual(fake.cpu,true); assert.notEqual(expired.cpu,true);
  assert.equal(b.v.field.children.length,2);
});

test('六場支援遵循當下劇情，受傷與離隊者不可點選或用快捷鍵叫出', () => {
  const { stages } = JSON.parse(readFileSync(new URL('../../data/combat/progression.json', import.meta.url)));
  const rosters = [
    ['baizhi','shenting'], ['baizhi','shenting','yueli'], ['yueli','hailan'],
    ['baizhi','yueli','hailan','shipo'], ['baizhi','shenting','yueli','hailan','shipo'],
    ['baizhi','shenting','yueli','hailan','shipo'],
  ];
  for (const [i, expected] of rosters.entries()) {
    const d = structuredClone(data);
    d.shared.support = encounterSupports(d.shared.support, stages, i + 1);
    assert.deepEqual(Object.values(d.shared.support).map(s => s.id), expected);
    const b = new KaijuBattle({data:d, root:null, kaijuIndex:i});
    b.m = createMatch({data:d,kaijuIndex:i});
    for (const k of Object.keys(data.shared.support)) if (!d.shared.support[k]) assert.equal(useSupport(b.m,k),false);
    b.v={sup:element(),supBtn:element(),hint:element(),el:{dataset:{}}};
    b.ui='ready';b.refresh=()=>{}; b.keyAction('Space');
    b.keyAction('Digit'+(expected.length+1));
    assert.equal(b.m.supportUsed,false);
    b.keyAction('Digit1');
    assert.equal(b.pendingCut,'kcut_support_'+expected[0]);
  }
});
