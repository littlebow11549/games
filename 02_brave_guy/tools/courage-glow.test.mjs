import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {ImpactFeel,LEVELS} from '../js/glow/impact-feel.js?v=20261226items';
import {dressGlow,palOf} from '../js/glow/glow-dress.js?v=20261226items';
import {lighten} from '../js/glow/blend.js?v=20261226items';
import {CourageArts,TIERS,glowOn} from '../js/glow/courage-arts.js?v=20261226items';

const f={x:0,z:-1};
const run=(g,sec)=>{for(let t=0;t<sec;t+=1/60)g.update(1/60);};

test('glow is the default and ?fx=old keeps the previous look',()=>{
  assert.equal(glowOn(''),true);assert.equal(glowOn('?fx=new'),true);assert.equal(glowOn('?fx=old'),false);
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
  for(const n of ['courage-arts','courage-beam','glow-dress'])for(const m of readFileSync(new URL(`../js/glow/${n}.js`,import.meta.url),'utf8').matchAll(/\?v=(\w+)/g))assert.equal(m[1],key);
});
test('impact feedback fades out, caps the flash rate, and is off under reduced motion',()=>{
  const g=new CourageArts(new THREE.Scene()),cam=()=>new THREE.PerspectiveCamera(58,1),feel=new ImpactFeel(g);
  let flashes=0;for(let i=0;i<60;i++){const c=cam();g.flash=0;feel.hit('final',f);if(g.flash)flashes++;feel.move(c,1.35,1/60);}
  assert.ok(flashes<=3,String(flashes));
  let c;for(let i=0;i<180;i++){c=cam();feel.move(c,0,1/60);feel.tilt(c,0,58);}
  assert.ok(c.position.length()<.01&&Math.abs(c.fov-58)<.05);
  const off=new ImpactFeel(g,()=>true),d=cam();for(const k of Object.keys(LEVELS))assert.equal(off.hit(k,f),0);off.move(d,1.3,1/60);off.tilt(d,1.3,58);assert.equal(d.position.length(),0);
});
test('light effects are additive while ground warnings keep their own blending',()=>{
  const m=()=>new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));
  const none=()=>{},fx={add:o=>o,ring:none,releaseWave:none,dome:none,braveQuake:none},g=new CourageArts(new THREE.Scene()),lit=dressGlow(fx,g),a=m(),w=m();w.name='Boss | fixed lane warning';a.name='Attack | x';
  lit.add(a);lit.add(w);assert.equal(a.material.blending,THREE.AdditiveBlending);assert.equal(w.material.blending,THREE.NormalBlending);
  assert.equal(lighten(m(),false).material.blending,THREE.NormalBlending);assert.equal(palOf(0xffc061),'courage');
});
test('every step from attack to ultimate is stronger than the one before',()=>{
  const steps=['attack','skill1','skill2','skill3','ult'].map(k=>TIERS[k]);
  for(let i=1;i<steps.length;i++)for(const k of ['dim','lines','boom','ring'])assert.ok(steps[i][k]>=steps[i-1][k]&&(k==='ring'&&i===1||steps[i][k]>steps[i-1][k]),k+i);
  const feel=['light','heavy','skill1','skill2','skill3','final'].map(k=>LEVELS[k]);
  for(let i=1;i<feel.length;i++)for(let j=0;j<5;j++)assert.ok(feel[i][j]>=feel[i-1][j]);
});
