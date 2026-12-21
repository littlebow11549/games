import assert from 'node:assert/strict';
import {ROSTER, act, createState, encounter, normalizeTraining, refreshCombatMember, simulate} from '../js/model.js';
import {expansionProfiles, expansionKit, heroDuty} from '../js/roster-expansion.js';
import {getBannerInfo} from '../js/arsenal.js';
import {recommendFormation} from '../js/formation.js';

const count = key => ROSTER.reduce((counts,hero)=>{
  counts[hero[key]] = (counts[hero[key]] || 0) + 1;
  return counts;
},{});
assert.equal(new Set(ROSTER.map(h=>h.id)).size,36);
assert.equal(expansionProfiles.length,23);
assert.deepEqual(count('rarity'),{N:10,R:8,SR:6,SSR:4,UR:4,RAINBOW:4});
assert.deepEqual(count('duty'),{guard:9,attack:9,heal:9,control:9});
assert.deepEqual(count('row'),{front:18,back:18});
assert.ok(ROSTER.every(h=>heroDuty(h.id)===h.duty));
assert.deepEqual(getBannerInfo('featured',Date.parse('2026-12-21T00:00:00+08:00')).targets.map(h=>h.id),['queen','frostbear']);
assert.deepEqual(expansionProfiles.filter(h=>h.limitedOnly && !h.upcoming).map(h=>h.id),['spring-crown','eclipse-bell']);

const oldSave = createState();
for(const hero of oldSave.party) delete hero.duty;
const oldOwned = [...oldSave.owned], oldStars = oldSave.stones;
normalizeTraining(oldSave);
assert.deepEqual(oldSave.party.map(h=>h.duty),['guard','attack','control','heal']);
assert.deepEqual(oldSave.owned,oldOwned);
assert.equal(oldSave.stones,oldStars);

function battle(profile) {
  const state = createState(true);
  const slot = profile.row==='front' ? 0 : 2;
  assert.ok(act(state,'swap',{slot,id:profile.id}).ok);
  encounter(state,true);
  const hero=state.party[slot];
  refreshCombatMember(hero);
  state.bestDistance=0;
  state.enemy.hp = state.enemy.maxHp = 12000;
  state.enemy.attackTimer=100;
  state.enemy.heavyTimer=100;
  for (const ally of state.party) ally.attackTimer=100;
  return {state,hero,slot};
}

for (const profile of expansionProfiles) {
  const kit=expansionKit(profile.id);
  for (const move of [kit.primary,kit.secondary,kit.ultimate]) {
    const {state,hero,slot} = battle(profile);
    const hurt=state.party[(slot+1)%4];
    hurt.hp=5;
    state.enemy.windup=1;
    assert.ok(act(state,'cast',{slot,skillId:move.id}).ok,profile.id+' '+move.name);
    const enemy=state.enemy;
    if (move.effect==='brace') assert.equal(state.shield,3);
    if (move.effect==='ward') assert.equal(hurt.ward,4);
    if (move.effect==='rearWard') assert.ok(state.party.filter(h=>h.row==='back').every(h=>h.ward===5));
    if (move.effect==='rescue') assert.equal(hurt.rescue,5);
    if (move.effect==='mark') assert.equal(state.mark,5);
    if (move.effect==='rally') assert.ok(state.party.every(h=>h.attackTimer===0));
    if (['hit','burst','pierce','interrupt','break'].includes(move.effect)) assert.ok(enemy.hp<12000);
    if (['interrupt','break'].includes(move.effect)) assert.equal(enemy.windup,0);
    if (['mend','patch','partyHeal'].includes(move.effect)) {
      const fraction={mend:0.25,patch:0.15,partyHeal:0.22}[move.effect];
      const base=Math.round(hurt.maxHp*fraction);
      const bonus=kit.passive.effect==='heal' ? kit.passive.value : 0;
      const expected=kit.passive.effect==='criticalHeal'?Math.round(base*(1+kit.passive.value/100)):base+bonus;
      assert.equal(hurt.hp,5+expected);
    }
    assert.ok(hero.hp>0);
  }
  const {state,hero,slot}=battle(profile);
  const trait=kit.passive;
  const enemy=state.enemy;
  if (['marked','charging','execute','interval'].includes(trait.effect)) {
    if(trait.effect==='marked') state.mark=3;
    if(trait.effect==='charging') enemy.windup=1;
    if(trait.effect==='execute') enemy.hp=5000;
    enemy.mechanic='charge';
    hero.attackTimer=0;
    const before=enemy.hp;
    simulate(state,0.01);
    const bonus=trait.effect==='interval' ? 0 : trait.value;
    assert.equal(before-enemy.hp,Math.round((hero.attack+hero.level+bonus)*(state.mark ? 1.25 : 1)),profile.id);
    if(trait.effect==='interval') assert.equal(hero.attackTimer,trait.value);
  }
  if (['guard','wardGuard','tenacity'].includes(trait.effect)) {
    const normal=battle(profile);
    // A heavy attack targets the whole front row. Compare with a unit whose
    // stats match but whose identity has no damage-reduction passive.
    normal.hero.id='reference-guard';
    for(const scenario of [{state,hero},normal]) {
      scenario.state.enemy.mechanic='charge';
      scenario.state.enemy.targetRow='front';
      scenario.state.enemy.windup=0.01;
      scenario.hero.hp=Math.floor(scenario.hero.maxHp*0.4);
      if(trait.effect==='wardGuard') scenario.hero.ward=2;
      simulate(scenario.state,0.02);
    }
    assert.equal(state.party[slot].hp-normal.hero.hp,trait.value,profile.id);
  }
}
const expansionTeam = createState(true);
expansionTeam.owned=['reed-shield','flare-skater','moss-herb','chalk-route'];
const lineup=recommendFormation(expansionTeam,ROSTER);
assert.equal(lineup.ok,true);
assert.equal(act(expansionTeam,'autoFormation',lineup).ok,true);
assert.deepEqual(expansionTeam.party.map(h=>h.row),['front','front','back','back']);
console.log('PASS: 36 profiles; 23 new four-move kits with 69 active combat effects, passives, new-only formation, legacy save and current banner isolation');
