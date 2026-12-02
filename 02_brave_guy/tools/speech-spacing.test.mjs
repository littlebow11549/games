import test from 'node:test';
import assert from 'node:assert/strict';
import {speechSlotFree,heroRect,bubbleRect} from '../js/speech-spacing.js';

const hero = heroRect({x:400,y:300},{x:400,y:230});

test('a bubble may not cover the hero',()=>{
  assert.equal(speechSlotFree({x:410,y:300},[],hero),false); // enemy beside the hero: bubble rises over the body
  assert.equal(speechSlotFree({x:400,y:210},[],hero),true);  // enemy behind the hero: bubble sits above the head
  assert.equal(speechSlotFree({x:620,y:300},[],hero),true);
});

test('a bubble may not overlap an existing bubble',()=>{
  const taken=[bubbleRect({x:200,y:150})];
  assert.equal(speechSlotFree({x:260,y:160},taken,null),false);
  assert.equal(speechSlotFree({x:420,y:160},taken,null),true);
  assert.equal(speechSlotFree({x:200,y:240},taken,null),true);
});
