// 盤面畫布：水晶、蓋住的物件、道具與特效。只在有東西在動時才重畫。
import { POWER } from './rules.js';
const A = '../assets/runtime/pic/';
// 圖集 4×3 裡挑六顆：外形各不相同，不靠顏色也分得出
const ATLAS = [0, 7, 5, 6, 2, 11];
export const TINT = ['#3cb4ff', '#ff62ad', '#9be22f', '#ff8a2a', '#b06bff', '#e6f3ff'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t, back: t => { const s = 1.4; t -= 1; return t * t * ((s + 1) * t + s) + 1; }, drop: t => t < .78 ? (t / .78) ** 2 : 1 - .05 * Math.sin((t - .78) / .22 * Math.PI) };
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });

export class View {
  constructor(canvas) { Object.assign(this, { canvas, g: canvas.getContext('2d'), sprites: new Map(), parts: [], fx: [], texts: [], tweens: [], shake: 0, flash: true, turn: 0, dirty: true, cover: 1, dim: 0, lit: new Map(), marks: new Map() }); this.frame = this.frame.bind(this); requestAnimationFrame(this.frame); }
  async load() {
    const [gems, fx] = await Promise.all([load(A + 'gems/memory_crash_ui04_gems_01.webp'), load(A + 'memory_crash_fx02_fx_01.webp')]);
    this.fxArt = fx;
    // 去掉每格空白，讓各顆水晶在格子裡看起來一樣大
    this.art = ATLAS.map(n => {
      const c = document.createElement('canvas'), w = gems.width / 4, h = gems.height / 3; c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(gems, (n % 4) * w, Math.floor(n / 4) * h, w, h, 0, 0, w, h);
      const d = g.getImageData(0, 0, c.width, c.height).data; let l = c.width, t = c.height, r = 0, b = 0;
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
      return { c, l, t, w: r - l, h: b - t };
    });
  }
  bind(board) { this.board = board; this.sprites.clear(); this.parts = []; this.fx = []; this.texts = []; this.lit.clear(); this.marks.clear(); this.turn = 0; this.cursor = -1; this.sel = -1; this.hintCells = null; this.resize(); this.sync(); }
  resize() {
    const r = this.canvas.getBoundingClientRect(); if (!r.width || !this.board) return;
    const dpr = Math.min(2, devicePixelRatio || 1); this.dpr = dpr; this.size = r.width; this.canvas.width = this.canvas.height = Math.round(r.width * dpr);
    this.pad = r.width * .022; this.cell = (r.width - this.pad * 2) / this.board.side;
    this.baked = this.art.map(a => { const s = Math.ceil(this.cell * dpr * 1.15), base = document.createElement('canvas'); base.width = base.height = s; const g = base.getContext('2d'); g.imageSmoothingQuality = 'high'; const k = Math.min(s * .74 / a.w, s * .74 / a.h); g.drawImage(a.c, a.l, a.t, a.w, a.h, (s - a.w * k) / 2, (s - a.h * k) / 2, a.w * k, a.h * k); const dim = document.createElement('canvas'); dim.width = dim.height = s; const d = dim.getContext('2d'); d.drawImage(base, 0, 0); d.globalCompositeOperation = 'source-atop'; d.fillStyle = 'rgba(8,20,52,.62)'; d.fillRect(0, 0, s, s); return { base, dim }; });
    this.dirty = true;
  }
  cx(i) { return this.pad + (this.board.x(i) + .5) * this.cell; }
  cy(i) { return this.pad + (this.board.y(i) + .5) * this.cell; }
  hit(ev) { const r = this.canvas.getBoundingClientRect(), x = Math.floor((ev.clientX - r.left - this.pad) / this.cell), y = Math.floor((ev.clientY - r.top - this.pad) / this.cell); return this.board ? this.board.at(x, y) : -1; }
  sync() { this.board.cells.forEach((c, i) => { if (c && !this.sprites.has(c.id)) this.sprites.set(c.id, { c, x: this.board.x(i), y: this.board.y(i), s: 1, a: 1 }); }); this.dirty = true; }
  spot(i) { return this.sprites.get(this.board.cells[i]?.id); }

  tween(o, to, ms, e = 'out', delay = 0) { return new Promise(ok => { this.tweens.push({ o, from: null, to, ms: Math.max(1, ms), e: ease[e], t: -delay, ok }); }); }
  wait(ms) { return new Promise(ok => this.tweens.push({ o: {}, from: {}, to: {}, ms, e: ease.out, t: 0, ok })); }
  async deal() { const all = []; this.sprites.forEach(s => { const y = s.y; s.y = y - 7; s.a = 1; all.push(this.tween(s, { y }, 420, 'drop', s.x * 28 + (6 - y) * 26)); }); await Promise.all(all); }
  async swap(a, b, back) {
    const A = this.spot(a), B = this.spot(b), ax = this.board.x(a), ay = this.board.y(a), bx = this.board.x(b), by = this.board.y(b);
    A.top = 1; await Promise.all([this.tween(A, { x: bx, y: by }, 130), this.tween(B, { x: ax, y: ay }, 130)]);
    if (back) await Promise.all([this.tween(A, { x: ax, y: ay }, 130), this.tween(B, { x: bx, y: by }, 130)]); A.top = 0;
  }
  press(i) { const s = this.spot(i); if (s) { s.s = .86; this.tween(s, { s: 1 }, 180, 'back'); } }
  nope(cells) { for (const i of cells) { const s = this.spot(i); if (!s) continue; const x = this.board.x(i); s.x = x - .07; this.tween(s, { x: x + .07 }, 60).then(() => this.tween(s, { x }, 80)); } }
  async pop(gone, from) {
    const all = [], [fx, fy] = from != null ? [this.board.x(from), this.board.y(from)] : [0, 0];
    for (const { i, g } of gone) {
      const s = this.sprites.get(g.id); if (!s) continue;
      const d = from != null ? Math.min(160, Math.hypot(s.x - fx, s.y - fy) * 24) : 0;
      all.push(this.tween(s, { s: 1.18 }, 60, 'out', d).then(() => { this.burst(i, g.c >= 0 ? TINT[g.c] : '#ffd76a', gone.length > 12 ? 4 : 7); return this.tween(s, { s: .2, a: 0 }, 110, 'in'); }).then(() => this.sprites.delete(g.id)));
    }
    await Promise.all(all);
  }
  born(i) { this.sync(); const s = this.spot(i); if (s) { s.s = .2; this.tween(s, { s: 1 }, 260, 'back'); this.ring(i, '#fff', 1.1); } }
  async fall(drops) { await Promise.all(drops.map(d => { let s = this.sprites.get(d.g.id); if (!s) { s = { c: d.g, x: this.board.x(d.i), y: d.from, s: 1, a: 1 }; this.sprites.set(d.g.id, s); } return this.tween(s, { y: this.board.y(d.i) }, 150 + Math.sqrt(d.rows) * 105, 'drop'); })); }
  async reshuffle() { const all = []; this.board.cells.forEach((c, i) => { let s = this.sprites.get(c.id); if (!s) { s = { c, x: this.board.x(i), y: this.board.y(i), s: 0, a: 1 }; this.sprites.set(c.id, s); } all.push(this.tween(s, { x: this.board.x(i), y: this.board.y(i), s: 1 }, 380)); }); const live = new Set(this.board.cells.map(c => c.id)); for (const id of [...this.sprites.keys()]) if (!live.has(id)) this.sprites.delete(id); await Promise.all(all); }
  // 旋轉時水晶繞盤心走，本身保持直立
  async rotate(commit) { const o = { turn: 0 }; this.turning = o; await this.tween(o, { turn: 1 }, reduced.matches ? 200 : 900, 'out'); this.turning = null; commit(); this.board.cells.forEach((c, i) => { const s = this.sprites.get(c.id); s.x = this.board.x(i); s.y = this.board.y(i); }); this.dirty = true; }
  coverTo(v, ms = 380) { return this.tween(this, { cover: v }, ms); }
  dimTo(v, ms = 240) { return this.tween(this, { dim: v }, ms); }
  light(i, tone, on) { on ? this.lit.set(i, tone) : this.lit.delete(i); this.dirty = true; }

  burst(i, color, n) { if (reduced.matches) n = 2; if (this.parts.length > 160) return; for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, v = this.cell * (1.6 + Math.random() * 3.4); this.parts.push({ x: this.cx(i), y: this.cy(i), vx: Math.cos(a) * v, vy: Math.sin(a) * v - this.cell, life: 1, d: 1.7 + Math.random(), r: this.cell * (.05 + Math.random() * .07), color, rot: a }); } }
  ring(i, color, size = 1.6) { this.fx.push({ type: 'ring', x: this.cx(i), y: this.cy(i), size, color, t: 0, ms: 340 }); }
  beam(b) { this.fx.push({ type: b.k, i: b.i, x: this.cx(b.i), y: this.cy(b.i), c: b.c, t: 0, ms: b.k === 'color' ? 420 : 320, to: b.k === 'color' ? this.board.cells.flatMap((g, i) => g?.c === b.c ? [[this.cx(i), this.cy(i)]] : []) : null }); }
  art2(i, n, size, ms = 380) { this.fx.push({ type: 'art', x: this.cx(i), y: this.cy(i), n, size, t: 0, ms }); }
  say(i, text, color = '#fff', big = 1) { this.texts.push({ lift: Math.max(0, Math.min(.7, (this.cy(i) - this.cell * .32) / this.cell)), x: Math.min(this.size - this.cell, Math.max(this.cell, this.cx(i))), y: this.cy(i), text, color, big, t: 0 }); }
  mark(i, kind) { this.marks.set(i, { kind, t: 0 }); this.dirty = true; }
  // 出招起手與狂熱開場，舊特效沒有這兩段
  cast() { return Promise.resolve(); }
  ignite() {}
  at(i, fn) { fn(); }
  kick(v) { if (!reduced.matches) this.shake = Math.max(this.shake, v); }

  frame(now) {
    requestAnimationFrame(this.frame);
    let dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now; if (this.hold > 0) { this.hold -= dt * 1000; dt *= .12; }
    if (!this.board || !this.baked || this.paused) return;
    const live = this.tweens.length || this.parts.length || this.fx.length || this.texts.length || this.shake > .01 || this.lit.size || this.hintCells || this.frenzy || this.sel >= 0 || this.board.cells.some(c => c?.k);
    for (const w of [...this.tweens]) { w.t += dt * 1000; if (w.t < 0) continue; w.from ||= Object.fromEntries(Object.keys(w.to).map(k => [k, w.o[k]])); const t = Math.min(1, w.t / w.ms), e = w.e(t); for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * e; if (t === 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.ok(); } }
    if (!live && !this.dirty) return;
    this.dirty = false; this.time = now / 1000; this.draw(dt);
  }
  draw(dt) {
    const { g, dpr, size, cell, board: b } = this, T = this.time;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
    if (this.shake > .01) { g.translate((Math.random() - .5) * this.shake * 14, (Math.random() - .5) * this.shake * 14); this.shake *= Math.exp(-9 * dt); }
    const P = 1 - this.cover;
    for (let i = 0; i < b.n; i++) {
      const x = this.pad + b.x(i) * cell, y = this.pad + b.y(i) * cell, m = 1.5;
      g.fillStyle = (b.x(i) + b.y(i)) % 2 ? '#14306a' : '#102757'; g.beginPath(); g.roundRect(x + m, y + m, cell - m * 2, cell - m * 2, cell * .17); g.fill();
      if (this.marks.has(i)) { g.fillStyle = this.marks.get(i).kind === 'mine' ? '#5a1838' : '#5b4712'; g.fill(); }
    }
    if (this.hintCells) { g.lineWidth = 3; g.strokeStyle = `rgba(255,225,120,${.45 + .4 * Math.sin(T * 5)})`; for (const i of this.hintCells) { g.beginPath(); g.roundRect(this.cx(i) - cell * .46, this.cy(i) - cell * .46, cell * .92, cell * .92, cell * .17); g.stroke(); } }
    const mid = (b.side - 1) / 2, order = [...this.sprites.values()].sort((p, q) => (p.top || 0) - (q.top || 0));
    g.save(); g.beginPath(); g.rect(-20, this.pad - 1, size + 40, size); g.clip();
    for (const s of order) {
      let sx = s.x, sy = s.y; if (this.turning) { const a = this.turning.turn * Math.PI / 2, dx = sx - mid, dy = sy - mid; sx = mid + dx * Math.cos(a) - dy * Math.sin(a); sy = mid + dx * Math.sin(a) + dy * Math.cos(a); }
      if (sy < -1) continue;
      const i = b.at(Math.round(s.x), Math.round(s.y)), hid = P > .01 && b.under[i], lit = this.lit.has(i);
      const x = this.pad + (sx + .5) * cell, y = this.pad + (sy + .5) * cell; let k = s.s * (lit ? 1.12 : 1); if (this.sel === i && !s.top) k *= 1.06 + .03 * Math.sin(T * 8);
      g.globalAlpha = Math.max(0, s.a) * (hid ? 1 - P * .9 : P > .01 ? 1 - P * .55 : 1);
      if (s.c.k === 'bomb') this.bomb(x, y, k, s.c, T); else if (POWER[s.c.k]) this.power(x, y, k, s.c.k, T);
      else { const art = this.baked[s.c.c], w = cell * 1.15 * k; if (this.dim > 0 && !lit) { g.drawImage(art.base, x - w / 2, y - w / 2, w, w); g.globalAlpha *= this.dim; g.drawImage(art.dim, x - w / 2, y - w / 2, w, w); } else g.drawImage(art.base, x - w / 2, y - w / 2, w, w); }
      if (s.c.ice) this.ice(x, y, cell * .46 * k);
      g.globalAlpha = 1;
    }
    g.restore();
    for (const [i, tone] of this.lit) { g.lineWidth = Math.max(3, cell * .08); g.strokeStyle = tone ? '#5fe3ff' : '#ffd24a'; g.shadowColor = g.strokeStyle; g.shadowBlur = 12 * dpr; g.beginPath(); tone ? g.arc(this.cx(i), this.cy(i), cell * .45, 0, 7) : g.roundRect(this.cx(i) - cell * .45, this.cy(i) - cell * .45, cell * .9, cell * .9, cell * .16); g.stroke(); g.shadowBlur = 0; }
    if (P > .01) for (let i = 0; i < b.n; i++) if (b.under[i]) this.item(this.cx(i), this.cy(i), b.under[i], P, T);
    for (const [i, m] of this.marks) { m.t += dt; this.item(this.cx(i), this.cy(i), m.kind, Math.min(1, m.t * 6), T); }
    if (this.cursor >= 0) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.roundRect(this.cx(this.cursor) - cell * .47, this.cy(this.cursor) - cell * .47, cell * .94, cell * .94, cell * .17); g.stroke(); }
    this.drawFx(dt); this.drawTexts(dt);
  }
  ice(x, y, r) {
    const g = this.g, f = g.createLinearGradient(x - r, y - r, x + r, y + r); f.addColorStop(0, '#ffffffd0'); f.addColorStop(.35, '#a9e6ff80'); f.addColorStop(1, '#5fbcf0b0');
    g.fillStyle = f; g.strokeStyle = '#eafaff'; g.lineWidth = Math.max(2, r * .11); g.beginPath(); g.roundRect(x - r, y - r, r * 2, r * 2, r * .3); g.fill(); g.stroke();
    g.lineWidth = Math.max(1.5, r * .07); g.beginPath(); g.moveTo(x - r * .7, y + r * .1); g.lineTo(x - r * .2, y - r * .2); g.lineTo(x + r * .1, y - r * .75); g.moveTo(x - r * .2, y - r * .2); g.lineTo(x + r * .25, y + r * .2); g.lineTo(x + r * .75, y + r * .1); g.moveTo(x + r * .25, y + r * .2); g.lineTo(x + r * .1, y + r * .75); g.stroke();
  }
  item(x, y, kind, a, T) {
    const g = this.g, r = this.cell * .36; g.save(); g.translate(x, y); g.scale(.6 + .4 * a, .6 + .4 * a); g.globalAlpha = a;
    if (kind !== 'mine') {
      g.fillStyle = '#7a4212'; g.strokeStyle = '#3b1c05'; g.lineWidth = r * .1; g.beginPath(); g.roundRect(-r, -r * .1, r * 2, r * .95, r * .12); g.fill(); g.stroke();
      g.fillStyle = '#a45f1c'; g.beginPath(); g.moveTo(-r, -r * .1); g.bezierCurveTo(-r, -r, r, -r, r, -r * .1); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffd24a'; g.fillRect(-r, -r * .2, r * 2, r * .2); g.fillRect(-r * .72, -r * .7, r * .18, r * 1.5); g.fillRect(r * .54, -r * .7, r * .18, r * 1.5); g.beginPath(); g.roundRect(-r * .22, -r * .3, r * .44, r * .5, r * .08); g.fill(); g.stroke();
      if (kind === 'locked') { g.lineWidth = r * .16; g.strokeStyle = '#eafaff'; g.beginPath(); g.arc(0, -r * .02, r * .3, Math.PI, 0); g.stroke(); g.fillStyle = '#2f8df0'; g.lineWidth = r * .1; g.beginPath(); g.roundRect(-r * .48, -r * .04, r * .96, r * .76, r * .14); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, r * .26, r * .13, 0, 7); g.fill(); g.fillRect(-r * .05, r * .28, r * .1, r * .24); }
    } else {
      g.fillStyle = '#ff3b5c'; g.strokeStyle = '#fff'; g.lineWidth = r * .1; g.beginPath(); for (let k = 0; k < 16; k++) { const q = k % 2 ? r * .66 : r * 1.02, t = k / 16 * 6.283; g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.closePath(); g.fill(); g.stroke();
      g.lineWidth = r * .2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .26, -r * .26); g.lineTo(r * .26, r * .26); g.moveTo(r * .26, -r * .26); g.lineTo(-r * .26, r * .26); g.stroke();
    }
    g.restore();
  }
  power(x, y, k, kind, T) {
    const g = this.g, r = this.cell * .39 * k; g.save(); g.translate(x, y);
    const f = g.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r);
    const col = kind === 'color' ? ['#fff', '#d9c9ff', '#6a4be0'] : kind === 'blast' ? ['#fff4c4', '#ffb12b', '#c14a00'] : ['#fff', '#7fe9ff', '#0a78c9'];
    f.addColorStop(0, col[0]); f.addColorStop(.5, col[1]); f.addColorStop(1, col[2]); g.fillStyle = f; g.strokeStyle = '#fff'; g.lineWidth = r * .1;
    g.beginPath(); kind === 'blast' || kind === 'color' ? g.arc(0, 0, r, 0, 7) : g.roundRect(-r * .92, -r * .92, r * 1.84, r * 1.84, r * .4); g.fill(); g.stroke();
    if (kind === 'color') TINT.forEach((c, n) => { const t = n / 6 * 6.283 + (reduced.matches ? 0 : T * .8); g.fillStyle = c; g.strokeStyle = '#2b1a70'; g.lineWidth = r * .05; g.beginPath(); g.arc(Math.cos(t) * r * .58, Math.sin(t) * r * .58, r * .22, 0, 7); g.fill(); g.stroke(); });
    else if (kind === 'blast') { g.fillStyle = '#7a2300'; g.beginPath(); for (let n = 0; n < 8; n++) { const q = n % 2 ? r * .24 : r * .66, t = n / 8 * 6.283 - 1.57; g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.fill(); }
    else { if (kind === 'col') g.rotate(Math.PI / 2); g.fillStyle = '#06315f'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * r * .74, 0); g.lineTo(d * r * .28, -r * .42); g.lineTo(d * r * .28, r * .42); g.fill(); } g.fillRect(-r * .3, -r * .12, r * .6, r * .24); }
    g.restore();
  }
  bomb(x, y, k, c, T) {
    const g = this.g, hot = c.t < 5, r = this.cell * .36 * k * (hot && !reduced.matches ? 1 + .06 * Math.sin(T * 14) : 1); g.save(); g.translate(x, y);
    const f = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); f.addColorStop(0, '#8d97b8'); f.addColorStop(.4, '#323a58'); f.addColorStop(1, '#0d1122'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.lineWidth = r * .2; g.strokeStyle = '#ffffff30'; g.beginPath(); g.arc(0, 0, r * 1.1, 0, 7); g.stroke();
    g.strokeStyle = hot ? '#ff4664' : '#ffc53d'; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * 1.1, -1.571, -1.571 + 6.283 * Math.max(0, c.t / c.max)); g.stroke();
    g.fillStyle = '#fff'; g.font = `800 ${r * 1.05}px Fredoka, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.ceil(Math.max(0, c.t)), 0, r * .06); g.restore();
  }
  drawFx(dt) {
    const { g, size, cell } = this; g.save(); g.globalCompositeOperation = 'lighter'; const soft = this.flash ? 1 : .35;
    for (const f of this.fx) {
      f.t += dt * 1000; const t = Math.min(1, f.t / f.ms), a = (1 - t) * soft; g.globalAlpha = a;
      if (f.type === 'row' || f.type === 'col') { g.save(); g.translate(f.x, f.y); if (f.type === 'col') g.rotate(Math.PI / 2); const L = size * ease.out(Math.min(1, t * 2.4)), h = cell * (.62 - .4 * t), gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#1ea0ff00'); gr.addColorStop(.5, '#d8f6ff'); gr.addColorStop(1, '#1ea0ff00'); g.fillStyle = gr; g.fillRect(-L, -h / 2, L * 2, h); g.restore(); }
      else if (f.type === 'color') { g.strokeStyle = TINT[f.c] || '#fff'; g.lineWidth = 3; for (const [x, y] of f.to) { const q = ease.out(Math.min(1, t * 2)); g.beginPath(); g.moveTo(f.x, f.y); g.quadraticCurveTo((f.x + x) / 2 + (y - f.y) * .2, (f.y + y) / 2 - (x - f.x) * .2, f.x + (x - f.x) * q, f.y + (y - f.y) * q); g.stroke(); } }
      else if (f.type === 'art') { const w = f.size * cell * (.6 + .6 * ease.out(t)); g.drawImage(this.fxArt, f.n * 400, 0, 400, 400, f.x - w / 2, f.y - w / 2, w, w); }
      else { const R = cell * (f.type === 'blast' ? 2.5 : f.size) * ease.out(t); g.strokeStyle = f.color || '#ffc04a'; g.lineWidth = cell * .16 * (1 - t) + 1; g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.stroke(); if (f.type === 'blast') { g.fillStyle = '#ff9d2e'; g.globalAlpha = a * .35; g.fill(); } }
    }
    this.fx = this.fx.filter(f => f.t < f.ms); g.restore();
    for (const p of this.parts) { p.life -= dt * p.d; p.vy += cell * 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 5; if (p.life <= 0) continue; g.globalAlpha = Math.min(1, p.life * 1.6); g.fillStyle = p.color; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); g.moveTo(0, -p.r * 1.6); g.lineTo(p.r, 0); g.lineTo(0, p.r * 1.6); g.lineTo(-p.r, 0); g.fill(); g.restore(); }
    this.parts = this.parts.filter(p => p.life > 0); g.globalAlpha = 1;
  }
  drawTexts(dt) {
    const { g, cell } = this;
    for (const t of this.texts) { t.t += dt; const a = Math.min(1, t.t * 9) * Math.min(1, (1 - t.t) * 3.2); if (a <= 0) continue; g.globalAlpha = a; g.font = `800 ${cell * .42 * t.big * (.7 + .3 * ease.back(Math.min(1, t.t * 6)))}px Fredoka, "Noto Sans TC", "PingFang TC", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = cell * .13; g.strokeStyle = '#081634'; const y = t.y - cell * t.lift * ease.out(Math.min(1, t.t)); g.strokeText(t.text, t.x, y); g.fillStyle = t.color; g.fillText(t.text, t.x, y); }
    this.texts = this.texts.filter(t => t.t < 1); g.globalAlpha = 1;
  }
}
