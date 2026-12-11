// 戰鬥數值資料的自動檢查（模塊 07）。node --test 03_endless_war/tools/tests/combat-data.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadAll, makeModel, DIFFS, ROOT } from './combat-model.mjs';

const D = loadAll();
const M = makeModel(D);
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
const flush = (t) => { const f = fails.splice(0); assert.equal(f.length, 0, `${t}\n  ` + f.slice(0, 40).join('\n  ')); };

const heroes = D.heroes.heroes;
const allEnemies = [...D.enemies.enemies, ...D.enemies.elites];
const bosses = [...D.bosses.bosses, ...(D.bosses.minibosses ?? [])];
const stageIds = new Set(D.progression.stages.map((s) => s.id));
const heroIds = new Set(heroes.map((h) => h.id));
const skillIds = new Set(heroes.flatMap((h) => [h.attack.id, ...h.skills.map((s) => s.id), h.ult.id]));
const enemyIds = new Set(allEnemies.map((e) => e.id));
const bossIds = new Set(bosses.map((b) => b.id));
const blessSpiritIds = new Set(D.blessings.spirits.map((s) => s.id));
const presentation = D.presentation;
const onoIds = new Set(presentation.onomatopoeiaSet.map((o) => o.id));
const portraitIds = new Set(presentation.portraits.map((p) => p.id));
const objectiveIds = new Set(D.enemies.objectives.map((o) => o.id));

// 收集所有攻擊（含來源資訊）
function attacksOf() {
  const out = [];
  const enemyById = new Map(allEnemies.map((e) => [e.id, e]));
  for (const e of D.enemies.enemies) for (const a of e.attacks) out.push({ a, owner: e, kind: 'enemy' });
  for (const e of D.enemies.elites) {
    out.push({ a: e.spiritMove, owner: e, kind: 'enemy' });
    if (e.spiritMove.grab?.spit) out.push({ a: { ...e.spiritMove.grab.spit, id: e.spiritMove.id + '_spit', tell: e.spiritMove.tell }, owner: e, kind: 'enemy' });
    for (const id of e.baseAttacks) check(enemyById.get(e.inherits)?.attacks.some((x) => x.id === id), `${e.id}: baseAttack ${id} 不在 ${e.inherits}`);
  }
  for (const hz of D.enemies.hazards) for (const a of hz.attacks) out.push({ a, owner: { id: hz.id, stats: { radius: 0.5 } }, kind: 'hazard' });
  for (const b of bosses) for (const a of b.moves) out.push({ a, owner: { id: b.id, stats: { radius: b.scale.radius } }, kind: 'boss', boss: b });
  return out;
}
const ATTACKS = attacksOf();

test('ID 唯一', () => {
  const seen = new Map();
  const add = (id, where) => { check(!seen.has(id), `ID 重複：${id}（${seen.get(id)}／${where}）`); seen.set(id, where); };
  heroes.forEach((h) => { add(h.id, 'hero'); [h.attack, ...h.skills, h.ult].forEach((s) => add(s.id, h.id)); });
  allEnemies.forEach((e) => add(e.id, 'enemy'));
  D.enemies.objectives.forEach((o) => add(o.id, 'objective'));
  D.enemies.hazards.forEach((o) => add(o.id, 'hazard'));
  bosses.forEach((b) => { add(b.id, 'boss'); if (b.summon) add(b.summon.id, b.id); });
  ATTACKS.forEach(({ a, owner }) => add(a.id, owner.id));
  D.resonance.bonds.list.forEach((b) => add(b.id, 'bond'));
  D.blessings.spirits.forEach((s) => { add(s.id, 'bless'); s.blessings.forEach((b) => add(b.id, s.id)); });
  D.blessings.duos.forEach((d) => add(d.id, 'duo'));
  // 語言 key 每個都附繁中草稿
  const keys = new Map();
  const walk = (o, path) => {
    if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (!o || typeof o !== 'object') return;
    if ('nameKey' in o && !/cutIn$/.test(path)) {
      check(typeof o.nameZh === 'string' && o.nameZh.length > 0, `${path}: nameKey 沒有 nameZh`);
      { check(!keys.has(o.nameKey) || keys.get(o.nameKey) === o.nameZh, `語言 key 衝突：${o.nameKey}`); keys.set(o.nameKey, o.nameZh); }
    }
    for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
  };
  for (const [k, v] of Object.entries(D)) if (k !== 'index') walk(v, k);
  flush('ID 或語言 key 有問題');
});

test('必要欄位齊全', () => {
  check(heroes.length === 6, '可操作角色要 6 名');
  const start = heroes.filter((h) => h.unlock.join.stage === '1-1' && h.unlock.join.event === 'start').map((h) => h.id).sort();
  check(JSON.stringify(start) === JSON.stringify(['baizhi', 'shenting', 'weiyan']), `起始隊伍應為衛焰、沈霆、白芷：${start}`);
  for (const h of heroes) {
    check(Number.isInteger(h.age) && h.age >= 15 && h.age <= 17, `${h.id}: 年齡要 15～17`);
    for (const k of ['hp', 'speed', 'radius', 'height']) check(h.stats[k] > 0, `${h.id}: stats.${k}`);
    check(h.attack.hits.length >= 2, `${h.id}: 普攻連段至少 2 段`);
    check(h.skills.length >= 2 && h.skills.length <= 3, `${h.id}: 技能 2～3 個`);
    check(new Set(h.skills.map((s) => s.slot)).size === h.skills.length, `${h.id}: 技能槽重複`);
    check(h.dodge?.nameKey, `${h.id}: 閃避`);
    check(h.spirit?.id && h.spirit.vfx?.idle && h.spirit.overdriveForm, `${h.id}: 靈相`);
    check(stageIds.has(h.unlock.join.stage) && stageIds.has(h.unlock.playableFrom), `${h.id}: 解鎖關卡`);
    for (const s of h.skills) check(s.model && typeof s.model.single === 'number' && (s.slot === 'tagIn' || s.cd > 0), `${s.id}: model／cd`);
  }
  for (const e of allEnemies) {
    check(D.enemies.behaviors.some((b) => b.id === e.behavior), `${e.id}: 行為類型 ${e.behavior}`);
    check(e.stats.hp > 0 && e.threat > 0 && e.drawCalls > 0, `${e.id}: hp／threat／drawCalls`);
    check(D.enemies.tiers[e.tier], `${e.id}: tier`);
  }
  for (let i = 1; i <= 8; i++) {
    const id = `elite0${i}`, e = D.enemies.elites.find((x) => x.id === id);
    check(e && e.spirit === `spirit${10 + i}` && e.spiritMove, `${id}: 對應 spirit${10 + i} 與靈相招式`);
  }
  for (let i = 1; i <= 10; i++) check(enemyIds.has(`enemy${String(i).padStart(2, '0')}`), `enemy${i} 缺`);
  for (const b of D.bosses.bosses) {
    check(stageIds.has(b.stage), `${b.id}: stage`);
    const n = b.phases.length;
    check(n >= 2 && n <= 3, `${b.id}: 階段 2～3（${n}）`);
    check(b.moves.some((m) => m.isUlt), `${b.id}: 要有首領大招`);
    for (const m of b.moves) check(m.telegraph === null ? m.channel : true, `${m.id}: 沒預警的招式必須是 channel`);
    for (const m of b.moves) if (m.opening) check(m.opening.sec > 0 && m.opening.dmgMul >= 1, `${m.id}: 破綻窗口`);
    check(b.moves.some((m) => m.opening || m.interruptOpening), `${b.id}: 至少一個破綻窗口`);
    if (b.awaken) check(b.awaken.humanity?.conditionKey && b.awaken.holdSec > 0, `${b.id}: 喚醒條件`); else check(b.awakenNoteZh, `${b.id}: 不可喚醒要寫理由`);
    if (b.summon) check(b.summon.cd > 0 && stageIds.has(b.summon.unlock), `${b.id}: 召喚技`); else check(b.summonNoteZh, `${b.id}: 沒召喚要寫理由`);
  }
  for (const s of D.blessings.spirits) {
    check(s.blessings.length >= 3 && s.blessings.length <= 4, `${s.id}: 祝福 3～4 種`);
    for (const b of s.blessings) {
      check(D.blessings.slots[b.slot], `${b.id}: slot`);
      check(['common', 'rare', 'legendary'].every((r) => typeof b.values[r] === 'number') && b.values.legendary > 0, `${b.id}: 三種稀有度數值`);
      check(b.values.common <= b.values.rare && b.values.rare <= b.values.legendary, `${b.id}: 稀有度越高數值越大`);
    }
  }
  for (const d of DIFFS) for (const k of ['enemyHp', 'enemyDmg', 'windupMul', 'resonanceGainMul', 'wipeRule']) check(D.difficulty.levels[d][k] !== undefined, `${d}.${k}`);
  for (const i of ['1', '2', '3', '4', '5']) check(D.encounters.intensity[i]?.waveBudget > 0, `強度 ${i} 預算`);
  check(D.resonance.musou.modes.onFullMeter.durationSec === 20 && D.resonance.musou.modes.wholeStage, '無雙 20 秒與整關持續');
  flush('必要欄位缺漏');
});

test('交叉引用都找得到', () => {
  const spiritFiles = new Set(D.heroes.heroes.map((h) => h.spirit.id));
  check(spiritFiles.size === 6, '6 名角色各一隻靈相');
  for (const h of heroes) for (const k of ['join', 'leave', 'return']) if (h.unlock[k]) check(stageIds.has(h.unlock[k].stage), `${h.id}.unlock.${k}`);
  for (const b of bosses) {
    const moves = new Set(b.moves.map((m) => m.id));
    for (const p of b.phases) {
      for (const id of p.moves) check(moves.has(id), `${b.id}.${p.id}: 招式 ${id}`);
      if (p.enterMove) check(moves.has(p.enterMove), `${b.id}.${p.id}: enterMove`);
      for (const id of Object.keys(p.moveOverrides ?? {})) check(moves.has(id), `${b.id}.${p.id}: override ${id}`);
    }
    for (const m of b.moves) for (const id of Object.keys(m.adds ?? {})) check(enemyIds.has(id), `${m.id}: adds ${id}`);
    for (const a of b.adds ?? []) for (const id of Object.keys(a.spawn)) check(enemyIds.has(id), `${b.id}: adds ${id}`);
    for (const m of b.moves) { if (m.leaves) check(D.enemies.hazards.some((h) => h.id === m.leaves), `${m.id}: leaves`); for (const h of Object.keys(m.mirrorMap ?? {})) check(heroIds.has(h), `${m.id}: mirrorMap ${h}`); }
    for (const r of b.rosterOverride ?? []) check(heroIds.has(r), `${b.id}: rosterOverride ${r}`);
    for (const s of b.awaken?.humanity?.sources ?? []) check(skillIds.has(s), `${b.id}: humanity source ${s}`);
    if (b.awaken?.humanity?.hero) check(heroIds.has(b.awaken.humanity.hero), `${b.id}: humanity hero`);
    if (b.base) check(enemyIds.has(b.base), `${b.id}: base`);
    if (b.linkedProp) check(objectiveIds.has(b.linkedProp), `${b.id}: linkedProp`);
  }
  for (const s of D.resonance.overdrive.decay.purifySources) check(skillIds.has(s), `purifySource ${s}`);
  for (const h of Object.keys(D.resonance.overdrive.heroGainMul)) check(heroIds.has(h), `heroGainMul ${h}`);
  for (const b of D.resonance.bonds.list) { b.heroes.forEach((h) => check(heroIds.has(h), `${b.id}: ${h}`)); check(stageIds.has(b.unlock.stage), `${b.id}: unlock`); }
  for (const s of D.blessings.spirits) for (const b of s.blessings) for (const i of b.interactions ?? []) { check(heroIds.has(i.hero), `${b.id}: hero ${i.hero}`); check(skillIds.has(i.skill), `${b.id}: skill ${i.skill}`); }
  for (const d of D.blessings.duos) d.requires.forEach((r) => check(blessSpiritIds.has(r), `${d.id}: ${r}`));
  for (const [s, ids] of Object.entries(D.encounters.stagePools)) { check(stageIds.has(s), `stagePools ${s}`); ids.forEach((id) => check(enemyIds.has(id), `stagePools ${s}: ${id}`)); }
  check([...stageIds].every((s) => D.encounters.stagePools[s]), '每關都有 stagePool');
  for (const id of Object.keys(D.encounters.referenceMix)) check(enemyIds.has(id), `referenceMix ${id}`);
  for (const s of D.progression.stages) {
    [...s.roster, ...(s.bossRoster ?? [])].forEach((h) => check(heroIds.has(h), `${s.id}: roster ${h}`));
    if (s.boss) check(bossIds.has(s.boss), `${s.id}: boss ${s.boss}`);
    if (s.miniboss) check(bossIds.has(s.miniboss), `${s.id}: miniboss`);
    check(s.roster.length >= 3, `${s.id}: 名單至少 3 人`);
  }
  const summonIds = new Set(bosses.filter((b) => b.summon).map((b) => b.summon.id));
  const bondIds = new Set(D.resonance.bonds.list.map((b) => b.id));
  for (const u of D.progression.unlocks) {
    if (u.stage) check(stageIds.has(u.stage), `${u.id}: stage`);
    if (u.type === 'hero') check(heroIds.has(u.target), `${u.id}: target`);
    if (u.type === 'summon') check(summonIds.has(u.target), `${u.id}: target`);
    if (u.type === 'bond') check(bondIds.has(u.target), `${u.id}: target`);
    if (u.type === 'stage') check(stageIds.has(u.target), `${u.id}: target`);
  }
  for (const id of summonIds) check(D.progression.unlocks.some((u) => u.target === id), `${id} 沒有解鎖條目`);
  check(D.progression.fragments.length === 10, '世界碎片 10 片');
  for (const f of D.progression.fragments) check(stageIds.has(f.stage), `${f.id}: stage`);
  check(D.progression.stageOrder.every((s) => stageIds.has(s)), 'stageOrder');
  for (const b of bosses) check(stageIds.has(b.stage), `?dev=all gotoBoss 無法到 ${b.id}`);
  flush('交叉引用找不到');
});

test('演出（喊招字卡、衝擊格、擬聲字）引用與上限', () => {
  const g = presentation.global;
  check(g.flash.maxPerSecond <= 3, '閃爍每秒最多 3 次');
  check(g.flash.minIntervalSec >= 1 / 3 - 1e-9, '閃爍最小間隔 ≥ 1/3 s');
  check(g.flash.reduceMotion.invert === false, '減少動態時不閃');
  check(g.onomatopoeia.maxOnScreen <= 2, '擬聲字同時最多 2 個');
  check(['telegraph', 'hero'].every((k) => g.onomatopoeia.avoid.includes(k)), '擬聲字要避開預警與角色');
  const impact = (o, where) => {
    check(o.intensity >= 0 && o.intensity <= 1, `${where}: intensity`);
    check(typeof o.invert === 'boolean', `${where}: invert`);
    check(o.hitstop >= 0 && o.hitstop <= g.impactFrame.maxHitstopSec, `${where}: hitstop`);
  };
  const cutIn = (c, where) => {
    check(c && c.nameKey, `${where}: 缺 cutIn`);
    if (!c) return;
    for (const p of [].concat(c.portrait)) check(portraitIds.has(p), `${where}: portrait ${p}`);
    check(c.sec >= g.cutIn.minSec && c.sec <= g.cutIn.maxSec, `${where}: cutIn 長度`);
    check(c.timeScale >= 0 && c.timeScale <= g.cutIn.timeScaleMax, `${where}: cutIn timeScale`);
  };
  const walk = (o, path) => {
    if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (!o || typeof o !== 'object') return;
    if (o.impactFrame) { impact(o.impactFrame, path); check(onoIds.has(o.onomatopoeia), `${path}: 衝擊格要配擬聲字`); }
    if (o.onomatopoeia) check(onoIds.has(o.onomatopoeia), `${path}: 擬聲字 ${o.onomatopoeia}`);
    if (o.cutIn) cutIn(o.cutIn, path);
    if (o.heavy === true || o.isUlt === true) check(o.impactFrame && o.onomatopoeia, `${path}: 重擊／首領大招要有 impactFrame 與擬聲字`);
    for (const [k, v] of Object.entries(o)) if (k !== 'impactFrame') walk(v, `${path}.${k}`);
  };
  for (const [k, v] of Object.entries(D)) if (k !== 'index' && k !== 'presentation') walk(v, k);
  for (const [k, v] of Object.entries(presentation.systemic)) { impact(v.impactFrame, `systemic.${k}`); check(onoIds.has(v.onomatopoeia), `systemic.${k}`); }
  check(presentation.systemic.crit && presentation.systemic.guardBreak, '暴擊與破防的演出');
  for (const h of heroes) cutIn(h.ult.cutIn, `${h.id}.ult`);
  for (const b of bosses) if (b.summon) cutIn(b.summon.cutIn, `${b.summon.id}`);
  for (const b of D.resonance.bonds.list) cutIn(b.cutIn, b.id);
  cutIn(D.resonance.musou.cutIn, 'musou');
  flush('演出欄位有問題');
});

test('預警：只用預警紅、不只靠顏色、大小與預備時間合理', () => {
  const minSpeed = Math.min(...heroes.map((h) => h.stats.speed));
  const minDodge = Math.min(...heroes.map((h) => h.dodge.dist ?? D.heroes.common.dodgeDefault.dist));
  const heroR = Math.max(...heroes.map((h) => h.stats.radius));
  const react = D.difficulty.model.reactionSec;
  const ext = D.bosses.rules.maxTelegraphExtent;
  const escape = (t, ownerR) => {
    switch (t.shape) {
      case 'circle': return (t.origin === 'self' ? Math.max(0, t.r - ownerR) : t.r) + heroR;
      case 'cone': return (t.arc >= 180 ? t.r : t.r * Math.sin((t.arc * Math.PI) / 360)) + heroR;
      case 'rect': case 'trail': return t.w / 2 + heroR;
      case 'ring': return (t.rOut - t.rIn) / 2 + heroR;
      default: return NaN;
    }
  };
  const tels = [];
  for (const { a, owner, kind } of ATTACKS) {
    check(a.tell, `${a.id}: 要有 tell（身體動作預告）`);
    if (a.telegraph === null) continue;
    check(a.telegraph, `${a.id}: 缺預警`);
    if (a.telegraph.shape === 'mirror_of_active_skill') { for (const t of Object.values(a.mirrorMap)) tels.push({ a, t, owner, kind }); continue; }
    tels.push({ a, t: a.telegraph, owner, kind });
    if (a.finisher) tels.push({ a, t: a.finisher.telegraph, owner, kind });
  }
  for (const { a, t, owner, kind } of tels) {
    check(!t.palette || t.palette === 'warn', `${a.id}: 預警只能用 warn`);
    const e = escape(t, owner.stats.radius);
    check(Number.isFinite(e), `${a.id}: 未知形狀 ${t.shape}`);
    for (const d of DIFFS) {
      const w = a.windup * D.difficulty.levels[d].windupMul;
      check(w >= D.difficulty.targets.minWindupSec, `${a.id}(${d}): 預備時間 ${w.toFixed(2)} 太短`);
      const sp = minSpeed - (a.pull ?? 0);
      check(e <= sp * Math.max(0, w - react) + minDodge + 1e-9, `${a.id}(${d}): 逃離 ${e.toFixed(2)} m 來不及`);
    }
    if (kind === 'boss') {
      check(a.windup >= D.bosses.rules.minWindupNormal, `${a.id}: 首領招式預備至少 ${D.bosses.rules.minWindupNormal}s`);
      if (t.shape === 'circle') check(t.r <= ext.circleR, `${a.id}: 圓 ${t.r} m 超過鏡頭`);
      if (t.shape === 'cone') check(t.r <= ext.coneR, `${a.id}: 扇形超過鏡頭`);
      if (t.shape === 'ring') check(t.rOut <= ext.ringROut, `${a.id}: 環形超過鏡頭`);
      if (t.shape === 'rect') check(t.w <= ext.rectW && t.len <= ext.rectLen, `${a.id}: 長條超過鏡頭`);
    } else {
      const span = t.shape === 'rect' ? Math.max(t.w, 0) : t.shape === 'ring' ? 2 * t.rOut : t.shape === 'trail' ? t.w : 2 * t.r;
      check(span <= D.index.viewWidth.dungeonBossPortrait, `${a.id}: 預警寬 ${span} m 超過鏡頭`);
    }
  }
  for (const b of bosses) if (b.summon?.params?.palette) check(b.summon.params.palette === 'ally', `${b.summon.id}: 我方範圍不能用預警紅`);
  flush('預警檢查不過');
});

test('平衡：每個難度的 TTK、DPS、存活時間落在 README 的目標範圍', () => {
  const T = D.difficulty.targets;
  const dps = heroes.map((h) => M.heroDps(h));
  dps.forEach((v, i) => check(v >= T.heroDpsLv1.min && v <= T.heroDpsLv1.max, `${heroes[i].id}: Lv1 DPS ${v.toFixed(1)}`));
  check(Math.max(...dps) / Math.min(...dps) <= T.heroDpsLv1.maxRatio, `角色 DPS 差距 ${(Math.max(...dps) / Math.min(...dps)).toFixed(2)}`);
  for (const d of DIFFS) {
    for (const r of M.stageRows(d)) {
      const band = r.tier === 'survival' ? T.survivalSec[d] : T.ttkSec[d][r.tier];
      check(band && r.ttk >= band[0] && r.ttk <= band[1], `${d} ${r.stage} ${r.id}(${r.tier}): ${r.ttk.toFixed(2)} s 不在 ${JSON.stringify(band)}`);
    }
    const f = M.meterFillSec(d);
    check(f >= T.meterFillSec[d][0] && f <= T.meterFillSec[d][1], `${d}: 共鳴值集滿 ${f.toFixed(1)} s`);
    const dmgMul = D.difficulty.levels[d].enemyDmg;
    for (const b of bosses) {
      const s = D.progression.stages.find((x) => x.id === b.stage);
      const roster = b.rosterOverride ?? s.bossRoster ?? s.roster;
      const L = M.levels[b.stage].boss;
      const hp = M.rosterHp(roster) * M.hpG(L);
      const heavy = Math.max(...b.moves.filter((m) => !m.isUlt && m.dmg > 0).map((m) => Math.max(m.dmg, m.finisher?.dmg ?? 0)));
      if (!b.base) { const hits = hp / (heavy * dmgMul); check(hits >= T.bossHitsToDown[d][0] && hits <= T.bossHitsToDown[d][1], `${d} ${b.id}: 重招 ${hits.toFixed(1)} 下倒`); }
      const top = Math.max(...b.moves.map((m) => m.dmg));
      check(top * dmgMul < M.minHp(roster) * M.hpG(L), `${d} ${b.id}: 最強一招會一擊打倒最低 HP 隊員`);
    }
    for (const s of D.progression.stages) for (const id of D.encounters.stagePools[s.id]) {
      const e = M.enemies.get(id);
      const atks = e.attacks ?? [e.spiritMove];
      const top = Math.max(0, ...atks.map((a) => a.dmg * (a.count ?? 1)));
      check(top * M.zoneDmg(s.zone) * dmgMul < M.minHp(s.roster) * M.hpG(M.levels[s.id].mid), `${d} ${s.id} ${id}: 一擊打倒`);
    }
  }
  for (const s of D.progression.stages) check(Math.abs(M.levels[s.id].mid - s.expectedLevel) <= 1, `${s.id}: expectedLevel ${s.expectedLevel} 與經驗模型 ${M.levels[s.id].mid.toFixed(2)} 差超過 1`);
  flush('平衡目標不過');
});

test('同時上場數與 draw calls（≤ 200）', () => {
  const dc = D.encounters.drawCalls;
  check(Object.values(dc.reserved).reduce((a, b) => a + b, 0) + dc.enemies <= dc.total, 'draw call 分配超過 200');
  const maxNS = D.encounters.globalCaps.maxConcurrentNonSwarm;
  const worstUnit = Math.max(...allEnemies.filter((e) => !e.instanced).map((e) => e.drawCalls));
  for (const [i, b] of Object.entries(D.encounters.intensity)) {
    check(b.maxConcurrent <= maxNS, `強度 ${i}: maxConcurrent 超過全域上限`);
    const hardN = Math.min(maxNS, b.maxConcurrent + D.difficulty.levels.hard.maxConcurrentAdd);
    const eliteDraw = Math.max(...D.enemies.elites.map((e) => e.drawCalls));
    const otherDraw = Math.max(...D.enemies.enemies.filter((e) => !e.instanced && e.tier !== 'elite').map((e) => e.drawCalls));
    const worst = b.eliteMax * eliteDraw + (hardN - b.eliteMax) * otherDraw + 2;
    check(worst <= dc.enemies, `強度 ${i}: 最壞 ${worst} draw calls 超過 ${dc.enemies}`);
  }
  check(D.encounters.bossDrawCalls + D.encounters.waveRules.bossRoomMaxAdds * worstUnit + 2 <= dc.enemies, '首領房 draw calls');
  flush('上場數或 draw calls 超過');
});

test('levels/*.dungeon.json 引用的 ID 都存在、遭遇在預算內', (t) => {
  const dir = join(ROOT, 'levels');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.dungeon.json')) : [];
  if (!files.length) { t.skip('還沒有副本規劃'); return; }
  const threat = (id) => { const e = M.enemies.get(id); return e.threatPer === 'pack' ? e.threat / e.packSize : e.threat; };
  const warn = [];
  const idRe = /^(enemy|elite|beast|bless|kaiju)\d\d$/;
  for (const f of files) {
    const lv = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const stage = lv.stage ?? f.replace('.dungeon.json', '');
    check(stageIds.has(stage), `${f}: 關卡 ${stage} 不在 progression`);
    const scan = (o, p) => {
      if (typeof o === 'string') {
        if (idRe.test(o)) check(enemyIds.has(o) || bossIds.has(o) || blessSpiritIds.has(o), `${f} ${p}: ${o} 沒有數值資料`);
        for (const m of o.matchAll(/prop_[a-z_]+/g)) check(objectiveIds.has(m[0]), `${f} ${p}: ${m[0]} 沒有數值資料`);
        return;
      }
      if (Array.isArray(o)) return o.forEach((x, i) => scan(x, `${p}[${i}]`));
      if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) scan(v, `${p}.${k}`);
    };
    scan(lv.rooms, 'rooms');
    for (const r of lv.rooms) {
      for (const b of r.bless?.pool ?? []) check(blessSpiritIds.has(b), `${f} ${r.id}: 祝福 ${b}`);
      const fi = r.fight;
      if (!fi) continue;
      check(Number.isInteger(fi.tier) && fi.tier >= 1 && fi.tier <= 5, `${f} ${r.id}: 強度 ${fi.tier}`);
      const B = D.encounters.intensity[String(fi.tier)];
      for (const [wi, w] of fi.waves.entries()) {
        for (const u of w) check(enemyIds.has(u.id) || bossIds.has(u.id), `${f} ${r.id}: ${u.id}`);
        const units = w.filter((u) => enemyIds.has(u.id));
        if (w.some((u) => bossIds.has(u.id))) continue;
        const isMini = stage === '1-1' && w.some((u) => /小型巨獸/.test(u.variant ?? ''));
        if (isMini) { check(bosses.some((b) => b.levelRef?.stage === stage && b.levelRef.room === r.id), `${f} ${r.id}: 小型巨獸沒有首領版數值`); continue; }
        const th = units.reduce((s, u) => s + threat(u.id) * u.n, 0);
        const ns = units.filter((u) => !M.enemies.get(u.id).instanced).reduce((s, u) => s + u.n, 0);
        const sw = units.filter((u) => M.enemies.get(u.id).instanced).reduce((s, u) => s + u.n, 0);
        const el = units.filter((u) => M.enemies.get(u.id).tier === 'elite').reduce((s, u) => s + u.n, 0);
        check(th <= B.waveBudget + 1e-9, `${f} ${r.id} 第${wi + 1}波：威脅 ${th.toFixed(1)} 超過強度 ${fi.tier} 預算 ${B.waveBudget}`);
        check(ns <= B.maxConcurrent, `${f} ${r.id} 第${wi + 1}波：${ns} 隻超過同時上限 ${B.maxConcurrent}`);
        check(sw <= B.maxSwarm, `${f} ${r.id} 第${wi + 1}波：群體 ${sw} 隻超過 ${B.maxSwarm}`);
        check(el <= B.eliteMax, `${f} ${r.id} 第${wi + 1}波：菁英 ${el} 隻超過 ${B.eliteMax}`);
        const draw = units.filter((u) => !M.enemies.get(u.id).instanced).reduce((s, u) => s + M.enemies.get(u.id).drawCalls * u.n, 0) + (sw ? 2 : 0);
        check(draw + 2 * 4 <= D.encounters.drawCalls.enemies, `${f} ${r.id} 第${wi + 1}波：draw calls ${draw}（含困難 +2）超過`);
        for (const u of units) if (!D.encounters.stagePools[stage]?.includes(u.id)) warn.push(`${stage}:${u.id}`);
      }
    }
  }
  if (warn.length) t.diagnostic(`池外 ID（只警告）：${[...new Set(warn)].join(' ')}`);
  flush('levels 引用或遭遇預算不過');
});
