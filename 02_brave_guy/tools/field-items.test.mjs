import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){return n(s.split('?')[0],c);}});
const {createBag,createDropClock,ITEMS,DROP,ITEM_SETS,ITEM_STAGES,TOUCH,FOODS}=await import('../js/field-items.js');
const {createBond,chooseAssist,bestHeading,BOND}=await import('../js/companion-assist.js');

test('every item turns up once per bag and never twice in a row',()=>{
  const next=createBag();let last=null;
  for(let r=0;r<200;r++){const seen=new Set();for(let i=0;i<6;i++){const k=next();assert.notEqual(k,last);last=k;seen.add(k);}assert.equal(seen.size,6);}
});
test('drops follow the kill count and the field limit',()=>{
  const c=createDropClock();let n=0;for(let i=0;i<DROP.first;i++)n+=c.kill(0);assert.equal(n,1);
  for(let i=0;i<DROP.kills-1;i++)assert.equal(c.kill(0),false);
  assert.equal(c.kill(0),false,'too soon');c.tick(DROP.gap);assert.equal(c.kill(DROP.field),false);assert.equal(c.kill(0),true);
});
test('a boss fight brings one item every 25 seconds',()=>{
  const c=createDropClock();let n=0;for(let t=0;t<60;t+=.1)n+=c.boss(.1,0);assert.equal(n,3);
});
test('every set names its five items; food is shared',()=>{for(const s of Object.values(ITEM_SETS))assert.deepEqual([...Object.keys(s),'heal'].sort(),Object.keys(ITEMS).sort());assert.deepEqual(Object.keys(FOODS),['riceball','chicken','bento','bun','cocoa']);const next=createBag(Math.random,Object.keys(FOODS)),seen=new Set();for(let i=0;i<5;i++)seen.add(next());assert.equal(seen.size,5);});
test('the bond must be earned again and waits between assists',()=>{
  const b=createBond();b.add('hit',99);assert.equal(b.ready,false);b.add('hit',5);assert.equal(b.value,100);assert.equal(b.ready,true);
  b.spend('skill1');assert.equal(b.value,0);b.add('perfect',20);assert.equal(b.ready,false);b.tick(BOND.gap);assert.equal(b.ready,true);b.add('hurt');assert.equal(b.ready,false);
});
test('the assist fits the moment',()=>{
  assert.equal(chooseAssist({}),null);assert.equal(chooseAssist({seen:3}),'skill1');assert.equal(chooseAssist({seen:6,near:5}),'skill2');
  assert.equal(chooseAssist({seen:6,near:5,hp:.2}),'skill3');assert.equal(chooseAssist({seen:6,hp:.2,combo:120}),'ult');assert.equal(chooseAssist({seen:6,combo:120,ultUsed:true}),'skill1');
});
test('the straight shot faces the thickest group',()=>{
  const yaw=bestHeading({x:0,z:0},[{x:0,z:-5},{x:8,z:0},{x:9,z:.5},{x:7,z:-.5}]);assert.ok(Math.abs(yaw-Math.PI/2)<.2);assert.equal(bestHeading({x:0,z:0},[]),null);
});
test('fourteen stages have a named item set; the tutorial and the last fight have none',()=>{
  assert.equal(Object.keys(ITEM_STAGES).length,14);assert.equal(ITEM_STAGES['1-0'],undefined);assert.equal(ITEM_STAGES['4-1'],undefined);
  for(const s of Object.values(ITEM_STAGES))assert.ok(ITEM_SETS[s],s);
});
test('every item name is translated',async()=>{
  const {readFileSync}=await import('node:fs');for(const l of['en','ja']){const src=readFileSync(new URL(`../js/lang_${l}.js`,import.meta.url),'utf8');for(const s of [...Object.values(ITEM_SETS),FOODS])for(const n of Object.values(s))assert.ok(src.includes(`"${n}":`),l+' '+n);}
});

test('each playable character has a set of their own',()=>{
  assert.deepEqual(Object.keys(ITEM_SETS).sort(),['angel','campus','night','nightmare','office']);
  const names=Object.values(ITEM_SETS).flatMap(s=>Object.values(s));assert.equal(new Set(names).size,names.length);
  assert.deepEqual(TOUCH.brave,{mult:1,linger:1});assert.ok(TOUCH.angel.linger>1&&TOUCH.nightmare.mult>1);
});
test('food gives a quarter of health and only turns up when health is low',async()=>{
  assert.equal(ITEMS.heal.gain,.25);assert.equal(ITEMS.heal.low,.7);
  const src=await (await import('node:fs/promises')).readFile(new URL('../js/field-items.js',import.meta.url),'utf8');
  assert.match(src,/if \(owed && low\) \{ owed = false; return 'heal'; \}/);assert.match(src,/if \(kind === 'heal' && !low\) \{ owed = true; kind = bag\(\); \}/);
  assert.match(src,/if \(held === 'heal' && well\(\)\) \{ whole\(\); return false; \}/,'never wasted at full health');
});
