export function expeditionRoll(seed, stage) {
  let h = ((seed >>> 0) ^ Math.imul(stage >>> 0, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function expeditionRank(seed, stage, scheduled, roll = expeditionRoll) {
  if (scheduled) return {rank:'關底大 BOSS', hp:1, heavy:true, cameo:false};
  if (stage <= 2) return null;
  const r = roll(seed,stage);
  if (r < .06) return {rank:'巡遊大 BOSS',hp:1.42,heavy:true,cameo:true};
  if (r < .20) return {rank:'中魔王',hp:1.30,heavy:true,cameo:false};
  if (r < .38) return {rank:'小王',hp:1.20,heavy:true,cameo:false};
  if (r < .62) return {rank:'精英怪',hp:1.10,heavy:false,cameo:false};
  return null;
}
