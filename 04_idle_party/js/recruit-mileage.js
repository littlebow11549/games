// Lifetime counts stay independent across currencies, banner editions, and early hits.
const limits = {permanent:100, featured:200};
const positive = value => Number.isSafeInteger(value) && value > 0 ? value : 0;

function legacyTotals(state) {
  const result = {permanent:0, featured:0};
  for (const entry of state.drawHistory || []) {
    if (entry.currency === 'stone' || entry.currency === 'ticket') result.permanent++;
    else if (entry.currency === 'featured') result.featured++;
  }
  // These records can overlap the 50-entry history. Each is a lower bound,
  // not another set of draws. The old lifetime copy counts have no pool label.
  const lastFeatured = state.bannerHistory?.featured;
  result.featured = Math.max(result.featured, lastFeatured?.ids?.length || 0,
    lastFeatured?.names?.length || 0, positive(state.bannerPity?.featured));
  result.permanent = Math.max(result.permanent, positive(state.pity));
  return result;
}

function hasTotal(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function ensureRecruitMileage(state) {
  const counts = state.recruitMileage;
  if (!hasTotal(counts?.permanent) || !hasTotal(counts?.featured)) {
    const legacy = legacyTotals(state);
    state.recruitMileage = {
      permanent:hasTotal(counts?.permanent) ? counts.permanent : legacy.permanent,
      featured:hasTotal(counts?.featured) ? counts.featured : legacy.featured
    };
  }
  return state.recruitMileage;
}

export function getRecruitMileage(state, pool) {
  const threshold = limits[pool];
  if (!threshold) return null;
  const saved = state.recruitMileage?.[pool];
  const total = hasTotal(saved) ? saved : legacyTotals(state)[pool];
  const progress = total % threshold;
  return {total, progress, threshold, remaining:threshold - progress};
}

// Call once per successful paid roll and before choosing that roll's one reward.
export function countRecruitRoll(state, pool) {
  const counts = ensureRecruitMileage(state);
  counts[pool]++;
  return counts[pool] % limits[pool] === 0;
}
