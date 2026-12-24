// 巨獸決戰規則核心：純邏輯、不碰 DOM／時間，亂數可注入種子。規格 KAIJU_BATTLE.md，數值 data/combat/kaiju.json。
// 回合：clash（對拼）→ choose（出招選擇）→ defend（防禦反應）→ resolve（結算）→ 下一回合 clash 或 over。
// 呈現層負責計時與輸入，只把結果餵進這裡；模擬器用 simulateClash／policy 直接跑。

// Direct review, retry and story entry all use the roster at this encounter.
export function encounterSupports(support, stages, number) {
  const stage = stages.find(s => s.boss === 'beast' + String(number).padStart(2, '0'));
  const roster = stage?.bossRoster ?? stage?.roster ?? [];
  return Object.fromEntries(Object.entries(support).filter(([, hero]) => roster.includes(hero.id)));
}

/** mulberry32：同一種子產生同一串亂數。 */
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.chance = (p) => r() < p;
  return r;
}

export const PHASES = ['clash', 'choose', 'defend', 'resolve', 'over'];
const FLOW = { clash: ['choose', 'resolve'], choose: ['defend'], defend: ['resolve'], resolve: ['clash', 'over'], over: [] };

/** Consecutive losses to the same opponent → 0..maxStep slowdown steps for its orb hunting. */
export function easeStep(shared, losses = 0) {
  const ease = shared.cpu.ease;
  return ease ? Math.max(0, Math.min(ease.maxStep, losses - ease.afterLosses + 1)) : 0;
}

export function createMatch({ data, kaijuIndex = 0, difficulty = 'normal', seed = 1, rng, pressureRng, losses = 0 } = {}) {
  const sh = data.shared, k = data.kaiju[kaijuIndex];
  if (!k) throw new Error(`no kaiju ${kaijuIndex}`);
  const side = (hp) => ({ hp, maxHp: hp, energy: sh.energy.start, winStreak: 0, loseStreak: 0, comboReady: false, widen: false, berserk: false, berserkUsed: false, shield: false, ironwall: false });
  // One opponent profile per encounter. A separate stream cannot change orb layouts.
  const strongCpu = (pressureRng ?? makeRng(seed ^ 0x5f27426d))() < sh.cpu.pressure.strongMatchChance;
  const m = {
    data, sh, k, kaijuIndex, difficulty, rng: rng ?? makeRng(seed), strongCpu, round: 0, phase: 'clash', over: null, tick: 0,
    p: side(sh.playerMaxHp), c: side(k.hp), mods: { cpuScorePenalty: 0, extraMs: 0 }, supportUsed: false, log: [], action: null, clash: null,
  };
  m.ease = easeStep(sh, losses);
  m.cpuHit = Math.max(0, Math.min(0.99, k.cpuHit + (sh.difficultyHitBonus[difficulty] ?? 0)));
  m.pRate = sh.cpu.adapt?.start ?? 0.8;
  return m;
}

// Story, retry and simulation use the same per-form tuning.
export function finalForm(data, form) {
  return { ...data.kaiju[5], ...data.finalForms[form] };
}

const go = (m, to) => { if (!FLOW[m.phase].includes(to)) throw new Error(`illegal ${m.phase} -> ${to}`); m.phase = to; };
const need = (m, ph) => { if (m.phase !== ph) throw new Error(`phase is ${m.phase}, need ${ph}`); };
const ev = (m, type, extra = {}) => { const e = { type, round: m.round, ...extra }; m.log.push(e); return e; };
const cut = (m, name) => `kcut_${m.k.slug}_${name}`;

/** 本回合對拼的點擊區配置：無收縮圈、無毫秒判定；點擊區在 [spawnMs, endMs] 內點到即命中。
 * x、y 為 0..1 的全畫面可用範圍（呈現層換算成像素並保留邊距）；避開左下角支援按鈕。size：L／M／S。 */
export function planClash(m) {
  need(m, 'clash');
  m.round += 1;
  const c = m.sh.clash, rng = m.rng, berserk = m.p.berserk;
  const wave = c.orbWaves.find(w => m.c.hp <= m.c.maxHp * w.hpRatio);
  const baseTraps = Math.max(1, m.k.fakeTargets ?? 0) * (wave?.trapMultiplier ?? 1) + (wave?.extraTraps ?? 0);
  // At least 1 / 2 / 3 red orbs in successive thirds of every countdown.
  const extra = Math.max(0, baseTraps - 1);
  const redWaves = [1, 2 + Math.floor(extra / 3), 3 + extra - Math.floor(extra / 3)];
  const traps = redWaves.reduce((a, b) => a + b, 0);
  const n = (m.k.extraReal ?? 0) + (wave?.extraReal ?? 0) + rng.int(c.targetsMin, c.targetsMax) + (m.mods.extraMs ? Math.round(m.mods.extraMs / 400) : 0);
  const dur = c.durationMs + m.mods.extraMs, lifeMul = m.p.widen ? m.sh.combo.widenLifeMul : 1;
  const kinds = Object.keys(c.sizes);
  const spot = () => { for (;;) { const x = rng(), y = rng(); if (!(x < c.avoid.x && y > c.avoid.y)) return [+x.toFixed(3), +y.toFixed(3)]; } };
  const wsum = kinds.reduce((a, k) => a + (c.sizes[k].weight ?? 1), 0);
  const pickSize = () => { let r = rng() * wsum; for (const k of kinds) { r -= c.sizes[k].weight ?? 1; if (r < 0) return k; } return kinds[kinds.length - 1]; };
  const make = (i, fake) => {
    const size = pickSize(), sz = c.sizes[size], life = fake ? rng.int(950, 1350) : Math.round(rng.int(sz.lifeMin, sz.lifeMax) * lifeMul);
    // Open with a spread of targets instead of making the player chase one
    // spot at a time. Then replenish across the full field until the timer.
    const opening = 5;
    let redSpawn, redLatest;
    if (fake) {
      const lane = i - n < redWaves[0] ? 0 : i - n < redWaves[0] + redWaves[1] ? 1 : 2;
      const before = redWaves.slice(0, lane).reduce((a, b) => a + b, 0);
      const from = dur * lane / 3 + 90;
      const to = Math.min(dur * (lane + 1) / 3 - 120, dur - life);
      const slot = i - n - before;
      // Last red stays right up to the buzzer. Spread others within their own third.
      redLatest = Math.floor(to);
      redSpawn = i === n + traps - 1 ? dur - life : from + (to - from) * (slot + .25 + .38 * rng()) / redWaves[lane];
    }
    const spawnMs = Math.round(fake ? redSpawn :
      i < opening ? i * 65 : 320 + (dur - c.sizes.M.lifeMin - 320) * (i - opening + 1) / (n - opening) + rng.int(-55, 55));
    const sp = Math.max(0, Math.min(dur - life, spawnMs)), [x, y] = spot();
    return { i, size, px: sz.px, spawnMs: sp, endMs: sp + life, x, y, scale: berserk ? m.sh.berserk.targetScale : 1, fake, ...(fake ? { latestSpawnMs: redLatest } : {}) };
  };
  const targets = [];
  for (let i = 0; i < n; i++) targets.push(make(i, false));
  for (let f = 0; f < traps; f++) targets.push(make(n + f, true));
  if (m.k.interference === 'mirror') for (const t of targets) if (!t.fake && t.i % 2) t.x = +(1 - t.x).toFixed(3);
  const quakes = m.k.interference === 'quake' ? Array.from({ length: m.data.interferenceParams.quake.perRound }, () => rng.int(1200, dur - 600)).sort((a, b) => a - b) : [];
  m.clash = { n, traps, baseTraps, wave, durationMs: dur, targets, quakes, bossHpBefore: m.c.hp, cpuOrbBudget: cpuOrbBudget(m, n) };
  ev(m, 'clash', { n });
  return m.clash;
}

/** CPU 對拼：逐個點擊區依命中率擲骰，回傳 { hits:[{i,judge,atMs}], ... }，供呈現層即時增長。 */
/** CPU 命中率跟著玩家近幾回合的命中率走（乘上各場 pace），m.cpuHit 為下限；讓各種程度的玩家都處在勢均力敵、略吃力的拉鋸。 */
export function cpuRate(m) {
  const a = m.sh.cpu.adapt; if (!a) return m.cpuHit;
  const pace = (m.k.pace ?? 1) + (m.sh.difficultyPaceBonus?.[m.difficulty] ?? 0);
  return Math.max(m.cpuHit, Math.min(a.max, m.pRate * pace));
}

// Player and CPU use the same charge tiers. Each side's denominator
// is the number of green orbs it could legally claim, not its successful attempts.
function cpuOrbBudget(m, total) {
  const pace = m.sh.difficultyPaceBonus[m.difficulty] ?? 0;
  const pressure = m.sh.cpu.pressure;
  const reserve = pressure.minUnclaimed + (m.k.extraReal ?? 0);
  return Math.min(Math.max(0, total - reserve), Math.floor(total *
    Math.min(.54, pressure.maxClaimRatio[m.kaijuIndex] + Math.max(0, pace)) * (1 - m.ease * (m.sh.cpu.ease?.claimCut ?? 0))));
}

export function cpuClash(m, targets = m.clash.targets) {
  const { rng, sh } = m;
  const pressure = sh.cpu.pressure, profile = m.strongCpu;
  const rate = profile ? Math.min(.99, cpuRate(m) + pressure.strongAccuracyBonus) : cpuRate(m);
  const reactionScale = profile ? pressure.strongReactionScale : 1;
  const pace = sh.difficultyPaceBonus[m.difficulty] ?? 0;
  const base = pressure.reaction[m.kaijuIndex] - pace + m.ease * (sh.cpu.ease?.reactionAdd ?? 0);
  const real = targets.filter(t => !t.fake);
  const cap = cpuOrbBudget(m, real.length);
  const jobs = real.map(t => {
    const fraction = (base + rng() * .20) * reactionScale;
    const delay = Math.max(pressure.minReactionMs, Math.round((t.endMs - t.spawnMs) * fraction));
    const hit = t.spawnMs + delay < t.endMs && rng() < rate;
    return { i: t.i, atMs: t.spawnMs + delay, judge: hit ? 'hit' : 'miss' };
  });
  // Spread the CPU's budget across the round. Unpicked orbs stay available
  // for their full lifetime, even against the fastest boss on Nightmare.
  const planned = jobs.filter(j => j.judge === 'hit');
  for (let i = planned.length - 1; i >= cap; i--) {
    const at = rng.int(0, i);
    planned[at].judge = 'miss';
    planned[at] = planned[i];
  }
  return jobs;
}

// Exact intersection of the tap disk and the visible circular target.
// Layering is visual only. Equal area falls back to the closest center;
// a genuinely indistinguishable tap is ignored instead of guessing red.
function circleOverlap(r, t, d) {
  if (d >= r + t) return 0;
  if (d <= Math.abs(r - t)) return Math.PI * Math.min(r,t)**2;
  const acos = n => Math.acos(Math.max(-1, Math.min(1, n)));
  return r*r*acos((d*d+r*r-t*t)/(2*d*r)) + t*t*acos((d*d+t*t-r*r)/(2*d*t)) -
    .5*Math.sqrt(Math.max(0, (r+t+d)*(r+t-d)*(d+r-t)*(d+t-r)));
}

export function pickOrbAt(orbs, x, y, radius) {
  let best = null, bestArea = -1, bestDistance = Infinity, tied = false;
  for (const orb of orbs) {
    const { left, top, width, height } = orb.rect;
    const r = Math.min(width,height)/2;
    if (r <= 0) continue;
    const dist = Math.hypot(x-left-width/2, y-top-height/2);
    if (dist > r) continue;
    const area = circleOverlap(r, radius, dist);
    if (area > bestArea+.01 || (Math.abs(area-bestArea)<=.01 && dist<bestDistance-.01)) {
      best=orb; bestArea=area; bestDistance=dist; tied=false;
    } else if (Math.abs(area-bestArea)<=.01 && Math.abs(dist-bestDistance)<=.01) tied=true;
  }
  return tied ? null : best?.target ?? null;
}

export function orbScore(m, hits, mistakes) {
  return Math.max(0, hits - mistakes * (m.data.interferenceParams.devour?.penalty ?? 1));
}

// Use one scoring path for the CPU's live HUD and final result, including support.
export function cpuOrbScore(m, hits) {
  return Math.max(0, hits + (m.mods.cpuScorePenalty || 0));
}

/** 單方結果：分數、命中比例、充能。hits 為各點擊區判定（不含假點擊區）；fakeHits 為誤點假區次數。 */
export function tally(m, hits, who, fakeHits = 0) {
  const sh = m.sh, n = m.clash.n, ok = hits.filter((h) => h.judge !== 'miss').length;
  let score = orbScore(m, ok, fakeHits);
  if (who === 'c') { score = cpuOrbScore(m, Math.round(score * (1 + (m.rng() * 2 - 1) * sh.cpu.noise))); }
  score = Math.max(0, score);
  const available = who === 'p' ? n : m.clash.cpuOrbBudget;
  const ratio = available > 0 ? Math.min(1, ok / available) : 0;
  const full = ratio + 1e-9 >= sh.charge.perfectRatio;
  const charge = sh.charge.tiers.find(([threshold]) => ratio + 1e-9 >= threshold)?.[1] ?? 0;
  return { score, ratio, full, charge, ok };

}

const addEnergy = (m, s, n) => { s.energy = Math.min(m.sh.energy.max, s.energy + n); };

function applyStreaks(m, winner) {
  const cb = m.sh.combo;
  for (const [key, s] of [['p', m.p], ['c', m.c]]) {
    if (s.widen) s.widen = false;
    if (winner === key) { s.winStreak += 1; s.loseStreak = 0; if (s.winStreak >= cb.winStreak) s.comboReady = true; }
    else if (winner) { s.loseStreak += 1; s.winStreak = 0; if (s.loseStreak >= cb.loseStreak) { s.widen = true; s.loseStreak = 0; } }
    else { s.winStreak = 0; s.loseStreak = 0; }
  }
}

/** 對拼結算。pHits 為玩家各點判定；回傳 { winner:'p'|'c'|null, p, c, tie }。 */
export function resolveClash(m, pHits, { cHits = null, fakeHits = 0 } = {}) {
  need(m, 'clash');
  const ch = cHits ?? cpuClash(m);
  const p = tally(m, pHits, 'p', fakeHits), c = tally(m, ch, 'c');
  if (m.sh.cpu.adapt) m.pRate = m.pRate * (1 - m.sh.cpu.adapt.weight) + p.ratio * m.sh.cpu.adapt.weight;
  const pBefore = m.p.energy, cBefore = m.c.energy;
  addEnergy(m, m.p, p.charge); addEnergy(m, m.c, c.charge);
  p.creditedCharge = m.p.energy - pBefore;
  c.creditedCharge = m.c.energy - cBefore;
  const winner = p.score > c.score ? 'p' : c.score > p.score ? 'c' : null;
  // Divine Flare is a bonus for winning, not a substitute for the orb score.
  m.awakened = !!m.divine && winner === 'p' && p.score >= 3;
  // Keep the initiative's starter qi when no accuracy tier was met;
  // do not stack it on the player's 1/2/3 qi reward.
  if (winner === 'c' && !c.charge) addEnergy(m, m.c, m.sh.charge.winnerBonus);
  if (winner === 'p' && !p.charge) addEnergy(m, m.p, m.sh.charge.winnerBonus);
  // Divine Flare is usable immediately even from an empty gauge.
  if (m.awakened && m.p.energy < m.sh.big.cost) addEnergy(m, m.p, m.sh.big.cost - m.p.energy);
  // A bite primes the tidal wave on Xiangliu's next initiative. No extra turn or free attack.
  if (winner === 'c' && m.k.slug === 'xiangliu' && m.c.energy < m.sh.big.cost && usedEnemyMove(m, 'small') && !usedEnemyMove(m, 'big')) {
    addEnergy(m, m.c, 1);
  }
  applyStreaks(m, winner);
  m.mods.cpuScorePenalty = 0; m.mods.extraMs = 0;
  m.clash.result = { winner, p, c, cHits: ch };
  ev(m, 'clashResult', { winner, pScore: p.score, cScore: c.score, pCharge: p.charge, cCharge: c.charge });
  if (winner) { m.attacker = winner; go(m, 'choose'); } else { m.attacker = null; go(m, 'resolve'); }
  return m.clash.result;
}

const usedEnemyMove = (m, kind) => m.log.some(x => x.type === 'attack' && x.who === 'c' && x.kind === kind);

// Read the charge before paying the move cost: 1 bar is base, 5 bars +32%.
export const qiAttackPower = (m, energy) => 1 + Math.max(0, energy - 1) * (m.sh.attackQiStep ?? 0);

/** CPU 出招 AI（規格 §5）。 */
export function cpuChoose(m) {
  const sh = m.sh, rng = m.rng, e = m.c.energy;
  // Reveal the signature once at the first affordable enemy opening. Never bypass the clash.
  if (m.k.slug === 'xiangliu') {
    if (e >= sh.big.cost && !usedEnemyMove(m, 'big')) return 'big';
    if (e >= sh.small.cost && !usedEnemyMove(m, 'small')) return 'small';
  }
  const power = qiAttackPower(m, e);
  const big = finaleDamage(m, m.p, Math.round(sh.big.damage * (m.c.comboReady ? sh.combo.damageMul : 1) * power), power);
  if (e >= sh.big.cost && m.p.hp <= big * energyDamageMul(m, m.p)) return 'big';
  if (e >= sh.cpu.highEnergy && rng() < sh.cpu.bigChanceHighEnergy) return 'big';
  if (rng() < sh.cpu.waitChance) return 'wait';
  return e >= sh.small.cost ? 'small' : 'wait';
}

/** 贏家選招：kind = small|big|wait。能量不足的大招降為小招；逾時由呈現層傳 small。 */
export function chooseAction(m, kind) {
  need(m, 'choose'); const who = m.attacker, s = who === 'p' ? m.p : m.c, sh = m.sh;
  if (kind === 'big' && s.energy < sh.big.cost) kind = 'small';
  if (kind === 'small' && s.energy < sh.small.cost) kind = 'wait';
  if (kind === 'wait') {
    addEnergy(m, s, sh.charge.waitBonus);
    m.action = { who, kind: 'wait' }; ev(m, 'wait', { who });
    go(m, 'defend'); return m.action;
  }
  const def = sh[kind], power = qiAttackPower(m, s.energy);
  s.energy -= def.cost;
  let dmg = def.damage * power;
  if (m.awakened && who === 'p' && kind === 'big') dmg *= 3;
  const combo = s.comboReady; if (combo) { dmg *= sh.combo.damageMul; s.comboReady = false; }
  const target = who === 'p' ? m.c : m.p;
  const reflectRound = m.round % sh.defense.reflectEvery === 0;
  m.action = { who, kind, damage: Math.round(dmg), power, combo, reflectRound, windowMs: kind === 'big' ? sh.defense.bigWindowMs : sh.defense.smallWindowMs, reflectMs: sh.defense.reflectWindowMs, cutscene: cut(m, `${who === 'p' ? 'bifang_' : ''}${kind}`), target: who === 'p' ? 'c' : 'p', shielded: target.shield };
  ev(m, 'attack', { who, kind, damage: m.action.damage, combo });
  go(m, 'defend');
  return m.action;
}

/** CPU 防禦（被打的是巨獸時）：回傳 'none'|'block'|'reflect'。 */
export function cpuDefend(m) {
  const a = m.action, rng = m.rng;
  if (m.awakened && a.who === 'p' && a.kind === 'big') return 'none';
  if (a.reflectRound && rng() < m.k.reflectChance) return 'reflect';
  return rng() < (a.kind === 'big' ? m.sh.cpu.defendBig : m.sh.cpu.defendSmall) ? 'block' : 'none';
}

// Pace the opening exchanges against the battle theme, including reflected hits.
export function finaleDamage(m, target, damage, power = 1) {
  const paced = pacedDamage(m, target, damage, power);
  // playerHitScale: how much harder the player's hits land on this boss, on top of the pacing.
  return target === m.c ? Math.round(paced * (m.k.playerHitScale ?? 1)) : paced;
}
function pacedDamage(m, target, damage, power) {
  if (!m.finale) return Math.round(damage);
  const mul = target === m.p ? m.finale.playerDamageMul : m.finale.bossDamageMul;
  const scaled = damage > 0 ? Math.max(1, Math.round(damage * mul)) : 0;
  if (m.finale.halfHeard) return scaled;
  // Budget each hit against a fast active round; allow a real KO, never hold at 1 HP.
  const buildUp = m.finale.buildUpSec ?? m.finale.halfSec;
  const budget = Math.max(1, Math.floor(target.maxHp * 7.25 / (buildUp + 5.5)) - 1);
  return Math.min(scaled, Math.round(budget * power));
}

const energyDamageMul = (m, target) => target.energy === 0 ? (m.sh.damageEnergy?.emptyMultiplier ?? 1) : 1;
function receiveAttack(m, target, damage, res) {
  if (damage <= 0) return 0;
  const mul = energyDamageMul(m, target);
  const loss = Math.min(target.energy, m.sh.damageEnergy?.loss ?? 0);
  target.energy -= loss;
  res.energyLost = loss;
  res.damageMultiplier = mul;
  const amount = damage * mul;
  target.hp = Math.max(0, target.hp - amount);
  return amount;
}

const berserkCheck = (m, s, who) => {
  if (!s.berserkUsed && s.hp > 0 && s.hp / s.maxHp < m.sh.berserk.hpRatio) { s.berserk = true; s.berserkUsed = true; ev(m, 'berserk', { who, cutscene: cut(m, who === 'p' ? 'bifang_berserk' : 'berserk') }); return true; }
  return false;
};

/** 結算攻擊：outcome = 'none'|'block'|'reflect'（玩家被打時由輸入決定；巨獸被打時用 cpuDefend）。 */
export function resolveAttack(m, outcome) {
  need(m, 'defend'); const a = m.action;
  const res = { outcome, damage: 0, reflected: 0, blockedByShield: false, energyLost: 0, damageMultiplier: 1 };
  if (a.kind === 'wait' && a.who === 'c') {
    res.healed = Math.min(m.c.maxHp - m.c.hp, Math.round(m.c.maxHp * (m.k.waitHealRatio ?? m.sh.charge.bossWaitHealRatio)));
    m.c.hp += res.healed;
    if (res.healed) ev(m, 'heal', { who: 'c', amount: res.healed });
  } else if (a.kind !== 'wait') {
    const atk = a.who === 'p' ? m.p : m.c, def = a.who === 'p' ? m.c : m.p;
    let dmg = a.damage;
    if (def.shield) { def.shield = false; res.blockedByShield = true; dmg = 0; }
    else if (outcome === 'reflect' && a.reflectRound) { res.reflected = receiveAttack(m, atk, finaleDamage(m, atk, dmg, a.power), res); dmg = 0; ev(m, 'reflect', { by: a.target, cutscene: cut(m, 'reflect') }); }
    else {
      dmg = finaleDamage(m, def, dmg, a.power);
      if (outcome === 'block') dmg *= m.sh.defense.blockMul;
      if (def.ironwall) { dmg *= m.data.shared.support.ironwall.mul; def.ironwall = false; }
      dmg = receiveAttack(m, def, Math.round(dmg), res);
    }
    res.damage = dmg; ev(m, 'hit', { who: res.reflected ? a.who : a.target, damage: res.reflected || dmg, outcome, energyLost: res.energyLost, damageMultiplier: res.damageMultiplier });
  }
  m.action.result = res;
  go(m, 'resolve');
  return res;
}

/** 回合結束：暴走自損、暴走判定、勝負、進下一回合。回傳 events。 */
export function endRound(m) {
  need(m, 'resolve'); const before = m.log.length;
  // Only crossing the threshold can trigger a rewind. Staying below it
  // does not heal every turn, and a knockout is never reversed.
  const rewind = m.k.rewind;
  if (rewind && m.c.hp > 0 && m.p.hp > 0) {
    const threshold = m.c.maxHp * rewind.threshold;
    if (m.clash.bossHpBefore > threshold && m.c.hp <= threshold) {
      const amount = Math.min(m.c.maxHp - m.c.hp, Math.round(m.c.maxHp * rewind.healRatio));
      m.c.hp += amount;
      ev(m, 'rewindHeal', { who:'c', amount });
    }
  }
  for (const [who, s] of [['p', m.p], ['c', m.c]]) if (s.berserk && s.hp > 1) {
    const damage = Math.min(s.hp - 1, m.finale ? 1 : m.sh.berserk.selfDamage);
    s.hp -= damage; ev(m, 'selfHurt', { who, damage });
  }
  let over = null;
  if (m.c.hp <= 0) over = 'win'; else if (m.p.hp <= 0) over = 'lose';
  if (!over) { berserkCheck(m, m.p, 'p'); berserkCheck(m, m.c, 'c'); }
  if (over) { m.over = over; ev(m, over, { cutscene: cut(m, over === 'win' ? 'bifang_win' : 'lose') }); go(m, 'over'); } else { m.action = null; m.attacker = null; m.clash = null; go(m, 'clash'); }
  return m.log.slice(before);
}

/** 每場一次的支援（回合開始、phase=clash 時）。kind: heal|interrupt|energy|delay|ironwall */
export function useSupport(m, kind) {
  need(m, 'clash'); if (m.supportUsed || m.clash || !Object.hasOwn(m.sh.support, kind)) return false;
  if (kind === 'energy' && m.p.energy >= m.sh.energy.max) return false;
  const sp = m.sh.support; m.supportUsed = true;
  if (kind === 'heal') m.p.hp = Math.min(m.p.maxHp, m.p.hp + sp.heal.amount);
  else if (kind === 'interrupt') m.mods.cpuScorePenalty = sp.interrupt.cpuScore;
  else if (kind === 'energy') addEnergy(m, m.p, sp.energy.amount);
  else if (kind === 'delay') m.mods.extraMs = sp.delay.extraMs;
  else if (kind === 'ironwall') m.p.ironwall = true;
  else { m.supportUsed = false; return false; }
  ev(m, 'support', { kind, cutscene: `kcut_support_${sp[kind].id}` }); return true;
}

/** 讓模擬器／測試用的一個完整回合。player = { clash(m)->hits, choose(m)->kind, defend(m,action)->outcome, support?(m)->kind|null } */
export function playRound(m, player) {
  if (m.phase === 'over') return null;
  const sup = player.support?.(m); if (sup) useSupport(m, sup);
  planClash(m);
  const r = resolveClash(m, player.clash(m));
  if (m.phase === 'choose') {
    const kind = m.attacker === 'p' ? player.choose(m) : cpuChoose(m);
    const a = chooseAction(m, kind);
    resolveAttack(m, a.kind === 'wait' ? 'none' : a.who === 'p' ? cpuDefend(m) : player.defend(m, a));
  }
  endRound(m);
  return r;
}
