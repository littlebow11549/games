// The companion steps in only after the player has earned it: hits, close dodges and thrown items
// fill the bond meter. Rules only; the moves themselves live in guest-combat.js.
export const BOND = Object.freeze({ full: 100, gap: 25, hit: 1, item: 3, perfect: 8, hurt: -5, power: .5, comboUlt: 100, crowd: 5, crowdReach: 6, reach: 14, lowHp: .35 });

export function createBond() {
  let value = 0, wait = 0, ultUsed = false, gain = 1;
  return {
    get value() { return value; }, get wait() { return wait; }, get ultUsed() { return ultUsed; },
    get ready() { return value >= BOND.full && wait <= 0; },
    set gain(k) { gain = k; }, // how fast it fills; losses are not scaled
    add(kind, count = 1) { const by = BOND[kind] * count; value = Math.max(0, Math.min(BOND.full, value + (by > 0 ? by * gain : by))); },
    tick(dt) { wait = Math.max(0, wait - dt); },
    spend(move) { value = 0; wait = BOND.gap; if (move === 'ult') ultUsed = true; },
    reset() { value = 0; wait = 0; ultUsed = false; },
  };
}

/** Which move fits the moment. near: enemies within crowdReach, seen: enemies within reach. */
export function chooseAssist({ near = 0, seen = 0, hp = 1, combo = 0, ultUsed = false }) {
  if (!seen) return null;
  if (combo >= BOND.comboUlt && !ultUsed) return 'ult';
  if (hp < BOND.lowHp) return 'skill3';
  if (near >= BOND.crowd) return 'skill2';
  return 'skill1';
}

/** The heading that covers the most enemies, so the straight shot is never wasted. */
export function bestHeading(from, targets, reach = BOND.reach, half = .32) {
  let best = null, most = 0;
  for (const t of targets) {
    const yaw = Math.atan2(t.x - from.x, t.z - from.z);
    let n = 0;
    for (const o of targets) {
      const dx = o.x - from.x, dz = o.z - from.z, turn = Math.atan2(dx, dz) - yaw;
      if (Math.hypot(dx, dz) <= reach && Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= half) n++;
    }
    if (n > most) { most = n; best = yaw; }
  }
  return best;
}
