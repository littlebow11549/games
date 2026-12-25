// 發光特效：真正疊加在盤面上的光層。沿用 CrystalView 的命中時序，只換畫面，不碰規則與分數。
import { TINT } from './view.js';
import { CrystalView } from './crystal-fx.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2;
const out = t => 1 - (1 - t) ** 3, clamp = t => Math.max(0, Math.min(1, t)), R = (a, b) => a + Math.random() * (b - a);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const HITS = '../assets/runtime/pic/fx/memory_crash_fx03_glow_hits_6x5.webp', CYAN = '#2fb8ff', FIRE = '#ff8a1c', GOLD = '#ffc22e', RED = '#ff1c12';

// 由普通消除到水晶狂熱逐級加大。dim 壓暗、lines 速度線、shake 震動、zoom 拉近、flash 閃光、hold 停格毫秒。
export const TIERS = Object.freeze({
  pop: { dim: 0, lines: 0, shake: .06, zoom: 0, flash: 0, hold: 0 },
  group: { dim: .16, lines: 0, shake: .24, zoom: .008, flash: 0, hold: 20 },
  blade: { dim: .4, lines: .4, shake: .46, zoom: .016, flash: .2, hold: 45 },
  bomb: { dim: .52, lines: .62, shake: .74, zoom: .03, flash: .4, hold: 70, buzz: [45, 30, 60] },
  star: { dim: .64, lines: .82, shake: .95, zoom: .04, flash: .58, hold: 90, buzz: [60, 30, 60, 30, 90] },
  frenzy: { dim: .74, lines: 1.1, shake: 1.25, zoom: .06, flash: .85, hold: 120, buzz: [80, 30, 80, 30, 140] },
});

const cache = new Map(), make = (key, w, h, paint) => { if (!cache.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; paint(g, w, h); cache.set(key, c); } return cache.get(key); };
// 細絲光環：許多條長短、深淺不一的細弧疊成，不是一圈粗邊
const ringArt = color => make('ring' + color, 512, 512, g => {
  g.translate(256, 256); const [r, a, b] = rgb(color);
  for (const [w, al] of [[34, .05], [18, .08], [8, .14]]) { g.lineWidth = w; g.strokeStyle = `rgba(${r},${a},${b},${al})`; g.beginPath(); g.arc(0, 0, 216, 0, TAU); g.stroke(); }
  for (let k = 0; k < 70; k++) { const hot = k % 4 === 0, s = R(0, TAU), q = 216 + R(-13, 13) * (hot ? .4 : 1); g.lineWidth = hot ? R(1.2, 2.4) : R(.7, 1.6); g.strokeStyle = hot ? `rgba(255,255,255,${R(.5, .95)})` : `rgba(${r},${a},${b},${R(.35, .9)})`; g.beginPath(); g.ellipse(R(-3, 3), R(-3, 3), q, q + R(-4, 4), 0, s, s + R(.25, 1.7)); g.stroke(); }
});
// 光刃：中央亮芯兩端收尖，外面纏細絲
const bladeArt = color => make('blade' + color, 1024, 160, (g, W, H) => {
  const [r, a, b] = rgb(color), m = H / 2, env = u => Math.sin(Math.PI * u) ** .55;
  for (const [h, c] of [[60, `rgba(${r},${a},${b},.10)`], [34, `rgba(${r},${a},${b},.20)`], [16, `rgba(${r},${a},${b},.5)`], [6, 'rgba(255,255,255,.95)']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(i / 80 * W, m - h * env(i / 80)); for (let i = 80; i >= 0; i--) g.lineTo(i / 80 * W, m + h * env(i / 80)); g.fill(); }
  for (let k = 0; k < 26; k++) { const p = R(0, TAU), f = R(5, 17), amp = R(8, 58), s = R(0, .6), e = s + R(.25, .5), hot = k % 4 === 0; g.lineWidth = hot ? 1.8 : 1.2; g.strokeStyle = hot ? `rgba(255,255,255,${R(.5, .9)})` : `rgba(${r},${a},${b},${R(.4, .9)})`; g.beginPath(); for (let u = s; u <= Math.min(.99, e); u += .01) g.lineTo(u * W, m + Math.sin(u * f + p) * amp * env(u) * Math.sin((u - s) / (e - s) * Math.PI) ** .5); g.stroke(); }
});
const glowArt = color => make('glow' + color, 128, 128, g => { const [r, a, b] = rgb(color), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [s, al] of [[0, .9], [.18, .5], [.45, .16], [1, 0]]) f.addColorStop(s, `rgba(${r},${a},${b},${al})`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); });
// 晶刺：面只有薄薄一層光，亮的是稜線
const spikeArt = color => make('spike' + color, 256, 72, g => {
  const [r, a, b] = rgb(color), c = al => `rgba(${r},${a},${b},${al})`; g.translate(4, 36); g.lineJoin = 'round';
  g.fillStyle = c(.34); g.beginPath(); g.moveTo(0, 0); g.lineTo(54, 28); g.lineTo(246, 0); g.fill(); g.fillStyle = c(.62); g.beginPath(); g.moveTo(0, 0); g.lineTo(54, -28); g.lineTo(246, 0); g.fill();
  const edge = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(54, -28); g.lineTo(246, 0); g.lineTo(54, 28); g.closePath(); g.moveTo(0, 0); g.lineTo(54, 6); g.lineTo(246, 0); g.stroke(); };
  g.lineWidth = 7; g.strokeStyle = c(.25); edge(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; edge();
});

export class GlowView extends CrystalView {
  constructor(canvas, host) {
    super(canvas, host); this.app = host.parentElement; this.app.style.isolation = 'isolate';
    this.over.style.mixBlendMode = 'screen'; if (CSS.supports('mix-blend-mode', 'plus-lighter')) this.over.style.mixBlendMode = 'plus-lighter';
    this.shadeEl = document.createElement('i'); this.shadeEl.style.cssText = 'position:absolute;inset:0;background:#020512;opacity:0;pointer-events:none;z-index:2';
    this.words = document.createElement('canvas'); this.words.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:4'; for (const e of [this.shadeEl, this.words]) e.setAttribute('aria-hidden', 'true');
    host.append(this.shadeEl, this.words); this.wg = this.words.getContext('2d');
    Object.assign(this, { jolt: 0, zoom: 0, flashK: 0, flashAt: -1e9, dims: [], rays: null, clock: 0, room: 1, crowd: 1, push: [0, 0] });
  }
  async load() {
    await super.load();
    const img = new Image(); img.src = HITS;
    // 貼圖沒載到時只是少了爆光，玩法不受影響
    this.sheet = await img.decode().then(() => img, () => null); if (this.sheet) for (const c of TINT) this.tinted(c);
  }
  // 把橘紅爆擊換成指定水晶色：依亮度由該色走到白
  tinted(color) {
    if (color === FIRE || !this.sheet) return this.sheet;
    return make('hit' + color, 576, 480, g => { g.globalCompositeOperation = 'source-over'; g.drawImage(this.sheet, 0, 0, 576, 480); const d = g.getImageData(0, 0, 576, 480), p = d.data, c = rgb(color); for (let i = 0; i < p.length; i += 4) { const l = Math.max(p[i], p[i + 1] * .9 + p[i + 2] * .3) / 255, w = clamp((l - .84) / .16) * .85; p[i] = l * (c[0] + (255 - c[0]) * w); p[i + 1] = l * (c[1] + (255 - c[1]) * w); p[i + 2] = l * (c[2] + (255 - c[2]) * w); } g.putImageData(d, 0, 0); });
  }
  bind(b) { super.bind(b); this.dims = []; this.rays = null; this.jolt = this.zoom = this.flashK = 0; this.hold = 0; this.app.style.transform = ''; this.shadeEl.style.opacity = 0; }
  resize() { super.resize(); if (!this.over.width) return; Object.assign(this.words, { width: this.over.width, height: this.over.height }); this.words.style.width = this.over.style.width; this.words.style.height = this.over.style.height; }

  // ---------- 擊中反饋 ----------
  impact(tier, x = this.size / 2, y = this.size / 2, dir) {
    const T = TIERS[tier]; if (calm.matches) return;
    this.jolt = Math.max(this.jolt, T.shake); this.zoom = Math.max(this.zoom, T.zoom); this.hold = Math.max(this.hold || 0, T.hold); if (dir) this.push = dir.map(v => v * T.shake * 9);
    if (T.buzz) this.buzz?.(T.buzz);
    if (T.dim) this.dims.push({ level: T.dim, hold: 90 + T.hold * 2, fade: 320, t: 0 });
    if (T.lines && this.flash) this.rays = { x, y, k: T.lines, t: 0, ms: 240 + T.hold * 2, color: tier === 'blade' ? CYAN : tier === 'star' ? this.hue || CYAN : FIRE };
    if (T.flash && this.flash && this.clock - this.flashAt > .34) { this.flashAt = this.clock; this.flashK = T.flash; }
  }
  // 規則端仍會呼叫 kick；震動改由 impact 分級，這裡只補沒有分級的情況（按錯、地雷）
  kick(v) { if (!calm.matches) this.jolt = Math.max(this.jolt, v * .5); }

  // ---------- 畫筆 ----------
  hitArt(row, x, y, r, color, ms, delay = 0, gain = 1) {
    if (!this.sheet) return; const rot = R(0, TAU), art = this.tinted(color), S = art.width / 6;
    this.add(ms, (g, t) => { const f = Math.min(5.999, t * 6), i = Math.floor(f), k = clamp((f - i - .35) / .65), q = r * (.75 + .37 * out(t)); g.translate(x, y); g.rotate(rot); const v = gain * this.bright * this.room * (1 - clamp((t - .8) / .2)); for (const [n, a] of [[i, 1 - k], [Math.min(5, i + 1), k]]) if (a > .01) { g.globalAlpha = Math.min(1, a * v); g.drawImage(art, n * S + 1, row * S + 1, S - 2, S - 2, -q, -q, q * 2, q * 2); } }, { delay, load: gain * (r / this.cell) ** 1.2 });
  }
  loop(x, y, r, color, ms, delay = 0, gain = 1) { const art = ringArt(color), s = R(0, TAU), w = R(-1, 1); this.add(ms, (g, t) => { const q = r * out(t) * 256 / 216; g.translate(x, y); g.rotate(s + w * t); g.globalAlpha = Math.min(1, (1 - t) ** 1.3 * gain * this.bright); g.drawImage(art, -q, -q, q * 2, q * 2); }, { delay }); }
  blob(g, x, y, r, color, a) { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(glowArt(/^#.{6}$/.test(color) ? color : '#ffffff'), x - r, y - r, r * 2, r * 2); }
  flare(g, x, y, r, color, a, rot = 0) {
    if (a <= 0) return; this.blob(g, x, y, r * .8, color, a); g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = Math.min(1, a); g.fillStyle = '#fff';
    g.beginPath(); for (let k = 0; k < 16; k++) { const q = k % 2 ? r * .05 : k % 4 ? r * .34 : k % 8 ? r * .62 : r, n = k / 16 * TAU; g.lineTo(Math.cos(n) * q, Math.sin(n) * q); } g.fill(); g.restore();
  }
  spike(g, len, w, color) { g.drawImage(spikeArt(color), 0, -w * 1.25, len, w * 2.5); }
  arcRing(g, x, y, r, w, color, a) { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); const q = r * 256 / 216; g.drawImage(ringArt(/^#.{6}$/.test(color) ? color : '#ffffff'), x - q, y - q, q * 2, q * 2); }
  zap(pts, color, ms, delay = 0, w = 1) {
    const path = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / this.cell * 3)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const j = k && k < n ? this.cell * R(-.14, .14) : 0; path.push([a[0] + (b[0] - a[0]) * k / n - (b[1] - a[1]) / L * j, a[1] + (b[1] - a[1]) * k / n + (b[0] - a[0]) / L * j]); } }
    this.add(ms, (g, t) => { const a = (1 - t) * this.bright * (.7 + .3 * Math.sin(t * 40)); g.lineJoin = 'round'; for (const [lw, c, al] of [[this.cell * .14 * w, color, .22], [this.cell * .05 * w, color, .8], [Math.max(1, this.cell * .018 * w), '#ffffff', 1]]) { g.globalAlpha = Math.min(1, a * al); g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); path.forEach(p => g.lineTo(...p)); g.stroke(); } }, { delay });
  }
  // 由中心往外竄的細裂光
  cracks(x, y, r, color, n, ms, delay = 0) { for (let k = 0; k < n; k++) { let a = k / n * TAU + R(-.2, .2), px = x, py = y; const pts = [[x, y]]; for (let s = 0; s < 3; s++) { a += R(-.4, .4); px += Math.cos(a) * r / 3; py += Math.sin(a) * r / 3; pts.push([px, py]); } this.zap(pts, color, ms, delay, .8); } }
  burstSpikes(x, y, n, r0, r1, color, alt, ms, delay = 0) {
    const c = this.cell, sp = Array.from({ length: n }, (_, k) => ({ a: k / n * TAU + R(-.14, .14), l: c * (k % 2 ? r1 : r0) * R(.85, 1.1), w: c * R(.09, .16), col: k % 3 ? color : alt }));
    this.add(ms, (g, t) => { const k = out(clamp(t / .18)), f = clamp((t - .35) / .65); for (const s of sp) { g.save(); g.translate(x, y); g.rotate(s.a); g.translate(c * (.12 + f * 1.3), 0); g.globalAlpha = (1 - f) * this.bright; this.spike(g, s.l * k * (1 - f * .4), s.w * (1 - f * .7), s.col); g.restore(); } }, { delay });
  }

  // ---------- 消除 ----------
  burst(i, color, n) {
    color = /^#.{6}$/.test(color) ? color : '#ffffff'; const x = this.cx(i), y = this.cy(i), c = this.cell;
    if (calm.matches) return this.add(220, (g, t) => this.blob(g, x, y, c * .6, color, (1 - t) * .6 * this.bright));
    const k = this.crowd; this.hitArt(Math.random() < .6 ? 3 : 4, x, y, c * .8, color, 280, 0, .8 * k); this.add(150, (g, t) => this.flare(g, x, y, c * .6 * (1 - t * .5), color, (1 - t) * .8 * k * this.bright, .4));
    this.shards(x, y, color, Math.min(5, n)); this.shards(x, y, color, n >> 1, { kind: 'spark', v: [5, 10], up: 0, grav: 2, life: .6 });
  }
  ring(i, color, size = 1.6) { this.loop(this.cx(i), this.cy(i), this.cell * size, color.length === 7 ? color : '#ffffff', 380); }
  async pop(gone, from) {
    const n = gone.length; this.crowd = Math.min(1, (3.5 / Math.max(1, n)) ** .6); if (!this.hitAt.size && n) {
      const x = gone.reduce((a, q) => a + this.cx(q.i), 0) / n, y = gone.reduce((a, q) => a + this.cy(q.i), 0) / n, hue = TINT[gone[0].g.c] || GOLD;
      this.impact(n >= 6 ? 'group' : 'pop', x, y); if (n >= 4) this.loop(x, y, this.cell * (.9 + n * .16), hue, 380, 60); if (n >= 6 && !calm.matches) { this.hitArt(0, x, y, this.cell * (1 + n * .08), hue, 360, 60, .5); this.cracks(x, y, this.cell * (1.2 + n * .1), hue, 6, 260, 60); }
    }
    return super.pop(gone, from);
  }
  // ---------- 星光劍：光刃往兩端劃開，兩側炸出晶刺與電光 ----------
  starBlade(i, down) {
    const c = this.cell, x = this.cx(i), y = this.cy(i), S = this.size, p = down ? y : x, ends = [p + c * .7, S - p + c * .7], T = 190, b = this.board, art = bladeArt(CYAN);
    for (let j = 0; j < b.n; j++) if (down ? b.x(j) === b.x(i) : b.y(j) === b.y(i)) { const d = (down ? this.cy(j) : this.cx(j)) - p; this.hits(j, 20 + T * .8 * Math.abs(d) / ends[d < 0 ? 0 : 1]); }
    this.impact('blade', x, y, down ? [0, 1] : [1, 0]); const at = d => down ? [x, y + d] : [x + d, y];
    this.add(480, (g, t) => { const ms = t * 480, e = out(clamp(ms / T)), f = clamp((ms - T) / 290), h = c * 1.3 * (1 - f) ** 1.4; g.translate(x, y); if (down) g.rotate(Math.PI / 2); g.globalAlpha = (1 - f * .4) * this.bright; const l = ends[0] * e, w = (ends[0] + ends[1]) * e; g.drawImage(art, -l, -h, w, h * 2); g.drawImage(art, -l, -h * .4, w, h * .8); if (ms < T + 50) { this.flare(g, -l, 0, c * 1.1, CYAN, this.bright); this.flare(g, ends[1] * e, 0, c * 1.1, CYAN, this.bright); } });
    this.loop(x, y, c * 1.7, CYAN, 360); if (calm.matches) return;
    this.hitArt(0, x, y, c * 1.7, CYAN, 360, 0, .9);
    for (const s of [0, 1]) { const g = s ? 1 : -1; for (let k = 0; k < 2; k++) this.zap([at(0), at(g * ends[s] * .5), at(g * ends[s])].map(([a, d], n) => down ? [a + (n === 1 ? R(-.4, .4) * c : 0), d] : [a, d + (n === 1 ? R(-.4, .4) * c : 0)]), CYAN, 260, 60 + k * 80, .8);
      for (let d = c * .5; d < ends[s] - c * .3; d += c * R(.42, .62)) { const a = (Math.random() < .5 ? -1 : 1) * R(1.1, 1.75) + (down ? Math.PI / 2 : 0), [px, py] = at(g * d), l = c * R(.5, 1), w = c * R(.05, .09); this.add(260, (q, t) => { q.translate(px, py); q.rotate(a); q.globalAlpha = (1 - t) * this.bright; this.spike(q, l * out(clamp(t * 4)), w * (1 - t * .5), CYAN); }, { delay: T * (d / ends[s]) ** 1.2 }); }
      this.add(1, () => {}, { delay: T, start: () => { const [px, py] = at(g * ends[s]); this.hitArt(3, px, py, c * 1.1, CYAN, 260); this.shards(px, py, CYAN, 8, { dir: (down ? Math.PI / 2 : 0) + (s ? 0 : Math.PI), spread: .7, v: [3, 9], up: .5, kind: 'spark' }); } }); }
  }
  // ---------- 水晶彈：先往內收，再用橘紅爆擊炸開 ----------
  crystalBomb(i) {
    const c = this.cell, x = this.cx(i), y = this.cy(i), b = this.board, W = 120;
    for (let j = 0; j < b.n; j++) { const d = Math.hypot(b.x(j) - b.x(i), b.y(j) - b.y(i)); if (d < 2.3) this.hits(j, W + d * 34); }
    if (!calm.matches) this.add(W, (g, t) => { g.lineWidth = Math.max(1, c * .025); g.strokeStyle = '#ffe2a0'; g.globalAlpha = t * this.bright; for (let k = 0; k < 18; k++) { const a = k * .349 + .2, q = c * (2.2 + k % 3 * .5) * (1 - t); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * (q + c * .8 * (1 - t)), y + Math.sin(a) * (q + c * .8 * (1 - t))); g.stroke(); } this.blob(g, x, y, c * (1.1 - .5 * t), '#ffe9b0', t * this.bright); });
    this.loop(x, y, c * 2.7, FIRE, 460, W); this.loop(x, y, c * 2, '#ffe9b0', 360, W + 40, .7); if (calm.matches) return;
    this.add(1, () => {}, { delay: W, start: () => { this.impact('bomb', x, y); this.shards(x, y, FIRE, 16, { v: [5, 12], size: 1.2, up: .8 }); this.shards(x, y, GOLD, 14, { kind: 'spark', v: [8, 18], up: 0, grav: 2 }); } });
    this.hitArt(0, x, y, c * 3, FIRE, 440, W); this.hitArt(3, x, y, c * 2.7, FIRE, 420, W + 50, .8); this.burstSpikes(x, y, 16, 1.5, 2.6, FIRE, GOLD, 420, W); this.cracks(x, y, c * 2.8, FIRE, 9, 360, W + 20);
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + R(-.3, .3), d = c * R(1.3, 1.9); this.hitArt(1 + k % 2, x + Math.cos(a) * d, y + Math.sin(a) * d, c * 1.15, FIRE, 320, W + 90 + k * 28, .75); }
  }
  // ---------- 星座連線：閃電依序點亮同色水晶，最後一起引爆 ----------
  constellation(i, col) {
    const c = this.cell, b = this.board, hue = this.hue = TINT[col] || '#b98bff', left = b.cells.flatMap((g, j) => g?.c === col ? [j] : []), path = [i]; let at = i;
    while (left.length) { left.sort((p, q) => Math.hypot(b.x(p) - b.x(at), b.y(p) - b.y(at)) - Math.hypot(b.x(q) - b.x(at), b.y(q) - b.y(at))); path.push(at = left.shift()); }
    const pts = path.map(j => [this.cx(j), this.cy(j)]), step = Math.min(44, 360 / path.length), end = step * (path.length - 1) + 110, all = end + 260;
    path.forEach((j, k) => this.hits(j, end + k * 9));
    if (!calm.matches) { this.dims.push({ level: TIERS.star.dim * .8, hold: end, fade: 300, t: 0 }); this.hitArt(0, ...pts[0], c * 1.7, hue, 380); this.loop(...pts[0], c * 2.2, hue, 420); for (let k = 1; k < pts.length; k++) { this.zap([pts[k - 1], pts[k]], hue, 300, k * step, 1.1); if (k % 2) this.zap([pts[0], pts[k]], hue, 180, k * step + 30, .6); } }
    this.add(all, (g, t) => { const ms = t * all, f = clamp((ms - end) / 260), a = (1 - f) * this.bright; g.lineCap = 'round';
      for (const [w, color, al] of [[c * .16, hue, .2], [c * .05, hue, .8], [Math.max(1, c * .02), '#ffffff', 1]]) { g.globalAlpha = Math.min(1, a * al); g.lineWidth = w; g.strokeStyle = color; g.beginPath(); pts.forEach((p, k) => { if (k * step <= ms) g.lineTo(...p); }); g.stroke(); }
      pts.forEach(([x, y], k) => { const d = ms - k * step; if (d >= 0) { const pop = clamp(d / 130), charge = clamp((ms - end + 160) / 160); this.flare(g, x, y, c * (1.35 - .6 * out(pop) + charge * .3), hue, a, .4 + k); this.arcRing(g, x, y, c * (.62 - .16 * charge), 0, hue, a * .8); } }); });
    if (calm.matches) return;
    this.add(1, () => {}, { delay: end, start: () => { this.impact('star', ...pts[0]); const m = this.size / 2; this.loop(m, m, this.size * .75, hue, 520); this.loop(m, m, this.size * .5, '#ffffff', 420, 40, .6); } });
    pts.forEach(([x, y], k) => { this.hitArt(k % 3, x, y, c * (k ? 1.35 : 2.4), hue, 360, end + k * 9, .8); this.pillar(x, y, c * R(2.4, 3.8), hue, 340, end + k * 9); });
  }
  pillar(x, y, h, color, ms, delay) { const art = bladeArt(color); this.add(ms, (g, t) => { const q = h * out(clamp(t * 3)), w = this.cell * .42 * (1 - t); g.translate(x, y); g.rotate(-Math.PI / 2); g.globalAlpha = (1 - t) * this.bright; g.drawImage(art, -q * .25, -w, q * 1.25, w * 2); }, { delay }); }
  // ---------- 地雷：暗紅裂光，和玩家自己的招式分得開 ----------
  mineBlast(i) {
    const x = this.cx(i), y = this.cy(i), c = this.cell; this.loop(x, y, c * 2, RED, 420); if (calm.matches) return;
    this.dims.push({ level: .45, hold: 120, fade: 320, t: 0 }); this.jolt = Math.max(this.jolt, .7); this.hitArt(1, x, y, c * 2, RED, 420); this.cracks(x, y, c * 2.4, RED, 10, 520); this.shards(x, y, RED, 12, { v: [4, 10], size: 1.2 });
  }
  treasure(i) {
    const x = this.cx(i), y = this.cy(i), c = this.cell; this.loop(x, y, c * 1.7, GOLD, 500); this.pillar(x, y, c * 4.4, GOLD, 620, 0); if (calm.matches) return;
    this.hitArt(3, x, y, c * 1.6, GOLD, 420); this.add(620, (g, t) => { this.flare(g, x, y, c * 1.7 * (1 - t * .4), GOLD, (1 - t) * this.bright, t * 1.4); this.flare(g, x, y, c * 1.1, GOLD, (1 - t) * .7 * this.bright, -t); });
    this.shards(x, y, GOLD, 14, { kind: 'star', v: [2, 7], up: 4, life: 1.4 });
  }
  // ---------- 水晶狂熱：全盤蓄光、中央大爆、外框長出晶刺 ----------
  ignite() {
    const c = this.cell, S = this.size, m = S / 2; this.loop(m, m, S * .8, GOLD, 700); if (calm.matches) return;
    this.impact('frenzy', m, m); this.hitArt(0, m, m, S * .78, FIRE, 620); this.hitArt(3, m, m, S * .72, FIRE, 560, 60, .9); this.loop(m, m, S * .55, '#ffffff', 520, 60, .7); this.loop(m, m, S * 1.1, FIRE, 760, 120);
    this.cracks(m, m, S * .8, GOLD, 12, 520, 40); this.burstSpikes(m, m, 22, 2.6, 4.4, GOLD, FIRE, 560);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, x = m + Math.cos(a) * S * .46, y = m + Math.sin(a) * S * .46; this.hitArt(k % 3, x, y, c * 1.5, k % 2 ? FIRE : GOLD, 380, 120 + k * 26, .8); this.pillar(x, y, c * R(3.4, 5.6), k % 2 ? FIRE : GOLD, 480, 130 + k * 26); }
    for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, q = m * Math.min(1 / Math.abs(Math.cos(a) || 1e-6), 1 / Math.abs(Math.sin(a) || 1e-6)), l = c * R(.8, 1.8), w = c * R(.08, .15); this.add(880, (g, t) => { const f = clamp((t - .55) / .45); g.translate(m + Math.cos(a) * q, m + Math.sin(a) * q); g.rotate(a); g.globalAlpha = (1 - f) * this.bright; this.spike(g, l * out(clamp(t / .2)), w * (1 - f), k % 3 ? GOLD : FIRE); }); }
    this.shards(m, m, GOLD, 30, { kind: 'spark', v: [10, 24], up: 0, grav: 1 });
  }

  // ---------- 每格 ----------
  drawFx(dt) {
    this.clock += dt; const g = this.og, k = this.od, ms = dt * 1000, W = this.over.width / k, H = this.over.height / k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, this.over.width, this.over.height); g.globalCompositeOperation = 'lighter';
    const base = () => g.setTransform(k, 0, 0, k, this.ox * k, this.oy * k);
    if (this.frenzy && !calm.matches && Math.random() < dt * 26) { const e = Math.random() * 4 | 0, q = Math.random() * this.size; this.parts.push({ kind: 'spark', x: e === 0 ? 0 : e === 1 ? this.size : q, y: e < 2 ? q : e === 2 ? 0 : this.size, vx: R(-1, 1) * this.cell, vy: -this.cell * R(1.5, 4), life: 1, d: R(.8, 1.4), r: this.cell * R(.05, .1), color: Math.random() < .5 ? GOLD : FIRE, rot: 0, w: 3, grav: -2 }); }
    let dark = 0; this.dims = this.dims.filter(d => { d.t += ms; const a = Math.min(1, d.t / 50) * (1 - clamp((d.t - d.hold) / d.fade)); dark = Math.max(dark, d.level * a); return d.t < d.hold + d.fade; }); this.shadeEl.style.opacity = dark.toFixed(3);
    // 同屏爆光總量設上限，疊加才不會白成一片
    const load = this.fx.reduce((a, f) => a + (f.load && f.t >= 0 ? f.load * (1 - f.t / f.ms) : 0), 0); this.room = Math.min(1, (4 / Math.max(1, load)) ** .5);
    if (this.rays) this.speedLines(g, base, W, H, ms);
    for (const f of [...this.fx]) { f.t += ms; if (f.t < 0) continue; if (f.start) { f.start(); f.start = null; } if (f.t >= f.ms) continue; g.save(); base(); f.draw(g, f.t / f.ms); g.restore(); }
    this.fx = this.fx.filter(f => f.t < f.ms); base();
    for (const p of this.parts) {
      p.life -= dt * p.d; if (p.life <= 0) continue; p.vy += this.cell * p.grav * dt; const drag = Math.exp(-1.6 * dt); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.w * dt; const a = Math.min(1, p.life * 1.8);
      g.save(); g.translate(p.x, p.y); this.blob(g, 0, 0, p.r * 2.2, p.color, a * .5); g.globalAlpha = a;
      if (p.kind === 'spark') { g.rotate(Math.atan2(p.vy, p.vx)); const l = Math.min(this.cell * 1.2, Math.hypot(p.vx, p.vy) * .07); g.drawImage(bladeArt(p.color), -l, -p.r * 1.1, l * 1.3, p.r * 2.2); }
      else if (p.kind === 'star') this.flare(g, 0, 0, p.r * 2.4, p.color, a, p.rot);
      else { g.rotate(p.rot); g.translate(-p.r * 1.3, 0); this.spike(g, p.r * 2.8, p.r * .8, p.color); }
      g.restore();
    }
    this.parts = this.parts.filter(p => p.life > 0); g.globalAlpha = 1;
    // 閃光集中在畫面四周，盤面中央仍看得到
    if (this.flashK > .02) { g.setTransform(k, 0, 0, k, 0, 0); const f = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.hypot(W, H) * .55); f.addColorStop(0, 'rgba(255,190,90,.10)'); f.addColorStop(1, 'rgba(255,130,40,.75)'); g.globalAlpha = this.flashK; g.fillStyle = f; g.fillRect(0, 0, W, H); this.flashK *= Math.exp(-dt * 12); } else this.flashK = 0;
    this.quake(dt);
    const busy = !!(this.fx.length || this.parts.length || this.texts.length || this.dims.length || this.rays || this.flashK || this.jolt); if (!busy) this.dirty = this.wet; this.wet = busy; if (busy) this.dirty = true;
  }
  speedLines(g, base, W, H, ms) {
    const r = this.rays; r.t += ms; const a = r.k * Math.min(1, r.t / 40) * (1 - clamp((r.t - r.ms * .5) / (r.ms * .5))); if (r.t >= r.ms) { this.rays = null; return; }
    g.setTransform(this.od, 0, 0, this.od, 0, 0); const cx = r.x + this.ox, cy = r.y + this.oy, far = Math.hypot(W, H); let s = Math.floor(this.clock * 16) * 7.13 + 1; const rnd = () => (s = Math.sin(s * 91.7) * 43758.5453, s -= Math.floor(s));
    // 針形細線：近中心收尖、往外變寬
    for (const [n, col, al] of [[64, r.color, .8], [30, '#ffffff', .6]]) { g.fillStyle = col; g.globalAlpha = Math.min(1, a * al); g.beginPath(); for (let k = 0; k < n; k++) { const t = rnd() * TAU, i = Math.min(W, H) * (.36 + rnd() * .34), w = .0012 + rnd() * .0042; g.moveTo(cx + Math.cos(t) * i, cy + Math.sin(t) * i); g.lineTo(cx + Math.cos(t - w) * far, cy + Math.sin(t - w) * far); g.lineTo(cx + Math.cos(t + w) * far, cy + Math.sin(t + w) * far); } g.fill(); }
  }
  // 平滑亂動；逐格亂數看起來會像掉格
  quake(dt) {
    if (this.jolt < .015 && this.zoom < .001) { if (this.jolt) this.app.style.transform = ''; this.jolt = this.zoom = 0; this.push = [0, 0]; return; }
    const T = this.clock, a = this.jolt ** 1.4, w = s => (Math.sin(T * 61 + s) + Math.sin(T * 97 + s * 2.3) * .6 + Math.sin(T * 37 + s * 4.1) * .5) / 2.1;
    this.app.style.transform = `translate(${(w(1) * a * 9 + this.push[0]).toFixed(2)}px,${(w(5) * a * 9 + this.push[1]).toFixed(2)}px) rotate(${(w(9) * a * .5).toFixed(3)}deg) scale(${(1 + this.zoom + a * .022).toFixed(4)})`;
    this.jolt *= Math.exp(-dt * 6); this.zoom *= Math.exp(-dt * 8); this.push = this.push.map(v => v * Math.exp(-dt * 12));
  }
  drawTexts(dt) { const og = this.og; const g = this.wg; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.words.width, this.words.height); if (this.texts.length) { g.setTransform(this.od, 0, 0, this.od, this.ox * this.od, this.oy * this.od); this.og = g; super.drawTexts(dt); this.og = og; } }
}
