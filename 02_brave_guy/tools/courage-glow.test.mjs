import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {CourageArts,glowOn} from '../js/glow/courage-arts.js?v=20261225ey';

const f={x:0,z:-1};
const run=(g,sec)=>{for(let t=0;t<sec;t+=1/60)g.update(1/60);};

test('the sample is opt-in',()=>{
  assert.equal(glowOn(''),false);assert.equal(glowOn('?fx=new'),true);assert.equal(glowOn('?fx=old'),false);
});
test('punch and beam effects all retire, and the screen is not left dimmed',()=>{
  const g=new CourageArts(new THREE.Scene()),hero={pos:{x:0,z:0}};
  g.punchStart(hero,f,.24);run(g,.24);assert.ok(g.items.length>0);
  g.punchEnd({x:0,z:0},{x:0,z:-15},f,6.5,5.5);run(g,2.5);
  g.beamStart(hero.pos,f,2.3);for(let t=0;t<2.3;t+=1/60){g.beamHold(hero.pos,f,t,2.3);g.update(1/60);}
  g.beamEnd(hero.pos,{x:0,z:-20},11);run(g,3);
  assert.equal(g.items.length,0);assert.equal(g.fields.length,0);assert.equal(g.shade.visible,false);
});
test('reduced motion keeps only a still range mark',()=>{
  const g=new CourageArts(new THREE.Scene(),()=>true),hero={pos:{x:0,z:0}};
  g.punchStart(hero,f,.24);g.beamStart(hero.pos,f,2.3);g.beamHold(hero.pos,f,1,2.3);g.strike({x:0,z:0},1,f,true);
  assert.equal(g.items.length,0);
  g.punchEnd({x:0,z:0},{x:0,z:-15},f,6.5,5.5);assert.equal(g.items.length,1);
});
test('the beam travels out of the hands and leaves them empty at the end',()=>{
  const b=new CourageArts(new THREE.Scene()).beam(10,40),u=b.shared;
  b.update(0,2.3);assert.equal(u.front.value,0);
  b.update(1,2.3);assert.ok(u.front.value>1&&u.tail.value<0);
  b.update(2.3,2.3);assert.ok(u.tail.value>1);
  assert.ok(b.children.every(m=>m.material.blendDst===THREE.OneFactor));
});
test('every glow module shares the game version key',()=>{
  const key=readFileSync(new URL('../js/main.js',import.meta.url),'utf8').match(/courage-arts\.js\?v=(\w+)/)[1];
  for(const n of ['courage-arts','courage-beam'])for(const m of readFileSync(new URL(`../js/glow/${n}.js`,import.meta.url),'utf8').matchAll(/\?v=(\w+)/g))assert.equal(m[1],key);
});
