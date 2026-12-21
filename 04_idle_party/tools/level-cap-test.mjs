import assert from 'node:assert/strict';
import {act, advance, createState, encounter, getTrainingQuote, getMaxTrainingQuote, normalizeTraining,
  prepareMaxTraining, settleOffline} from '../js/model.js';

function atLevel(hero, level, xp = 0) {
  const maxHp = hero.baseHp + 7 * (level - 1);
  Object.assign(hero,{level,xp,maxHp,hp:maxHp,xpNext:10 + level * 5 + 8 * Math.max(0,level - 60) ** 2});
}

const state = createState();
state.coins = 2_000_000;
state.training.runner = {level:298,xp:2};
atLevel(state.party[0],299,458472); // 299→300 costs 458,473 XP.
state.trailXpRemainders = {pot:0.75,runner:0.5};
const single = getTrainingQuote(state,'pot');
assert.equal(single.cost,1);
assert.ok(act(state,'train',single).ok);
assert.equal(state.coins,1999999);
assert.equal(state.party[0].level,300);
assert.deepEqual(state.training.pot,{level:300,xp:0});
assert.equal(state.trailXpRemainders.pot,undefined);

const bulk = getMaxTrainingQuote(state,'runner');
assert.deepEqual([bulk.levels,bulk.targetLevel,bulk.cost],[2,300,454652 + 458473 - 2]);
const before = structuredClone(state);
const action = prepareMaxTraining(state,bulk);
assert.ok(action.ok);
assert.deepEqual(state,before);
const next=action.next;
assert.equal(next.coins,before.coins - bulk.cost);
assert.deepEqual(next.training.runner,{level:300,xp:0});
assert.equal(next.trailXpRemainders.runner,undefined);
for (const id of ['pot','runner']) {
  const q=getTrainingQuote(next,id);
  assert.deepEqual([q.canTrain,q.atCap,q.cost,q.nextAttack,q.nextMaxHp],[false,true,0,q.attack,q.maxHp]);
  const max=getMaxTrainingQuote(next,id);
  assert.deepEqual([max.levels,max.targetLevel,max.cost],[0,300,0]);
  const snapshot=structuredClone(next);
  assert.equal(act(next,'train',q).ok,false);
  assert.equal(prepareMaxTraining(next,max).ok,false);
  assert.deepEqual(next,snapshot);
}

const old=createState();
atLevel(old.party[0],323,50);
old.party[0].hp=Math.ceil(old.party[0].maxHp / 2);
atLevel(old.party[1],301,4);
old.party[1].hp=0;
old.training.runner={level:325,xp:999};
old.trailXpRemainders={runner:.2,pot:.8};
old.sideRun={fight:{party:structuredClone(old.party)}};
old.materialRun={fight:{party:structuredClone(old.party)}};
normalizeTraining(old);
for(const party of [old.party,old.sideRun.fight.party,old.materialRun.fight.party]) {
  assert.equal(party[0].level,300);
  assert.equal(party[0].maxHp,2205);
  assert.equal(party[0].hp,1103);
  assert.equal(party[1].hp,0);
  assert.equal(party[0].xpNext,0);
}
assert.deepEqual(old.training.runner,{level:300,xp:0});
const canonical=structuredClone(old);
normalizeTraining(old);
assert.deepEqual(old,canonical);

const offline=createState();
atLevel(offline.party[0],299,458472);
atLevel(offline.party[1],300);
offline.trailXpRemainders={pot:.25,bear:.75};
offline.bestDistance=100;
offline.savedAt=1000;
settleOffline(offline,3601000);
assert.deepEqual(offline.offline.heroes.map(h=>h.xpGained),[1,0,20,20]);
assert.equal(offline.coins,60);
assert.equal(offline.offline.uniformXp,false);
assert.equal(offline.party[0].xpNext,0);
assert.equal(offline.trailXpRemainders.pot,undefined);
const saved=JSON.parse(JSON.stringify(offline));
settleOffline(saved,3601000);
assert.equal(saved.offline,null);
assert.equal(saved.coins,60);
saved.phase='defeat';
advance(saved,2);
assert.deepEqual(saved.training.pot,{level:300,xp:0});
assert.equal(saved.trailXpRemainders.pot,undefined);

const fight=createState(true);
atLevel(fight.party[0],299,458472);
atLevel(fight.party[1],300);
normalizeTraining(fight);
encounter(fight,true);
fight.enemy.hp=1;
fight.party[0].attackTimer=0;
advance(fight,.05);
assert.equal(fight.lastEvent.type,'victory');
assert.equal(fight.party[0].level,300);
assert.equal(fight.party[0].xp,0);
assert.equal(fight.party[1].level,300);
assert.ok(fight.lastEvent.levelUps.some(hero=>hero.id===fight.party[0].id && hero.to===300));
assert.match(fight.lastEvent.text,/等級上限 Lv.300/);
assert.equal(fight.lastEvent.text.includes('每位隊員獲得'),false);
// Late-cycle review bosses formerly leveled the team in an unbounded loop.
fight.stage=300;
assert.ok(act(fight,'visitDungeon',{index:9}).ok);
assert.ok(fight.party.every(h=>h.level===300));
console.log('PASS: level 300 for 1/bulk levels, replays, active/bench/nested old saves, combat, online/offline XP and late review cycles');
