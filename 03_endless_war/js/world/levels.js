// 關卡登錄：全作 11 個副本（PLAN 第三節）。名稱在 ui/strings.js（level.<id>）。
// dungeon 是 ⑤ 的副本規劃檔路徑；批次 1 一律用灰模佈局（layout: 'greybox'），批次 2 改由 ⑤ 的 builder 讀 dungeon。
export const LEVELS = [
  { id: '1-1', zone: 1, boss: 'zhuyan' },
  { id: '1-2', zone: 1, boss: 'zhuyan' },
  { id: '2-1', zone: 2, boss: 'zhuyan' },
  { id: '2-2', zone: 2, boss: 'zhuyan' },
  { id: '3-1', zone: 3, boss: 'zhuyan' },
  { id: '3-2', zone: 3, boss: 'zhuyan' },
  { id: '4-1', zone: 4, boss: 'zhuyan' },
  { id: '4-2', zone: 4, boss: 'zhuyan' },
  { id: '5-1', zone: 5, boss: 'zhuyan' },
  { id: '5-2', zone: 5, boss: 'zhuyan' },
  { id: '6-1', zone: 6, boss: 'zhuyan', hidden: true },
].map((l) => ({ ...l, dungeon: `levels/${l.id}.dungeon.json`, layout: 'greybox' }));

export const levelById = (id) => LEVELS.find((l) => l.id === id) || null;

export function nextLevel(id) {
  const i = LEVELS.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
}

/** 'cleared' | 'open' | 'locked'。正式進度：依序解鎖；隱藏區要前 10 關全通。評測模式全部開放。 */
export function levelStatus(level, isCleared, dev = false) {
  if (isCleared(level.id)) return 'cleared';
  if (dev) return 'open';
  if (level.hidden) return LEVELS.filter((l) => !l.hidden).every((l) => isCleared(l.id)) ? 'open' : 'locked';
  const i = LEVELS.indexOf(level);
  return i === 0 || isCleared(LEVELS[i - 1].id) ? 'open' : 'locked';
}
