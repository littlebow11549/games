// 盤面規則。cells[i] = { id, c: 顏色, k: 道具或炸彈種類 }；under[i] 是蓋在格子底下的物件，不隨水晶掉落。
// 點擊抵銷至少要幾顆相連才消得掉
export const TAP_MIN = 3;
export const TAP_CHAIN_LIMIT = 3; // includes the player action (wave 1)
export const POWER = { row: 1, col: 1, blast: 1, color: 1 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Board {
  constructor({ side, colors, mode, seed }) {
    Object.assign(this, { side, colors, mode, n: side * side, rand: rng(seed), nextId: 1 });
    this.under = Array(this.n).fill(null);
    this.cells = Array(this.n).fill(null);
    this.deal();
  }
  int(n) { return Math.floor(this.rand() * n); }
  gem(c = this.int(this.colors)) { return { id: this.nextId++, c, k: null }; }
  x(i) { return i % this.side; }
  y(i) { return Math.floor(i / this.side); }
  at(x, y) { return x < 0 || y < 0 || x >= this.side || y >= this.side ? -1 : y * this.side + x; }
  near(i) { const x = this.x(i), y = this.y(i); return [this.at(x, y - 1), this.at(x + 1, y), this.at(x, y + 1), this.at(x - 1, y)].filter(j => j >= 0); }

  deal() {
    let guard = 0;
    do {
      for (let i = 0; i < this.n; i++) {
        let g; do g = this.gem(); while (this.mode === 'swap' && this.wouldRun(i, g.c));
        this.cells[i] = g;
      }
    } while (this.mode !== 'recall' && !this.hint() && ++guard < 50);
  }
  wouldRun(i, c) {
    const x = this.x(i), same = j => this.cells[j]?.c === c;
    return (x > 1 && same(i - 1) && same(i - 2)) || (i >= 2 * this.side && same(i - this.side) && same(i - 2 * this.side));
  }
  // 寶物與地雷分散放，彼此不相鄰，地雷不放在角落（角落幾乎無法繞開）
  hide(kind, count) {
    const corner = i => (this.x(i) % (this.side - 1) === 0) && (this.y(i) % (this.side - 1) === 0);
    const put = strict => {
      const free = [...Array(this.n).keys()].filter(i => !this.under[i] && !(kind === 'mine' && corner(i)) && !(strict && this.near(i).some(j => this.under[j])));
      if (!free.length) return false;
      this.under[free[this.int(free.length)]] = kind; return true;
    };
    for (let k = 0; k < count; k++) if (!put(true)) put(false);
  }
  // 冰封：不能點也不能換，旁邊消除一次才解凍。上鎖的寶物要在同一格消兩次。
  freeze(count) {
    const free = [...this.cells.keys()];
    while (count > 0 && free.length) { const i = free.splice(this.int(free.length), 1)[0], g = this.cells[i]; if (this.near(i).some(j => this.cells[j].ice)) continue; g.ice = true; if (this.hint()) count--; else g.ice = false; }
  }
  lock(count) { const at = [...this.under.keys()].filter(i => this.under[i] === 'treasure'); while (count-- > 0 && at.length) this.under[at.splice(this.int(at.length), 1)[0]] = 'locked'; }
  free(i) { const g = this.cells[i]; return g && g.c >= 0 && !g.ice ? g.c : -1; }

  group(i) {
    const c = this.free(i); if (c < 0) return [];
    const seen = new Set([i]), todo = [i];
    while (todo.length) for (const j of this.near(todo.pop())) if (!seen.has(j) && this.free(j) === c) { seen.add(j); todo.push(j); }
    return [...seen];
  }
  // Snapshot connected component identity before a player/wave clears the board.
  // Every free ordinary gem has a stable id; ice and special powers are excluded.
  tapSnapshot() {
    const groupOf = new Map(), seen = new Set();
    for (let i = 0; i < this.n; i++) {
      if (seen.has(i) || this.free(i) < 0) continue;
      const cells = this.group(i), key = this.cells[i].id;
      for (const j of cells) { seen.add(j); groupOf.set(this.cells[j].id, key); }
    }
    return groupOf;
  }
  // Only a newly connected component of >=3 with a falling/fresh gem qualifies.
  // A whole old group shifting down intact or an unrelated existing group does not.
  tapMatches(before, drops) {
    const moved = new Set(drops.map(d => d.g.id)), seen = new Set(), out = [];
    for (let i = 0; i < this.n; i++) {
      if (seen.has(i) || this.free(i) < 0) continue;
      const cells = this.group(i); cells.forEach(j => seen.add(j));
      if (cells.length < TAP_MIN) continue;
      const ids = cells.map(j => this.cells[j].id);
      if (!ids.some(id => moved.has(id))) continue;
      const first = before.get(ids[0]);
      if (first !== undefined && ids.every(id => before.get(id) === first)) continue;
      out.push({ c: this.cells[i].c, cells, make: null });
    }
    return out;
  }
  runs() {
    const S = this.side, out = [];
    const scan = (start, step) => {
      let from = 0;
      for (let p = 1; p <= S; p++) {
        const c = this.free(start + from * step);
        if (p < S && c >= 0 && this.free(start + p * step) === c) continue;
        if (c >= 0 && p - from >= 3) out.push({ c, dir: step === 1 ? 'row' : 'col', cells: Array.from({ length: p - from }, (_, q) => start + (from + q) * step) });
        from = p;
      }
    };
    for (let k = 0; k < S; k++) { scan(k * S, 1); scan(k, S); }
    return out;
  }
  // 相交的連線併成一組，並決定留下哪種道具
  matches(prefer = []) {
    const sets = [];
    for (const r of this.runs()) {
      const hit = sets.filter(s => s.c === r.c && r.cells.some(i => s.cells.has(i)));
      const one = { c: r.c, cells: new Set(r.cells), runs: [r] };
      for (const s of hit) { s.cells.forEach(i => one.cells.add(i)); one.runs.push(...s.runs); sets.splice(sets.indexOf(s), 1); }
      sets.push(one);
    }
    return sets.map(s => {
      const long = Math.max(...s.runs.map(r => r.cells.length)), cross = new Set(s.runs.map(r => r.dir)).size > 1;
      const k = long >= 5 ? 'color' : cross ? 'blast' : long === 4 ? (s.runs[0].dir === 'row' ? 'row' : 'col') : null;
      const cells = [...s.cells];
      return { c: s.c, cells, make: k && { k, i: prefer.find(i => s.cells.has(i)) ?? cells[Math.floor(cells.length / 2)] } };
    });
  }
  static tapPower(size, rand) { return size >= 9 ? 'color' : size >= 7 ? 'blast' : size >= 5 ? (rand() < .5 ? 'row' : 'col') : null; }

  reach(i, k, color) {
    const x = this.x(i), y = this.y(i), out = [];
    for (let j = 0; j < this.n; j++) {
      const dx = Math.abs(this.x(j) - x), dy = Math.abs(this.y(j) - y);
      if (j === i || (k === 'row' && !dy) || (k === 'col' && !dx) || (k === 'blast' && (Math.max(dx, dy) <= 1 || dx + dy === 2)) || (k === 'color' && this.cells[j]?.c === color)) out.push(j);
    }
    return out;
  }
  topColor() {
    const n = Array(this.colors).fill(0); for (const g of this.cells) if (g?.c >= 0) n[g.c]++;
    return n.indexOf(Math.max(...n));
  }
  // 引爆一到多個道具，碰到的其他道具一起引爆
  fire(starts, color) {
    const hit = new Set(), beams = [], todo = [...starts], fired = new Set();
    while (todo.length) {
      const i = todo.shift(), g = this.cells[i]; if (!g || fired.has(i)) continue;
      fired.add(i);
      const c = g.k === 'color' ? (starts.includes(i) && color != null && color >= 0 ? color : this.topColor()) : null;
      beams.push({ i, k: g.k, c });
      for (const j of this.reach(i, g.k, c)) { hit.add(j); if (POWER[this.cells[j]?.k] && !fired.has(j)) todo.push(j); }
    }
    return { cells: [...hit], beams };
  }
  // how：'own' 玩家親手消除、'power' 道具、'chain' 掉落連鎖。只有 'own' 會踩到地雷。
  clear(cells, how, make) {
    const out = { gone: [], treasures: [], mines: [], disarmed: [], defused: [], thawed: [], unlocked: [], made: null };
    const set = new Set(cells);
    for (const i of cells) for (const j of this.near(i)) {
      if (this.cells[j]?.k === 'bomb') set.add(j);
      if (this.cells[j]?.ice && !set.has(j)) { this.cells[j].ice = false; out.thawed.push(j); }
    }
    for (const i of set) {
      const g = this.cells[i]; if (!g) continue;
      out.gone.push({ i, g });
      if (g.k === 'bomb') out.defused.push(i);
      this.cells[i] = null;
      if (g.k === 'bomb') continue;
      if (this.under[i] === 'treasure') { out.treasures.push(i); this.under[i] = null; }
      else if (this.under[i] === 'locked') { out.unlocked.push(i); this.under[i] = 'treasure'; }
      else if (this.under[i] === 'mine' && how !== 'chain') { (how === 'own' ? out.mines : out.disarmed).push(i); this.under[i] = null; }
    }
    if (make) { this.cells[make.i] = { id: this.nextId++, c: -1, k: make.k }; out.made = make; }
    return out;
  }
  fall() {
    const drops = [];
    for (let x = 0; x < this.side; x++) {
      let to = this.side - 1;
      for (let y = this.side - 1; y >= 0; y--) {
        const g = this.cells[this.at(x, y)]; if (!g) continue;
        if (y !== to) { this.cells[this.at(x, to)] = g; this.cells[this.at(x, y)] = null; drops.push({ g, i: this.at(x, to), from: y, rows: to - y }); }
        to--;
      }
      for (let y = to; y >= 0; y--) { const g = this.gem(); this.cells[this.at(x, y)] = g; drops.push({ g, i: this.at(x, y), from: y - to - 1, rows: to + 1, fresh: true }); }
    }
    return drops;
  }
  addBomb(seconds) {
    const inner = [...Array(this.n).keys()].filter(i => this.cells[i] && !this.cells[i].k && !this.cells[i].ice && this.near(i).every(j => this.cells[j]?.k !== 'bomb'));
    if (!inner.length) return -1;
    const i = inner[this.int(inner.length)];
    this.cells[i] = { id: this.nextId++, c: -1, k: 'bomb', t: seconds, max: seconds }; return i;
  }
  swap(a, b) { const t = this.cells[a]; this.cells[a] = this.cells[b]; this.cells[b] = t; }
  canSwap(a, b) {
    const A = this.cells[a], B = this.cells[b];
    if (!A || !B || A.k === 'bomb' || B.k === 'bomb' || A.ice || B.ice || !this.near(a).includes(b)) return false;
    if (POWER[A.k] || POWER[B.k]) return true;
    this.swap(a, b); const ok = this.runs().length > 0; this.swap(a, b); return ok;
  }
  moves() {
    const out = [];
    for (let i = 0; i < this.n; i++) if (POWER[this.cells[i]?.k]) out.push({ type: 'power', cells: [i] });
    if (this.mode === 'tap') {
      const seen = new Set();
      for (let i = 0; i < this.n; i++) if (!seen.has(i)) { const g = this.group(i); g.forEach(j => seen.add(j)); if (g.length >= TAP_MIN) out.push({ type: 'group', cells: g }); }
    } else for (let i = 0; i < this.n; i++) for (const j of [this.at(this.x(i) + 1, this.y(i)), this.at(this.x(i), this.y(i) + 1)]) {
      if (j < 0 || POWER[this.cells[i]?.k] || POWER[this.cells[j]?.k] || !this.canSwap(i, j)) continue;
      this.swap(i, j); const own = this.matches([i, j]).flatMap(m => m.cells); this.swap(i, j);
      out.push({ type: 'swap', cells: [i, j], own });
    }
    return out;
  }
  hint() { const m = this.moves(); return m.length ? m[0] : null; }
  shuffle() {
    const spots = [...Array(this.n).keys()].filter(i => this.free(i) >= 0);
    for (let t = 0; t < 60; t++) {
      const gems = spots.map(i => this.cells[i]);
      for (let k = gems.length - 1; k > 0; k--) { const j = this.int(k + 1); [gems[k], gems[j]] = [gems[j], gems[k]]; }
      spots.forEach((i, k) => { this.cells[i] = gems[k]; });
      if (this.hint() && (this.mode !== 'swap' || !this.runs().length)) return true;
    }
    for (const i of spots) this.cells[i] = null;
    for (const i of spots) { let g; do g = this.gem(); while (this.mode === 'swap' && this.wouldRun(i, g.c)); this.cells[i] = g; }
    return !!this.hint();
  }
  rotateIndex(i) { return this.at(this.side - 1 - this.y(i), this.x(i)); }
  rotate() {
    const c = Array(this.n), u = Array(this.n);
    for (let i = 0; i < this.n; i++) { c[this.rotateIndex(i)] = this.cells[i]; u[this.rotateIndex(i)] = this.under[i]; }
    this.cells = c; this.under = u;
  }
  // 記憶關的亮燈序列：不重複同一格，兩色時保證目標色至少兩顆
  sequence(length, two) {
    const pool = [...Array(this.n).keys()], out = [];
    for (let k = 0; k < length; k++) out.push({ i: pool.splice(this.int(pool.length), 1)[0], tone: 0 });
    if (two) { const want = Math.ceil(length / 2); const idx = out.map((_, k) => k); for (let k = 0; k < length - want; k++) out[idx.splice(this.int(idx.length), 1)[0]].tone = 1; }
    return out;
  }
}

export class Combo {
  constructor() { this.n = 0; this.last = null; this.left = 0; this.frenzy = 0; }
  static WINDOW = 6; static FULL = 10; static FRENZY = 8;
  hit(color) {
    if (this.frenzy > 0) return false;
    this.n += this.n && color != null && color === this.last ? 2 : 1;
    this.last = color; this.left = Combo.WINDOW;
    if (this.n < Combo.FULL) return false;
    this.n = 0; this.last = null; this.frenzy = Combo.FRENZY; return true;
  }
  break() { this.n = 0; this.last = null; this.left = 0; }
  tick(dt) {
    if (this.frenzy > 0) { this.frenzy = Math.max(0, this.frenzy - dt); return this.frenzy === 0 ? 'end' : null; }
    if (this.n && (this.left -= dt) <= 0) { this.break(); return 'lost'; }
    return null;
  }
}

export const clearScore = (size, chain = 1, frenzy = false) => Math.round((size * 10 + Math.max(0, size - 3) * 15) * (1 + (chain - 1) * .5)) * (frenzy ? 2 : 1);
export const stars = (score, marks) => 1 + (score >= marks[0] ? 1 : 0) + (score >= marks[1] ? 1 : 0);
