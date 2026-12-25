// 水晶特效：畫在盤面上方的獨立畫布，可以超出盤面邊框。只換畫面，不碰規則與分數。
import { View, TINT } from './view.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const out = t => 1 - (1 - t) ** 3, clamp = t => Math.max(0, Math.min(1, t)), R = (a, b) => a + Math.random() * (b - a);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k))})`; };
const CAST = { row: '#4fdcff', col: '#4fdcff', blast: '#ffb12b', color: '#b98bff' };

const glows = {};
function glow(color) {
  if (glows[color]) return glows[color];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), [r, gr, b] = rgb(color), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  f.addColorStop(0, `rgba(${r},${gr},${b},1)`); f.addColorStop(.35, `rgba(${r},${gr},${b},.42)`); f.addColorStop(1, `rgba(${r},${gr},${b},0)`);
  g.fillStyle = f; g.fillRect(0, 0, 128, 128); return glows[color] = c;
}
const tones = {};
const tone = c => tones[c] ||= { hi: mix(c, '#ffffff', .72), mid: c, lo: mix(c, '#0a1440', .45) };

export class CrystalView extends View {
  constructor(canvas, host) {
    super(canvas); this.host = host; this.over = document.createElement('canvas'); this.over.setAttribute('aria-hidden', 'true');
    this.over.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:3'; host.append(this.over); this.og = this.over.getContext('2d'); this.hitAt = new Map();
  }
  bind(board) { super.bind(board); this.hitAt.clear(); }
  resize() {
    super.resize(); if (!this.size || !this.host.clientWidth) return;
    if (getComputedStyle(this.host).position === 'static') this.host.style.position = 'relative';
    const h = this.host.getBoundingClientRect(), b = this.canvas.getBoundingClientRect(), d = Math.min(2, this.dpr);
    this.ox = b.left - h.left; this.oy = b.top - h.top; this.over.style.width = h.width + 'px'; this.over.style.height = h.height + 'px';
    this.over.width = Math.round(h.width * d); this.over.height = Math.round(h.height * d); this.od = d;
  }
  get bright() { return this.flash ? 1 : .4; }
  // draw(g, t) 的 t 由 0 到 1；add 表示加亮疊色
  add(ms, draw, { delay = 0, add = true, start } = {}) { this.fx.push({ t: -delay, ms, draw, add, start }); }
  blob(g, x, y, r, color, a) { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(glow(color), x - r, y - r, r * 2, r * 2); }
  flare(g, x, y, r, color, a, rot = 0) {
    if (a <= 0) return; this.blob(g, x, y, r * .7, color, a * .8); g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = Math.min(1, a); g.fillStyle = '#fff';
    g.beginPath(); for (let k = 0; k < 8; k++) { const q = k % 2 ? r * .09 : k % 4 ? r * .55 : r, n = k / 8 * 6.283; g.lineTo(Math.cos(n) * q, Math.sin(n) * q); } g.fill(); g.restore();
  }
  // 一根水晶：左右兩面明暗不同，根部在原點、尖端朝 +x
  spike(g, len, w, color) {
    const c = tone(color); g.fillStyle = c.lo; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .22, w); g.lineTo(len, 0); g.fill();
    g.fillStyle = c.mid; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .22, -w); g.lineTo(len, 0); g.fill();
    g.fillStyle = c.hi; g.beginPath(); g.moveTo(len * .1, -w * .18); g.lineTo(len * .26, -w * .7); g.lineTo(len * .86, -w * .04); g.fill();
  }
  // 厚薄不均的衝擊環
  arcRing(g, x, y, r, w, color, a, spin = 0) {
    if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.fillStyle = color; g.beginPath();
    for (let k = 0; k <= 48; k++) { const n = k / 48 * 6.283, q = r + w * (.5 + .5 * Math.sin(n * 2 + spin)); g.lineTo(x + Math.cos(n) * q, y + Math.sin(n) * q); }
    for (let k = 48; k >= 0; k--) { const n = k / 48 * 6.283, q = Math.max(0, r - w * (.35 + .3 * Math.sin(n * 3 - spin))); g.lineTo(x + Math.cos(n) * q, y + Math.sin(n) * q); }
    g.fill();
  }
  shards(x, y, color, n, { v = [2, 6], up = 1.6, size = 1, dir, spread = 3.15, kind = 'shard', life = 1, grav = 16 } = {}) {
    if (calm.matches) n = Math.min(2, n); const c = this.cell; n = Math.min(n, 220 - this.parts.length);
    for (let k = 0; k < n; k++) { const a = dir == null ? Math.random() * 6.283 : dir + R(-spread, spread), q = c * R(...v); this.parts.push({ kind, x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - c * up, life: 1, d: R(1.5, 2.4) / life, r: c * R(.06, .15) * size, color, rot: a, w: R(-9, 9), grav }); }
  }

  burst(i, color, n) {
    if (!color.startsWith('#') || color.length !== 7) color = '#ffffff';
    const x = this.cx(i), y = this.cy(i), c = this.cell;
    this.add(230, (g, t) => { this.blob(g, x, y, c * (.5 + .55 * out(t)), color, (1 - t) * .9 * this.bright); if (t < .5) this.flare(g, x, y, c * .75 * (1 - t), color, (1 - t * 2) * this.bright, .5); });
    this.shards(x, y, color, n); this.shards(x, y, color, n >> 1, { kind: 'spark', v: [4, 9], up: 0, grav: 2, life: .6 });
  }
  ring(i, color, size = 1.6) {
    const x = this.cx(i), y = this.cy(i), c = this.cell, hue = color.length === 7 ? color : '#ffffff', spin = R(0, 6);
    this.add(360, (g, t) => { const e = out(t); this.arcRing(g, x, y, c * size * e, c * .2 * (1 - t), hue, (1 - t) * this.bright, spin + t * 3); this.arcRing(g, x, y, c * size * .72 * e, c * .07 * (1 - t), '#ffffff', (1 - t) * this.bright, -spin); });
  }
  art2(i, n) { n === 1 ? this.mineBlast(i) : this.treasure(i); }

  cast(i, kind) {
    const from = [...document.querySelectorAll('#game canvas[data-pug]')].find(c => c.offsetParent); if (!from || calm.matches) return Promise.resolve();
    const h = this.host.getBoundingClientRect(), r = from.getBoundingClientRect(), color = CAST[kind] || '#4fdcff', c = this.cell;
    const x0 = r.left - h.left + r.width * .5 - this.ox, y0 = r.bottom - h.top - r.width * 440 / 308 * .4 - this.oy, x1 = this.cx(i), y1 = this.cy(i), mx = (x0 + x1) / 2 + c * 1.4, my = Math.min(y0, y1) - c * .5;
    const at = t => { const q = 1 - t; return [q * q * x0 + 2 * q * t * mx + t * t * x1, q * q * y0 + 2 * q * t * my + t * t * y1]; };
    // 胸口星徽先亮，能量再飛向水晶
    this.add(200, (g, t) => { this.flare(g, x0, y0, c * (1.5 - t), color, (1 - t) * this.bright, t); this.arcRing(g, x0, y0, c * (1.2 - 1.1 * t), c * .08, color, t * this.bright); });
    this.add(300, (g, t) => { const e = clamp(t / .72) ** 1.5, tail = clamp((t - .16) / .84) ** 1.5; for (let k = 0; k <= 16; k++) { const u = tail + (e - tail) * k / 16, [x, y] = at(u); this.blob(g, x, y, c * (.1 + .32 * k / 16), k > 11 ? '#ffffff' : color, (.25 + .6 * k / 16) * (1 - clamp((t - .8) / .2))); } const [x, y] = at(e); this.flare(g, x, y, c * .7, color, 1 - clamp((t - .75) / .25), t * 5); }, { delay: 90 });
    return this.wait(300);
  }
  beam(b) { b.k === 'blast' ? this.crystalBomb(b.i) : b.k === 'color' ? this.constellation(b.i, b.c) : this.starBlade(b.i, b.k === 'col'); }
  // 光掃到那一格時才亮寶物、出聲
  at(i, fn) { const delay = this.hitAt.get(i); delay ? this.add(1, () => {}, { delay, start: fn }) : fn(); }
  hits(i, ms) { this.hitAt.set(i, Math.min(ms, this.hitAt.get(i) ?? 1e9)); }

  // 星光劍：劍光由道具往兩端劃開，沿路長出水晶
  starBlade(i, down) {
    const c = this.cell, x = this.cx(i), y = this.cy(i), S = this.size, p = down ? y : x, ends = [p + c * .45, S - p + c * .45], T = 230, hue = '#3fd6ff', b = this.board;
    for (let j = 0; j < b.n; j++) if (down ? b.x(j) === b.x(i) : b.y(j) === b.y(i)) { const d = (down ? this.cy(j) : this.cx(j)) - p; this.hits(j, 30 + T * .8 * Math.abs(d) / ends[d < 0 ? 0 : 1]); }
    const into = g => { g.translate(x, y); if (down) g.rotate(Math.PI / 2); };
    this.add(560, (g, t) => {
      into(g); const ms = t * 560, e = out(clamp(ms / T)), fade = clamp((ms - T) / 300), h = c * .34 * (1 - fade);
      const blade = (k, color, a) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.moveTo(-ends[0] * e, 0); g.quadraticCurveTo(-ends[0] * e * .5, -h * k, 0, -h * k * 1.15); g.quadraticCurveTo(ends[1] * e * .5, -h * k, ends[1] * e, 0); g.quadraticCurveTo(ends[1] * e * .5, h * k, 0, h * k * 1.15); g.quadraticCurveTo(-ends[0] * e * .5, h * k, -ends[0] * e, 0); g.fill(); };
      const v = this.bright * (1 - fade * .6); blade(2.3, '#0a63ff', .3 * v); blade(1.45, hue, .65 * v); blade(.62, '#ffffff', v);
      if (ms < T + 60) { this.flare(g, -ends[0] * e, 0, c * .9, hue, v); this.flare(g, ends[1] * e, 0, c * .9, hue, v); }
    });
    const grown = []; for (const s of [0, 1]) for (let d = c * .5; d < ends[s] - c * .3; d += c * R(.34, .52)) grown.push({ d: s ? d : -d, at: T * (d / ends[s]) ** 1.2, a: (Math.random() < .5 ? -1 : 1) * R(1.05, 1.75), l: c * R(.45, .85), w: c * R(.07, .12) });
    if (!calm.matches) this.add(620, (g, t) => { into(g); const ms = t * 620; for (const q of grown) { const k = clamp((ms - q.at) / 70), f = clamp((ms - q.at - 150) / 200); if (!k || f >= 1) continue; g.save(); g.translate(q.d, 0); g.rotate(q.a); g.globalAlpha = 1 - f; this.spike(g, q.l * out(k), q.w * (1 - f * .5), hue); g.restore(); } }, { add: false });
    for (const s of [0, 1]) this.add(1, () => {}, { delay: T, start: () => { const q = s ? ends[1] : -ends[0]; this.shards(down ? x : x + q, down ? y + q : y, hue, 7, { dir: (down ? Math.PI / 2 : 0) + (s ? 0 : Math.PI), spread: .7, v: [2, 7], up: .5, kind: 'spark' }); } });
  }
  // 水晶彈：先往內收，再炸出一圈水晶
  crystalBomb(i) {
    const c = this.cell, x = this.cx(i), y = this.cy(i), b = this.board, W = 120, hue = '#ff9a2b', n = calm.matches ? 8 : 15;
    for (let j = 0; j < b.n; j++) { const d = Math.hypot(b.x(j) - b.x(i), b.y(j) - b.y(i)); if (d < 2.3) this.hits(j, W + d * 34); }
    this.add(W, (g, t) => { for (let k = 0; k < 10; k++) { const a = k * .628 + .3, q = c * 2.1 * (1 - t); g.globalAlpha = t; g.strokeStyle = '#ffd98a'; g.lineWidth = c * .05; g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * (q + c * .6 * (1 - t)), y + Math.sin(a) * (q + c * .6 * (1 - t))); g.stroke(); } this.blob(g, x, y, c * (1.1 - .5 * t), '#fff0c0', t * this.bright); });
    const sp = Array.from({ length: n }, (_, k) => ({ a: k / n * 6.283 + R(-.14, .14), l: c * (k % 2 ? R(1.95, 2.45) : R(1.2, 1.6)), w: c * R(.13, .22), col: k % 3 ? hue : '#ffd24a' }));
    this.add(430, (g, t) => { const k = out(clamp(t / .2)), f = clamp((t - .42) / .58); for (const s of sp) { g.save(); g.translate(x, y); g.rotate(s.a); g.translate(c * (.12 + .9 * f), 0); g.globalAlpha = 1 - f; this.spike(g, s.l * k * (1 - f * .35), s.w * (1 - f * .6), s.col); g.restore(); } }, { delay: W, add: false });
    this.add(420, (g, t) => { const e = out(t); this.blob(g, x, y, c * 2.7, '#ff7a1a', (1 - t) * .75 * this.bright); this.blob(g, x, y, c * 1.5 * (1 - t * .5), '#fff3cf', (1 - t * 1.6) * this.bright); this.arcRing(g, x, y, c * 2.6 * e, c * .3 * (1 - t), '#ffb347', (1 - t) * this.bright, t * 4); this.arcRing(g, x, y, c * 2.2 * e, c * .09 * (1 - t), '#ffffff', (1 - t) * this.bright); }, { delay: W, start: () => { this.kick(.75); this.shards(x, y, '#ffb12b', 16, { v: [4, 10], size: 1.25 }); this.shards(x, y, '#fff0b8', 14, { kind: 'spark', v: [6, 13], up: 0, grav: 3 }); } });
  }
  // 星座連線：依序點亮同色水晶，連成星座再一起碎開
  constellation(i, col) {
    const c = this.cell, b = this.board, hue = TINT[col] || '#b98bff', left = b.cells.flatMap((g, j) => g?.c === col ? [j] : []), path = [i]; let at = i;
    while (left.length) { left.sort((p, q) => Math.hypot(b.x(p) - b.x(at), b.y(p) - b.y(at)) - Math.hypot(b.x(q) - b.x(at), b.y(q) - b.y(at))); path.push(at = left.shift()); }
    const pts = path.map(j => [this.cx(j), this.cy(j)]), step = Math.min(48, 380 / path.length), end = step * (path.length - 1) + 90, all = end + 320;
    path.forEach((j, k) => this.hits(j, end + k * 9));
    this.add(all, (g, t) => {
      const ms = t * all, head = Math.min(path.length - 1, ms / step), f = clamp((ms - end) / 320), a = (1 - f) * this.bright; g.lineCap = g.lineJoin = 'round';
      const line = (w, color, al) => { g.globalAlpha = al; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let k = 1; k <= Math.floor(head); k++) g.lineTo(...pts[k]); const k = Math.floor(head); if (k < path.length - 1) { const u = head - k; g.lineTo(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u); } g.stroke(); };
      line(c * .3, hue, .3 * a); line(c * .12, hue, .9 * a); line(c * .045, '#ffffff', a);
      pts.forEach(([x, y], k) => { const d = ms - k * step; if (d < 0) return; const pop = clamp(d / 130); this.flare(g, x, y, c * (1.25 - .55 * out(pop)), hue, a, .4 + k); this.arcRing(g, x, y, c * .5, c * .04, hue, a * .8, k); });
    });
    pts.forEach(([x, y], k) => this.add(300, (g, t) => { const h = c * 2.6 * out(t), w = c * .32 * (1 - t), f = g.createLinearGradient(0, y, 0, y - h); f.addColorStop(0, hue); f.addColorStop(1, mix(hue, '#ffffff', .5).replace('rgb(', 'rgba(').replace(')', ',0)')); g.globalAlpha = (1 - t) * this.bright; g.fillStyle = f; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * .4, y - h); g.lineTo(x + w * .4, y - h); g.lineTo(x + w, y); g.fill(); }, { delay: end + k * 9 }));
  }
  // 地雷：黑紅裂縫，和玩家自己的金、藍特效明顯不同
  mineBlast(i) {
    const c = this.cell, x = this.cx(i), y = this.cy(i), cr = Array.from({ length: 9 }, (_, k) => { let a = k / 9 * 6.283 + R(-.2, .2), px = x, py = y; return Array.from({ length: 4 }, () => { a += R(-.55, .55); px += Math.cos(a) * c * R(.3, .55); py += Math.sin(a) * c * R(.3, .55); return [px, py]; }); });
    this.add(620, (g, t) => { const e = out(clamp(t / .25)), f = clamp((t - .4) / .6); this.blob(g, x, y, c * 1.7 * e, '#1a0212', .95 * (1 - f)); for (const [w, col] of [[.17, '#3a0618'], [.09, '#ff2f55'], [.03, '#ffd9df']]) { g.globalAlpha = 1 - f; g.strokeStyle = col; g.lineWidth = c * w * (1 - f * .6); g.lineJoin = 'miter'; for (const q of cr) { g.beginPath(); g.moveTo(x, y); q.slice(0, Math.ceil(4 * e)).forEach(v => g.lineTo(...v)); g.stroke(); } } }, { add: false });
    this.add(300, (g, t) => { this.blob(g, x, y, c * 2.1, '#ff2347', (1 - t) * .9 * this.bright); this.flare(g, x, y, c * 1.7 * (1 - t * .5), '#ff5d78', (1 - t) * this.bright, .8); });
    this.shards(x, y, '#ff3b5c', 10, { v: [4, 9], size: 1.3 }); this.shards(x, y, '#2a0b1c', 8, { v: [3, 7], size: 1.6 });
  }
  // 寶物：金色光柱與放射光，星光飛回小巴隊長
  treasure(i) {
    const c = this.cell, x = this.cx(i), y = this.cy(i);
    this.add(760, (g, t) => { const e = out(clamp(t / .25)), a = (1 - clamp((t - .5) / .5)) * this.bright; g.save(); g.translate(x, y); g.rotate(t * .9); const ray = g.createRadialGradient(0, 0, c * .2, 0, 0, c * 2 * e + 1); ray.addColorStop(0, '#fff0b0'); ray.addColorStop(.4, '#ffc93d'); ray.addColorStop(1, '#ffb02000'); g.fillStyle = ray; for (let k = 0; k < 12; k++) { g.rotate(.5236); g.globalAlpha = a * (k % 2 ? .5 : .9); g.beginPath(); g.moveTo(0, 0); g.lineTo(c * (k % 2 ? 1.5 : 2) * e, -c * .16); g.lineTo(c * (k % 2 ? 1.5 : 2) * e, c * .16); g.fill(); } g.restore(); this.blob(g, x, y, c * 1.3 * e, '#ffd24a', a); this.flare(g, x, y, c * 1.35 * e, '#fff0b0', a, .2); this.arcRing(g, x, y, c * 1.8 * out(t), c * .12 * (1 - t), '#fff0b0', a, t * 3); });
    this.shards(x, y, '#ffd24a', 14, { kind: 'star', v: [2, 6], up: 4, life: 1.4 });
  }
  ignite() {
    const c = this.cell, m = this.size / 2;
    this.add(700, (g, t) => { const e = out(t); this.blob(g, m, m, this.size * .8 * e, '#ffb12b', (1 - t) * .7 * this.bright); this.arcRing(g, m, m, this.size * .72 * e, c * .3 * (1 - t), '#ffd24a', (1 - t) * this.bright, t * 5); this.arcRing(g, m, m, this.size * .55 * e, c * .16 * (1 - t), '#ffffff', (1 - t) * this.bright, -t * 4); });
    const n = calm.matches ? 6 : 26, sp = Array.from({ length: n }, (_, k) => ({ a: k / n * 6.283, l: c * R(.7, 1.5), w: c * R(.1, .19), col: ['#ffd24a', '#ff8a2a', '#ff62ad'][k % 3] }));
    // 水晶從盤面外框長出來，盤面中央保持看得清楚
    this.add(900, (g, t) => { const k = out(clamp(t / .22)), f = clamp((t - .6) / .4); for (const s of sp) { const q = m * Math.min(1 / Math.abs(Math.cos(s.a) || 1e-6), 1 / Math.abs(Math.sin(s.a) || 1e-6)); g.save(); g.translate(m + Math.cos(s.a) * q, m + Math.sin(s.a) * q); g.rotate(s.a); g.globalAlpha = 1 - f; this.spike(g, s.l * k, s.w * (1 - f), s.col); g.restore(); } }, { add: false });
  }
  async pop(gone, from) {
    const plan = this.hitAt; if (!plan.size) return super.pop(gone, from); this.hitAt = new Map(); const last = Math.max(...plan.values());
    await Promise.all(gone.map(({ i, g }) => { const s = this.sprites.get(g.id); if (!s) return; return this.tween(s, { s: 1.2 }, 60, 'out', plan.get(i) ?? last).then(() => { this.burst(i, g.c >= 0 ? TINT[g.c] : '#ffd76a', gone.length > 12 ? 3 : 5); return this.tween(s, { s: .2, a: 0 }, 100, 'in'); }).then(() => this.sprites.delete(g.id)); }));
  }

  drawFx(dt) {
    const g = this.og, c = this.cell, k = this.od, base = () => g.setTransform(k, 0, 0, k, this.ox * k, this.oy * k);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, this.over.width, this.over.height); base();
    if (this.frenzy && !calm.matches && Math.random() < dt * 26) { const e = Math.random() * 4 | 0, q = Math.random() * this.size; this.parts.push({ kind: 'star', x: e === 0 ? 0 : e === 1 ? this.size : q, y: e < 2 ? q : e === 2 ? 0 : this.size, vx: R(-1, 1) * c, vy: -c * R(1, 2.4), life: 1, d: R(.8, 1.4), r: c * R(.05, .1), color: '#ffd24a', rot: 0, w: 3, grav: 0 }); }
    for (const pass of [false, true]) for (const f of [...this.fx]) {
      if (f.add !== pass) continue; f.t += dt * 1000; if (f.t < 0) continue; if (f.start) { f.start(); f.start = null; }
      g.save(); g.globalCompositeOperation = pass ? 'lighter' : 'source-over'; f.draw(g, Math.min(1, f.t / f.ms)); g.restore();
    }
    this.fx = this.fx.filter(f => f.t < f.ms);
    for (const p of this.parts) {
      p.life -= dt * p.d; if (p.life <= 0) continue; p.vy += c * p.grav * dt; const drag = Math.exp(-1.6 * dt); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.w * dt;
      g.save(); g.translate(p.x, p.y); g.globalAlpha = Math.min(1, p.life * 1.8);
      if (p.kind === 'spark') { g.globalCompositeOperation = 'lighter'; g.rotate(Math.atan2(p.vy, p.vx)); const l = Math.min(c * .9, Math.hypot(p.vx, p.vy) * .06); g.fillStyle = tone(p.color).hi; g.beginPath(); g.moveTo(l * .3, 0); g.lineTo(0, p.r * .32); g.lineTo(-l, 0); g.lineTo(0, -p.r * .32); g.fill(); }
      else if (p.kind === 'star') { g.rotate(p.rot); g.fillStyle = p.color; g.beginPath(); for (let n = 0; n < 8; n++) { const q = n % 2 ? p.r * .45 : p.r * 1.5; g.lineTo(Math.cos(n * .785) * q, Math.sin(n * .785) * q); } g.fill(); }
      else { g.rotate(p.rot); g.translate(-p.r * 1.3, 0); this.spike(g, p.r * 2.8, p.r * .8, p.color); }
      g.restore();
    }
    this.parts = this.parts.filter(p => p.life > 0); g.globalAlpha = 1;
    // 最後一格要再清一次，畫面才不會留下殘影
    if (!this.fx.length && !this.parts.length) this.dirty = this.wet; this.wet = !!(this.fx.length || this.parts.length || this.texts.length);
  }
  drawTexts(dt) { const g = this.g; this.g = this.og; super.drawTexts(dt); this.g = g; }
}
