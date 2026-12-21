import assert from 'node:assert/strict';
import {act, createAccountStart, createState, normalizeTraining, resetAccountStart, ROSTER} from '../js/model.js';

import {drawStarterLineup} from '../js/starter-lineup.js';

const byId=new Map(ROSTER.map(hero=>[hero.id,hero]));
const eligible=new Set(ROSTER.filter(hero=>['N','R','SR'].includes(hero.rarity) && !hero.limitedOnly && !hero.upcoming).map(hero=>hero.id));
const serialize=s=>({party:s.party.map(h=>h.id),owned:s.owned,starterIds:s.starterIds});
const releasedDuty={pot:'guard',runner:'attack','runner-sr':'attack',medic:'heal',flag:'control',nilo:'control'};
const role=hero=>hero.duty ?? releasedDuty[hero.id];
const fingerprints=new Set();
const appearances=new Set();
const reserves=new Set();

for(let i=0;i<2048;i++) {
  const uid='SJ-'+(0x2837000000000000n+BigInt(i)).toString(16).toUpperCase();
  const state=createAccountStart(uid), initial=serialize(state);
  assert.equal(state.owned.length,5);
  assert.equal(new Set(state.owned).size,5);
  assert.equal(new Set(state.owned.map(id=>byId.get(id)?.name)).size,5);
  assert.deepEqual(new Set(state.starterIds),new Set(state.owned));
  assert.equal(state.starterIds.length,5);
  assert.equal(state.party.length,4);
  assert.equal(new Set(initial.party).size,4);
  assert.ok(state.owned.every(id=>eligible.has(id)));
  assert.ok(initial.party.every(id=>state.owned.includes(id)));
  assert.deepEqual(state.party.map(h=>h.row),['front','front','back','back']);
  assert.deepEqual(new Set(state.party.map(role)),new Set(['guard','attack','heal','control']));
  assert.deepEqual(state.party.map(h=>h.slot),[0,1,2,3]);
  for(const hero of state.party) {
    const profile=byId.get(hero.id);
    assert.equal(profile.duty,hero.duty);
    assert.equal(profile.row,hero.row);
    assert.equal(hero.level,1);
    assert.equal(hero.hp,hero.maxHp);
  }
  const reserve=state.owned.filter(id=>!initial.party.includes(id));
  assert.equal(reserve.length,1);
  appearances.add(reserve[0]);
  for(const id of initial.party) appearances.add(id);
  reserves.add(reserve[0]);
  assert.deepEqual(serialize(createAccountStart(uid)),initial);
  assert.deepEqual(serialize(normalizeTraining(JSON.parse(JSON.stringify(state)))),initial);
  fingerprints.add([...state.owned].sort().join('/'));
}
assert.deepEqual(appearances,eligible,'every regular N/R/SR, including both forms of 林澈, can appear');
const expectedReserves=ROSTER.length===13 ? new Set(['nilo','flag']) : eligible;
assert.deepEqual(reserves,expectedReserves,'all reserves compatible with the four required field duties appear');
assert.ok(fingerprints.size>1);

// The released 13-character catalog predates the duty field. Two identities share
// 林澈's name, leaving five different names but several distinct opening arrangements.
const releasedIds=['pot','bear','flag','medic','runner','nilo','runner-sr','neon','yaocen','kuroha','queen','frostbear','selevna'];
const released=releasedIds.map(id=>{
  const {duty,...profile}=byId.get(id);
  return profile;
});
const oldLineups=new Set();
for(let i=0;i<128;i++) {
  const seed='SJ-'+BigInt(i).toString(16).padStart(16,'0');
  const drawn=drawStarterLineup(released,seed);
  assert.equal(drawn.length,5);
  assert.equal(new Set(drawn.map(id=>byId.get(id).name)).size,5);
  assert.deepEqual(drawn.slice(0,4).map(id=>byId.get(id).row),['front','front','back','back']);
  assert.deepEqual(new Set(drawn.slice(0,4).map(id=>role(byId.get(id)))),new Set(['guard','attack','heal','control']));
  assert.ok(drawn.every(id=>eligible.has(id)));
  oldLineups.add(drawn.join('/'));
}
assert.ok(oldLineups.size>1);

const uid='SJ-8A970000DEADBEEF';
const fresh=createAccountStart(uid);
const initial=JSON.stringify(serialize(fresh));
const later=normalizeTraining(JSON.parse(JSON.stringify(fresh)));
later.stones=320;
assert.equal(act(later,'stoneDraw',{count:1},()=>.99999).results[0].hero.rarity,'UR');
assert.equal(act(later,'bannerDraw',{kind:'featured',targetId:'queen',count:1},()=>.99999).results[0].hero.rarity,'RAINBOW');
assert.equal(later.owned.length,7);
assert.equal(later.stones,0);
assert.deepEqual(later.starterIds,fresh.starterIds);
assert.equal(JSON.stringify(serialize(resetAccountStart(later))),initial);

const historical=createState(false);
const was=structuredClone(historical);
const migrated=normalizeTraining(JSON.parse(JSON.stringify(historical)));
assert.ok(migrated.owned.includes('bear'));
assert.deepEqual(migrated.owned,was.owned);
assert.deepEqual(migrated.party.map(h=>h.id),was.party.map(h=>h.id));
assert.deepEqual(resetAccountStart(migrated).owned,was.owned);
assert.equal(new Set(createState(true).owned).size,ROSTER.length);
console.log('PASS ('+ROSTER.length+'-hero catalog): 2,048 repeatable account seeds, five distinct IDs and names from N/R/SR, 2+2 and a reserve, four field duties, every eligible reserve, save round-trip, reset, old SSR and ordinary/limited high-tier recruits.');
