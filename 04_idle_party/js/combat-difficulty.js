// Normal is the original balance. Difficulty affects only opposing combat stats.
export const DIFFICULTIES=Object.freeze([
  {id:'normal',label:'普通',hp:1,damage:1},
  {id:'hard',label:'困難',hp:1.25,damage:1.2},
  {id:'hell',label:'地獄',hp:1.6,damage:1.45}
].map(Object.freeze));
// Side and material expeditions continue to use their own original three choices.
export const MAIN_DIFFICULTIES = Object.freeze([...DIFFICULTIES,
  Object.freeze({id:'nightmare', label:'夢魘', hp:2.15, damage:1.85})
]);
export function difficultyFor(id) {
  return MAIN_DIFFICULTIES.find(value=>value.id===id) ?? DIFFICULTIES[0];
}
export function heavyAttackBase(enemy,stage) {
  const segment=enemy.combatStage ?? stage;
  return enemy.mechanic==='patrolCharge' ? 12+4*segment : 30+8*segment;
}
export function enemyHitPower(value,enemy) {
  return Math.max(1,Math.round(value*(enemy?.damageMultiplier ?? 1)));
}
