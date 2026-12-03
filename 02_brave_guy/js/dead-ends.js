// Dead-end pockets of a grid maze (any maze exposing walkCells {x,z,row,col} and cell).
// Fine grids are first merged into corridor-sized blocks (about 4.2 world units), so a corridor
// is one block wide. Blocks with a single open neighbour are then pruned repeatedly: whatever is
// pruned is a dead-end branch (room corners and loops never prune). The start and exit blocks are
// never pruned. A pocket is the last stretch of a branch: its tip block plus the block before it.
const BLOCK = 4.2;      // world units per merged block
const POCKET = 2;       // blocks from the tip that count as "reaching the dead end"

export function findDeadEnds(maze) {
  const cells = maze?.walkCells, cell = maze?.cell;
  if (!cells?.length || !cell) return null;
  const k = Math.max(1, Math.round(BLOCK / cell));
  const key = (r, c) => r * 4096 + c;
  const fine = new Map(cells.map((p, i) => [key(p.row, p.col), i]));
  // Blocks: open when at least a third of their fine cells are walkable (keeps 2-cell corridors
  // that straddle a block edge connected).
  const count = new Map(), members = new Map();
  cells.forEach((p, i) => {
    const b = key(Math.floor(p.row / k), Math.floor(p.col / k));
    count.set(b, (count.get(b) || 0) + 1);
    if (!members.has(b)) members.set(b, []);
    members.get(b).push(i);
  });
  const open = new Set([...count].filter(([, n]) => n * 3 >= k * k).map(([b]) => b));
  const bOf = p => key(Math.floor(p.row / k), Math.floor(p.col / k));
  const nb = b => { const r = Math.floor(b / 4096), c = b % 4096; return [key(r + 1, c), key(r - 1, c), key(r, c + 1), key(r, c - 1)].filter(x => open.has(x)); };
  const near = pt => cells.reduce((best, p) => ((p.x - pt.x) ** 2 + (p.z - pt.z) ** 2 < (best.x - pt.x) ** 2 + (best.z - pt.z) ** 2 ? p : best), cells[0]);
  const keep = new Set([maze.start, maze.exit, maze.boss].filter(Boolean).map(pt => bOf(near(pt))));
  // Prune: degree counts among the blocks still standing.
  const deg = new Map([...open].map(b => [b, nb(b).length]));
  const alive = new Set(open), order = new Map(), q = [...open].filter(b => deg.get(b) <= 1 && !keep.has(b));
  for (let h = 0; h < q.length; h++) {
    const b = q[h]; if (!alive.has(b)) continue;
    alive.delete(b); order.set(b, h);
    for (const x of nb(b)) if (alive.has(x)) { deg.set(x, deg.get(x) - 1); if (deg.get(x) <= 1 && !keep.has(x)) q.push(x); }
  }
  const pockets = [];
  for (const b of order.keys()) {
    if (nb(b).length !== 1) continue;                    // tips only (isolated blocks have 0)
    const chain = [b];
    while (chain.length < POCKET) { const nx = nb(chain[chain.length - 1]).find(x => order.has(x) && !chain.includes(x)); if (!nx) break; chain.push(nx); }
    const zone = new Set(chain.flatMap(x => members.get(x) || []));
    const tip = members.get(b).map(i => cells[i]);
    const cx = tip.reduce((s, p) => s + p.x, 0) / tip.length, cz = tip.reduce((s, p) => s + p.z, 0) / tip.length;
    const t = tip.reduce((best, p) => ((p.x - cx) ** 2 + (p.z - cz) ** 2 < (best.x - cx) ** 2 + (best.z - cz) ** 2 ? p : best));
    pockets.push({ x: t.x, z: t.z, zone, used: false });
  }
  const cellAt = pos => {
    const o = cells[0], c = Math.round((pos.x - o.x) / cell) + o.col, r = Math.round((pos.z - o.z) / cell) + o.row;
    return fine.get(key(r, c));
  };
  return {
    pockets,
    // The unused pocket the position stands in, if any.
    at(pos) { const i = cellAt(pos); return i === undefined ? null : pockets.find(p => !p.used && p.zone.has(i)) || null; },
  };
}
