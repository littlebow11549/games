// 資料載入：全部戰鬥資料來自 data/combat/*.json，副本來自 levels/*.dungeon.json。
export const STAGES = ['1-1', '1-2', '2-1', '2-2'];
const COMBAT = ['index', 'heroes', 'enemies', 'bosses', 'presentation', 'resonance', 'blessings', 'progression', 'difficulty', 'encounters'];

/** fetchJson(path) => Promise<object>；瀏覽器用 fetch，測試用 fs。 */
export async function loadAll(fetchJson) {
  const combat = {};
  await Promise.all(COMBAT.map(async (k) => { combat[k] = await fetchJson(`data/combat/${k}.json`); }));
  const levels = {};
  await Promise.all(STAGES.map(async (s) => { levels[s] = await fetchJson(`levels/${s}.dungeon.json`); }));
  const audio = await fetchJson('data/audio-catalog.json');
  return { combat, levels, audio };
}

export function browserFetchJson(version) {
  return async (p) => {
    const r = await fetch(`${p}?v=${version}`);
    if (!r.ok) throw new Error(`load failed ${p} ${r.status}`);
    return r.json();
  };
}
