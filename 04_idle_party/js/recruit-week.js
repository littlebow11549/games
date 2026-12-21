// Monday 00:00 in Taiwan. The absolute week, not the four-week cycle index,
// identifies a purchase so an old confirmation cannot become valid again.
const epoch = Date.parse('2026-12-21T00:00:00+08:00');
const weekMs = 7*86400000;
const permanent = ['kuroha','neon','selevna','sky-bastion'];
const limited = [
  {id:'queen', name:'瑟菲菈・創星女王', rarity:'RAINBOW'},
  {id:'frostbear', name:'霜垣・奧洛', rarity:'RAINBOW'},
  {id:'spring-crown', name:'泉冕・洄歌', rarity:'RAINBOW'},
  {id:'eclipse-bell', name:'蝕律・晦弦', rarity:'RAINBOW'}
];
export function recruitWeek(now = Date.now()) {
  const index = Math.floor((now - epoch)/weekMs);
  const slot = ((index%4)+4)%4;
  const start = epoch + index*weekMs;
  const pair = slot%2 === 0 ? permanent.slice(0,2) : permanent.slice(2);
  if (slot >= 2) pair.reverse();
  return {
    id:'week-'+index, start, end:start+weekMs, permanent:pair,
    targets:[limited[slot],limited[(slot+1)%4]]
  };
}

// Conditional shares within the 1% top tier. Standard pity stays uniform.
export function urShare(week, id, pity=false) {
  return pity ? 25 : week.permanent.includes(id) ? 35 : 15;
}
export function limitedShare(info, id) {
  if (info.targets.length === 1) return 100;
  return info.targets[0].id === id ? 70 : 30;
}
export function pickByShare(pool, roll, share) {
  let total=0;
  for (const hero of pool) {
    total+=share(hero.id);
    if (roll*100 < total) return hero;
  }
  return pool.at(-1);
}
export function limitedStatus(id) {
  const index = recruitWeek().targets.findIndex(hero=>hero.id===id);
  return index===0 ? '本週限定主打' : index===1 ? '本週限定' : '限定輪替中';
}
