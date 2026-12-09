import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import {ProcVisual} from '../js/visuals.js';
import {moveEnemyStride,finishEnemyStride,turnEnemyFacing} from '../js/enemy-stride.js';
import {makeCrowdVisualBudget} from '../js/crowd-visual-budget.js';

function enemy() {
  return {
    yaw:.4, state:'chase', shown:true, pos:{x:0,z:0}, floorAnchor:{x:0,z:0},
    visual:{root:{position:{x:0,z:0},rotation:{y:0}}, actions:{backstep:true}},
  };
}

test('cornering follows the walkable portion of a step and preserves attack aim',()=>{
  const e=enemy();
  moveEnemyStride(e,{x:1,z:1},.4);
  e.floorAnchor.x=.2; e.pos.x=.2; e.pos.z=0;
  assert.equal(finishEnemyStride(e,.1),2);
  assert.equal(e.strideMode,'run');
  assert(Math.abs(e.visual.root.rotation.y-1.2)<1e-9);
  assert.equal(e.yaw,.4);
});

test('crowd pushes and blocked steps never drive walking in place',()=>{
  for (const wall of [false,true]) {
    const e=enemy();
    moveEnemyStride(e,{x:0,z:1},.4);
    e.floorAnchor.z=wall ? 0 : .4;
    e.pos.x=.6; e.pos.z=0; // pushed sideways after the requested forward step
    assert.equal(finishEnemyStride(e,.1),0);
    assert.equal(e.strideMode,'idle');
  }
});

test('authored backsteps retreat facing the target and ignore preceding knockback',()=>{
  const e=enemy();
  e.pos.z=e.visual.root.position.z=2;
  moveEnemyStride(e,{x:0,z:1},-.4);
  e.floorAnchor.z=e.pos.z;
  assert(Math.abs(finishEnemyStride(e,.1)-4)<1e-9);
  assert.equal(e.strideMode,'backstep');
  assert(Math.abs(e.visual.root.rotation.y)<1e-9);
});

test('a rear attack pivots to locked aim along the shortest arc before contact',()=>{
  const e=enemy();
  e.visual.root.rotation.y=Math.PI-.02;
  e.yaw=-Math.PI+.3;
  turnEnemyFacing(e,e.yaw,.1);
  assert(Math.abs(e.visual.root.rotation.y-(Math.PI+.08))<1e-9);
  for(let i=0;i<20;i++) turnEnemyFacing(e,e.yaw,.1);
  assert(Math.abs(Math.sin(e.visual.root.rotation.y-e.yaw))<1e-9);
});

test('visible feet use current world speed and final root every tick while distant mixers skip frames',()=>{
  const crowd=makeCrowdVisualBudget(THREE),e=enemy(),poses=[],feet=[],speeds=[];
  Object.assign(e.visual,{
    playGroundStride(mode,speed){this.state=mode; speeds.push(speed);},
    update(dt){poses.push([this.state,dt]);},
    updateGroundFeet(){feet.push(this.root.position.z);},
  });
  e.strideMode='run';e.crowdAnimStep=.1;
  for(const speed of [2,3,4,5]){
    e.visual.root.position.z+=.02*speed;
    crowd.animate(e,.02,speed);
  }
  assert.deepEqual(speeds,[2,3,4,5]);
  assert.equal(feet.length,4);
  assert(Math.abs(feet.at(-1)-.28)<1e-9);
  assert.deepEqual(poses,[['run',.02]]);
  e.state='windup';e.strideMode=null;e.visual.state='attack';
  crowd.animate(e,.02,0);
  assert.deepEqual(poses.at(-1),['attack',.02]);
  assert.equal(feet.length,4);
});

test('airborne, frozen and offscreen actors skip the grounded foot solve',()=>{
  const crowd=makeCrowdVisualBudget(THREE),e=enemy();let mixer=0,feet=0;
  Object.assign(e.visual,{playGroundStride(){},update(){mixer++;},updateGroundFeet(){feet++;}});
  e.strideMode='run';e.fly=true;
  crowd.animate(e,.02,3);
  e.fly=false;e.freezePose=true;e.guestHold=.3;
  crowd.animate(e,.02,0);
  e.freezePose=false;e.guestHold=0;e.crowdDrawOmit=true;
  crowd.animate(e,.02,3);
  assert.equal(mixer,2);assert.equal(feet,0);
});

test('procedural bipeds plant the rigid shoes at both sizes; snake and spirit rigs keep their native movement',()=>{
  for (const size of [.8,1.4]) {
    const visual=new ProcVisual('kaban'), last=new Map();
    visual.root.scale.setScalar(size);
    let samples=0;
    for (let i=0;i<100;i++) {
      visual.root.position.z+=.045;
      visual.playGroundStride('run',2.7);visual.update(1/60);visual.updateGroundFeet(1/60);
      for (const leg of visual.footing.legs) {
        const toe=leg.foot.localToWorld(new THREE.Vector3(0,-.04,.10));
        if (leg.planted && last.has(leg)) {assert(toe.distanceTo(last.get(leg))<.001); samples++;}
        if (leg.planted) last.set(leg,toe); else last.delete(leg);
      }
    }
    assert(samples>30);
    visual.dispose();
  }
  for (const kind of ['baguashe','angel','brave_spirit']) {
    const visual=new ProcVisual(kind);
    assert(!visual.footing);
    visual.playGroundStride('run',2.7);visual.update(1/60);
    assert.equal(visual.state,'run');
    visual.dispose();
  }
});

test('a procedural fighter carries the last shoe contacts into the first windup frame',()=>{
  const visual=new ProcVisual('kaban'),crowd=makeCrowdVisualBudget(THREE),e=enemy();
  e.visual=visual;e.strideMode='run';
  for(let i=0;i<40;i++) {
    visual.root.position.z+=.04;crowd.animate(e,1/60,2.4);
  }
  const toe=leg=>leg.foot.localToWorld(new THREE.Vector3(0,-.04,.1));
  const before=visual.footing.legs.map(toe);
  e.state='windup';e.strideMode=null;visual.play('attack',.6);
  visual.root.rotation.y+=.1;crowd.animate(e,1/60,0);
  visual.footing.legs.forEach((leg,i)=>assert(toe(leg).distanceTo(before[i])<.001));
  for(let i=0;i<30;i++) crowd.animate(e,1/60,0);
  assert.equal(visual.footing.transitioning,false);
  assert.equal(visual.state,'attack');
  visual.dispose();
});
