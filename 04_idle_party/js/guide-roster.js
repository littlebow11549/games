import {ROSTER} from './model.js?v=20261231-R6.8-monsters1';

// Keep the original order within each tier, leaving gameplay and draw order intact.
const tiers = ['RAINBOW','UR','SSR','SR','R','N'];
export const guideGroups = new Map(tiers.map(tier => [tier, []]));
for (const hero of ROSTER) {
  if (!guideGroups.has(hero.rarity)) guideGroups.set(hero.rarity, []);
  guideGroups.get(hero.rarity).push(hero);
}
export const characters = [...guideGroups.values()].flat();
