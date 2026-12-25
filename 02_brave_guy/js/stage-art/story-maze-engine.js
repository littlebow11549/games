// Sunny Campus play-test navigation. Geometry lives in the separate art layer.
// Non-walkable cells are solid, including the exterior between campus and arena.
const ROWS = [
  '##S...###', // north: entrance to winding loop
  '#..##...#',
  '#.###.#.#',
  '#.......#',
  '###...###', // central plaza
  '###...###',
  '#...#...#', // western branch ends; east opens into boss court
  '#.###.B.#',
  '####E.###', // south: exit
];
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const DEFAULT_CELL = 4.6;
const HEDGE_COARSE = .34;
const EPS = 1e-7;
const SPAWN_PAD = .025;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const finitePoint = p => p != null && Number.isFinite(p.x) && Number.isFinite(p.z);
const point = (x, z) => ({ x, z });

function intersectsDisc(p, rect, r) {
  const dx = p.x - clamp(p.x, rect.x0, rect.x1);
  const dz = p.z - clamp(p.z, rect.z0, rect.z1);
  return dx * dx + dz * dz < r * r - EPS;
}

function segmentIntersectsBox(a, b, w, r) {
  let lo = 0, hi = 1;
  // Conservative square inflation rigorously encloses the swept actor disc.
  for (const [o, d, min, max] of [[a.x, b.x - a.x, w.x0 - r, w.x1 + r], [a.z, b.z - a.z, w.z0 - r, w.z1 + r]]) {
    if (Math.abs(d) < EPS) {
      if (o < min || o > max) return false;
    } else {
      const f = (min - o) / d, g = (max - o) / d;
      lo = Math.max(lo, Math.min(f, g));
      hi = Math.min(hi, Math.max(f, g));
      if (lo > hi) return false;
    }
  }
  return lo <= hi;
}

export function makeStoryMaze(THREE, ROWS, CELL = DEFAULT_CELL, boundary) {
const HALF = CELL / 2;
// Wall half-thickness: sized for 4.6-unit cells; fine painted grids (1.4) would lose a whole
// one-cell corridor to it (2 x .34 + a .5 hero radius > 1.4), so keep it thin there.
const HEDGE = CELL < 3 ? .08 : HEDGE_COARSE;
const CENTRE = Math.floor(ROWS.length / 2);
const world = index => (index - CENTRE) * CELL;
const grid = x => Math.floor((x + CENTRE * CELL + HALF) / CELL);
const nodeId = (x, z) => z * ROWS.length + x;
const inside = (x, z) => x >= 0 && z >= 0 && x < ROWS.length && z < ROWS.length;
const walkable = (x, z) => inside(x, z) && ROWS[z][x] !== '#';

  const group = new THREE.Group();
  group.name = 'Sunny Campus | maze collision anchor';
  const nodes = [];
  const byId = new Map();
  const walls = [];
  const cellWalls = new Map(); // walls owned by each walkable cell, for local queries
  let start, exit, boss;
  for (let row = 0; row < ROWS.length; row++) {
    for (let col = 0; col < ROWS.length; col++) {
      if (!walkable(col, row)) continue;
      const x = world(col), z = world(row), kind = ROWS[row][col];
      const edges = DIRS.map(([dx, dz]) => walkable(col + dx, row + dz));
      const node = { x, z, col, row, kind, edges };
      byId.set(nodeId(col, row), nodes.length);
      nodes.push(node);
      if (kind === 'S') start = point(x, z);
      if (kind === 'E') exit = point(x, z);
      if (kind === 'B') boss = point(x, z);
      for (let i = 0; i < 4; i++) {
        if (edges[i]) continue;
        const [dx, dz] = DIRS[i];
        const cx = x + HALF * dx, cz = z + HALF * dz;
        const sx = dx ? HEDGE : HALF + HEDGE, sz = dz ? HEDGE : HALF + HEDGE;
        const w = { x0: cx - sx, x1: cx + sx, z0: cz - sz, z1: cz + sz };
        walls.push(w);
        const id = nodeId(col, row);
        if (!cellWalls.has(id)) cellWalls.set(id, []);
        cellWalls.get(id).push(w);
      }
    }
  }
  const walkCells = nodes.map(({x, z, row, col, kind}) => ({ x, z, row, col, kind }));
  const minX = Math.min(...nodes.map(p => p.x)) - HALF;
  const maxX = Math.max(...nodes.map(p => p.x)) + HALF;
  const minZ = Math.min(...nodes.map(p => p.z)) - HALF;
  const maxZ = Math.max(...nodes.map(p => p.z)) + HALF;
  const bounds = { minX, maxX, minZ, maxZ, x0: minX, x1: maxX, z0: minZ, z1: maxZ };
  const obstaclesByCell = new Map();
  for (const node of nodes) {
    // Radius 1.5 bosses and their flow margin can intersect only nearby edges.
    obstaclesByCell.set(nodeId(node.col, node.row), walls.filter(w =>
      w.x0 < node.x + CELL * 1.3 && w.x1 > node.x - CELL * 1.3 &&
      w.z0 < node.z + CELL * 1.3 && w.z1 > node.z - CELL * 1.3));
  }
  // Walls that can touch a disc of radius r around cell (col,row): owners lie within r+HEDGE+HALF.
  function wallsAround(col, row, r, into) {
    const k = Math.ceil((r + HEDGE + HALF) / CELL);
    for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) {
      const list = cellWalls.get(nodeId(col + dx, row + dz));
      if (list && inside(col + dx, row + dz)) for (const w of list) into.add(w);
    }
    return into;
  }
  const blocked = (p, radius = .2) => {
    if (!finitePoint(p)) return true;
    if (boundary) return boundary.blocked(p,radius);
    const col = grid(p.x), row = grid(p.z);
    if (!walkable(col, row)) return true;
    const r = Math.max(.001, Number.isFinite(radius) ? radius : .2);
    if (r <= CELL * .8) return obstaclesByCell.get(nodeId(col, row)).some(w => intersectsDisc(p, w, r));
    for (const w of wallsAround(col, row, r, new Set())) if (intersectsDisc(p, w, r)) return true;
    return false;
  };
  // Walk the segment in half-cell steps: any solid cell on the way blocks it; otherwise test only
  // the walls near the visited cells (instead of every wall on the map).
  const lineClear = (a, b, r = .2) => {
    if (!finitePoint(a) || !finitePoint(b) || blocked(a, r) || blocked(b, r)) return false;
    if (boundary) return boundary.lineClear(a,b,r);
    const rr = Math.max(0, r) + EPS;
    const len = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(1, Math.ceil(len / (CELL * .5)));
    const seen = new Set(), near = new Set();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, col = grid(a.x + (b.x - a.x) * t), row = grid(a.z + (b.z - a.z) * t);
      if (!walkable(col, row)) return false;
      const id = nodeId(col, row);
      if (seen.has(id)) continue;
      seen.add(id);
      wallsAround(col, row, rr, near);
    }
    for (const w of near) if (segmentIntersectsBox(a, b, w, rr)) return false;
    return true;
  };

  function nearestWalkable(pos, radius = .5) {
    const raw = finitePoint(pos) ? pos : start;
    const r = Math.max(.001, Number.isFinite(radius) ? radius : .5) + SPAWN_PAD;
    const y = Number.isFinite(pos?.y) ? pos.y : 0;
    if (!blocked(raw, r)) return new THREE.Vector3(raw.x, y, raw.z);
    let best = null, bestScore = Infinity;
    function offer(x, z) {
      const score = (x - raw.x) ** 2 + (z - raw.z) ** 2;
      if (score < bestScore && !blocked({x, z}, r - EPS)) {
        best = {x, z};
        bestScore = score;
      }
    }
    const tryNode = node => {
      const [east, south, west, north] = node.edges;
      const pad = HEDGE + r + EPS;
      const loX = node.x - HALF + (west ? EPS : pad);
      const hiX = node.x + HALF - (east ? EPS : pad);
      const loZ = node.z - HALF + (north ? EPS : pad);
      const hiZ = node.z + HALF - (south ? EPS : pad);
      if (loX <= hiX && loZ <= hiZ) {
        const x = clamp(raw.x, loX, hiX), z = clamp(raw.z, loZ, hiZ);
        offer(x, z);
        // At an inner corner a diagonal obstruction can make (x,z) invalid.
        // Approach the clamped target from this cell's clean centre, once per axis.
        offer(node.x, z);
        offer(x, node.z);
      }
      offer(node.x, node.z);
    };
    // Nearby cells first; the whole map only if nothing close is free.
    const gc = grid(raw.x), gr = grid(raw.z), K = Math.ceil((r + CELL) / CELL) + 2;
    for (let dz = -K; dz <= K; dz++) for (let dx = -K; dx <= K; dx++) {
      const i = byId.get(nodeId(gc + dx, gr + dz));
      if (i !== undefined && inside(gc + dx, gr + dz)) tryNode(nodes[i]);
    }
    // A point outside the searched ring could be closer than what the ring found: then scan all.
    if (!best || Math.sqrt(bestScore) > (K - 1) * CELL) for (const node of nodes) tryNode(node);
    return new THREE.Vector3(best?.x ?? start.x, y, best?.z ?? start.z);
  }

  function collide(p, r = .3) {
    if (!blocked(p, r)) return false;
    const q = nearestWalkable(p, r);
    p.x = q.x;
    p.z = q.z;
    return true;
  }

  // Movement must stay on the same side of an obstacle. nearestWalkable is for placement.
  function constrainMove(p, from, radius) {
    if ((p.x === from.x && p.z === from.z) || blocked(from, radius)) {
      collide(p, radius);
      return;
    }
    if (lineClear(from, p, radius)) return;
    const targetX = p.x, targetZ = p.z;
    let low = 0, high = 1;
    for (let i = 0; i < 10; i++) {
      const t = (low + high) / 2;
      p.x = from.x + (targetX - from.x) * t;
      p.z = from.z + (targetZ - from.z) * t;
      if (lineClear(from, p, radius)) low = t;
      else high = t;
    }
    p.x = from.x + (targetX - from.x) * low;
    p.z = from.z + (targetZ - from.z) * low;
    if (lineClear(p, point(targetX, p.z), radius)) p.x = targetX;
    if (lineClear(p, point(p.x, targetZ), radius)) p.z = targetZ;
  }

  const fields = new Map();
  const FINE = CELL < 3, SIGHT = 9; // fine (painted) grids limit sight tests to nearby nodes
  const FLOW_STEP = FINE ? CELL / 2 : 1 / 3; // fine maps rebuild their field per half cell
  let flowVersion = '', fieldTarget = start;
  function updateFlow(heroPos) {
    if (!finitePoint(heroPos)) return;
    const version = Math.round(heroPos.x / FLOW_STEP) + ',' + Math.round(heroPos.z / FLOW_STEP);
    if (version === flowVersion) return;
    flowVersion = version;
    fieldTarget = point(heroPos.x, heroPos.z);
  }
  function fieldFor(clearance) {
    let f = fields.get(clearance);
    if (!f) {
      const edges = nodes.map(node => DIRS.flatMap(([dx, dz], i) => {
        if (!node.edges[i]) return [];
        const index = byId.get(nodeId(node.col + dx, node.row + dz));
        return index !== undefined && lineClear(node, nodes[index], clearance) ? [index] : [];
      }));
      // Connected areas for this body size: a pocket wide enough for the hero can be cut off for a larger enemy.
      const area = new Int32Array(nodes.length).fill(-1);
      let areas = 0;
      for (let i = 0; i < nodes.length; i++) {
        if (area[i] >= 0) continue;
        const stack = [i]; area[i] = areas;
        while (stack.length) for (const j of edges[stack.pop()]) if (area[j] < 0) { area[j] = areas; stack.push(j); }
        areas++;
      }
      f = { edges, area, areas, reached: null, version: null, costs: [] };
      fields.set(clearance, f);
    }
    if (f.version !== flowVersion) {
      f.version = flowVersion;
      const target = nearestWalkable(fieldTarget, clearance + .04);
      const visited = new Uint8Array(nodes.length);
      // Fine maps: only nodes near the target seed the field by sight; the rest come from Dijkstra.
      f.costs = nodes.map(node => {
        const d = Math.hypot(node.x - target.x, node.z - target.z);
        return (!FINE || d < SIGHT) && lineClear(node, target, clearance) ? d : Infinity;
      });
      // Dijkstra with a binary heap (same result as the linear scan, O(E log N)).
      const reached = f.reached = new Uint8Array(f.areas);
      f.costs.forEach((c, i) => { if (Number.isFinite(c)) reached[f.area[i]] = 1; });
      // Cut-off areas head for their own point closest to the target instead of having no direction at all.
      const closest = new Map();
      nodes.forEach((node, i) => {
        if (reached[f.area[i]]) return;
        const d = Math.hypot(node.x - target.x, node.z - target.z), old = closest.get(f.area[i]);
        if (!old || d < old.d) closest.set(f.area[i], { i, d });
      });
      for (const { i, d } of closest.values()) f.costs[i] = d;
      const heap = [];
      const push = (c, i) => { heap.push([c, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r2 = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r2 < heap.length && heap[r2][0] < heap[m][0]) m = r2; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
      f.costs.forEach((c, i) => { if (Number.isFinite(c)) push(c, i); });
      while (heap.length) {
        const [c, best] = pop();
        if (visited[best] || c > f.costs[best]) continue;
        visited[best] = 1;
        for (const j of f.edges[best]) if (f.costs[best] + CELL < f.costs[j]) { f.costs[j] = f.costs[best] + CELL; push(f.costs[j], j); }
      }
    }
    return f;
  }
  function visibleNode(pos, f, margin, connected) {
    let selected = -1, best = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (!Number.isFinite(f.costs[i]) || !f.reached[f.area[i]] === connected) continue;
      const node = nodes[i], d = Math.hypot(node.x - pos.x, node.z - pos.z);
      if (FINE && d > SIGHT) continue; // fine maps: pick among nearby nodes only
      const score = d + 1.012 * f.costs[i];
      if (d > .05 && score < best && lineClear(pos, node, margin)) { selected = i; best = score; }
    }
    return selected;
  }
  // The node grid is too coarse for gaps barely wider than a body. Search a finer grid around it once per
  // spot for a way back to a connected node; null means this body really cannot get out.
  const escapes = new Map(), FINE_STEP = .25;
  function escapeFrom(pos, f, r) {
    const spot = (x, z) => Math.round(x / FINE_STEP) + ',' + Math.round(z / FINE_STEP);
    const key = spot(pos.x, pos.z) + '|' + r + '|' + f.reached.join('');
    if (escapes.has(key)) return escapes.get(key);
    const queue = [{ x: pos.x, z: pos.z, from: null }], seen = new Set([spot(pos.x, pos.z)]);
    let found = null;
    for (let k = 0; k < queue.length && k < 160 && !found; k++) {
      const at = queue[k];
      if (k && visibleNode(at, f, r, true) >= 0) { found = at; break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const next = { x: at.x + dx * FINE_STEP, z: at.z + dz * FINE_STEP, from: at }, id = spot(next.x, next.z);
        if (seen.has(id) || !lineClear(at, next, r)) continue;
        seen.add(id); queue.push(next);
      }
    }
    while (found?.from && !lineClear(pos, found, r)) found = found.from;
    if (escapes.size > 4000) escapes.clear();
    escapes.set(key, found);
    return found;
  }
  let steerReached = true; // false when the last steer() had no complete route for that body size
  function steer(pos, heroPos, out, r = .6) {
    steerReached = true;
    if (!finitePoint(pos) || !finitePoint(heroPos)) return out.set(0, 0, 0);
    if (blocked(pos, r)) {
      const p = nearestWalkable(pos, r);
      return out.set(p.x - pos.x, 0, p.z - pos.z).normalize();
    }
    updateFlow(heroPos);
    const aim = blocked(heroPos, r + .09) ? nearestWalkable(heroPos, r + .09) : heroPos;
    if (lineClear(pos, aim, r + .04)) return out.set(aim.x - pos.x, 0, aim.z - pos.z).normalize();
    const clearance = Math.ceil((r + .08) * 20) / 20;
    let f = fieldFor(clearance);
    let selected = visibleNode(pos, f, clearance, true);
    if (selected < 0) selected = visibleNode(pos, f, r, true);
    if (selected < 0) {
      // Hero or body sits past a gap tighter than the normal margin: route at the exact body size.
      const exact = fieldFor(r);
      selected = visibleNode(pos, exact, r, true);
      if (selected >= 0) f = exact;
    }
    if (selected < 0) {
      const exit = escapeFrom(pos, f, r);
      if (exit) return out.set(exit.x - pos.x, 0, exit.z - pos.z).normalize();
    }
    // A pocket this body can never leave: go to the pocket's nearest point.
    if (selected < 0) selected = visibleNode(pos, f, clearance, false);
    if (selected < 0) selected = visibleNode(pos, f, r, false);
    if (selected < 0) {
      steerReached = false;
      const recovery = nearestWalkable(pos, r + .15);
      out.set(recovery.x - pos.x, 0, recovery.z - pos.z);
      return (out.lengthSq() > 1e-6 ? out : out.set(aim.x - pos.x, 0, aim.z - pos.z)).normalize();
    }
    const target = nodes[selected];
    if (!f.reached[f.area[selected]]) {
      steerReached = false;
      // Already as near as this body can get: lean towards the hero and let the walls slide it.
      if (f.costs[selected] >= Math.hypot(aim.x - pos.x, aim.z - pos.z)) return out.set(aim.x - pos.x, 0, aim.z - pos.z).normalize();
    }
    return out.set(target.x - pos.x, 0, target.z - pos.z).normalize();
  }

  function dispose() {
    group.removeFromParent();
    fields.clear();
    escapes.clear();
  }

  return {
    group, walls, collide, constrainMove, blocked, lineClear, steer, updateFlow, dispose,
    get steerReached() { return steerReached; },
    cell: CELL, n: ROWS.length, walkCells, bounds, start, exit, boss, courtyard: point(0, 0),
    nearestWalkable, rows: ROWS.slice(),
  };
}
