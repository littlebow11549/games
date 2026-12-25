import { play } from './sim.mjs';
import { LEVELS } from '../js/levels.js';
const N = +(process.argv[2] || 200), pct = (a, n) => String(Math.round(a / n * 100)).padStart(3);
LEVELS.forEach((L, k) => { if (L.mode === 'recall') return; const out = [1, .5].map(m => { const r = Array.from({ length: N }, (_, s) => play(L, 9000 + s, m)), w = r.filter(x => x.win); return `${pct(w.length, N)}% 星 ${[1, 2, 3].map(s => pct(w.filter(x => x.st === s).length, w.length || 1)).join('/')} 心盡 ${pct(r.filter(x => x.why === 'hearts').length, N)}%`; }); console.log(`${String(k + 1).padStart(2)} ${L.mode.padEnd(4)} 步 ${L.moves}\t記得住 ${out[0]}\t記一半 ${out[1]}`); });
