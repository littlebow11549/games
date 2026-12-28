// 出擊編成：打完 PICK_AFTER 之後，實際戰鬥的關卡可以自己選三個人。存檔欄位 team（空陣列＝照關卡預設）。
import { HERO_ORDER } from './config.js';
import { ASSETS } from './assets.js';

export const PICK_AFTER = '2-2';
export const TEAM_SIZE = 3;

export const defaultTeam = (levels, id) => levels?.[id]?.tides?.team ?? levels?.[id]?.team ?? HERO_ORDER;
export const canPick = save => save.dev || save.data.cleared.includes(PICK_AFTER);

/** 關卡劇情裡要保護的人不能同時在隊伍中（2-1 燈塔的海瀾）。 */
export const lockedHero = (levels, id) => levels?.[id]?.tides?.escort?.hero ?? null;
/** 劇情上不在場、這一關不能選的人。 */
export const absent = (levels, id) => [...levels?.[id]?.away ?? [], lockedHero(levels, id)].filter(Boolean);
export const hasHealer = (heroes, team) => team.some(id => heroes.find(h => h.id === id)?.skills.some(s => s.kind === 'heal_zone'));

export const heroReady = (heroes, id) => ASSETS[heroes.find(h => h.id === id)?.model]?.status === 'ready';

/** 已加入且有戰鬥模型的角色，依角色順序。 */
export function pickable(save, heroes, locked = []) {
  return [...heroes].sort((a, b) => a.order - b.order).filter(h => {
    if ([].concat(locked).includes(h.id)) return false;
    const { stage, event } = h.unlock.join;
    return ASSETS[h.model]?.status === 'ready' && (save.dev || event === 'start' || save.data.cleared.includes(stage));
  }).map(h => h.id);
}

export function validTeam(team, allowed) {
  return Array.isArray(team) && team.length === TEAM_SIZE && new Set(team).size === TEAM_SIZE && team.every(id => allowed.includes(id));
}

/** Who steps back when a story ally joins mid-stage. A team the player picked for a replay is left alone. */
export function seatFor(save, heroes, team, id, stage) {
  if (team.includes(id) || !heroReady(heroes, id)) return null;
  if (save.data.cleared.includes(stage) && validTeam(save.data.team, pickable(save, heroes))) return null;
  const free = x => x !== 'weiyan' && (!hasHealer(heroes, team) || hasHealer(heroes, team.filter(y => y !== x)));
  return ['yueli', ...[...team].reverse()].find(x => team.includes(x) && free(x)) ?? null;
}

/** Review links (?quickpass=1&show=cast&hero=<id>) may seat one extra hero; ordinary play never sets this. */
let guest = null;
export const seatGuest = id => { guest = id; };

export function teamFor(save, heroes, levels, id) {
  const team = pickedTeam(save, heroes, levels, id);
  return !guest || team.includes(guest) || !heroReady(heroes, guest) ? team : [...team.slice(0, -1), guest];
}
function pickedTeam(save, heroes, levels, id) {
  const usual = defaultTeam(levels, id), out = absent(levels, id);
  if (!canPick(save) || !validTeam(save.data.team, pickable(save, heroes))) return usual;
  const team = [...save.data.team];
  for (const [i, h] of team.entries()) if (out.includes(h)) team[i] = usual.find(x => !team.includes(x));
  return team;
}
