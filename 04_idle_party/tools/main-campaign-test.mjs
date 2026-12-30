import assert from 'node:assert/strict';
import {act, createState, encounter, normalizeTraining, simulate} from '../js/model.js';
import {DUNGEONS} from '../js/dungeons.js';
import {DIFFICULTIES, MAIN_DIFFICULTIES} from '../js/combat-difficulty.js';
import {currentMainNode, mainCampaignStatus, mainStoryDistance, mainNode, restoreMainCampaign} from '../js/main-route.js';

const switchTo=(state,difficulty)=>act(state,'mainDifficulty',{difficulty});
const mode=(state,id)=>mainCampaignStatus(state).modes.find(option=>option.id===id);
const all=Array.from({length:500},(_,i)=>i+1);
const party=createState();
assert.equal(mainCampaignStatus(party).parts,10);
assert.deepEqual(DIFFICULTIES.map(({id})=>id),['normal','hard','hell']);
assert.deepEqual(MAIN_DIFFICULTIES.map(({id})=>id),['normal','hard','hell','nightmare']);
for (const [i,dungeon] of DUNGEONS.entries()) {
  for(let sub=1;sub<=50;sub++) {
    const node=mainNode(i*50+sub,'fixed-district');
    assert.equal(node.districtId,dungeon.id);
    assert.equal(node.sublevel,sub);
    assert.equal(node.boss,sub===50);
    assert.equal(node.legacyCheckpoint,[17,34,50].includes(sub));
  }
}
function defeatCurrent(state) {
  if (state.phase !== 'battle') encounter(state);
  const count=1+(state.enemy.pack?.others.length??0);
  for(let i=0;i<count;i++) {
    assert.equal(state.phase,'battle');
    state.enemy.hp=1;
    state.party[0].attackTimer=0;
    simulate(state,.05);
  }
  assert.equal(state.phase,'march');
}
assert.ok(!switchTo(party,'nightmare').ok);
encounter(party);
assert.ok(switchTo(party,'hard').ok);
assert.equal(mainCampaignStatus(party).pending,'hard');
assert.equal(party.enemy.difficulty,'normal');
defeatCurrent(party);
assert.equal(mainCampaignStatus(party).active,'hard');
assert.equal(mode(party,'normal').cleared,1);
assert.equal(mode(party,'hard').cleared,0);
assert.equal(currentMainNode(party).index,1);
defeatCurrent(party);
assert.ok(switchTo(party,'normal').ok);
assert.equal(currentMainNode(party).index,2);
assert.deepEqual(mode(party,'hard').parts[0].clearedLevels,[1]);
assert.ok(switchTo(party,'hell').ok);
defeatCurrent(party);
assert.ok(!switchTo(party,'nightmare').ok);
const ready=normalizeTraining(JSON.parse(JSON.stringify(party)));
assert.deepEqual(ready.mainCampaign,party.mainCampaign);
ready.mainCampaign.runs.normal.clears=[...all];
ready.mainCampaign.runs.hard.clears=[...all];
ready.mainCampaign.runs.hell.clears=all.slice(0,499);
ready.stage=30; ready.mainNodeIndex=500; ready.distance=3000;
assert.ok(!switchTo(ready,'nightmare').ok);
defeatCurrent(ready);
assert.deepEqual(mainCampaignStatus(ready).modes.slice(0,3).map(m=>m.cleared),[500,500,500]);
assert.ok(mainCampaignStatus(ready).nightmareUnlocked && switchTo(ready,'nightmare').ok);
assert.equal(currentMainNode(ready).index,1);
encounter(ready); assert.equal(ready.enemy.difficulty,'nightmare'); assert.ok(ready.enemy.damageMultiplier>1.45);
defeatCurrent(ready);
assert.deepEqual(mode(ready,'nightmare').parts[0].clearedLevels,[1]);
assert.ok(switchTo(ready,'hell').ok); assert.equal(currentMainNode(ready).index,501);
assert.equal(ready.bestDistance,3000);
ready.stage=300;ready.mainNodeIndex=5000;
encounter(ready);assert.equal(ready.enemy.combatStage,30);
const finish=createState();
finish.mainDifficulty='nightmare';
finish.mainCampaign.runs=Object.fromEntries(MAIN_DIFFICULTIES.map(({id})=>[id,{clears:id==='nightmare'?all.slice(0,-1):[...all]}]));
Object.assign(finish,{mainNodeIndex:500,stage:30,distance:3000,bestDistance:3000,tickets:30});
assert.equal(mainCampaignStatus(finish).worldCompleted,false);
defeatCurrent(finish);
assert.equal(mainCampaignStatus(finish).worldCompleted,true);
assert.equal(mainStoryDistance(finish),12000);
assert.equal(finish.bestDistance,3000);assert.equal(finish.tickets,30);
assert.deepEqual(finish.events.filter(e=>e.type==='worldComplete').map(e=>e.text),['已經環繞世界一週']);
defeatCurrent(finish);
assert.equal(finish.events.filter(e=>e.type==='worldComplete').length,1);
assert.ok(mainCampaignStatus(normalizeTraining(structuredClone(finish))).worldCompleted);
assert.equal(mainStoryDistance({bestDistance:24000,mainCampaign:finish.mainCampaign}),24000);
const practice=createState(true);
assert.ok(act(practice,'visitDungeon',{index:9}).ok); defeatCurrent(practice);
assert.equal(mode(practice,'normal').cleared,0);
for(const [oldIndex,newIndex,stage] of [[1,1,1],[33,16,1],[34,17,1],[35,18,2],[67,34,2],[68,35,3],[99,49,3],[100,50,3],[701,351,22],[1000,500,30],[1001,501,31]]) {
  const old=createState();
  delete old.mainCampaign;
  Object.assign(old,{stage,mainNodeIndex:oldIndex,mainDifficulty:'hard',bestDistance:2200,coins:731,tickets:19});
  restoreMainCampaign(old);
  assert.equal(currentMainNode(old).index,newIndex);
  assert.equal(mode(old,'normal').cleared,Math.min(500,newIndex-1));
  assert.equal(mode(old,'hard').cleared,0);
  assert.equal(old.bestDistance,2200);assert.equal(old.coins,731);assert.equal(old.tickets,19);
  assert.deepEqual(restoreMainCampaign(structuredClone(old)),old);
}
console.log('PASS: 500 main fights with 10 authored bosses, separate difficulty saves, queues, victory-based Nightmare unlock, retry-safe replay, optional scaling cap and old 100-stage progress mapping.');
