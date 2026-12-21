import assert from 'node:assert/strict';
import {currentMainNode,mainNodeStart} from '../js/main-route.js';
import {createState, advance, act, settleOffline, ROSTER} from '../js/model.js';

const state = createState();
function until(state, check, limit = 60) {
  for (let i = 0; i < limit * 20 && !check(); i++) advance(state, 0.05);
  assert.ok(check(), 'simulation did not reach expected state');
}
assert.deepEqual(state.party.map(h => h.row), ['front','front','back','back']);
assert.equal(act(state,'swap',{slot:2,id:'runner'}).ok, false);
assert.ok(act(state,'swap',{slot:1,id:'runner'}).ok);
assert.ok(act(state,'swap',{slot:1,id:'bear'}).ok);
const formation = createState();
formation.party[0].hp = 37;
formation.party[0].cd = 7;
formation.party[0].hold = true;
const originalParty = structuredClone(formation.party);
const firstIds = originalParty.map(member => member.id);
assert.ok(act(formation, 'swap', {slot:1, id:'pot', partyIds:firstIds}).ok);
assert.deepEqual(formation.party, [
  {...originalParty[1], slot:0}, {...originalParty[0], slot:1},
  originalParty[2], originalParty[3]
]);
for (const [changes, payload] of [
  [{}, {slot:1, id:'runner', partyIds:firstIds}],
  [{}, {slot:2, id:'runner'}], [{}, {slot:2, id:'nilo'}],
  [{}, {slot:2, id:'queen'}], [{}, {slot:2, id:'selevna'}],
  [{readOnly:true}, {slot:0, id:'runner'}],
  [{sideRun:{status:'battle'}}, {slot:0, id:'runner'}]
]) {
  const lockedFormation = {...structuredClone(formation), ...changes};
  const before = structuredClone(lockedFormation);
  assert.equal(act(lockedFormation, 'swap', payload).ok, false);
  assert.deepEqual(lockedFormation, before);
}
// Battle substitutions inherit the seat's health ratio and start on cooldown.
{
  const fight = createState();
  fight.phase = 'battle';
  fight.party[0].hp = Math.round(fight.party[0].maxHp / 2);
  assert.ok(act(fight, 'swap', {slot:0, id:'runner'}).ok);
  const sub = fight.party[0];
  assert.equal(sub.id, 'runner');
  assert.equal(sub.hp, Math.round(sub.maxHp / 2));
  assert.equal(sub.cd, sub.cdMax);
  fight.party[1].hp = 0;
  const before = structuredClone(fight);
  assert.equal(act(fight, 'swap', {slot:1, id:'pot'}).ok, false, 'fallen seats wait until the battle ends');
  assert.deepEqual(fight, before);
  assert.ok(act(fight, 'swap', {slot:1, id:'runner'}).ok, 'party members may still trade seats');
  assert.equal(fight.party[1].id, 'runner');
}
assert.equal(act(state,'hold',{slot:0}).ok, false);
until(state, () => state.phase === 'battle');
assert.equal(state.party[0].cd, 0);
assert.ok(act(state,'cast',{slot:0}).ok);
assert.equal(act(state,'cast',{slot:0}).ok, false);
until(state, () => state.victories === 1);
assert.equal(state.tickets, 1);
assert.equal(state.bestDistance, 100);
assert.equal(state.party[0].level, 2);
// No 10-draw pity: a low roll stays N even after nine misses.
state.pity = 9;
assert.equal(act(state,'draw',{},() => 0).hero.rarity, 'N');
assert.equal(state.tickets, 0);
assert.equal(act(state,'draw').ok, false);
assert.equal(state.owned.some(id => ROSTER.find(h => h.id === id).rarity === 'RAINBOW'), false);
const elite = createState(true);
assert.equal(act(createState(), 'skipElite').ok, false);
assert.ok(act(elite, 'skipElite').ok);
assert.equal(act(elite, 'hold', {slot:0}).ok,false);
until(elite, () => elite.enemy.windup > 0);
const unshielded = structuredClone(elite);
act(elite,'cast',{slot:0});
until(elite, () => elite.events.some(e => e.type === 'heavy'));
until(unshielded, () => unshielded.events.some(e => e.type === 'heavy'));
assert.ok(elite.party[0].hp > unshielded.party[0].hp);
for (const hero of elite.party) hero.hp = 1;
elite.enemy.hp = 10000;
until(elite, () => elite.phase === 'defeat');
const bank = elite.coins, savedBest = elite.bestDistance;
const retryDistance = mainNodeStart(elite,currentMainNode(elite));
assert.ok(act(elite,'retry').ok);
assert.equal(elite.coins, bank);
assert.equal(elite.distance,retryDistance);
assert.equal(elite.bestDistance,savedBest);
assert.ok(elite.party.every(h => h.hp === h.maxHp));
for (const [hours, xp, coins] of [[8,480,800],[15,720,1200]]) {
  const data = createState();
  const start = Date.UTC(2026,11,14);
  data.savedAt = start;
  data.bestDistance = 300;
  settleOffline(data, start + hours * 3600000);
  assert.equal(data.offline.xpPerHero, xp);
  assert.equal(data.coins, coins);
  assert.equal(data.bestDistance, 300);
  assert.equal(data.tickets, 0);
  assert.deepEqual(Object.keys(data.training), data.party.map(h => h.id));
  settleOffline(data, start - 1);
  settleOffline(data, start + hours * 3600000);
  assert.equal(data.coins, coins);
}
console.log('PASS: formation, reserve, cooldown, win, promotion, recruit pity, elite shield, defeat/retry, offline caps and clock rollback');
