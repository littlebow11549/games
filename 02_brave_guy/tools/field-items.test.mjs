import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){return n(s.split('?')[0],c);}});
const {createBag,createDropClock,ITEMS,DROP,ITEM_SETS}=await import('../js/field-items.js');
const {createBond,chooseAssist,bestHeading,BOND}=await import('../js/companion-assist.js');

test('every item turns up once per bag and never twice in a row',()=>{
  const next=createBag();let last=null;
  for(let r=0;r<200;r++){const seen=new Set();for(let i=0;i<5;i++){const k=next();assert.notEqual(k,last);last=k;seen.add(k);}assert.equal(seen.size,5);}
});
test('drops follow the kill count and the field limit',()=>{
  const c=createDropClock();let n=0;for(let i=0;i<DROP.first;i++)n+=c.kill(0);assert.equal(n,1);
  for(let i=0;i<DROP.kills-1;i++)assert.equal(c.kill(0),false);
  assert.equal(c.kill(0),false,'too soon');c.tick(DROP.gap);assert.equal(c.kill(DROP.field),false);assert.equal(c.kill(0),true);
});
test('a boss fight brings one item every 25 seconds',()=>{
  const c=createDropClock();let n=0;for(let t=0;t<60;t+=.1)n+=c.boss(.1,0);assert.equal(n,3);
});
test('every set names all five items',()=>{for(const s of Object.values(ITEM_SETS))assert.deepEqual(Object.keys(s).sort(),Object.keys(ITEMS).sort());});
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
