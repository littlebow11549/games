// 過關率模擬（report.mjs 看結果、tune.mjs 訂步數）：careful 記得住全部地雷與寶物；casual 記得一半，其餘亂選。
import { Board, Combo, clearScore, stars, POWER, TAP_CHAIN_LIMIT } from '../js/rules.js';
export function play(L, seed, memory, { tapCascade = false } = {}) {
  const b = new Board({ ...L, seed }); b.hide('mine', L.mine); b.hide('treasure', L.treasure); b.lock(L.locked || 0); b.freeze(L.ice || 0);
  let know = b.under.map(u => u && b.rand() < memory ? u : null), combo = new Combo();
  let hearts = 3, moves = L.moves, score = 0, got = 0, def = 0, turn = 0, frenzies = 0;
  const step = 2.2;
  while (moves > 0 && hearts > 0) {
    let opts = b.moves(); if (!opts.length) { b.shuffle(); opts = b.moves(); if (!opts.length) return { win: false, why: 'stuck' }; }
    const val = m => { const cs = m.type === 'power' ? b.fire(m.cells).cells : m.own || m.cells; let v = cs.length * .5 + b.rand() * 2; for (const i of cs) { if (know[i] === 'treasure' || know[i] === 'locked') v += 12; for (const j of b.near(i)) if (b.cells[j]?.ice && know[j] === 'treasure') v += 3; if (know[i] === 'mine' && m.type !== 'power') v -= 30; if (b.near(i).some(j => b.cells[j]?.k === 'bomb')) v += 5; } return v; };
    const best = opts.map(m => [val(m), m]).sort((p, q) => q[0] - p[0])[0][1];
    let res = [];
    const fz = () => combo.frenzy > 0;
    const doClear = (cells, how, mk, chain) => { const r = b.clear(cells, how, mk); score += clearScore(r.gone.length, chain, fz()) + r.treasures.length * 200 + r.defused.length * 150; got += r.treasures.length; def += r.defused.length; if (!fz()) hearts -= r.mines.length; for (const i of r.unlocked) if (know[i]) know[i] = 'treasure'; for (const i of [...r.treasures, ...r.mines, ...r.disarmed]) know[i] = null; };
    const free = fz(); let color = null, tapBefore = L.mode === 'tap' && tapCascade ? b.tapSnapshot() : null;
    if (best.type === 'power') doClear(b.fire(best.cells).cells, 'power', null, 1);
    else if (best.type === 'group') { color = b.cells[best.cells[0]].c; const k = Board.tapPower(best.cells.length, b.rand); doClear(best.cells, 'own', k && { k, i: best.cells[0] }, 1); }
    else { b.swap(...best.cells); for (const m of b.matches(best.cells)) { color = m.c; doClear(m.cells, 'own', m.make, 1); } }
    if (combo.hit(color)) frenzies++;
    let drops = b.fall(); let chain = 2; if (L.mode === 'swap') while (chain < 12) { const ms = b.matches(); if (!ms.length) break; for (const m of ms) doClear(m.cells, 'chain', m.make, chain); b.fall(); chain++; }
    if (tapBefore) while (chain <= TAP_CHAIN_LIMIT) { const ms = b.tapMatches(tapBefore, drops); if (!ms.length) break; tapBefore = b.tapSnapshot(); for (const m of ms) doClear(m.cells, 'chain', null, chain); drops = b.fall(); chain++; }
    if (!free) moves--; turn++; combo.tick(step);
    for (let i = 0; i < b.n; i++) { const g = b.cells[i]; if (g?.k === 'bomb' && (g.t -= step) <= 0) { b.cells[i] = null; hearts--; b.fall(); } }
    if (L.turn && turn % L.turn === 0) { const old = know; know = []; for (let i = 0; i < b.n; i++) know[b.rotateIndex(i)] = old[i]; b.rotate(); }
    if (L.bombs && turn % L.bombs.every === 0 && b.cells.filter(g => g?.k === 'bomb').length < L.bombs.max) b.addBomb(L.bombs.seconds);
    if (got >= L.treasure && def >= (L.defuse || 0)) { return { win: true, base: score, used: L.moves - moves, hearts, score: score + moves * 150 + hearts * 100, st: stars(score + moves * 150 + hearts * 100, L.marks), left: moves, frenzies }; }
  }
  return { win: false, why: hearts <= 0 ? 'hearts' : 'moves', frenzies };
}
