// 戰鬥數值的平衡模型（data/combat/README.md 第 3 節）。測試與數值表輸出共用。
// 執行 `node combat-model.mjs --csv` 會把各難度的 TTK／存活時間表印成 CSV。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA = join(ROOT, 'data', 'combat');
const read = (f) => JSON.parse(readFileSync(join(DATA, f), 'utf8'));

export function loadAll() {
  const index = read('index.json');
  const out = { index };
  for (const [k, f] of Object.entries(index.files)) out[k] = read(f);
  return out;
}

export const DIFFS = ['easy', 'normal', 'hard'];

export function makeModel(D) {
  const g = D.progression.level.growth;
  const power = (L) => 1 + g.dmgPerLevel * (L - 1);
  const hpG = (L) => 1 + g.hpPerLevel * (L - 1);
  const heroes = new Map(D.heroes.heroes.map((h) => [h.id, h]));
  const enemies = new Map([...D.enemies.enemies, ...D.enemies.elites].map((e) => [e.id, e]));
  const m = D.difficulty.model;
  const common = D.heroes.common;
  const crit = 1 + common.critChance * (common.critMul - 1);

  function heroDps(h) {
    const hits = h.attack.hits;
    const combo = hits.reduce((s, x) => s + x.dmg * (x.singleHits ?? 1), 0) / hits.reduce((s, x) => s + x.t, 0);
    let skills = 0;
    for (const s of h.skills) skills += s.slot === 'tagIn' ? s.model.single / m.tagInEverySec : s.model.single / s.cd;
    return (combo + skills) * crit;
  }
  const hitsPerSec = (h) => h.attack.hits.length / h.attack.hits.reduce((s, x) => s + x.t, 0);
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const rosterDps = (ids) => mean(ids.map((id) => heroDps(heroes.get(id))));
  const rosterHp = (ids) => mean(ids.map((id) => heroes.get(id).stats.hp));
  const minHp = (ids) => Math.min(...ids.map((id) => heroes.get(id).stats.hp));

  // 經驗：升到 L 的累積經驗（可為小數等級）
  const xp = D.progression.level.xpToNext;
  const cumXp = (L) => { const n = L - 1; return xp.base * n + (xp.step * n * (n - 1)) / 2; };
  const levelAt = (x) => { let L = 1; while (L < D.progression.level.max && cumXp(L + 1) <= x) L++; const need = xp.base + xp.step * (L - 1); return Math.min(D.progression.level.max, L + (x - cumXp(L)) / need); };
  const roomXp = Object.entries(D.progression.xp.model.roomsPerStage).reduce((s, [i, n]) => s + n * D.progression.xp.roomByIntensity[i], 0);
  const levels = {};
  let acc = 0;
  for (const s of D.progression.stages) {
    const mid = levelAt(acc + roomXp / 2);
    const boss = levelAt(acc + roomXp);
    levels[s.id] = { mid, boss };
    acc += roomXp + (s.boss ? D.progression.xp.boss : D.progression.xp.model.setPieceXp);
  }

  function enemyAttackDps(e) {
    const atks = e.attacks ?? (e.baseAttacks ?? []).map((id) => enemies.get(e.inherits).attacks.find((a) => a.id === id));
    let best = 0;
    for (const a of atks) {
      if (a.trigger) continue;
      const total = a.dmg * (a.count ?? 1) + (a.dot ? a.dot.dps * a.dot.sec : 0);
      const cycle = a.windup + (a.recover ?? 0) + (a.cd ?? 0);
      if (cycle > 0) best = Math.max(best, total / cycle);
    }
    return best;
  }

  const zoneHp = (z) => D.encounters.zoneScale.hp[z];
  const zoneDmg = (z) => D.encounters.zoneScale.dmg[z];

  function stageRows(diff) {
    const dl = D.difficulty.levels[diff];
    const up = m.uptime[diff];
    const rows = [];
    for (const s of D.progression.stages) {
      const L = levels[s.id];
      const party = rosterDps(s.roster) * power(L.mid) * m.runPower.room * up;
      for (const id of D.encounters.stagePools[s.id]) {
        const e = enemies.get(id);
        rows.push({ diff, stage: s.id, id, tier: e.tier, ttk: (e.stats.hp * zoneHp(s.zone) * dl.enemyHp) / party });
      }
      const bosses = [...D.bosses.bosses, ...(D.bosses.minibosses ?? [])].filter((b) => b.stage === s.id);
      for (const b of bosses) {
        const roster = s.bossRoster ?? s.roster;
        const bp = rosterDps(roster) * power(L.boss) * m.runPower.boss * up;
        const tier = b.base ? 'miniboss' : 'boss';
        rows.push({ diff, stage: s.id, id: b.id, tier, ttk: (b.stats.hp * dl.enemyHp * (b.ttkFraction ?? 1)) / (bp * (b.stats.takenMul ?? 1)) });
      }
      // 存活：參考強度 3 的混編，只算操作中的一人
      let incoming = 0;
      for (const [id, n] of Object.entries(D.encounters.referenceMix)) incoming += n * enemyAttackDps(enemies.get(id));
      incoming *= zoneDmg(s.zone) * dl.enemyDmg * m.engageRatio * (1 - m.avoid[diff]);
      rows.push({ diff, stage: s.id, id: 'survival', tier: 'survival', ttk: (rosterHp(s.roster) * hpG(L.mid)) / incoming });
    }
    return rows;
  }

  function meterFillSec(diff) {
    const g2 = D.resonance.meter.gain, mm = D.resonance.meter.model;
    const avgHits = mean(D.heroes.heroes.map(hitsPerSec));
    const perSec = avgHits * m.uptime[diff] * g2.hit + mm.skillHitsPerSec * g2.skillHit + mm.killsPerSec * g2.kill + mm.perfectDodgesPerSec * g2.perfectDodge + mm.hurtsPerSec * g2.hurt;
    return D.resonance.meter.max / (perSec * D.difficulty.levels[diff].resonanceGainMul);
  }

  return { power, hpG, heroDps, rosterDps, rosterHp, minHp, levels, levelAt, enemyAttackDps, stageRows, meterFillSec, heroes, enemies, zoneDmg };
}

if (process.argv.includes('--csv')) {
  const D = loadAll();
  const M = makeModel(D);
  console.log('difficulty,stage,id,tier,seconds');
  for (const d of DIFFS) for (const r of M.stageRows(d)) console.log([r.diff, r.stage, r.id, r.tier, r.ttk.toFixed(2)].join(','));
  for (const h of D.heroes.heroes) console.log(`all,-,${h.id},heroDpsLv1,${M.heroDps(h).toFixed(2)}`);
  for (const d of DIFFS) console.log(`${d},-,meter,meterFillSec,${M.meterFillSec(d).toFixed(2)}`);
  for (const [s, L] of Object.entries(M.levels)) console.log(`all,${s},level,midLevel,${L.mid.toFixed(2)}\nall,${s},level,bossLevel,${L.boss.toFixed(2)}`);
}
