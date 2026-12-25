// 資料載入：全部戰鬥資料來自 data/combat/*.json，副本來自 levels/*.dungeon.json。
export const STAGES = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2', '5-1', '5-2'];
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

// Only translate display strings in the freshly loaded records. Slugs and gameplay keys stay stable.
const DISPLAY_FIELDS = new Set(['nameZh', 'titleZh', 'descZh', 'abilityZh', 'beastZh', 'lineZh', 'wipeRuleZh']);
export function localizeRecords(data, fields) {
  if (!fields || !data || typeof data !== 'object') return;
  for (const [key, value] of Object.entries(data)) {
    if (DISPLAY_FIELDS.has(key) && typeof value === 'string' && Object.hasOwn(fields, value)) data[key] = fields[value];
    else if (value && typeof value === 'object') localizeRecords(value, fields);
  }
}

export function localizeLevel(level, fields) {
  if (!fields) return level;
  level.title = fields[level.title] ?? level.title;
  for (const room of level.rooms) {
    if (fields[room.name]) room.label = room.name = fields[room.name];
  }
  return level;
}
