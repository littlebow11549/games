import assert from 'node:assert/strict';
import {ROSTER, act, createState, encounter, simulate, refreshCombatMember} from '../js/model.js';
import {getHeroSkills, isSkillAutoUnlocked, skillCooldown} from '../js/hero-skills.js';

function battle(id) {
  const state = createState();
  state.owned = ROSTER.filter(h => h.rarity !== 'RAINBOW').map(h => h.id);
  const profile = ROSTER.find(h => h.id === id);
  let slot = state.party.findIndex(h => h.id === id);
  if (slot < 0) {
    slot = profile.row === 'front' ? 0 : 2;
    assert.ok(act(state, 'swap', {slot,id}).ok);
  }
  encounter(state, true);
  state.enemy.hp = state.enemy.maxHp = 50000;
  state.enemy.attackTimer = 100;
  for (const h of state.party) h.attackTimer = 10;
  return {state,slot,hero:state.party[slot]};
}
const ids = ['primary','secondary','ultimate','passive'];
for (const profile of ROSTER) {
  const skills = getHeroSkills(profile);
  assert.deepEqual(skills.map(s => s.id), ids);
  assert.equal(new Set(skills.map(s => s.name)).size, 4);
  assert.ok(skills.every(s => s.description.length > 0));
  if (profile.rarity === 'RAINBOW') continue;
  const {state,slot,hero} = battle(profile.id);
  state.recruitCopies = {[hero.id]:8};
  assert.equal(isSkillAutoUnlocked(state), false);
  for (const skill of skills.slice(0,3)) {
    assert.ok(act(state, 'cast', {slot,skillId:skill.id}).ok, profile.id + skill.id);
    assert.equal(state.lastEvent.skillId, skill.id);
    assert.equal(skillCooldown(hero, skill.id), skill.cooldown-1);
    assert.equal(act(state, 'cast', {slot,skillId:skill.id}).ok, false);
  }
  const saved = JSON.parse(JSON.stringify(state));
  assert.equal(act(saved, 'cast', {slot,skillId:'secondary'}).ok, false);
  assert.equal(act(state,'cast',{slot,skillId:'passive'}).ok,false);
  refreshCombatMember(hero);
  assert.ok(skills.slice(0,3).every(s => skillCooldown(hero,s.id) === 0));
}

// First two cleared milestones unlock auto; entering a review boss or travelling alone never does.
for (const bestDistance of [0, 100, 199, 200, 300]) {
  const {state} = battle('pot');
  state.bestDistance = bestDistance;
  state.stage = 3;
  state.distance = 300;
  simulate(state, 0.05);
  const spells = state.events.filter(e => e.type==='cast');
  assert.equal(spells.length > 0, bestDistance >= 200);
  assert.equal(act(state, 'hold', {slot:0}).ok, bestDistance >= 200);
  if (bestDistance >= 200) {
    for (const h of state.party) refreshCombatMember(h);
    const first = state.seq;
    simulate(state, 0.05);
    assert.equal(state.events.some(e => e.seq > first && e.slot === 0 && e.type === 'cast'),false);
    assert.ok(act(state,'cast',{slot:0,skillId:'secondary'}).ok);
  }
}
{
  const {state,slot} = battle('pot');
  // A version-one party member saved before the additional skills has no timers.
  const legacy = JSON.parse(JSON.stringify(state));
  delete legacy.party[slot].skillTimers;
  assert.equal(skillCooldown(legacy.party[slot],'secondary'),0);
  assert.ok(act(legacy,'cast',{slot,skillId:'secondary'}).ok);
  simulate(state,0.05);
  assert.ok(!state.events.some(e=>e.type === 'cast'));
  state.owned.push('queen');
  state.phase='march';
  assert.equal(act(state,'swap',{slot:2,id:'queen'}).ok,false);
}
{
  const {state,slot,hero}=battle('pot');
  hero.hp = 50;
  act(state,'cast',{slot,skillId:'ultimate'});
  assert.equal(hero.ward,4);
  state.shield=3;
  state.enemy.windup=.01;
  const hp=hero.hp;
  simulate(state,.05);
  assert.equal(hp-hero.hp,17); // 38 * 0.5 minus two innate guard; shield doesn't stack.
  assert.equal(hero.ward,0);
}
{
  const {state,slot}=battle('medic');
  const front=state.party[0];
  front.hp=65;
  act(state,'cast',{slot,skillId:'ultimate'});
  assert.equal(front.rescue,5);
  state.enemy.windup=.01;
  simulate(state,.05);
  assert.equal(front.hp,65-36+28+2);
  assert.equal(front.rescue,0);
}
{
  const {state,slot}=battle('nilo');
  state.enemy.windup=1.1;
  const hp=state.enemy.hp;
  act(state,'cast',{slot,skillId:'ultimate'});
  assert.equal(state.enemy.windup,0);
  assert.equal(hp-state.enemy.hp,24);
}
{
  const {state,slot}=battle('flag');
  act(state,'cast',{slot,skillId:'ultimate'});
  assert.ok(state.party.every(h=>h.attackTimer===0));
}
{
  const {state,slot,hero}=battle('kuroha');
  state.party.forEach(h=>h.hp=10);
  state.party[1].hp=0;
  act(state,'cast',{slot,skillId:'ultimate'});
  assert.equal(state.party[1].hp,0);
  assert.equal(hero.hp,10+Math.round(Math.round(hero.maxHp*.22)*1.15));
}
{
  const {state,hero}=battle('runner-sr');
  state.recruitCopies={'runner-sr':4};
  hero.attackTimer=0;
  simulate(state,.05);
  assert.equal(hero.attackTimer,.72*.92);
}
console.log('PASS: 11 formal skill sets, 30 casts, cooldowns, star stacking, innate passives, legacy saves, collection-only RAINBOW, manual/auto/hold at 200 m');
