import test from 'node:test';
import assert from 'node:assert/strict';
import {waveSupply} from '../js/crowd-visual-budget.js';
import {hordeHp,musouDamageScale,musouWaveCount,musouWaveSupply,musouSquadPoint} from '../js/musou-balance.js';

test('musou strengthens eligible player hits without changing untagged script, rescue, or guard events',()=>{
  for(const source of ['combo','pushPalm','skill1','skill2','skill3','ult']){
    const hit={src:source};
    assert.equal(musouDamageScale(false,{},hit,'student'),1);
    assert(musouDamageScale(true,{},hit,'student')>1);
    assert(musouDamageScale(true,{boss:true},hit,'student')<=1.18);
  }
  assert.equal(musouDamageScale(true,{}, {},'brave'),1);
  assert.equal(musouDamageScale(true,{}, {power:'skill'},'brave'),1.42);
  assert.equal(musouDamageScale(true,{boss:true}, {power:'ult'},'brave'),1.08);
  assert(musouDamageScale(true,{}, {src:'combo'},'student')>musouDamageScale(true,{}, {src:'combo'},'brave'));
  assert.equal(musouWaveCount(20,true),26);
  assert.equal(musouWaveCount(20,false),20);
});
test('reinforcements increase opening density only under healthy frame time and room limits',()=>{
  assert.deepEqual(musouWaveSupply(60,16,1,false,0), {cap:20,batch:4,interval:.16});
  assert.deepEqual(musouWaveSupply(60,16,1,false,12), {cap:20,batch:3,interval:.24});
  assert.deepEqual(musouWaveSupply(60,24,1,false,0), {cap:30,batch:5,interval:.16});
  assert.deepEqual(musouWaveSupply(60,32,1,false,0), {cap:40,batch:5,interval:.16});
  for(const room of [4,6,14,60])for(const q of [16,24,32])for(const difficulty of [.6,1,2]){
    const supply=musouWaveSupply(room,q,difficulty,false,0);
    assert(supply.cap<=room && supply.batch<=supply.cap);
    assert.deepEqual(musouWaveSupply(room,q,difficulty,true,0), {...waveSupply(room,q,difficulty,true),batch:2,interval:.3});
  }
});
test('a hero punch drops an ordinary horde enemy, a large one takes two, and health never rises',()=>{
  const punch=34*.9*musouDamageScale(true,{}, {src:'combo'},'brave');
  for(const [kind,hp] of [['ganqiao',90],['kaban',150],['folaidi',130]]){
    assert(hordeHp(kind,hp)<=punch,kind);
    assert(hordeHp(kind,hp)*2.2<=punch*2.4,kind+' large');
  }
  for(const [kind,hp] of [['ganqiao',90],['ganqiao_mid',240],['folaidi',130],['jiasen',300],['kaban',150],['jiamang',280]])for(const k of [1,.35])assert(hordeHp(kind,hp,k)<hp*k,kind+k);
  assert.equal(hordeHp('someoneElse',500,.5),250);
});
test('one squad uses nearby reachable slots, avoids actor overlap, and retreats to fallback when blocked',()=>{
  const hero={x:0,z:0},anchor={x:0,z:5};
  const open={blocked:()=>false,lineClear:()=>true};
  const squad=[{state:'spawn',pos:anchor,def:{radius:.84}}];
  for(let i=0;i<4;i++){
    const p=musouSquadPoint(open,hero,anchor,squad);
    assert(p);
    assert(Math.hypot(p.x,p.z)>=4);
    assert(Math.hypot(p.x-anchor.x,p.z-anchor.z)<3);
    assert(squad.every(e=>Math.hypot(e.pos.x-p.x,e.pos.z-p.z)>=e.def.radius+.90));
    squad.push({state:'spawn',pos:p,def:{radius:.84}});
  }
  assert.equal(musouSquadPoint(open,hero,anchor,squad,()=>false),null);
  assert.equal(musouSquadPoint({...open,lineClear:()=>false},hero,anchor,squad),null);
});
