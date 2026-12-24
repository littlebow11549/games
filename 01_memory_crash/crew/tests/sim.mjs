// 過關率模擬：careful 記得住全部地雷與寶物；casual 記得一半，其餘亂選。
import { Board, Combo, clearScore, stars, POWER } from '../js/rules.js';
import { LEVELS } from '../js/levels.js';
const N = +(process.argv[2] || 300);
function play(L, seed, memory) {
  const b = new Board({ ...L, seed }); b.hide('mine', L.mine); b.hide('treasure', L.treasure);
  const know = b.under.map(u => u && b.rand() < memory ? u : null), combo = new Combo();
  let hearts = 3, moves = L.moves, score = 0, got = 0, def = 0, turn = 0, frenzies = 0;
  const step = 2.2;
  while (moves > 0 && hearts > 0) {
    let opts = b.moves(); if (!opts.length) { b.shuffle(); opts = b.moves(); if (!opts.length) return { win: false, why: 'stuck' }; }
    const val = m => { const cs = m.type === 'power' ? b.fire(m.cells).cells : m.own || m.cells; let v = cs.length * .5 + b.rand() * 2; for (const i of cs) { if (know[i] === 'treasure') v += 12; if (know[i] === 'mine' && m.type !== 'power') v -= 30; if (b.near(i).some(j => b.cells[j]?.k === 'bomb')) v += 5; } return v; };
    const best = opts.map(m => [val(m), m]).sort((p, q) => q[0] - p[0])[0][1];
    let res = [];
    const fz = () => combo.frenzy > 0;
    const doClear = (cells, how, mk, chain) => { const r = b.clear(cells, how, mk); score += clearScore(r.gone.length, chain, fz()) + r.treasures.length * 200 + r.defused.length * 150; got += r.treasures.length; def += r.defused.length; if (!fz()) hearts -= r.mines.length; for (const i of [...r.treasures, ...r.mines, ...r.disarmed]) know[i] = null; };
    const free = fz(); let color = null;
    if (best.type === 'power') doClear(b.fire(best.cells).cells, 'power', null, 1);
    else if (best.type === 'group') { color = b.cells[best.cells[0]].c; const k = Board.tapPower(best.cells.length, b.rand); doClear(best.cells, 'own', k && { k, i: best.cells[0] }, 1); }
    else { b.swap(...best.cells); for (const m of b.matches(best.cells)) { color = m.c; doClear(m.cells, 'own', m.make, 1); } }
    if (combo.hit(color)) frenzies++;
    b.fall(); let chain = 2; if (L.mode === 'swap') while (chain < 12) { const ms = b.matches(); if (!ms.length) break; for (const m of ms) doClear(m.cells, 'chain', m.make, chain); b.fall(); chain++; }
    if (!free) moves--; turn++; combo.tick(step);
    for (let i = 0; i < b.n; i++) { const g = b.cells[i]; if (g?.k === 'bomb' && (g.t -= step) <= 0) { b.cells[i] = null; hearts--; b.fall(); } }
    if (L.bombs && turn % L.bombs.every === 0 && b.cells.filter(g => g?.k === 'bomb').length < L.bombs.max) b.addBomb(L.bombs.seconds);
    if (got >= L.treasure && def >= (L.defuse || 0)) { score += moves * 150 + hearts * 100; return { win: true, score, st: stars(score, L.marks), left: moves, frenzies }; }
  }
  return { win: false, why: hearts <= 0 ? 'hearts' : 'moves', frenzies };
}
LEVELS.forEach((L, k) => { if (L.mode === 'recall') return; for (const [name, mem] of [['careful', 1], ['casual', .5], ['none', 0]]) { const r = Array.from({ length: N }, (_, s) => play(L, s + 1, mem)), w = r.filter(x => x.win); console.log(`${k + 1} ${L.mode} ${name}\twin ${(w.length / N * 100).toFixed(0)}%\tleft ${(w.reduce((a, x) => a + x.left, 0) / (w.length || 1)).toFixed(1)}\tstars ${[1, 2, 3].map(s => w.filter(x => x.st === s).length).join('/')}\tmoves-out ${r.filter(x => x.why === 'moves').length} hearts-out ${r.filter(x => x.why === 'hearts').length} frenzy ${(r.reduce((a, x) => a + (x.frenzies || 0), 0) / N).toFixed(1)} score ${Math.round(w.reduce((a, x) => a + x.score, 0) / (w.length || 1))}`); } });
