import test from 'node:test';
import assert from 'node:assert/strict';
import {moveEnemyStride,finishEnemyStride} from '../js/enemy-stride.js';

function enemy() {
  return {
    yaw:.4, previousFacing:0, strideSpeed:4, pos:{x:0,z:0}, floorAnchor:{x:0,z:0},
    visual:{
      root:{position:{x:0,z:0},rotation:{y:0}}, actions:{backstep:true},
      play(state){ this.state=state; },
      playStride(state,rate){ this.state=state; this.rate=rate; },
    },
  };
}

test('cornering follows the walkable portion of a step and preserves attack aim',()=>{
  const e=enemy();
  moveEnemyStride(e,{x:1,z:1},.4);
  e.floorAnchor.x=.2; e.pos.x=.2; e.pos.z=0;
  finishEnemyStride(e,.1);
  assert.equal(e.visual.state,'run');
  assert.equal(e.visual.rate,.5);
  assert(Math.abs(e.visual.root.rotation.y-1.2)<1e-9);
  assert.equal(e.yaw,.4);
});

test('crowd pushes and blocked steps never drive walking in place',()=>{
  for (const wall of [false,true]) {
    const e=enemy();
    moveEnemyStride(e,{x:0,z:1},.4);
    e.floorAnchor.z=wall ? 0 : .4;
    e.pos.x=.6; e.pos.z=0; // pushed sideways after the requested forward step
    finishEnemyStride(e,.1);
    assert.equal(e.visual.state,'idle');
  }
});

test('authored backsteps retreat facing the target and ignore preceding knockback',()=>{
  const e=enemy();
  e.pos.z=e.visual.root.position.z=2;
  moveEnemyStride(e,{x:0,z:1},-.4);
  e.floorAnchor.z=e.pos.z;
  finishEnemyStride(e,.1);
  assert.equal(e.visual.state,'backstep');
  assert(Math.abs(e.visual.root.rotation.y)<1e-9);
  assert(Math.abs(e.visual.rate-1)<1e-9);
});
