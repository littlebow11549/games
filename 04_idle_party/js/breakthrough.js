// Each star permanently adds its own passive. Counts describe actual recruitment,
// so an initial or review party can own a one-star hero with zero draws.
const steps = [
  {copies:1},
  {copies:2, name:'磨刃', effect:'普攻傷害 +2', bonus:{attack:2}},
  {copies:3, name:'行旅心得', effect:'本人的行軍與離線經驗 +15%', bonus:{idleXp:0.15}},
  {copies:4, name:'疾行步', effect:'普攻間隔縮短 8%', bonus:{attackInterval:-0.08}},
  {copies:6, name:'固守', effect:'本人承受的傷害降低 8%', bonus:{incoming:-0.08}},
  {copies:8, name:'調息', effect:'技能冷卻縮短 1 秒', bonus:{cooldown:-1}},
  {copies:10, name:'引路星', effect:'上陣時全隊離線金幣 +10%', bonus:{idleGold:0.10}}
];
const base = Object.freeze({attack:0, idleXp:0, attackInterval:1, incoming:1, cooldown:0, idleGold:0});
const tiers = [base];
for (const step of steps) {
  const mods = {...tiers.at(-1)};
  for (const [key, value] of Object.entries(step.bonus || {})) mods[key] += value;
  tiers.push(Object.freeze(mods));
}

function starsAt(count) {
  let stars = 1;
  while (stars < steps.length && count >= steps[stars].copies) stars++;
  return stars;
}

export function migrateRecruitCopies(state, roster) {
  if (!(state.preview || state.dev) || state.recruitCopies) return;
  const allowed = new Set(roster.filter(hero => hero.rarity !== 'RAINBOW').map(hero => hero.id));
  const counts = {};
  // Older saves keep only their last 50 results. Other receipts overlap these
  // entries and have no common draw IDs with which to deduplicate them.
  for (const entry of state.drawHistory || []) {
    if (allowed.has(entry.id)) counts[entry.id] = (counts[entry.id] || 0) + 1;
  }
  state.recruitCopies = counts;
}

export function starPassives(state, id) {
  if (!(state.preview || state.dev)) return base;
  return tiers[starsAt(state.recruitCopies?.[id] || 0)];
}

export function getBreakthrough(state, hero) {
  if (!(state.preview || state.dev) || hero.rarity === 'RAINBOW') return null;
  const copies = state.recruitCopies?.[hero.id] || 0;
  const stars = state.owned.includes(hero.id) ? starsAt(copies) : 0;
  const next = steps[stars];
  return {copies, stars, nextCopies:next?.copies, nextName:next?.name, nextEffect:next?.effect,
    passives:steps.slice(1,stars).map(({name,effect}) => ({name,effect}))};
}

export function recordRecruit(state, hero, roster) {
  if (!(state.preview || state.dev) || hero.rarity === 'RAINBOW') return null;
  migrateRecruitCopies(state, roster);
  const previousCopies = state.recruitCopies[hero.id] || 0;
  state.recruitCopies[hero.id] = previousCopies + 1;
  const progress = getBreakthrough(state, hero);
  const unlocked = previousCopies > 0 && progress.stars > starsAt(previousCopies);
  return {stars:progress.stars, copies:progress.copies, unlocked:unlocked ? progress.passives.at(-1).name : null};
}

export function drawStarLabel(progress) {
  if (!progress) return '';
  if (progress.unlocked) return '突破 ' + progress.stars + ' 星 · ' + progress.unlocked;
  return progress.stars === 7 ? '7 星滿突' : progress.stars + ' 星 · 累計 ' + progress.copies + ' 張';
}

export function renderBreakthrough(state, hero) {
  const progress = getBreakthrough(state, hero);
  if (!progress || !progress.stars) return '';
  const {stars, copies, nextCopies, nextName, nextEffect, passives} = progress;
  const starsArt = Array.from({length:7}, (_,i) =>
    '<i class="star-node' + (i < stars ? ' lit' : '') + '"></i>').join('');
  return '<section class="star-growth" aria-label="角色突破"><header><h3>角色突破</h3><strong>' +
    stars + ' 星' + (stars === 7 ? ' · 滿突' : '') + '</strong></header><div class="star-track" aria-hidden="true">' +
    starsArt + '</div><small>同角色累計招募 ' + copies + ' 張</small>' +
    (nextCopies ? '<p>再 ' + (nextCopies-copies) + ' 張升至 ' + (stars+1) + ' 星，開啟「' +
      nextName + '」：' + nextEffect + '。</p>' : '') +
    (passives.length ? '<ul>' + passives.map((p,i) => '<li><b>' + (i+2) + ' 星 · ' + p.name +
      '</b><span>' + p.effect + '</span></li>').join('') + '</ul>' : '') + '</section>';
}
