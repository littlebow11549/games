import assert from 'node:assert/strict';
import {act, advance, createState, getTrainingQuote} from '../js/model.js';

import {legacyCheckpointIndex} from '../js/main-route.js';

const state = createState();
state.coins = 50;
const front = state.party[0];
Object.assign(front,{hp:28, hold:true, cd:7, attackTimer:1.3, xp:6});
const quote = getTrainingQuote(state,'pot');
assert.deepEqual([quote.level,quote.xp,quote.xpNext,quote.cost,quote.attack,quote.nextAttack,
  quote.maxHp,quote.nextMaxHp],[1,6,15,9,6,7,112,119]);
assert.ok(quote.active && quote.canTrain);
assert.ok(act(state,'train',quote).ok);
assert.deepEqual([state.coins,front.hp,front.maxHp,front.level,front.xp,front.hold,front.cd,front.attackTimer],
  [41,35,119,2,0,true,7,1.3]);
const saved = structuredClone(state);
assert.equal(act(state,'train',quote).ok,false);
assert.deepEqual(state,saved);
const bench = getTrainingQuote(state,'runner');
assert.ok(!bench.active && bench.canTrain);
assert.ok(act(state,'train',bench).ok);
assert.deepEqual(state.training.runner,{level:2,xp:0});
assert.equal(state.coins,26);
const restored = JSON.parse(JSON.stringify(state));
assert.equal(getTrainingQuote(restored,'runner').level,2);
assert.ok(act(restored,'swap',{slot:0,id:'runner'}).ok);
assert.equal(restored.party[0].maxHp,92);
assert.equal(restored.party[0].level,2);
const old = createState(true);
delete old.training;
old.coins=50;
assert.ok(act(old,'train',getTrainingQuote(old,'kuroha')).ok);
assert.equal(old.training.kuroha.level,2);
old.phase='defeat'; old.party[0].hp=0;
assert.ok(act(old,'train',getTrainingQuote(old,'pot')).ok);
assert.equal(old.party[0].hp,0);
for(const [id,extra] of [['pot',{phase:'battle'}],['pot',{readOnly:true}],['pot',{coins:0}],
  ['queen',{}],['selevna',{}],['kuroha',{}],['missing',{}]]) {
  const trial=Object.assign(createState(),{coins:100},extra);
  const original=structuredClone(trial);
  assert.equal(act(trial,'train',{id,level:1,xp:0}).ok,false);
  assert.deepEqual(trial,original);
}
const fight=createState();
// Begin at the first XP-paying milestone. Intermediate skirmishes award route progress.
fight.mainNodeIndex=legacyCheckpointIndex(1);
fight.distance=100;
for(let i=0;i<600&&fight.victories===0;i++)advance(fight,.05);
assert.equal(fight.victories,1);
assert.equal(fight.lastEvent.type,'victory');
assert.deepEqual(fight.lastEvent.levelUps.map(p=>p.id),fight.party.map(h=>h.id));
for(const h of fight.party){
  const q=getTrainingQuote(fight,h.id);
  assert.equal(h.level,2);
  assert.equal(h.xp,1);
  assert.equal(q.attack,h.attack+2);
  assert.equal(q.maxHp,h.baseHp+7);
  assert.ok(fight.lastEvent.text.includes(h.name+' Lv.2'));
}
assert.equal(fight.training.runner,undefined);
console.log('PASS: next-level quotes, precise debits and duplicate confirmation, active damage/cooldowns, dead and bench members, old saves, blocked commands, first victory level feedback');
