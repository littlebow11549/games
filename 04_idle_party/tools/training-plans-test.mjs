import assert from 'node:assert/strict';
import {act, createState, getTargetTrainingQuote, getTeamTrainingQuote, MAX_HERO_LEVEL} from '../js/model.js';
import {openSession} from '../js/session.js';

function ready(coins) {
  return {...createState(), coins};
}

function rejectedWithoutChange(state, command, payload) {
  const before = structuredClone(state);
  assert.equal(act(state, command, payload).ok, false);
  assert.deepEqual(state, before);
}

const target = ready(100);
const front = target.party[0];
Object.assign(front, {xp:6, hp:0, hold:true, cd:7, attackTimer:1.4, skillTimers:{secondary:4}});
const single = getTargetTrainingQuote(target, 'pot', 4);
assert.deepEqual(single.rows, [{id:'pot',name:front.name,level:1,xp:6,targetLevel:4,cost:54}]);
assert.deepEqual([single.canTrain,single.cost,single.levels,single.remainingLevels],[true,54,3,0]);
for (const level of [NaN, 2.5, '4', -1, 0, 301, Infinity]) {
  const invalid = getTargetTrainingQuote(target, 'pot', level);
  assert.equal(invalid.canTrain, false);
  rejectedWithoutChange(target, 'trainTarget', invalid);
  rejectedWithoutChange(target, 'trainTeam', getTeamTrainingQuote(target, level));
}
rejectedWithoutChange(target, 'trainTarget', getTargetTrainingQuote(target, 'queen', 4));
for (const change of [
  q => {q.cost--;}, q => {q.rows[0].cost--;}, q => {q.rows[0].targetLevel--;},
  q => {q.rows[0].id='runner';}, q => {q.rows[0].name='變更';}, q => {q.rows=[];},
  q => {q.partyIds.reverse();}, q => {q.levels++;}, q => {q.id='runner';},
  q => {q.targetLevel=3;}, q => {q.balance++;}, q => {q.ok=false;}
]) {
  const edited = structuredClone(single);
  change(edited);
  rejectedWithoutChange(target, 'trainTarget', edited);
}
for (const extra of [{phase:'battle'}, {sideBattle:true}, {sideRun:{status:'battle'}}, {sideRun:{status:'choice'}},
  {materialRun:{status:'turn'}}, {materialRun:{status:'battle'}}, {readOnly:true}, {coins:101}]) {
  const changed = Object.assign(structuredClone(target), extra);
  rejectedWithoutChange(changed, 'trainTarget', single);
  rejectedWithoutChange(changed, 'trainTeam', getTeamTrainingQuote(target, 3));
}
const staleXp = structuredClone(target);
staleXp.party[0].xp++;
rejectedWithoutChange(staleXp, 'trainTarget', single);
for (const xp of [-1,15,1.5,Infinity]) {
  const invalid=structuredClone(target);
  invalid.party[0].xp=xp;
  assert.equal(getTargetTrainingQuote(invalid,'pot',4).canTrain,false);
  assert.equal(getTeamTrainingQuote(invalid,4).canTrain,false);
}
const staleSlots = structuredClone(target);
[staleSlots.party[3],staleSlots.party[2]]=[staleSlots.party[2],staleSlots.party[3]];
rejectedWithoutChange(staleSlots, 'trainTarget', single);
const poor = {...structuredClone(target), coins:53};
const short = getTargetTrainingQuote(poor,'pot',4);
assert.deepEqual([short.canTrain,short.cost,short.targetLevel],[false,54,4]);
rejectedWithoutChange(poor,'trainTarget',short);
const paid = act(target,'trainTarget',JSON.parse(JSON.stringify(single)));
assert.equal(paid.ok,true);
assert.equal(target.coins,46);
assert.deepEqual([front.level,front.xp,front.hp,front.maxHp,front.hold,front.cd,front.attackTimer,front.skillTimers],
  [4,0,0,133,true,7,1.4,{secondary:4}]);
rejectedWithoutChange(target,'trainTarget',single);
rejectedWithoutChange(target,'trainTarget',getTargetTrainingQuote(target,'pot',2));

const legacy = ready(98);
delete legacy.training;
const bench = getTargetTrainingQuote(legacy,'runner',3);
assert.ok(act(legacy,'trainTarget',bench).ok);
assert.deepEqual(legacy.training.runner,{level:3,xp:0});
assert.ok(!legacy.party.some(hero => hero.id==='runner'));
assert.equal(legacy.coins,63);

const team = ready(17);
Object.assign(team.party[0],{xp:5});                  // 10 coins, lowest group, slot 0.
Object.assign(team.party[1],{level:2,xp:19,xpNext:20}); // 1 coin, but a higher level.
Object.assign(team.party[2],{xp:6});                  // 9 coins, wins the tie by slot.
Object.assign(team.party[3],{xp:6});
team.training.runner={level:20,xp:1};
const plan = getTeamTrainingQuote(team,3);
assert.deepEqual(plan.rows.map(r=>[r.id,r.targetLevel,r.cost]),[
  ['pot',1,0],['bear',2,0],['flag',2,9],['medic',1,0]]);
assert.deepEqual([plan.canTrain,plan.cost,plan.levels,plan.remainingLevels],[true,9,1,6]);
for (const change of [
  q => {q.rows.reverse();}, q => {q.partyIds.reverse();}, q => {q.rows.pop();},
  q => {q.rows[0].xp++;}, q => {q.targetLevel++;}, q => {q.cost--;},
  q => {q.remainingLevels++;}, q => {q.rows[1].level++;}, q => {q.rows[0].cost=9;}
]) {
  const edited=structuredClone(plan);
  change(edited);
  rejectedWithoutChange(team,'trainTeam',edited);
}
const memberChanged=structuredClone(team);
memberChanged.party[1].xp=18;
rejectedWithoutChange(memberChanged,'trainTeam',plan);
assert.ok(act(team,'trainTeam',plan).ok);
assert.equal(team.coins,8);
assert.deepEqual(team.training.runner,{level:20,xp:1});
assert.deepEqual(team.party.map(h=>[h.level,h.xp]),[[1,5],[2,19],[2,0],[1,6]]);
assert.equal(getTeamTrainingQuote(team,3).canTrain,false);
rejectedWithoutChange(team,'trainTeam',plan);

const full = ready(1_000_000_000);
Object.assign(full.party[0],{level:299,xp:458_472,xpNext:458_473});
full.trailXpRemainders={pot:.75,flag:.5,runner:.25};
const cap = getTeamTrainingQuote(full);
assert.equal(cap.targetLevel,MAX_HERO_LEVEL);
assert.equal(cap.rows[0].cost,1);
assert.ok(act(full,'trainTeam',cap).ok);
assert.ok(full.party.every(h=>h.level===300 && h.xp===0 && h.xpNext===0));
assert.equal(full.coins,1_000_000_000-cap.cost);
assert.deepEqual(full.trailXpRemainders,{runner:.25});
assert.equal(getTeamTrainingQuote(full,5).canTrain,false);
assert.equal(getTargetTrainingQuote(full,'pot',300).canTrain,false);

// A gold-only request cannot acquire or spend premium currency. The separate
// opt-in carries the exact minimum stone count against both original balances.
const shortWallet = {...ready(2), stones:2};
const offer = getTargetTrainingQuote(shortWallet,'pot',2);
assert.deepEqual([offer.canTrain,offer.canExchange,offer.shortfall,offer.requiredStones,
  offer.coinsPerStone,offer.exchangeGain,offer.balance,offer.stoneBalance],[false,true,13,2,10,20,2,2]);
rejectedWithoutChange(shortWallet,'trainTarget',offer);
for (const amount of [0,1,3,2.2,'2',NaN,Infinity,Number.MAX_SAFE_INTEGER]) {
  rejectedWithoutChange(shortWallet,'trainTarget',{...offer,exchangeStones:amount});
}
for (const patch of [{stoneBalance:3},{coinsPerStone:5},{shortfall:12},{requiredStones:1},{exchangeGain:40},{balance:1}]) {
  rejectedWithoutChange(shortWallet,'trainTarget',{...offer,exchangeStones:2,...patch});
}
const consent = {...offer,exchangeStones:2};
for (const patch of [{coins:3},{stones:3},{stones:1},{stones:-1},{stones:2.5},{coins:Infinity},
  {coins:Number.MAX_SAFE_INTEGER+1},{stones:Number.MAX_SAFE_INTEGER+1},{phase:'battle'}]) {
  rejectedWithoutChange({...structuredClone(shortWallet),...patch},'trainTarget',consent);
}
rejectedWithoutChange(shortWallet,'trainTeam',{...getTeamTrainingQuote(shortWallet),exchangeStones:2});
const funded = ready(15);
funded.stones=100;
rejectedWithoutChange(funded,'trainTarget',{...getTargetTrainingQuote(funded,'pot',2),exchangeStones:0});
assert.ok(act(shortWallet,'trainTarget',consent).ok);
assert.deepEqual([shortWallet.coins,shortWallet.stones,shortWallet.party[0].level],[7,0,2]);
rejectedWithoutChange(shortWallet,'trainTarget',consent);

// The real session uses one local writer. A failed storage write must leave
// both the in-memory party and the saved wallet at the pre-confirmation state.
globalThis.document=Object.assign(new EventTarget(),{hidden:false});
globalThis.window=new EventTarget();
const key='idle_party.save.season-r3.v1';
const storage=new Map([[key,JSON.stringify({...ready(120),stones:4})]]);
let rejectWrites=false, writes=0;
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:k=>storage.get(k)??null,
  setItem(k,value){ if(rejectWrites) throw Error('storage full'); storage.set(k,value); writes++; }
}});
const primary=await openSession();
const reader=await openSession();
try {
  for (const [command, makePlan] of [
    ['trainTarget',s=>getTargetTrainingQuote(s,'runner',2)],
    ['trainTeam',s=>getTeamTrainingQuote(s,2)],
    ['trainTarget',s=>{
      const plan=getTargetTrainingQuote(s,'runner',5);
      return {...plan,exchangeStones:plan.requiredStones};
    }]
  ]) {
    const preview=makePlan(primary.snapshot());
    const saved=storage.get(key),before=structuredClone(primary.snapshot()),count=writes;
    assert.equal(reader.command(command,preview).ok,false);
    rejectWrites=true;
    assert.equal(primary.command(command,preview).ok,false);
    assert.deepEqual(primary.snapshot(),before);
    assert.equal(storage.get(key),saved);
    rejectWrites=false;
    const receipt=primary.command(command,preview);
    assert.equal(receipt.ok,true);
    assert.equal(receipt.cost,preview.cost);
    assert.deepEqual(receipt.rows,preview.rows);
    assert.equal(primary.snapshot().coins,before.coins+(preview.exchangeStones ?? 0)*10-receipt.cost);
    assert.equal(primary.snapshot().stones,before.stones-(preview.exchangeStones ?? 0));
    assert.equal(primary.command(command,preview).ok,false);
    assert.equal(writes,count+1);
    assert.deepEqual(JSON.parse(storage.get(key)).training,primary.snapshot().training);
  }
} finally {
  rejectWrites=false;
  await reader.close();
  await primary.close();
}
const reopened=await openSession();
try {
  assert.equal(reopened.snapshot().coins,0);
  assert.equal(reopened.snapshot().stones,1);
  assert.ok(reopened.snapshot().party.every(hero => hero.level===2));
  assert.deepEqual(reopened.snapshot().training.runner,{level:5,xp:0});
} finally {await reopened.close();}
console.log('PASS target and team quotes, lowest-level cost/slot order, level cap, premium exchange consent, atomic rollback, stale/repeated confirmations and reload');
