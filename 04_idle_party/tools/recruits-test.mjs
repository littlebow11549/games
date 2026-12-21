import assert from 'node:assert/strict';
import {act, advance, createState, reviewOwned, ROSTER} from '../js/model.js';
import {STONES_PER_DRAW} from '../js/shop.js';

const ids = ['yaocen', 'kuroha'];
const player = createState();
assert.deepEqual(player.party.map(h => h.id), ['pot','bear','flag','medic']);
for (const id of ids) {
  assert.ok(!player.owned.includes(id));
  assert.ok(createState(true).owned.includes(id));
}
assert.deepEqual(reviewOwned(reviewOwned(['pot'])), reviewOwned(['pot']));
assert.deepEqual(ids.map(id => ROSTER.find(hero => hero.id === id).sourceId), [9, 18]);

// Target the named hero within the current normal rarity band.
function pick(roll, id) {
  const target=ROSTER.find(h=>h.id===id);
  const band=ROSTER.filter(h=>h.rarity===target.rarity && !h.limitedOnly);
  const position=(band.indexOf(target)+0.5)/band.length;
  let calls = 0;
  return () => calls++ % 2 === 0 ? roll : position;
}
player.tickets = 1;
player.stones = STONES_PER_DRAW * 11;
assert.equal(act(player,'draw',{},pick(0.965,'yaocen')).hero.id, 'yaocen');
assert.equal(act(player,'stoneDraw',{count:1},pick(0.995,'kuroha'),Date.parse('2026-12-21T00:00:00+08:00')).hero.id, 'kuroha');
const ten = act(player,'stoneDraw',{count:10},pick(0.995,'kuroha'),Date.parse('2026-12-21T00:00:00+08:00'));
assert.ok(ten.results.every(result => result.hero.id === 'kuroha' && result.duplicate));
assert.equal(player.drawHistory.length,12);

function battle(index) {
  const state = createState(true);
  assert.equal(act(state,'swap',{slot:3,id:'yaocen'}).ok, false);
  assert.equal(act(state,'swap',{slot:0,id:'kuroha'}).ok, false);
  assert.ok(act(state,'swap',{slot:0,id:'yaocen'}).ok);
  assert.ok(act(state,'swap',{slot:3,id:'kuroha'}).ok);
  assert.ok(act(state,'visitDungeon',{index}).ok);
  return state;
}
for (const index of [0, 2]) {
  const state = battle(index);
  advance(state,0.05);
  const attacker = state.party[0], boss = state.enemy;
  assert.equal(attacker.cd,0);
  const before = boss.hp;
  act(state,'cast',{slot:0});
  const base = 2*attacker.attack + 3*attacker.level;
  assert.equal(before - boss.hp, Math.round(base * (index === 2 ? 1.5 : 1)));
  assert.equal(attacker.cd,8);
  assert.equal(act(state,'cast',{slot:0}).ok,false);
}

for (const [remaining, restored] of [[34,52],[35,52],[36,40],[49,40],[50,35],[95,35]]) {
  const state = battle(0);
  const target = state.party[1];
  target.hp = remaining;
  target.maxHp = 100;
  state.party[0].hp = 0;
  assert.ok(act(state,'cast',{slot:3}).ok);
  assert.equal(target.hp,Math.min(100,remaining+restored));
  assert.equal(state.party[0].hp,0);
  assert.equal(state.lastEvent.targetSlot,1);
  assert.equal(state.party[3].cd,13);
  assert.equal(act(state,'cast',{slot:3}).ok,false);
}
const smart = battle(0);
smart.bestDistance = 200;
for (const hero of smart.party.slice(0,3)) assert.ok(act(smart,'hold',{slot:hero.slot}).ok);
// Isolate the primary skill's auto-heal threshold from the independent party heal.
smart.party[3].skillTimers = {secondary:9,ultimate:27};
smart.party[1].maxHp = 100;
smart.party[1].hp = 65;
advance(smart,0.05);
assert.equal(smart.party[3].cd,0);
smart.party[1].hp = 64;
advance(smart,0.05);
assert.equal(smart.party[1].hp,99);
assert.ok(smart.party[3].cd > 12);
console.log('PASS: source IDs, formal/review ownership, ticket and star draws, rows, reserve, armor counter, heal thresholds/target, cooldowns');
