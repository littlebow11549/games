import assert from 'node:assert/strict';
import {act,createState,encounter,normalizeTraining,simulate} from '../js/model.js';
import {fieldEnemyPower} from '../js/field-power.js';
import {mainNode} from '../js/main-route.js';

function battle(mode,index=1,roll=.5) {
  const state=createState();
  if (mode==='nightmare') for (const id of ['normal','hard','hell'])
    state.mainCampaign.runs[id]={clears:Array.from({length:500},(_,i)=>i+1)};
  const node=mainNode(index,'fixed-district');
  Object.assign(state,{mainDifficulty:mode,mainNodeIndex:index,stage:node.legacyWorldStage,distance:node.distance});
  let rolls=0;
  encounter(state,false,()=>{rolls++;return roll;});
  assert.equal(rolls,Number(!node.boss && mode==='hard'));
  return state;
}
const foes=s=>[s.enemy,...s.enemy.pack?.others??[]];
function strike(s) {
  s.enemy.hp=1;
  s.party[0].attackTimer=0;
  simulate(s,.05);
}
for (const [roll,n] of [[0,1],[.3333,1],[1/3,2],[.6666,2],[2/3,3],[.99999,3]]) {
  assert.equal(foes(battle('hard',1,roll)).length,n);
  assert.equal(foes(battle('hard',17,roll)).length,n);
}
for (const mode of ['normal','hard','hell','nightmare']) {
  assert.equal(foes(battle(mode,50)).length,1);
  const state=battle(mode);
  state.sideBattle=true;
  encounter(state);
  assert.equal(state.enemy.pack,undefined);
  encounter(state,true);
  assert.equal(state.enemy.pack,undefined);
}
for (const index of [1,17,34,499]) {
  const monsters=foes(battle('nightmare',index));
  assert.deepEqual(monsters.map(m=>m.elite),[true,false,false,false]);
  assert.equal(monsters[0].mechanic,'patrolCharge');
  assert.ok(monsters.slice(1).every(m=>m.skirmish && m.name!==monsters[0].name && m.maxHp<monsters[0].maxHp));
}
const scores=['normal','hard','hell','nightmare'].map(id=>fieldEnemyPower(battle(id).enemy,1));
assert.ok(scores.every((v,i)=>!i || v>scores[i-1]));
const squad=battle('hell');
for(const h of squad.party){h.hold=true;h.attackTimer=20;}
for(const mob of foes(squad)) mob.attackTimer=.01;
const before=squad.party.reduce((a,h)=>a+h.hp,0);
simulate(squad,.05);
assert.deepEqual(squad.events.filter(e=>e.type==='enemyAttack').map(e=>e.foeIndex),[0,1,2,3]);
assert.ok(squad.party.reduce((a,h)=>a+h.hp,0)<=before-4);
const nightmare=battle('nightmare');
for(const h of nightmare.party){h.hold=true;h.attackTimer=20;}
for(let i=0;i<40;i++) simulate(nightmare,.05);
assert.ok(nightmare.enemy.windup>0);
assert.equal(nightmare.events.filter(e=>e.type==='enemyAttack').length,3);
const restored=normalizeTraining(JSON.parse(JSON.stringify(nightmare)));
assert.deepEqual(restored.enemy,nightmare.enemy);
const hard=battle('hard',1,.91);
assert.ok(act(hard,'mainDifficulty',{difficulty:'normal'}).ok);
hard.enemy.hp=1;
hard.mark=1;
assert.ok(act(hard,'cast',{slot:1}).ok);
assert.equal(hard.mark,0);
assert.equal(hard.phase,'battle');
assert.equal(hard.mainDifficulty,'hard');
assert.equal(hard.enemy.pack.others.length,1);
const loaded=normalizeTraining(JSON.parse(JSON.stringify(hard)));
assert.deepEqual(loaded.enemy,hard.enemy);
strike(loaded);
assert.equal(loaded.phase,'battle');
strike(loaded);
assert.equal(loaded.phase,'march');
assert.deepEqual(loaded.mainCampaign.runs.hard.clears,[1]);
assert.equal(loaded.mainDifficulty,'normal');
assert.equal(loaded.tickets,0);
assert.equal(loaded.coins,0);
const checkpoint=battle('nightmare',17);
for(let i=0;i<3;i++) {
  strike(checkpoint);
  assert.equal(checkpoint.mainNodeIndex,17);
  assert.equal(checkpoint.coins+checkpoint.tickets+checkpoint.victories,0);
}
const old=Math.random, rolls=[.25,.75,.1];
try {
  Math.random=()=>rolls.shift()??.99;
  strike(checkpoint);
} finally { Math.random=old; }
assert.equal(checkpoint.lastEvent.weaponDrop.rarity,'R');
assert.equal(checkpoint.mainNodeIndex,18);
assert.equal(checkpoint.victories,1);
assert.equal(checkpoint.coins,8);
assert.equal(checkpoint.tickets,1);
const lost=battle('hell');
for (const h of lost.party) {h.hp=1;h.attackTimer=10;h.hold=true;}
for (const mob of foes(lost)) mob.attackTimer=0;
simulate(lost,.05);
assert.equal(lost.phase,'defeat');
assert.equal(lost.mainNodeIndex,1);
assert.equal(lost.victories,0);
assert.ok(act(lost,'retry').ok);
assert.equal(lost.enemy,null);
console.log('PASS main encounter packs: rolls, attackers, elite windup, focus, reload, queued mode, loot once, defeat and retry');
