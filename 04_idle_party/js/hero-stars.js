// Actual character summons only. Owning a trial/starter hero is not a summon.
export const STAR_MILESTONES = Object.freeze([1, 2, 3, 5, 7, 10]);
export function heroBreakthrough(value) {
  const max = STAR_MILESTONES.at(-1);
  const copies = Number.isInteger(value) ? Math.max(0, Math.min(value,max)) : 0;
  const stars = STAR_MILESTONES.filter(threshold => copies >= threshold).length;
  return {copies, stars, next:STAR_MILESTONES[stars] ?? null, max};
}

export function renderHeroStars(copies) {
  const {stars, copies:count, max, next} = heroBreakthrough(copies);
  return '<span class="hero-breakthrough"><span aria-hidden="true" class="hero-breakthrough-stars">'+
    '★'.repeat(stars)+'☆'.repeat(6-stars)+'</span><span class="hero-breakthrough-count" aria-label="突破 '+stars+
    ' 星，已招募 '+count+' 次">'+(next===null?'六星滿階':'突破 '+stars+'/6')+
    ' · '+count+'/'+max+'</span></span>';
}
