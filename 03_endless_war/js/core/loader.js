// 資料載入。所有資料檔走 versioned()，與模組共用同一個 ?v=。
// 關卡載入介面：loadLevelData(id) → { def, dungeon, source }；戰鬥端（core/game.js）再依 source 建場景。
import { versioned } from './build.js';
import { levelById } from '../world/levels.js';

// 批次 1 不讀 levels/*.dungeon.json（⑤ 的 builder 還沒好，讀了也建不出場景）；批次 2 改成 true。
export const USE_DUNGEON_DATA = false;

export async function fetchJSON(path, fetchImpl = globalThis.fetch) {
  const res = await fetchImpl(versioned(path));
  if (!res.ok) throw new Error(`load failed ${res.status}: ${path}`);
  return res.json();
}

export async function loadLevelData(id, { fetchImpl } = {}) {
  const def = levelById(id);
  if (!def) throw new Error(`unknown level: ${id}`);
  if (USE_DUNGEON_DATA) {
    const dungeon = await fetchJSON(def.dungeon, fetchImpl);
    return { def, dungeon, source: 'dungeon' };
  }
  return { def, dungeon: null, source: 'greybox' };
}

/** 載入戰鬥模組（首屏不下載 Three.js）；選關畫面閒置時先預取 */
let gameModule = null;
export function loadGameModule() {
  gameModule ||= import('./game.js');
  return gameModule;
}
