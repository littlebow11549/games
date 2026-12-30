import test from 'node:test';
import assert from 'node:assert/strict';
import {impactWaveShape} from '../js/attack-art.js';
import * as impact from '../js/impact-art.js';
import * as shadows from '../js/actor-shadows.js';
import * as hud from '../js/battle-readability.js';
test('crowd health meter keeps targeted and damaged enemies, not every untouched mob',()=>{
 assert.equal(typeof hud.revealMobHealth,'function');
 assert(hud.revealMobHealth(5,false,10,10));
 assert(!hud.revealMobHealth(16,false,10,10));
 assert(hud.revealMobHealth(16,true,10,10));
 assert(hud.revealMobHealth(16,false,6,10));
});

test('impact angle comes from projected aim, with a stable fallback for point-blank hits',()=>{
 assert.equal(typeof impact.impactAngle,'function');
 assert.equal(impact.impactAngle(0,0),0);
 assert.equal(impact.impactAngle(24,0),0);
 assert(Math.abs(impact.impactAngle(0,16)+Math.PI/2)<.00001);
 assert(Math.abs(Math.abs(impact.impactAngle(-24,0))-Math.PI)<.00001);
});
test('contact stamps retain a dark foot anchor and fall off smoothly into the penumbra',()=>{
 assert.equal(typeof shadows.contactFalloff,'function');
 const f=shadows.contactFalloff;
 assert(f(0)>.9&&f(.4)>.5&&f(.72)>.05);
 assert(f(.4)>f(.72)&&f(.72)>f(.88));
 assert.equal(f(1),0);
});
test('impact wave finishes inside the original gameplay radius',()=>{
 const {worldScale,edge}=impactWaveShape;
 assert(worldScale*edge/2<=1);
 assert(worldScale*edge/2>.93);
});

test('HUD wave counts include reserves and arrivals but exclude death animations', () => {
 const group = ['spawn','free','stun','dead'].map(state=>({state}));
 assert.equal(hud.remainingInWave(['a','b'],group),5);
 assert.equal(hud.remainingInWave([],group),3);
 assert.equal(hud.remainingInWave(['a'],[{state:'dead'}]),1);
 assert.equal(hud.remainingInWave([],[{state:'dead'}]),0);
});
