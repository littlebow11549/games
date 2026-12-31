// Display-only estimate for field enemies. No current HP/timers or changes to combat.
// Hit inputs mirror model.js field patrol, skirmish and elite strikes.
import {enemyHitPower, heavyAttackBase} from './combat-difficulty.js?v=20261231-R6.8-monsters1';

export function fieldEnemyPower(enemy, stage) {
  if (!enemy || !Number.isFinite(enemy.maxHp) || enemy.maxHp <= 0 || !Number.isFinite(stage)) return null;
  const segment = Math.max(1,Math.floor(enemy.combatStage ?? stage));
  const baseHit = 6 + segment * 3;
  const patrolHit = enemy.skirmish ? Math.max(1,Math.floor(baseHit*.12)) : baseHit;
  const attack = enemyHitPower(patrolHit,enemy);
  const heavy = enemy.elite ? enemyHitPower(heavyAttackBase(enemy,segment),enemy) : 0;
  const escorts = enemy.pack?.others.reduce((total,mob)=>total+fieldEnemyPower(mob,stage),0) ?? 0;
  return Math.round(enemy.maxHp*1.5 + attack*12 + heavy*4) + escorts;
}

export function renderFieldEnemyPower(badge, enemy, stage) {
  const score=fieldEnemyPower(enemy,stage);
  const hidden=score===null;
  if (badge.hidden!==hidden) badge.hidden=hidden;
  if (hidden) return;
  const text=score.toLocaleString('zh-TW');
  const value=badge.querySelector('b');
  if (value.textContent!==text) value.textContent=text;
}
