// 巨獸決戰平衡模擬器：node tools/sim/kaiju-sim.mjs [--n 10000] [--difficulty normal] [--json]
// 玩家模型：每個點擊區獨立以 hit 機率命中，命中中 perfect 比例為 perfectShare；防禦成功率 = block（大招 ×0.85）、反彈 = block×0.4。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatch, makeRng, planClash, resolveClash, cpuChoose, chooseAction, resolveAttack, cpuDefend, endRound, useSupport } from '../../js/kaiju/rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/combat/kaiju.json'), 'utf8'));
export const MODELS = { novice: { hit: 0.6, perfectShare: 0.25, block: 0.4 }, normal: { hit: 0.75, perfectShare: 0.45, block: 0.55 }, expert: { hit: 0.9, perfectShare: 0.7, block: 0.8 } };

function player(model, rng) {
  return {
    support: (m) => (m.p.hp <= 35 ? 'heal' : null),
    clash: (m) => m.clash.targets.filter((t) => !t.fake).map((t) => ({ i: t.i, atMs: t.hitMs, judge: rng() < model.hit ? (rng() < model.perfectShare ? 'perfect' : 'good') : 'miss' })),
    choose: (m) => (m.p.energy >= 2 ? 'big' : 'small'),
    defend: (m, a) => (a.reflectRound && rng() < model.block * 0.3 ? 'reflect' : rng() < model.block * (a.kind === 'big' ? 0.85 : 1) ? 'block' : 'none'),
  };
}

export function runMatch(kaijuIndex, model, seed, difficulty = 'normal') {
  const m = createMatch({ data: DATA, kaijuIndex, difficulty, seed });
  const prng = makeRng(seed ^ 0x9e3779b9), pl = player(model, prng);
  const st = { clashes: 0, wins: 0, ties: 0, full: 0, partial: 0, supportUsed: false };
  for (let guard = 0; guard < 200 && m.phase !== 'over'; guard++) {
    const sup = pl.support(m); if (sup && !m.supportUsed) useSupport(m, sup);
    planClash(m);
    const r = resolveClash(m, pl.clash(m));
    st.clashes++; if (r.winner === 'p') st.wins++; else if (!r.winner) st.ties++;
    if (r.p.full) st.full++; else if (r.p.charge) st.partial++;
    if (m.phase === 'choose') {
      const a = chooseAction(m, m.attacker === 'p' ? pl.choose(m) : cpuChoose(m));
      resolveAttack(m, a.kind === 'wait' ? 'none' : a.who === 'p' ? cpuDefend(m) : pl.defend(m, a));
    }
    endRound(m);
  }
  return { result: m.over ?? 'timeout', rounds: m.round, ...st };
}

export function simulate({ n = 10000, difficulty = 'normal' } = {}) {
  const out = [];
  for (const [name, model] of Object.entries(MODELS)) {
    DATA.kaiju.forEach((k, ki) => {
      const a = { clashes: 0, wins: 0, ties: 0, full: 0, partial: 0, win: 0, rounds: 0, timeout: 0 };
      for (let i = 0; i < n; i++) {
        const r = runMatch(ki, model, 1000 + i * 7 + ki * 100003, difficulty);
        for (const key of ['clashes', 'wins', 'ties', 'full', 'partial']) a[key] += r[key];
        a.rounds += r.rounds; if (r.result === 'win') a.win++; if (r.result === 'timeout') a.timeout++;
      }
      out.push({ model: name, kaiju: k.id, clashWin: a.wins / (a.clashes - a.ties), tie: a.ties / a.clashes, full: a.full / a.clashes, partial: a.partial / a.clashes, matchWin: a.win / n, rounds: a.rounds / n, timeout: a.timeout });
    });
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const rows = simulate({ n: +arg('--n', 10000), difficulty: arg('--difficulty', 'normal') });
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
  else {
    const pc = (x) => (x * 100).toFixed(1).padStart(5) + '%';
    console.log('model   kaiju     clashWin  tie    fullCharge  >=70%  matchWin  rounds  timeout');
    for (const r of rows) console.log(`${r.model.padEnd(7)} ${r.kaiju.padEnd(9)} ${pc(r.clashWin)}  ${pc(r.tie)}  ${pc(r.full)}      ${pc(r.partial)}  ${pc(r.matchWin)}   ${r.rounds.toFixed(1).padStart(5)}   ${r.timeout}`);
  }
}
