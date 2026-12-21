import {WEAPON_LIST, GEAR} from './equipment-catalog.js?v=20261221-13b';

// Lifetime counts stay independent across currencies, banner editions, and early hits.
const limits = {permanent:100, featured:200, weapon:200};
const equipment = [...WEAPON_LIST, ...GEAR];
const knownIds = new Set(equipment.map(item=>item.id));
const knownNames = new Set(equipment.map(item=>item.name));
const validTotal = value => Number.isSafeInteger(value) && value >= 0;

function paidEquipmentReceipt(receipt,kind) {
  if (!receipt || (receipt.bannerId !== undefined &&
    !(kind==='weapon' ? receipt.bannerId==='weapon' : /^limited:-?\d+$/.test(receipt.bannerId)))) return 0;
  const ids = Array.isArray(receipt.ids) ? receipt.ids : [];
  const names = Array.isArray(receipt.names) ? receipt.names : [];
  // An ID and a display name at the same position describe one paid draw.
  // Historical receipts contain at most one ten-draw or one single draw.
  let count = 0;
  for (let i=0;i<Math.min(10,Math.max(ids.length,names.length));i++)
    if (knownIds.has(ids[i]) || knownNames.has(names[i])) count++;
  return count;
}
const positive = value => Number.isSafeInteger(value) && value > 0 ? value : 0;

function legacyTotals(state) {
  const result = {permanent:0, featured:0, weapon:0};
  for (const kind of ['weapon','limited']) {
    // Old paid pity and the last receipt can describe the same draws.
    const pity = positive(state.bannerPity?.[kind]);
    result.weapon += Math.max(paidEquipmentReceipt(state.bannerHistory?.[kind],kind),pity < 10 ? pity : 0);
  }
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

export function ensureRecruitMileage(state) {
  if (!state.recruitMileage || typeof state.recruitMileage !== 'object' || Array.isArray(state.recruitMileage))
    state.recruitMileage = {};
  const counts = state.recruitMileage;
  const missing = Object.keys(limits).filter(pool=>!validTotal(counts[pool]));
  if (missing.length) {
    const legacy = legacyTotals(state);
    for (const pool of missing) counts[pool] = legacy[pool];
  }
  return counts;
}

export function getRecruitMileage(state, pool) {
  if (!Object.hasOwn(limits,pool)) return null;
  const threshold = limits[pool];
  const saved = state.recruitMileage?.[pool];
  const total = validTotal(saved) ? saved : legacyTotals(state)[pool];
  const progress = total % threshold;
  return {total, progress, threshold, remaining:threshold - progress};
}

// Call once per successful paid roll and before choosing that roll's one reward.
export function countRecruitRoll(state, pool) {
  const counts = ensureRecruitMileage(state);
  counts[pool]++;
  return counts[pool] % limits[pool] === 0;
}
