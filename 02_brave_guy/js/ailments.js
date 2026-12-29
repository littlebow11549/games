// What a thrown item leaves on an enemy. Rules only: main.js reads the speed and damage factors and draws the badge.
// boss: the same ailment on a boss, always milder, and never a stun.
export const AILMENTS = Object.freeze({
  slow: { time: 3, speed: .5, boss: { speed: .8 }, name: ['變慢', 'Slowed', '鈍足'] },
  worry: { time: 3, every: .5, bite: .04, boss: { bite: .004 }, name: ['焦慮', 'Anxious', '不安'] },
  dizzy: { time: 1.2, stun: true, boss: { as: 'slow', time: 1.5 }, name: ['暈眩', 'Dizzy', 'めまい'] },
  slip: { time: 1.5, stun: true, after: 'slow', boss: { as: 'slow', time: 1.5 }, name: ['滑倒', 'Slipped', '転倒'] },
  open: { time: 4, hurt: 1.3, boss: { hurt: 1.15 }, name: ['破防', 'Exposed', '無防備'] },
});
const of = (e, id) => e.def.boss ? { ...AILMENTS[id], ...AILMENTS[id].boss } : AILMENTS[id];

/** linger stretches how long it lasts (items in Little Angel's hands). */
export function afflict(e, id, linger = 1) {
  const a = of(e, id), time = a.time * linger; if (a.as) return void add(e, a.as, time);
  add(e, id, time); if (a.stun) e.stun = Math.max(e.stun || 0, time);
  if (a.after) add(e, a.after, time + AILMENTS[a.after].time * linger);
}
function add(e, id, time) { const had = (e.ail ??= {})[id]; e.ail[id] = { t: Math.max(time, had?.t || 0), next: had?.next ?? AILMENTS[id].every ?? 0 }; }
/** Runs the clocks. Returns the health lost to worry this step; it never takes the last point, so the finishing blow stays with the player. */
export function tickAilments(e, dt) {
  if (!e.ail) return 0; let lost = 0;
  for (const id of Object.keys(e.ail)) {
    const c = e.ail[id], a = of(e, id); c.t -= dt;
    if (a.bite && (c.next -= dt) <= 0) { c.next += a.every; lost += Math.max(1, Math.round(e.maxHp * a.bite)); }
    if (c.t <= 0) delete e.ail[id];
  }
  if (!Object.keys(e.ail).length) e.ail = null;
  return Math.max(0, Math.min(lost, Math.ceil(e.hp) - 1));
}
export const ailSpeed = e => e.ail?.slow ? of(e, 'slow').speed : 1;
export const ailHurt = e => e.ail?.open ? of(e, 'open').hurt : 1;
/** The one worth showing when several are running. */
export const shownAilment = e => e.ail ? ['slip', 'dizzy', 'worry', 'open', 'slow'].find(id => e.ail[id]) || null : null;
