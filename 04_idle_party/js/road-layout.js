// Shared world-space deck widths and formation anchors. No screen-space lanes.
export const ROAD_HALF_WIDTHS = Object.freeze({
  'mist-pass':6.6,'broken-ferry':6.55,'copper-mine':6.7,'echo-well':6.5,
  'star-observatory':6.7,'glass-marsh':6.45,'ember-kiln':6.7,
  'wind-viaduct':6.35,'moon-belfry':6.6,'dawn-gate':6.75
});
export const MAX_ROAD_HALF = Math.max(...Object.values(ROAD_HALF_WIDTHS));
export const roadHalfWidth = id => ROAD_HALF_WIDTHS[id] ?? ROAD_HALF_WIDTHS['mist-pass'];

// Slots stay with their original foe index as the focused target advances.
// Pair: a line. Three: a shallow arrowhead. Four: two staggered ranks.
const formations = Object.freeze({
  1:[[0,0]],
  2:[[.36,0],[-.36,0]],
  3:[[0,0],[-.60,3.0],[.60,3.0]],
  4:[[.31,0],[-.31,0],[.73,2.8],[-.73,2.8]]
});
export function roadFormation(size, half) {
  const ranks=formations[size] ?? formations[1];
  return ranks.map(([x,dz],index)=>({index,x:x*half,dz}));
}

// Main-route preview and combat share the same depth. A hard encounter's
// random size is still selected by the model at battle start; no preview RNG.
export function roadPreviewSize(mode,boss) {
  return !boss && (mode==='hell'||mode==='nightmare') ? 4 : 1;
}
export function roadEncounterDepth(mode,boss,remaining=0) {
  return (!boss&&mode!=='normal'?16.5:11.9)+Math.min(32,Math.max(0,remaining)*.28);
}
export function roadEncounterRanks(size,half,blend=1) {
  return roadFormation(size,half).map(rank=>rank.index===0 && blend<1
    ? {...rank,x:.1+(rank.x-.1)*Math.max(0,Math.min(1,blend))}
    : rank);
}
