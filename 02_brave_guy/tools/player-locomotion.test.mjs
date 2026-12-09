import test from 'node:test';
import assert from 'node:assert/strict';
import {advancePlayerStride, turnPlayer, followPlayerInput} from '../js/player-locomotion.js';

function walker(hz, wall = Infinity) {
  const velocity = {x:0, z:0}, pos = {x:0, z:0};
  const moveBy = (x,z) => { pos.x = Math.min(wall, pos.x+x); pos.z += z; };
  return {pos, step(x,y) {
    return advancePlayerStride(velocity,pos,moveBy,{x,y,len:Math.hypot(x,y)},7,1/hz);
  }};
}

test('analogue travel reaches the stick speed; start and stop distance are independent of refresh rate', () => {
  for (const hz of [30,60,120]) {
    const w=walker(hz);
    assert.ok(w.step(1,0) < 7);
    for(let i=1;i<hz;i++) w.step(1,0);
    assert.ok(Math.abs(w.pos.x - (7-7*.095/2)) < 1e-8);
    const released=w.pos.x;
    for(let i=0;i<hz/3;i++) w.step(0,0);
    assert.ok(Math.abs(w.pos.x-released-7*.065/2)<1e-8);
    assert.equal(w.step(0,0),0);
    for(let i=0;i<hz/3;i++) w.step(.38,0);
    assert.ok(Math.abs(w.step(.38,0)-7*.38)<1e-8);
  }
});

test('wall contact stops the feet and sliding along the wall counts tangent travel only', () => {
  const w=walker(60,.1);
  for(let i=0;i<60;i++) w.step(1,0);
  assert.equal(w.step(1,0),0);
  // With one component blocked the character can still move down the passage.
  for(let i=0;i<60;i++) w.step(Math.SQRT1_2,Math.SQRT1_2);
  const z=w.pos.z;
  const pace=w.step(Math.SQRT1_2,Math.SQRT1_2);
  assert.ok(pace>0);
  assert.ok(Math.abs(pace-(w.pos.z-z)*60)<1e-8);
  assert.equal(w.pos.x,.1);
});

test('cornering takes the shortest turn over multiple frames at 30 and 60 Hz', () => {
  for(const hz of [30,60]) {
    let yaw=turnPlayer(0,1,0,1/hz);
    assert.ok(yaw>0 && yaw<Math.PI/2);
    for(let i=1;i<hz/5;i++) yaw=turnPlayer(yaw,1,0,1/hz);
    assert.ok(Math.abs(yaw-Math.PI/2)<1e-8);
    assert.ok(turnPlayer(Math.PI-.1,-.1,-1,1/hz)>Math.PI);
  }
});

test('direct player movement reverses on the next tick and stops without drifting', () => {
  for (const hz of [30,60,120]) {
    const pos={x:0,z:0}, move=(x,z)=>{pos.x+=x;pos.z+=z;};
    const go=(x,y)=>followPlayerInput(pos,move,{x,y,len:Math.hypot(x,y)},7,1/hz);
    assert.equal(go(0,1).yaw,0);
    assert.equal(Math.abs(go(0,-1).yaw),Math.PI);
    assert.equal(pos.z,0);
    assert.deepEqual(go(0,0),{speed:0,yaw:null});
    assert.equal(pos.z,0);
    assert.ok(Math.abs(go(.35,0).speed-7*.35)<1e-8);
  }
});

test('an obstructed player points along accepted motion, not through a wall', () => {
  const pos={x:0,z:0}, move=(x,z)=>{pos.z+=z;};
  const go=(x,y)=>followPlayerInput(pos,move,{x,y,len:Math.hypot(x,y)},7,1/60);
  assert.deepEqual(go(1,0),{speed:0,yaw:null});
  const tangent=go(1,.3);
  assert.equal(tangent.yaw,0);
  assert.ok(Math.abs(tangent.speed-2.1)<1e-8);
});
