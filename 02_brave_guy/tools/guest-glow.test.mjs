import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {CourageArts} from '../js/glow/courage-arts.js?v=20261227rush1';
import {GuestArts,HOLD} from '../js/glow/guest-arts.js?v=20261229nowing1';

const p={x:0,z:0},f={x:0,z:-1},pts=Array.from({length:5},(_,i)=>({x:Math.sin(i/5*Math.PI*2)*4.5,z:Math.cos(i/5*Math.PI*2)*4.5}));
const make=(reduce=false)=>{const g=new CourageArts(new THREE.Scene(),()=>reduce),hits=[];return {g,hits,a:new GuestArts(g,l=>hits.push(l))};};
const run=(g,sec)=>{let most=0;for(let t=0;t<sec;t+=1/60){g.update(1/60);most=Math.max(most,g.items.length);}return most;};
const casts={
 angel:{attack:a=>a.shout(p,f,2),skill1:a=>a.scream(p,f,8,28),skill2:a=>a.freeze(p,9),skill3:a=>{a.ward(p,pts,4.5,3);pts.forEach((q,i)=>a.star(q,3.2,i===4));},ult:a=>{a.storm(p,4);a.stormEnd(p);}},
 nightmare:{skill1:a=>{a.dash({pos:p},f,.35,3.4);a.dashEnd({x:0,z:14},p,f,3.4);},skill2:a=>{a.summon(p,Array(5).fill(p));a.volley({x:0,y:2,z:0},f,true);a.waveHit(p);},skill3:a=>a.enough(p,13),ult:a=>{a.court(p,f);a.verdict(p,3.6);a.courtEnd(p);}},
};
for(const [who,set] of Object.entries(casts))for(const [name,cast] of Object.entries(set)){
 test(`${who} ${name} retires completely and leaves the screen clear`,()=>{
  const {g,a}=make();cast(a);const most=run(g,14);
  assert.ok(most>0&&most<=480,`${most}`);assert.equal(g.items.length,0);assert.equal(g.fields.length,0);assert.equal(g.shade.visible,false);
 });
 test(`${who} ${name} is still under reduced motion`,()=>{
  const {g,a,hits}=make(true);cast(a);assert.ok(g.items.length<=7);assert.equal(g.fields.length,0);assert.equal(hits.length,0);
 });
}
test('leaving a stage cancels guest effects that are still running',()=>{
 const {g,a}=make();a.storm(p,4);a.court(p,f);run(g,.3);a.clear();run(g,3);assert.equal(g.items.length,0);assert.equal(g.fields.length,0);
});
test('hit stop grows with the skill tier',()=>assert.ok(HOLD.skill1<HOLD.skill2&&HOLD.skill2<HOLD.skill3&&HOLD.skill3<HOLD.final));
test('guest glow modules share the game version key',()=>{
 const key=readFileSync(new URL('../js/main.js',import.meta.url),'utf8').match(/courage-arts\.js\?v=(\w+)/)[1];
 for(const n of ['guest-arts','portal-art'])for(const m of readFileSync(new URL(`../js/glow/${n}.js`,import.meta.url),'utf8').matchAll(/\?v=(\w+)/g))assert.equal(m[1],key);
});
test('no feather wings behind the angel or the nightmare when they cast',()=>assert.doesNotMatch(readFileSync(new URL('../js/glow/guest-arts.js',import.meta.url),'utf8'),/FEATHER|wings\(/));
