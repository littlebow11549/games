// Dense waves keep target/health information, not a red stripe over every enemy.
export const revealMobHealth=(population,locked,hp,maxHp)=>population<9||locked||hp<maxHp;

// Match the gate's clear condition. Spawning enemies and the reserve queue
// still count, while bodies finishing their death animation do not.
export function remainingInWave(queue, enemies) {
  return queue.length + enemies.reduce((n, e) => n + (e.state === 'dead' ? 0 : 1), 0);
}
