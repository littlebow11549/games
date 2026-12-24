// 出擊編成：打完 PICK_AFTER 之後，實際戰鬥的關卡可以自己選三個人。存檔欄位 team（空陣列＝照關卡預設）。
import { HERO_ORDER } from './config.js';
import { ASSETS } from './assets.js';

export const PICK_AFTER = '2-2';
export const TEAM_SIZE = 3;

export const defaultTeam = (levels, id) => levels?.[id]?.tides?.team ?? levels?.[id]?.team ?? HERO_ORDER;
export const canPick = save => save.dev || save.data.cleared.includes(PICK_AFTER);

/** 已加入且有戰鬥模型的角色，依角色順序。 */
export function pickable(save, heroes) {
  return [...heroes].sort((a, b) => a.order - b.order).filter(h => {
    const { stage, event } = h.unlock.join;
    return ASSETS[h.model]?.status === 'ready' && (save.dev || event === 'start' || save.data.cleared.includes(stage));
  }).map(h => h.id);
}

export function validTeam(team, allowed) {
  return Array.isArray(team) && team.length === TEAM_SIZE && new Set(team).size === TEAM_SIZE && team.every(id => allowed.includes(id));
}

export function teamFor(save, heroes, levels, id) {
  if (canPick(save) && validTeam(save.data.team, pickable(save, heroes))) return save.data.team;
  return defaultTeam(levels, id);
}
