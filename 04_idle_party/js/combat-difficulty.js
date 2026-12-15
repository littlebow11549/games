// Normal is the original balance. Difficulty affects only opposing combat stats.
export const DIFFICULTIES=Object.freeze([
  {id:'normal',label:'普通',hp:1,damage:1},
  {id:'hard',label:'困難',hp:1.25,damage:1.2},
  {id:'hell',label:'地獄',hp:1.6,damage:1.45}
].map(Object.freeze));
export function difficultyFor(id) {
  return DIFFICULTIES.find(value=>value.id===id) ?? DIFFICULTIES[0];
}
export function enemyHitPower(value,enemy) {
  return Math.max(1,Math.round(value*(enemy?.damageMultiplier ?? 1)));
}
