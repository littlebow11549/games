import assert from 'node:assert/strict';
import {createState,advance,act} from '../js/model.js';
import {expeditionRank} from '../js/expedition-encounters.js';
const rank = r => expeditionRank(0,4,false,()=>r)?.rank;
assert.deepEqual([0,.06,.20,.38,.62].map(rank),['巡遊大 BOSS','中魔王','小王','精英怪',undefined]);
const enter = (dev,stage,seed=51) => {
  const s=createState(dev); s.stage=stage; s.distance=stage*100; s.expeditionSeed=seed;
  advance(s,.05); return s;
};
for(let i=1;i<=15;i++){
 const official=enter(false,i);
 assert.equal(official.enemy.rankLabel,undefined);
 assert.equal(official.enemy.elite,i%3===0);
 const preview=enter(true,i);
 if (i<=2) assert.equal(preview.enemy.rankLabel,undefined);
 if (i%3===0) {
  assert.equal(preview.enemy.rankLabel,'關底大 BOSS');
  assert.equal(preview.enemy.rewardElite,true);
  assert.equal(preview.enemy.maxHp,official.enemy.maxHp);
 }
}
const first=enter(true,4), next=enter(true,4);
assert.deepEqual(first.enemy,next.enemy);
assert.equal(first.enemy.rankLabel,'巡遊大 BOSS');
assert.equal(first.enemy.rewardElite,false);
assert.equal(first.enemy.elite,true);
const tickets=first.tickets;
first.enemy.hp=1; advance(first,1);
assert.equal(first.tickets,tickets+1);
assert.equal(first.bestDistance,400);
console.log('PASS: tier boundaries, 15-segment compatibility, boss gates, deterministic retry and normal progression');

// Road boss has its own cast; it affects every living slot, not just a visual cue.
{
  let seed=0;
  while(!expeditionRank(seed,4,false)?.cameo)seed++;
  const build=(shield,interrupter=false)=>{
    const state=createState(true);
    state.expeditionSeed=seed;
    state.stage=4;state.distance=399.5;
    if(interrupter) assert.equal(act(state,'swap',{slot:2,id:'nilo'}).ok,true);
    advance(state,.1);
    assert.equal(state.enemy.ultimate,'starquake');
    assert.equal(state.enemy.targetRow,'all');
    state.enemy.heavyTimer=.01;state.enemy.attackTimer=999;state.shield=0;
    state.party.forEach(h=>{h.hold=true;h.attackTimer=999;h.cd=0;});
    advance(state,.1);assert.equal(state.lastEvent.type,'warning');
    assert.match(state.lastEvent.text,/裂星震波/);
    const hp=state.party.map(h=>h.hp);
    state.enemy.windup=.01;
    if(shield) assert.equal(act(state,'cast',{slot:0}).ok,true);
    if(interrupter) assert.equal(act(state,'cast',{slot:2}).ok,true);
    advance(state,.1);
    return {hit:hp.map((x,i)=>x-state.party[i].hp),event:state.lastEvent};
  };
  const normal=build(false), guarded=build(true), stopped=build(false,true);
  assert.deepEqual(normal.event.targetSlots,[0,1,2,3]);
  assert.deepEqual(normal.hit,[38,38,32,32]);
  assert.deepEqual(guarded.hit,[25,25,32,32]);
  assert.deepEqual(stopped.hit,[0,0,0,0]);
  assert.equal(normal.event.type,'bossUltimate');
  console.log('PASS: roaming boss warning, real four-target damage, shield and interruption');
}
