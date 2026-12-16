// A read-only comparison score, not a combat result or a stored stat.
import {getTrainingQuote,ROSTER} from './model.js?v=20261216-frostbear1';
import {gearBonus} from './equipment.js?v=20261216-frostbear1';
import {getHeroSkills} from './hero-skills.js?v=20261216-frostbear1';
import {getBreakthrough, starPassives} from './breakthrough.js?v=20261215-R3.3';

const rarityTier=Object.freeze({N:0,R:1,SR:2,SSR:3,UR:4,RAINBOW:5});
const heroById=new Map(ROSTER.map(hero=>[hero.id,hero]));
const healingEffects=new Set(['patch','rescue','partyHeal']);

export function characterPower(view, id, quote = getTrainingQuote(view,id)) {
  if (!quote.ok) return null;
  const hero=heroById.get(id);
  const stars=getBreakthrough(view,hero).stars;
  const passive=starPassives(view,id);
  // The starter's permanent two points of innate guard apply outside special moves.
  const guard=gearBonus(view,id,'guard') + (id==='pot'?2:0);
  // A modest tie-breaker; one rarity step is worth two actual breakthroughs.
  // The baseline still uses real permanent combat bonuses, not a forced grade ladder.
  const notch=2*(rarityTier[hero.rarity]??0)+Math.max(0,stars-1);
  const effectiveHp=quote.maxHp / passive.incoming;
  const score=Math.round(quote.attack * 12 / passive.attackInterval + effectiveHp * 1.5 + guard * 12) + notch*3;
  return {score, attack:quote.attack, maxHp:quote.maxHp, guard};
}
export function squadPower(view) {
  return view.party.reduce((score, member) => score + (characterPower(view,member.id)?.score ?? 0),0);
}

export function healingSkills(hero) {
  const skills=getHeroSkills(hero);
  // The three healing kits each have a healing extra and a healing primary.
  return skills.some(skill=>healingEffects.has(skill.effect)) ?
    skills.filter(skill=>skill.id==='primary' || healingEffects.has(skill.effect)) : [];
}
