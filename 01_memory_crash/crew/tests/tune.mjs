// 訂步數：讓「只記得一半」的玩家過關率落在目標值，章節內逐步變難、換章稍微放鬆。
import { writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { play } from './sim.mjs';
import { LEVELS } from '../js/levels.js';
const SHARDS = 4, mine = process.argv[2], N = 400;
let out = {};
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))], up = (a, b) => a - b;
const tune = (L, i) => {
  if (L.mode === 'recall' || Math.floor(i / 3) % SHARDS !== +mine) return;
  const c = Math.floor(i / 12), k = Math.floor(i % 12 / 3), goal = .9 - c * .035 - k * .045, big = { ...L, moves: 99 };
  const used = Array.from({ length: N }, (_, s) => play(big, s + 1, .5)).map(r => r.win ? r.used : 999).sort(up);
  const wins = used.filter(u => u < 999), moves = Math.max(8, Math.min(q(used, goal), q(wins, .95)));
  const sc = Array.from({ length: N }, (_, s) => play({ ...L, moves, marks: [0, 0] }, s + 1, .8)).filter(r => r.win).map(r => r.score).sort(up), r50 = v => Math.round(v / 50) * 50;
  out[i] = [moves, r50(q(sc, .3)), r50(q(sc, .7))];
};
if (mine) { LEVELS.forEach(tune); console.log(JSON.stringify(out)); process.exit(); }
const self = fileURLToPath(import.meta.url), run = n => new Promise((ok, no) => execFile(process.execPath, [self, String(n)], (e, so) => e ? no(e) : ok(JSON.parse(so))));
out = Object.assign({}, ...await Promise.all(Array.from({ length: SHARDS }, (_, n) => run(n))));
writeFileSync(new URL('../js/tuning.js', import.meta.url), `// 由 tests/tune.mjs 產生：關卡序號: [步數, 兩顆星, 三顆星]\nexport const TUNING = {\n${Object.entries(out).sort((a, b) => a[0] - b[0]).map(([k, v]) => `  ${k}: [${v}],`).join('\n')}\n};\n`);
