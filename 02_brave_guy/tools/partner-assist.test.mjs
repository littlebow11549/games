import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.min.js';
import {createPartnerAssist,HERO_MOVES,PARTNERS,WAVE} from '../js/partner-assist.js';
import {chooseAssist} from '../js/companion-assist.js';

const skills={skill1:{mult:3.2,width:5.5,endRadius:6.5,kb:14,launch:7},skill3:{mult:3.6,radius:11,ripple:17,rippleMult:1.6,kb:6,launch:12,stun:1.8},ult:{mult:1.6,width:10,length:40,tick:.1,endMult:6,endRadius:11}};
function setup(){
  const log={line:[],area:[],shots:0,animations:[],place:[],disposed:0},scene=new THREE.Scene(),pos=new THREE.Vector3(-1.3,0,-.6),hero={pos:new THREE.Vector3(),yaw:0};
  const fx=new Proxy({},{get:()=>()=>{}});
  const a=createPartnerAssist({scene,hero,pos,skills,fx,sfx(){},constrain(){},aim:()=>null,place:n=>log.place.push(n),dispose:o=>{scene.remove(o);log.disposed++;},
    animate:(state,duration)=>log.animations.push({state,duration}),
    makeBeam:()=>{const g=new THREE.Group();g.userData.mat={uniforms:{phase:{value:0}}};return g;},
    line:(p,q,w,m)=>{log.line.push(m);return 1;},area:(p,r,m)=>log.area.push([r,m]),shoot:()=>log.shots++});
  const run=(s)=>{for(let i=0;i<s*30;i++)a.update(1/30);};
  return {a,log,scene,pos,hero,run};
}
test('each situation calls the agreed hero move',()=>{
  const m=o=>HERO_MOVES[chooseAssist({seen:6,...o})];
  assert.equal(m({}),'skill2');assert.equal(m({near:5}),'skill3');assert.equal(m({near:5,hp:.2}),'skill1');assert.equal(m({combo:120}),'ult');
});
test('every move ends by itself, at half power, and hands the companion back',()=>{
  for(const who of Object.keys(PARTNERS))for(const move of ['skill1','skill2','skill3','ult']){
    const {a,log,scene,run}=setup();a.begin(who,move,{power:.5,yaw:0});assert.ok(a.busy);run(4);
    assert.equal(a.busy,false,who+move);assert.equal(a.pose,null);assert.equal(scene.children.length,0);assert.equal(log.place.at(-1),PARTNERS[who].visual);
    if(move==='skill1'){assert.ok(log.line.every(v=>v===1.6));assert.equal(log.area.length,1);}
    if(move==='skill2')assert.equal(log.shots,1);
    if(move==='skill3')assert.deepEqual(log.area,[[11,1.8],[17,.8]]);
    if(move==='ult'){assert.ok(log.line.length>=14&&log.line.length<=WAVE.dur/skills.ult.tick);assert.equal(log.disposed,1);assert.deepEqual(log.area,[[11,3]]);assert.equal(log.place.includes('brave'),true);}
  }
});
test('the rush covers eleven metres ahead of the player',()=>{const {a,pos,run}=setup();a.begin('angel','skill1',{yaw:0});run(.6);assert.ok(pos.z>9&&pos.z<11.5,String(pos.z));});
test('leaving a stage halfway removes the beam',()=>{const {a,scene,run}=setup();a.begin('angel','ult');run(1.2);assert.ok(a.beam);a.clear();assert.equal(a.busy,false);assert.equal(scene.children.length,0);run(1);assert.equal(a.busy,false);});
test('partner lines are translated',()=>{for(const l of ['en','ja']){const src=readFileSync(new URL(`../js/lang_${l}.js`,import.meta.url),'utf8');for(const p of Object.values(PARTNERS))for(const s of [p.label,...Object.values(p.lines)])assert.ok(src.includes(`"${s}":`),l+' '+s);}});

test('all spirit moves play skeletal actions and return idle even on the same model',()=>{
 for(const who of ['angel','nightmare'])for(const move of ['skill1','skill2','skill3','ult']){
  const {a,log,run}=setup();a.begin(who,move);
  assert.equal(log.animations[0].state,who==='angel'&&move==='ult'?'assistTransform':move);
  run(4);assert.equal(log.animations.at(-1).state,'idle');
  if(who==='angel'&&move==='ult')assert.ok(log.animations.some(a=>a.state==='ult'));
 }
});
test('interrupting an assist clears its action before starting the next',()=>{
 const {a,log,run}=setup();a.begin('nightmare','ult');run(.7);a.begin('nightmare','skill1');
 assert.deepEqual(log.animations.slice(-2).map(a=>a.state),['idle','skill1']);a.clear();assert.equal(log.animations.at(-1).state,'idle');
});
