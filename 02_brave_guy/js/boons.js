// One of three after each region (DESIGN.md 4.4): what the cards are, when they are offered and what they add up to.
// Rules only; the screen is boon-pick.js and the effects are applied where the move or meter already lives in main.js.
export const POINTS = Object.freeze(['1-4', '2-2', '3-4', '3-5']);
export const GROUPS = Object.freeze({ skill: ['招式', 'MOVE', '技'], guard: ['保命', 'SURVIVE', '守り'], heart: ['勇氣', 'COURAGE', '勇気'] });
export const CARDS = Object.freeze({
  dash: { group: 'skill', max: 2, icon: 'dash', name: ['衝拳兩段', 'Double Dash', '二段ダッシュ'], how: [['衝完馬上再按一次，多衝一段', 'Press again right after to dash once more', 'もう一度押すと続けてダッシュ'], ['第二段打得更寬', 'The second dash hits wider', '二段目の幅がさらに広がる']] },
  split: { group: 'skill', max: 2, icon: 'ki', name: ['氣功彈分裂', 'Split Blast', '分裂する気弾'], how: [['炸開後再飛出 3 顆小的', 'Bursts into 3 small shots', '爆発後、小さな弾が3つ飛ぶ'], ['小的變成 5 顆', '5 small shots instead of 3', '小さな弾が5つに増える']] },
  quake: { group: 'skill', max: 2, icon: 'quake', name: ['震地加大', 'Bigger Quake', '大きな震動'], how: [['震地範圍多四分之一', 'Quake reaches 25% further', '震動の範囲が25%広がる'], ['範圍再多四分之一', 'Another 25% further', 'さらに25%広がる']] },
  thick: { group: 'guard', max: 1, icon: 'shield', name: ['厚臉皮', 'Thick Skin', '面の皮'], how: [['受到的傷害少 12%', 'Take 12% less damage', '受けるダメージが12%減る']] },
  breath: { group: 'guard', max: 1, icon: 'heart', name: ['喘口氣', 'Catch a Breath', 'ひと息'], how: [['每清完一波回 20% 血', 'Heal 20% after each wave', 'ウェーブごとに体力20%回復']] },
  quick: { group: 'guard', max: 1, icon: 'dodge', name: ['閃得更快', 'Quick Feet', '素早い回避'], how: [['閃避的等待時間少四分之一', 'Dodge is ready 25% sooner', '回避の待ち時間が25%短縮']] },
  longer: { group: 'heart', max: 1, icon: 'gem', name: ['變身久一點', 'Stay Brave', '長い変身'], how: [['每次變身多 4 秒', 'Transform 4 seconds longer', '変身が4秒長くなる']] },
  pocket: { group: 'heart', max: 1, icon: 'bag', name: ['多帶一個', 'Extra Pocket', 'もう一つ持つ'], how: [['道具可以帶兩個', 'Carry two items', 'アイテムを2つ持てる']] },
  bond: { group: 'heart', max: 1, icon: 'angel', name: ['更有默契', 'In Sync', '息ぴったり'], how: [['小天使助陣快四分之一', 'Angel helps 25% sooner', '小天使の援護が25%早い']] },
});
export const NONE = Object.freeze({ dash: 0, split: 0, quake: 1, hurt: 1, heal: 0, dodge: 1, extra: 0, items: 1, bond: 1 });

/** Whatever a save holds, get back a usable record. */
export function cleanBoons(raw) {
  const picks = {}, at = [];
  for (const [id, n] of Object.entries(raw?.picks || {})) if (Object.hasOwn(CARDS, id) && n >= 1) picks[id] = Math.min(CARDS[id].max, Math.floor(n));
  for (const p of Array.isArray(raw?.at) ? raw.at : []) if (POINTS.includes(p) && !at.includes(p)) at.push(p);
  const offer = raw?.offer && POINTS.includes(raw.offer.at) && Array.isArray(raw.offer.ids) && raw.offer.ids.length === 3 && raw.offer.ids.every(id => Object.hasOwn(CARDS, id) && (picks[id] || 0) < CARDS[id].max) ? { at: raw.offer.at, ids: [...raw.offer.ids] } : null;
  return { picks, at, offer };
}
export const count = boons => Object.values(boons.picks).reduce((a, b) => a + b, 0);
/** The first finished region whose card has not been taken yet. */
export const owed = (boons, cleared) => POINTS.find(p => cleared.includes(p) && !boons.at.includes(p)) || null;
/** One card per group; a group with nothing left is filled from the others. */
export function deal(boons, random = Math.random) {
  const open = id => (boons.picks[id] || 0) < CARDS[id].max, any = list => list[Math.floor(random() * list.length)], ids = [];
  for (const g of Object.keys(GROUPS)) { const left = Object.keys(CARDS).filter(id => CARDS[id].group === g && open(id)); if (left.length) ids.push(any(left)); }
  while (ids.length < 3) ids.push(any(Object.keys(CARDS).filter(id => open(id) && !ids.includes(id))));
  return ids;
}
export function take(boons, id, at) { boons.picks[id] = Math.min(CARDS[id].max, (boons.picks[id] || 0) + 1); if (!boons.at.includes(at)) boons.at.push(at); boons.offer = null; return boons; }
export function effects({ picks }) {
  if (!Object.keys(picks).length) return NONE;
  return Object.freeze({ dash: picks.dash || 0, split: picks.split ? 1 + picks.split * 2 : 0, quake: 1 + .25 * (picks.quake || 0), hurt: picks.thick ? .88 : 1, heal: picks.breath ? .2 : 0,
    dodge: picks.quick ? .75 : 1, extra: picks.longer ? 4 : 0, items: picks.pocket ? 2 : 1, bond: picks.bond ? 1.25 : 1 });
}
/** Runs with cards get their own campaign table, runs without (time attack) keep the old one; a single stage played with cards stays off the stage table. */
export function separateRecords(runs, active) {
  const record = runs.record.bind(runs);
  runs.record = (key, entry) => !active() ? record(key, entry) : key.includes('.total.') ? record(key.replace('.v3.total.', '.v4.total.'), entry) : { ...record(key, { ...entry, eligible: false }), boons: true };
  return runs;
}
