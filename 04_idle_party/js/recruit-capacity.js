// One slot per owned identity. This is not the four-person combat formation.
export const ROSTER_LIMIT = 36;
export const MAX_DUPLICATE_GOLD = Object.freeze({N:20,R:30,SR:40,SSR:60,UR:80,RAINBOW:100});
export function rosterCapacity(owned = []) {
  const used = new Set(owned).size;
  return {used, limit:ROSTER_LIMIT, free:Math.max(0,ROSTER_LIMIT-used)};
}
// Reserve the largest possible number of new identities before drawing.
// No sampling, fees, pity ticks or retries happen if a batch cannot fit.
export function capacityBlock(owned, pool, count) {
  const have = new Set(owned);
  const possible = new Set(pool.map(hero=>hero.id).filter(id=>!have.has(id)));
  const needed = Math.min(count,possible.size), {free,limit} = rosterCapacity(owned);
  return needed > free
    ? '持有隊員上限 '+limit+' 人：目前剩 '+free+' 格，這次最多需要 '+needed+' 格。未扣招募費用。'
    : '';
}
export function duplicateGoldLabel(record, prefix='重複招募') {
  if (!record.duplicate) return '';
  return (record.converted ? '滿突折算' : prefix) + ' · +' + (record.gold ?? 20) + ' 金幣';
}
