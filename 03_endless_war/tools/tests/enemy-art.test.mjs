// The preview changes presentation only. Legacy spells and collisions keep their original paths.
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const { EnemyArt } = await import('../../js/combat/enemy-art.js');
const { Projectiles } = await import('../../js/combat/proj.js');

function fixture() {
  const scene = new THREE.Scene();
  const art = new EnemyArt(scene, () => false);
  for (const [key, count] of Object.entries({spit:8, spit_pool:8, tracer:16, selfdestruct:12})) {
    art.frames[key] = Array.from({length: count}, () => new THREE.Texture());
  }
  return {scene, art};
}

test('AR-051 C 的預兆可中斷，爆開和槍口各取正確幀段，清場釋放效果', () => {
  const {scene, art} = fixture();
  const charge = art.play('charge', 1, 1, 1, 2, 1);
  art.update(.6);
  assert.equal(scene.children[0].material.map, art.frames.selfdestruct[2]);
  charge.remove(); charge.remove();
  assert.equal(scene.children.length, 0);
  art.play('burst', 1, 1, 1, 4, .5);
  art.play('muzzle', 2, 1, 2, 1, .12);
  assert.equal(scene.children[0].material.map, art.frames.selfdestruct[4]);
  assert.equal(scene.children[1].material.map, art.frames.tracer[8]);
  art.update(.13);
  assert.equal(scene.children.length, 1);
  art.clear();
  assert.equal(scene.children.length, 0);
});

test('AR-051 C 吐息命中一次，落地只生成殘留貼花，吸收、清場及我方彈不觸發', () => {
  const {scene, art} = fixture();
  let hits = 0, absorb = false;
  const g = {scene, fx:{enemyArt:art}, party:{active:{x:1,z:0,radius:.4},bf:{absorbs:()=>absorb}},
    foes:[], canWalk:()=>true, damageHero:()=>{hits++;}};
  const projectiles = new Projectiles(g);
  const shot = {team:'foe', attackId:'enemy02_spit',x:0,z:0,dir:{x:1,z:0},speed:10,range:10,r:.2,dmg:6};
  projectiles.spawn(shot); projectiles.update(.1); projectiles.update(.1);
  assert.equal(hits,1); assert.equal(art.effects.size,0);
  absorb = true; projectiles.spawn(shot); projectiles.update(.1);
  assert.equal(hits,1); assert.equal(art.effects.size,0);
  absorb = false; projectiles.spawn({...shot, range:.5}); projectiles.update(.1);
  assert.equal(hits,1); assert.equal(scene.children[0].userData.enemyFx,'pool');
  art.update(1.2); assert.equal(scene.children.length,0);
  projectiles.spawn({...shot,team:'hero',attackId:undefined});
  assert.equal(projectiles.list[0].m.userData.enemyFx,undefined);
  projectiles.clear(); assert.equal(scene.children.length,0);
  delete art.frames.spit; projectiles.spawn(shot);
  assert.equal(projectiles.list[0].m.userData.enemyFx,undefined);
  projectiles.update(.1); assert.equal(hits,2);
});
