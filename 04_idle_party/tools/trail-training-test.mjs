import assert from 'node:assert/strict';
import {act,advance,createState,getTrainingQuote,normalizeTraining,offlineRates,settleOffline} from '../js/model.js';

function idleAt(distance) {
  const state = createState();
  state.bestDistance = distance;
  state.phase = 'defeat';
  return state;
}
function runSeconds(state, seconds) {
  for (let left=seconds; left>0; left-=2) advance(state, Math.min(2,left));
}
const start=idleAt(0);
runSeconds(start,180);
assert.ok(start.party.every(h=>h.xp===0));
const camp=idleAt(100);
runSeconds(camp,90);
assert.equal(camp.party[0].xp,0);
assert.ok(Math.abs(camp.trailXpRemainders.pot-0.5)<1e-8);
const reloaded=JSON.parse(JSON.stringify(camp));
assert.ok(act(reloaded,'swap',{slot:0,id:'runner'}).ok);
runSeconds(reloaded,90);
assert.equal(reloaded.training.bear.xp,1);
assert.equal(reloaded.training.runner,undefined);
assert.ok(Math.abs(reloaded.trailXpRemainders.runner-0.5)<1e-8);
assert.ok(Math.abs(reloaded.trailXpRemainders.pot-0.5)<1e-8);
assert.deepEqual([reloaded.bestDistance,reloaded.coins,reloaded.tickets,reloaded.victories],[100,0,0,0]);
const reader={...structuredClone(reloaded),readOnly:true};
const original=structuredClone(reader);
runSeconds(reader,180);
assert.deepEqual(reader,original);
for (const [segments,xp,coins] of [[0,0,0],[1,20,60],[3,60,100],[45,900,940],[46,919,959],[90,1350,1390],[450,1710,1750]]) {
  assert.deepEqual(offlineRates(idleAt(segments*100)),{xpPerHour:xp,coinsPerHour:coins});
}
const legacy=idleAt(4500);
legacy.savedAt=1000;
legacy.coins=1600;
const veteran=legacy.party[0];
Object.assign(veteran,{level:70,xp:359,xpNext:360, maxHp:595,hp:430});
const expected=10+350+800;
const restored=normalizeTraining(JSON.parse(JSON.stringify(legacy)));
assert.deepEqual([restored.party[0].level,restored.party[0].xp,restored.party[0].xpNext,restored.coins],[70,359,expected,1600]);
settleOffline(restored,1000);
assert.equal(restored.party[0].xpNext,expected);
runSeconds(restored,4);
assert.equal(restored.party[0].xp,360);
assert.equal(restored.party[0].level,70);
assert.equal(restored.coins,1600);
restored.savedAt=5000;
const next=JSON.parse(JSON.stringify(restored));
settleOffline(next,65000);  // 60s offline awards 15 XP; live 4s already saved.
assert.equal(next.party[0].xp,375);
const coinsAfter=next.coins;
assert.equal(coinsAfter,1615);
settleOffline(next,65000);
assert.equal(next.party[0].xp,375);
assert.equal(next.coins,coinsAfter);
const level60=idleAt(0);
level60.coins=1000000;
level60.training.runner={level:60,xp:309};
assert.ok(act(level60,'train',getTrainingQuote(level60,'runner')).ok);
assert.equal(getTrainingQuote(level60,'runner').xpNext,323);
level60.training.runner={level:200,xp:0};
assert.equal(getTrainingQuote(level60,'runner').xpNext,157810);
assert.ok(act(level60,'train',getTrainingQuote(level60,'runner')).ok);
assert.equal(level60.training.runner.level,201);
console.log('PASS: active trail XP, defeat idle, per-hero fractional time and reload, no live coins or mile unlock, 45+ milestone taper, old level-70 migration, offline re-entry, level 60 and 200 training');

const mixed=idleAt(100);
mixed.savedAt=1000;
runSeconds(mixed,90);
settleOffline(mixed,91000);
assert.ok(mixed.offline.heroes.every(h=>h.xpGained===1));
assert.equal(mixed.offline.uniformXp,true);
const swap=idleAt(100);
swap.savedAt=1000;
settleOffline(swap,91000);
act(swap,'swap',{slot:0,id:'runner'});
settleOffline(swap,181000);
assert.equal(swap.trailXpRemainders.pot,0.5);
assert.equal(swap.trailXpRemainders.runner,0.5);
assert.deepEqual(swap.offline.heroes.map(h=>h.xpGained),[0,1,1,1]);
assert.equal(swap.offline.uniformXp,false);
const migration=idleAt(100);
migration.trailXpRemainders={pot:0.75,bear:0.375};
migration.xpRemainder=0.5;
normalizeTraining(migration);
assert.equal(migration.training.pot.xp,1);
assert.equal(migration.trailXpRemainders.pot,0.25);
assert.equal(migration.trailXpRemainders.bear,0.875);
const snapshot=structuredClone(migration);
normalizeTraining(migration);
assert.deepEqual(snapshot,migration);
console.log('PASS: shared online/offline hero fractions, swap and idempotent migration with overlapping ledgers');
