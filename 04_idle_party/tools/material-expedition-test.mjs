import assert from 'node:assert/strict';
import {createState,advance,settleOffline,act} from '../js/model.js';
import {materialStatus,materialCommand,tickMaterial} from '../js/material-expeditions.js';

const before=Date.parse('2026-12-15T23:59:59.000+08:00');
const midnight=before+1000;
const remaining=(state,id,now)=>materialStatus(state,now).byStage[id].remaining;
const payload=(s,now,extra={})=>({revision:materialStatus(s,now).revision,day:materialStatus(s,now).today,runId:s.materialRun?.id,...extra});
const issue=(s,type,extra={},now=before)=>materialCommand(s,type,payload(s,now,extra),now);
function finish(s,now=before) {
  for(let round=0;round<100 && s.materialRun.status==='battle';round++) {
    const hero=s.materialRun.fight.party.find(h=>h.hp>0 && h.cd===0);
    const plan=hero?{slot:hero.slot,skillId:'primary'}:{};
    assert.ok(issue(s,'materialTurn',plan,now).ok);
    tickMaterial(s,1);tickMaterial(s,1.4);
  }
  assert.equal(s.materialRun.status,'won');
}
let state=createState();
state.bestDistance=899;
assert.equal(remaining(state,'treasury',before),5);
assert.equal(issue(state,'materialSweep',{stageId:'treasury'}).ok,false);
assert.equal(state.materialLedger,undefined);
const start=payload(state,before,{stageId:'treasury'});
assert.ok(materialCommand(state,'materialStart',start,before).ok);
const simultaneousStart=JSON.stringify(state);
assert.equal(materialCommand(state,'materialStart',start,before).ok,false);
assert.equal(JSON.stringify(state),simultaneousStart);
tickMaterial(state,500);
assert.equal(state.materialRun.turn,0);
assert.equal(state.materialRun.fight.enemy.hp,state.materialRun.fight.enemy.maxHp);
assert.ok(issue(state,'materialTurn').ok);
const original=structuredClone(state);
advance(state,.7);
tickMaterial(state,.7);
advance(original,.7);
assert.equal(state.distance,original.distance);
assert.deepEqual(state.party,original.party);
assert.ok(Math.abs(state.materialRun.remaining-(original.materialRun.remaining-.7))<1e-8,'one field and one material interval');
state=JSON.parse(JSON.stringify(state));
assert.equal(remaining(state,'treasury',before),4);
const runCopy=structuredClone(state.materialRun);
state.savedAt=before-3600000;
settleOffline(state,before);
assert.deepEqual(state.materialRun,runCopy);
assert.equal(state.materialLedger.stock.treasury,undefined);
tickMaterial(state,2);
finish(state);
assert.equal(state.materialLedger.stock.treasury,1);
assert.equal(state.materialLedger.manualClears.treasury,1);
assert.ok(issue(state,'materialLeave').ok);
assert.equal(issue(state,'materialSweep',{stageId:'treasury'}).ok,false);
state.bestDistance=900;
assert.equal(issue(state,'materialSweep',{stageId:'foundry'}).ok,false);
const sweep=payload(state,before,{stageId:'treasury'});
assert.ok(materialCommand(state,'materialSweep',sweep,before).ok);
assert.equal(materialCommand(state,'materialSweep',sweep,before).ok,false);
assert.equal(state.materialLedger.stock.treasury,2);
const balance=state.coins,exchange=payload(state,before,{stageId:'treasury'});
assert.ok(materialCommand(state,'materialExchange',exchange,before).ok);
assert.equal(materialCommand(state,'materialExchange',exchange,before).ok,false);
assert.equal(state.coins,balance+60);
assert.ok(issue(state,'materialStart',{stageId:'foundry'}).ok);
const staleLeave=payload(state,before);
assert.equal(remaining(state,'foundry',before),4);
assert.equal(remaining(state,'foundry',midnight),5);
finish(state,midnight);
assert.equal(remaining(state,'foundry',midnight),5, 'old reservation settles using its original date');
assert.ok(issue(state,'materialLeave',{},midnight).ok);
assert.equal(materialCommand(state,'materialLeave',staleLeave,midnight).ok,false);
assert.ok(issue(state,'materialExchange',{stageId:'foundry'},midnight).ok);
assert.equal(state.weaponCounts['bell-hammer'],1);
assert.ok(act(state,'equipWeapon',{weaponId:'bell-hammer:1',heroId:'pot'}).ok);
assert.equal(materialCommand(state,'materialSweep',payload(state,before,{stageId:'treasury'}),midnight).ok,false);
assert.ok(issue(state,'materialStart',{stageId:'workshop'},midnight).ok);
for (const h of state.materialRun.fight.party) h.level=25;
finish(state,midnight);
assert.ok(issue(state,'materialLeave',{},midnight).ok);
assert.ok(issue(state,'materialExchange',{stageId:'workshop'},midnight).ok);
assert.equal(state.gearCounts['brass-glove'],1);
assert.ok(act(state,'equipGear',{gearId:'brass-glove:1',heroId:'pot'}).ok);
assert.equal(remaining(state,'treasury',before),0);
assert.equal(issue(state,'materialStart',{stageId:'treasury'},before).ok,false);
assert.ok(issue(state,'materialStart',{stageId:'treasury'},midnight).ok);
assert.ok(issue(state,'materialLeave',{},midnight).ok);
assert.ok(issue(state,'materialStart',{stageId:'workshop'},midnight).ok);
state.materialRun.fight.party.forEach(h=>h.hp=1);
state.materialRun.fight.enemy.attackTimer=0;
while (state.materialRun.status==='battle') {
  issue(state,'materialTurn',{},midnight);
  tickMaterial(state,2);tickMaterial(state,.4);
}
assert.equal(state.materialRun.status,'defeat');
assert.ok(issue(state,'materialLeave',{},midnight).ok);
// Independent daily budgets: both workshop attempts were spent although one ended in defeat.
assert.equal(remaining(state,'workshop',midnight),3);
for(let i=0;i<3;i++) {
  assert.ok(issue(state,'materialStart',{stageId:'workshop'},midnight).ok);
  assert.ok(issue(state,'materialLeave',{},midnight).ok);
}
assert.equal(issue(state,'materialStart',{stageId:'workshop'},midnight).ok,false);
assert.equal(state.materialLedger.stock.workshop,0);
const readonly=structuredClone(state);readonly.readOnly=true;
assert.equal(issue(readonly,'materialExchange',{stageId:'treasury'},midnight).ok,false);
console.log('PASS #26 per-stage budgets, stale revisions, four-unit combat, parallel road, offline/restore, Taipei midnight, two sweep prerequisites, loss/withdraw, exchange and equipment');
