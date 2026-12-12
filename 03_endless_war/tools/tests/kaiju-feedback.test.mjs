import './register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { KaijuBattle } = await import('../../js/kaiju/stage.js');
const { createMatch, planClash, resolveClash, endRound, chooseAction, resolveAttack } = await import('../../js/kaiju/rules.js');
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
  const b=new KaijuBattle({data,audio:{play:id=>{ assert.equal(id,'sfx_foe_hit'); sound++; }}});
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
  assert.ok(field.children.every(n=>n.children.length===10));
  ms=80;b.hitTarget(ents[5]);assert.deepEqual(counts(),[3,1,1,2]);
  ms=150;b.hitTarget(ents[6]);assert.deepEqual(counts(),[4,2,1,2]);
  ms=250;b.hitTarget(ents[7]);assert.deepEqual(counts(),[5,2,2,3]);
  ms=600;b.reduce=true;b.hitTarget(ents[8]);assert.deepEqual(counts(),[6,2,2,4]);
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
  const calls=[];b.v.supportBanner=(hero,line)=>{calls.push([hero,line]);return ()=>calls.push('removed');};
  b.wait=async()=>{};
  await b.cut(b.pendingCut);assert.deepEqual(calls.map(x=>Array.isArray(x)?x[0]:x),['hailan','removed']);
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
