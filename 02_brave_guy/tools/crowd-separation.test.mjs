import test from 'node:test';
import assert from 'node:assert/strict';
import {makeEnemySeparation,crowdBody} from '../js/crowd-separation.js';

const alive=e=>e.state!=='dead'&&e.state!=='spawn';
const mob=(x,z,o={})=>({pos:{x,z},y:0,state:'chase',def:{radius:.42,body:.5},...o});
const gap=(a,b)=>Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)-crowdBody(a)-crowdBody(b);
const far={pos:{x:60,z:60},state:'free'};

test('a pile of enemies opens up until no two bodies overlap, and never jumps',()=>{
 const f=makeEnemySeparation();
 const pile=Array.from({length:46},(_,i)=>mob(Math.cos(i*2.4)*i*.03,Math.sin(i*2.4)*i*.03,{state:i%5?'chase':'spawn',def:{radius:.42,body:.4+(i%4)*.12}}));
 for(let k=0;k<240;k++){
  const before=pile.map(e=>({...e.pos}));
  f(pile,far,.5,alive);
  if(k>30)pile.forEach((e,i)=>assert(Math.hypot(e.pos.x-before[i].x,e.pos.z-before[i].z)<.8));
 }
 for(const a of pile)for(const b of pile)if(a!==b)assert(gap(a,b)>-.03,'overlap '+gap(a,b));
});
test('enemies pressing towards the hero keep their spacing',()=>{
 const f=makeEnemySeparation(),hero={pos:{x:0,z:0},state:'free'};
 const ring=Array.from({length:40},(_,i)=>mob(Math.cos(i*2.4)*(3+i*.15),Math.sin(i*2.4)*(3+i*.15)));
 for(let k=0;k<420;k++){
  for(const e of ring){const d=Math.hypot(e.pos.x,e.pos.z)||1,v=3.8/60*(e.crowded?.35:1);e.pos.x-=e.pos.x/d*v;e.pos.z-=e.pos.z/d*v;}
  f(ring,hero,.5,alive);
 }
 for(const a of ring){
  assert(Math.hypot(a.pos.x,a.pos.z)>=.92-1e-6);
  for(const b of ring)if(a!==b)assert(gap(a,b)>-.2,'overlap '+gap(a,b));
 }
});
test('a boss is not moved by the crowd, pushes the hero, and airborne or fallen enemies do not collide',()=>{
 const f=makeEnemySeparation();
 const boss=mob(0,0,{def:{radius:1.5,boss:true}}),near=mob(.6,0),air=mob(.6,.1,{y:1}),dead=mob(.6,.2,{state:'dead'}),hero={pos:{x:0,z:1},state:'free'};
 f([boss,near,air,dead],hero,.5,alive);
 assert.deepEqual(boss.pos,{x:0,z:0});
 assert(Math.abs(Math.hypot(hero.pos.x,hero.pos.z)-2)<1e-9);
 assert(near.pos.x>.6);assert.deepEqual(air.pos,{x:.6,z:.1});assert.deepEqual(dead.pos,{x:.6,z:.2});
 const slip={pos:{x:0,z:1},state:'dodge'};f([boss],slip,.5,alive);assert.deepEqual(slip.pos,{x:0,z:1});
});
