// 戰場發光特效：只讀戰鬥事件與站位，不改任何數值。全部以加色疊加畫在同一張畫布上。
import * as art from './glow-art.js?v=20261231-R6.8-monsters1';
import {getHeroSkills} from './hero-skills.js?v=20261221-17b';
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), clamp = t => Math.max(0, Math.min(1, t)), out = t => 1 - (1 - t) ** 3;
export const glowOn = () => { try { return new URLSearchParams(location.search).get('fx') !== 'old'; } catch { return true; } };

// 普攻 → 主技能 → 副技能 → 大招，逐級加大
export const TIERS = Object.freeze([
  {boom:.30, dim:0,   shake:.06, zoom:0,    lines:0,   flash:0,  sparks:4},
  {boom:.56, dim:.20, shake:.24, zoom:.006, lines:0,   flash:0,  sparks:9},
  {boom:.80, dim:.36, shake:.46, zoom:.014, lines:.4,  flash:0,  sparks:14},
  {boom:1.55,dim:.62, shake:1.1, zoom:.04,  lines:1,   flash:.6, sparks:28},
]);
const ORDER = {attack:0, primary:1, secondary:2, ultimate:3};
// 原始隊員的主技能沒有效果代號，依實際作用補上
const PRIMARY = {pot:'brace', bear:'hit', flag:'mark', medic:'patch', runner:'hit', nilo:'interrupt', 'runner-sr':'hit', neon:'hit', yaocen:'pierce', kuroha:'mend', queen:'hit', frostbear:'aurora', selevna:'mend'};
const LOOK = {
  pot:['#ff8420','#ffd98a','ember'], bear:['#ff6410','#ffc04a','ember'], frostbear:['#28c8ff','#b9a8ff','ice'], flag:['#ffac10','#ff8a4a','star'], medic:['#2ee87c','#d8ffb0','leaf'],
  runner:['#18a8ff','#d8f6ff','spark'], 'runner-sr':['#3088ff','#7affd8','spark'], nilo:['#20d888','#e4ffb0','spark'], neon:['#ff20c0','#4ff0ff','spark'], yaocen:['#b0e010','#ffe77a','spark'],
  kuroha:['#ff4ca8','#ffd9ec','petal'], queen:['#a84cff','#ffd978','star'], selevna:['#3c8cff','#ffe9a8','star'],
  'reed-shield':['#a8dc6a','#f0ffb0','leaf'], 'bell-port':['#ffc04a','#fff0b0','note'], 'kite-shot':['#30d0ff','#e8fff8','spark'], 'moss-herb':['#4cd84a','#d8ffa0','leaf'], 'rope-knot':['#2a88ff','#bfe4ff','drop'], 'chalk-route':['#6c9cff','#a8c8ff','spark'],
  'tide-buckler':['#18b8e0','#c8fff4','drop'], 'kiln-gate':['#ff6a2c','#ffc860','ember'], 'swift-shuttle':['#ff4c8c','#ffd8a8','spark'], 'wax-mender':['#ffa010','#fff0a8','petal'], 'tea-steam':['#4cd880','#f4ffd8','leaf'], 'hook-pilot':['#28a0d0','#ffd890','drop'], 'glass-chime':['#58b0ff','#ffc8f4','note'],
  'forge-tortoise':['#20d0a0','#ffd070','ember'], 'loom-guard':['#b050ff','#ffd0f0','petal'], 'flare-skater':['#ff5a2c','#ffd24a','ember'], 'rain-cantor':['#2c9cff','#c8f8ff','drop'], 'moth-signal':['#98e828','#d8b8ff','petal'],
  'dawn-suture':['#ff8c30','#fff0c8','petal'], 'prism-trap':['#38ccff','#ff9cf0','ice'], 'sky-bastion':['#ffb820','#a8e0ff','star'], 'spring-crown':['#18d8c4','#d8fff0','drop'], 'eclipse-bell':['#8c3cff','#ffb84a','note'],
};
const FOE = '#ff5a2a', HEAVY = '#ff2a18';
export const skillOf = (id, skillId) => skillId === 'primary' && PRIMARY[id] || getHeroSkills({id})?.find(s => s.id === skillId)?.effect || (id === 'queen' ? 'burst' : 'hit');

export function createGlowFX() {
  let fx = [], parts = [], dims = [], rays = null, shake = 0, zoom = 0, flash = 0, flashAt = -9, flashColor = FOE, room = 1, last = 0, clock = 0, frame = null;
  const add = (ms, draw, o = {}) => { if (fx.length < 240) fx.push({t:-(o.delay || 0), ms, draw, ...o}); };
  const at = (delay, start) => fx.push({t:-delay, ms:1, start});

  // ---------- 畫筆 ----------
  const blob = (g, x, y, r, color, a) => { if (a > 0 && r > 0) { g.globalAlpha = Math.min(1, a); g.drawImage(art.glow(color), x - r, y - r, r * 2, r * 2); } };
  function flare(g, x, y, r, color, a, rot = 0) {
    if (a <= 0) return; blob(g, x, y, r * .8, color, a); g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = Math.min(1, a); g.fillStyle = '#fff'; g.beginPath();
    for (let k = 0; k < 16; k++) { const q = k % 2 ? r * .05 : k % 4 ? r * .32 : k % 8 ? r * .6 : r, n = k / 16 * TAU; g.lineTo(Math.cos(n) * q, Math.sin(n) * q); } g.fill(); g.restore();
  }
  function boom(row, x, y, r, color, ms, delay = 0, gain = 1) {
    const rot = R(0, TAU), S = art.HIT;
    add(ms, (g, t) => { const img = art.hit(color); if (!img) return blob(g, x, y, r, color, (1 - t) * gain); const f = Math.min(5.999, t * 6), i = Math.floor(f), k = clamp((f - i - .35) / .65), q = r * (.75 + .37 * out(t)), v = gain * room * (1 - clamp((t - .8) / .2)); g.translate(x, y); g.rotate(rot); for (const [n, a] of [[i, 1 - k], [Math.min(5, i + 1), k]]) if (a > .01) { g.globalAlpha = Math.min(1, a * v); g.drawImage(img, n * S + 1, row * S + 1, S - 2, S - 2, -q, -q, q * 2, q * 2); } }, {delay, load:gain * (r / frame.U) ** 1.2});
  }
  // flat < 1 是貼地的橢圓環
  function loop(x, y, r, color, ms, {delay = 0, gain = 1, flat = 1, from = 0, ground} = {}) { const s = R(0, TAU), w = R(-1, 1); add(ms, (g, t) => { const q = (from + (r - from) * out(t)) * 256 / 216; g.translate(x, y); g.scale(1, flat); g.rotate(s + w * t); g.globalAlpha = Math.min(1, (1 - t) ** 1.2 * gain); g.drawImage(art.ring(color), -q, -q, q * 2, q * 2); }, {delay, ground}); }
  function zap(pts, color, ms, delay = 0, w = 1) {
    const path = [], u = frame.U; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(2, Math.round(L / u * 7)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const j = k && k < n ? u * R(-.07, .07) : 0; path.push([a[0] + (b[0] - a[0]) * k / n - (b[1] - a[1]) / L * j, a[1] + (b[1] - a[1]) * k / n + (b[0] - a[0]) / L * j]); } }
    add(ms, (g, t) => { const a = (1 - t) * (.7 + .3 * Math.sin(t * 40)); g.lineJoin = 'round'; for (const [lw, c, al] of [[u * .055 * w, color, .2], [u * .02 * w, color, .8], [Math.max(.8, u * .008 * w), '#ffffff', 1]]) { g.globalAlpha = Math.min(1, a * al); g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); path.forEach(p => g.lineTo(...p)); g.stroke(); } }, {delay});
  }
  const cracks = (x, y, r, color, n, ms, delay = 0) => { for (let k = 0; k < n; k++) { let a = k / n * TAU + R(-.2, .2), px = x, py = y; const pts = [[x, y]]; for (let s = 0; s < 3; s++) { a += R(-.4, .4); px += Math.cos(a) * r / 3; py += Math.sin(a) * r / 3; pts.push([px, py]); } zap(pts, color, ms, delay, .8); } };
  // 光矛：頭往前竄、尾巴跟上，兩端都是尖的
  function streak(a, b, w, color, ms, delay = 0, tail = .55) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[1] - a[1], b[0] - a[0]); add(ms, (g, t) => { const h = clamp(t * 1.45), q = clamp((t * 1.45 - tail) / 1), k = 1 - clamp((t - .7) / .3); g.translate(...a); g.rotate(rot); g.globalAlpha = k; g.drawImage(art.blade(color), L * q, -w, Math.max(1, L * (h - q)), w * 2); if (h < 1) { g.rotate(0); flare(g, L * h, 0, w * 1.5, color, k); } }, {delay}); }
  function cut(x, y, r, color, rot, ms, delay = 0) { add(ms, (g, t) => { const k = out(clamp(t * 2.2)), a = 1 - clamp((t - .35) / .65); g.translate(x, y); g.rotate(rot + (k - 1) * 1.5); g.scale(1, .42 + .2 * k); g.globalAlpha = a; g.drawImage(art.slash(color), -r, -r, r * 2, r * 2); }, {delay}); }
  function pillar(x, foot, h, w, color, ms, delay = 0, gain = 1) { add(ms, (g, t) => { const q = h * out(clamp(t * 3)); g.translate(x, foot); g.rotate(-Math.PI / 2); g.globalAlpha = Math.min(1, Math.sin(Math.PI * clamp(t * .9 + .1)) * gain); g.drawImage(art.blade(color), -q * .08, -w * (1 - t * .5), q * 1.08, w * 2 * (1 - t * .5)); }, {delay}); }
  function spikes(x, y, n, r0, r1, color, alt, ms, delay = 0) { const u = frame.U, sp = Array.from({length:n}, (_, k) => ({a:k / n * TAU + R(-.14, .14), l:u * (k % 2 ? r1 : r0) * R(.85, 1.1), w:u * R(.03, .055), c:k % 3 ? color : alt})); add(ms, (g, t) => { const k = out(clamp(t / .18)), f = clamp((t - .35) / .65); for (const s of sp) { g.save(); g.translate(x, y); g.rotate(s.a); g.globalAlpha = 1 - f; g.drawImage(art.spike(s.c), u * (.05 + f * .5), -s.w * 1.25, s.l * k * (1 - f * .4), s.w * 2.5 * (1 - f * .6)); g.restore(); } }, {delay}); }
  function gather(x, y, r, color, ms) { const u = frame.U; add(ms, (g, t) => { g.strokeStyle = color; g.lineWidth = Math.max(.8, u * .01); g.globalAlpha = t; for (let k = 0; k < 18; k++) { const a = k * .349 + .2, q = r * (1 + k % 3 * .3) * (1 - t), e = q + r * .4 * (1 - t); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); g.stroke(); } flare(g, x, y, r * (.3 + .4 * t), color, t, t * 2); }); }
  function spray(x, y, n, L, {v = [1.4, 3.6], up = 0, grav = 1.4, life = .7, kind = L.motif, size = 1} = {}) { const u = frame.U; for (let k = 0; k < n && parts.length < 170; k++) { const a = R(0, TAU), s = u * R(...v); parts.push({kind, x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s * .8 - up * u, grav:grav * u, life:1, d:R(.8, 1.3) / life, r:u * R(.02, .042) * size, color:k % 3 ? L.main : L.alt, rot:R(0, TAU), w:R(-5, 5)}); } }

  // 白天場景會把疊加色洗白，先在特效後方墊一塊柔暗
  const shade = (x, y, r, a, ms, delay = 0) => add(ms, (g, t) => { const k = Math.min(1, t * 8) * (1 - clamp((t - .55) / .45)); g.globalCompositeOperation = 'source-over'; g.translate(x, y); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, `rgba(4,6,26,${a * k})`); f.addColorStop(.5, `rgba(4,6,26,${a * k * .7})`); f.addColorStop(1, 'rgba(4,6,26,0)'); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); }, {delay, ground:true});

  // ---------- 畫面反饋 ----------
  function impact(tier, x, y, color, force = 1) {
    const T = TIERS[tier]; shake = Math.max(shake, T.shake * force); zoom = Math.max(zoom, T.zoom * force);
    if (T.dim) dims.push({level:T.dim, hold:tier === 3 ? 260 : 90, fade:320, t:0});
    if (T.lines && force >= 1) rays = {x, y, k:T.lines, t:0, ms:tier === 3 ? 460 : 260, color};
    if (T.flash && clock - flashAt > .34) { flashAt = clock; flash = T.flash; flashColor = color; }
  }
  function blast(tier, E, L, delay = 0, force = 1) {
    const T = TIERS[tier], u = frame.U;
    at(delay, () => { impact(tier, E.x, E.y, L.main, force); spray(E.x, E.y, T.sparks, L); spray(E.x, E.y, T.sparks >> 1, L, {kind:'spark', v:[3, 7], grav:.4, life:.45}); });
    boom(tier === 3 ? 0 : tier ? tier % 3 : 3, E.x, E.y, u * T.boom, L.main, tier === 3 ? 460 : 320, delay, tier === 3 ? .82 : tier ? 1 : .8);
    shade(E.x, E.y, u * (.7 + T.boom), tier ? .62 : .4, 420, Math.max(0, delay - 60));
    if (tier) loop(E.x, E.y, u * T.boom * 1.05, L.main, 380, {delay});
    if (tier > 1) { cracks(E.x, E.y, u * T.boom, L.alt, tier * 3, 300, delay); loop(E.x, E.foot, u * T.boom * 1.3, L.alt, 460, {delay, flat:.3, ground:true}); }
    if (tier === 3) { boom(3, E.x, E.y, u * 1.5, art.FIRE, 420, delay + 60, .45); spikes(E.x, E.y, 18, .9, 1.5, L.main, L.alt, 460, delay); loop(E.x, E.y, u * 2.4, L.alt, 560, {delay:delay + 70}); for (let k = 0; k < 5; k++) { const a = k * 1.257 + R(-.3, .3); boom(1 + k % 2, E.x + Math.cos(a) * u * .75, E.y + Math.sin(a) * u * .6, u * .5, k % 2 ? L.main : L.alt, 320, delay + 80 + k * 34, .5); pillar(E.x + (k - 2) * u * .3, E.foot, u * R(1.8, 3), u * .1, k % 2 ? L.main : L.alt, 420, delay + 60 + k * 30); } }
  }
  // ---------- 十四種技能效果 ----------
  const act = {
    hit(c) { const {S, E, L, tier, melee} = c, u = frame.U, d = c.wait; if (melee) for (let k = 0; k < tier; k++) cut(E.x, E.y, u * (.55 + tier * .14), k ? L.alt : L.main, -.6 + k * 1.9, 300, d + k * 70); else for (let k = 0; k < tier; k++) streak([S.x, S.y], [E.x, E.y + (k - (tier - 1) / 2) * u * .16], u * (.09 + tier * .03), k ? L.alt : L.main, 230, Math.max(0, d - 110) + k * 60); blast(tier, E, L, d + (tier - 1) * 60); },
    burst(c) { const {S, E, L} = c, u = frame.U, d = c.wait + 60; gather(S.x, S.y, u * .7, L.main, d); for (let k = 0; k < 7; k++) { const x = E.x + R(-1.3, 1.3) * u, y = E.foot - u * R(3, 4.2), land = [E.x + R(-.35, .35) * u, E.y + R(-.2, .3) * u]; streak([x, y], land, u * R(.1, .17), k % 2 ? L.main : L.alt, 240, d + k * 42); boom(3, ...land, u * .45, k % 2 ? L.main : L.alt, 260, d + k * 42 + 150, .7); } dims.push({level:.5, hold:d + 300, fade:300, t:0}); blast(3, E, L, d + 390); },
    pierce(c) { const {S, E, L, tier} = c, u = frame.U, d = c.wait, a = Math.atan2(E.y - S.y, E.x - S.x), far = [E.x + Math.cos(a) * u * 1.6, E.y + Math.sin(a) * u * 1.6]; gather(S.x, S.y, u * .5, L.main, d); for (let k = -2; k <= 2; k++) streak([S.x - Math.sin(a) * k * u * .09, S.y + Math.cos(a) * k * u * .09], [far[0] - Math.sin(a) * k * u * .16, far[1] + Math.cos(a) * k * u * .16], u * (k ? .05 : .13 + tier * .05), k ? L.alt : L.main, 330, d + Math.abs(k) * 26, .8); cut(E.x, E.y, u * .8, L.main, a - .2, 320, d + 110); cut(E.x, E.y, u * .8, L.alt, a + 2.9, 320, d + 160); blast(tier, E, L, d + 230); },
    interrupt(c) { const {E, L, tier} = c, u = frame.U, d = c.wait, n = tier === 3 ? 6 : 1 + tier; for (let k = 0; k < n; k++) { const x = E.x + R(-.9, .9) * u; zap([[x, E.y - u * 2.6], [E.x + R(-.3, .3) * u, E.y - u * 1.1], [E.x + R(-.12, .12) * u, E.y]], k % 2 ? L.alt : L.main, 280, d + k * 40, 1.2); } spikes(E.x, E.y, 10, .5, .8, L.alt, L.main, 340, d + 30); loop(E.x, E.y, u * .3, L.main, 260, {from:u * 1.2}); blast(tier, E, L, d + 40); },
    break(c) { gather(c.S.x, c.S.y, frame.U * .6, c.L.main, c.wait); act.interrupt(c); },
    mark(c) { const {S, E, L, tier} = c, u = frame.U, d = c.wait; shade(E.x, E.y, u * 1.7, .6, 760, d); streak([S.x, S.y], [E.x, E.y], u * .08, L.main, 220, Math.max(0, d - 120)); loop(E.x, E.y, u * .5, L.main, 420, {delay:d, from:u * 1.5}); add(560, (g, t) => sight(g, E, L, out(clamp(t * 2.4)), 1 - clamp((t - .6) / .4)), {delay:d}); at(d + 120, () => impact(Math.min(tier, 1), E.x, E.y, L.main, .7)); boom(4, E.x, E.y, u * (.3 + tier * .1), L.alt, 280, d + 150, .7); },
    brace(c) { shield(c, frame.party.filter(a => a.front)); },
    aurora(c) { shield(c, frame.party); if (c.event.interrupted) act.interrupt({...c, tier:1}); },
    rearWard(c) { shield(c, frame.party.filter(a => !a.front)); },
    ward(c) { shield(c, [c.A]); },
    patch(c) { heal(c, [c.A]); }, mend(c) { heal(c, [c.A]); }, partyHeal(c) { heal(c, frame.party); },
    rescue(c) { heal(c, [c.A]); shield(c, [c.A]); },
    rally(c) { const {E, L} = c, u = frame.U; soften(c.tier); frame.party.forEach((a, k) => { loop(a.x, a.foot, a.r * 1.1, L.main, 460, {delay:k * 50, flat:.32, ground:true}); pillar(a.x, a.foot, u * 2.1, u * .12, k % 2 ? L.main : L.alt, 560, k * 50); streak([a.x, a.y], [E.x, E.y], u * .07, k % 2 ? L.main : L.alt, 300, 260 + k * 45); at(k * 50, () => spray(a.x, a.y, 7, L, {up:1.4, grav:-.2})); }); at(480, () => impact(1, E.x, E.y, L.main)); boom(4, E.x, E.y, u * .7, L.main, 320, 480, .9); },
  };
  const soften = tier => { if (tier === 3) { dims.push({level:.46, hold:320, fade:360, t:0}); shake = Math.max(shake, .3); zoom = Math.max(zoom, .012); } else if (tier > 1) dims.push({level:.2, hold:120, fade:300, t:0}); };
  function shield({S, L, tier}, list) {
    const u = frame.U; soften(tier); list.filter(Boolean).forEach((a, k) => { const d = 60 + k * 70, r = a.r * (.95 + tier * .1); shade(a.x, a.y, a.r * (1.5 + tier * .25), .55, 700, d); if (a.x !== S.x) streak([S.x, S.y], [a.x, a.y], u * .06, L.alt, 200, d - 60);
      loop(a.x, a.foot, a.r * 1.2, L.main, 460, {delay:d, flat:.32, ground:true}); add(620, (g, t) => { const q = r * (.5 + .5 * out(clamp(t * 3))); g.globalAlpha = (1 - clamp((t - .5) / .5)); g.drawImage(art.dome(L.main), a.x - q, a.y - q * .98, q * 2, q * 2); flare(g, a.x - q * .4, a.y - q * .72, a.r * .3 * (1 - t), L.alt, 1 - t); }, {delay:d});
      if (tier > 1) for (let j = 0; j < 3; j++) pillar(a.x + (j - 1) * a.r * .6, a.foot, a.r * (tier + 1), a.r * .12, j % 2 ? L.main : L.alt, 460, d + j * 40, .8); at(d, () => spray(a.x, a.y, 3 + tier * 3, L, {v:[.5, 1.4], up:.6, grav:.3})); });
  }
  function heal({S, L, tier}, list) {
    const u = frame.U; soften(tier); list.filter(Boolean).forEach((a, k) => { const d = 60 + k * 80, H = a.r * (1.7 + tier * .7); shade(a.x, a.y, a.r * (1.5 + tier * .3), .6, 820, d); if (a.x !== S.x) streak([S.x, S.y], [a.x, a.y], u * .06, L.alt, 220, d - 60);
      pillar(a.x, a.foot, H * 1.2, a.r * (.62 + tier * .1), L.main, 760, d, .9); for (const s of [-1, 1]) pillar(a.x + s * a.r * .38, a.foot, H * .75, a.r * .14, L.alt, 620, d + 90, .8); boom(4, a.x, a.y, a.r * (.8 + tier * .2), L.main, 360, d, .6); loop(a.x, a.foot, a.r * 1.15, L.main, 620, {delay:d, flat:.32, ground:true}); loop(a.x, a.foot, a.r * .7, L.alt, 520, {delay:d + 90, flat:.32, ground:true});
      // 兩股細光繞著身體往上
      add(720, (g, t) => { g.lineJoin = 'round'; for (const s of [0, Math.PI]) { g.strokeStyle = s ? L.alt : L.main; g.lineWidth = Math.max(.9, a.r * .035); for (let j = 0; j < 22; j++) { const u0 = t * 1.35 - j * .02, u1 = u0 - .022; if (u1 < 0 || u0 > 1) continue; g.globalAlpha = (1 - j / 22) * (1 - u0 * .6); g.beginPath(); for (const v of [u0, u1]) g.lineTo(a.x + Math.sin(v * 9 + s) * a.r * .55 * (1 - v * .4), a.foot - v * H * .85); g.stroke(); } } }, {delay:d});
      for (let j = 0; j < 3; j++) at(d + j * 130, () => spray(a.x, a.foot - a.r * .3, 2 + tier, L, {v:[.15, .7], up:1.1, grav:-.5, life:1})); });
    if (tier === 3) { const m = list.reduce((s, a) => s + a.x, 0) / list.length, f = Math.max(...list.map(a => a.foot)); loop(m, f - u * .2, u * 2.4, L.main, 820, {flat:.34, ground:true}); loop(m, f - u * .2, u * 1.7, L.alt, 700, {delay:120, flat:.34, ground:true}); }
  }
  // 破綻準星：四段細弧加四枚尖角
  function sight(g, E, L, k, a) { const r = frame.U * (.95 - .4 * k); g.save(); g.translate(E.x, E.y); g.rotate((1 - k) * 1.6 + clock * .35); g.strokeStyle = L.main; for (let j = 0; j < 4; j++) { g.rotate(TAU / 4); g.globalAlpha = a * .3; g.lineWidth = frame.U * .03; g.beginPath(); g.arc(0, 0, r, .22, 1.35); g.stroke(); g.globalAlpha = a; g.lineWidth = Math.max(1, frame.U * .01); g.beginPath(); g.arc(0, 0, r, .22, 1.35); g.stroke(); g.globalAlpha = a * .9; g.drawImage(art.spike(L.alt), r * 1.22, -r * .07, -r * .42, r * .14); } g.restore(); }

  // ---------- 對外 ----------
  // place：每格的站位。party 為活著的隊員，foe 為敵人中心
  function place(p) { frame = p; }
  const lookOf = id => { const [main, alt, motif] = LOOK[id] || ['#ffc24a', '#fff0b8', 'spark']; return {main, alt, motif}; };
  let markLook = lookOf('flag'), shieldLook = lookOf('pot');
  function cast(actor, event, slowBody) {
    if (!frame?.foe || !actor) return; const S = frame.party.find(a => a.slot === actor.slot); if (!S) return;
    const kind = skillOf(actor.id, event.skillId), tier = ORDER[event.skillId] ?? 1, L = lookOf(actor.id), A = frame.party.find(a => a.slot === event.targetSlot) || S;
    if (kind === 'mark') markLook = L; if (kind === 'brace') shieldLook = L;
    const body = add; body(260, (g, t) => { flare(g, S.x, S.y, S.r * (.7 + tier * .25) * (1 - t * .4), L.main, 1 - t, t); }); if (tier > 1) loop(S.x, S.foot, S.r * (.8 + tier * .25), L.main, 420, {flat:.32, ground:true});
    (act[kind] || (kind === 'starfall' ? act.burst : act.hit))({S, E:frame.foe, A, L, tier, event, melee:S.front, wait:slowBody ? 300 : 130});
  }
  function attack(actor) {
    const S = frame?.party.find(a => a.slot === actor?.slot), E = frame?.foe; if (!S || !E) return; const L = lookOf(actor.id), u = frame.U, e = {...E, x:E.x + R(-.18, .18) * u, y:E.y + R(-.18, .18) * u};
    if (S.front) cut(e.x, e.y, u * .42, L.main, R(-1, 1), 240, 90); else streak([S.x, S.y], [e.x, e.y], u * .07, L.main, 210);
    blast(0, e, L, 130);
  }
  function foeHit(slots, heavy, origin) {
    const E = origin ?? frame?.foe; if (!E) return; const u = frame.U, L = {main:heavy ? HEAVY : FOE, alt:'#ffb03a', motif:'ember'};
    for (const slot of slots) { const a = frame.party.find(p => p.slot === slot); if (!a) continue; shade(a.x, a.y, a.r * (heavy ? 2 : 1.2), heavy ? .6 : .35, 420, 60); streak([E.x, E.y], [a.x, a.y], u * (heavy ? .16 : .07), L.main, 220); for (let k = 0; k < (heavy ? 3 : 1); k++) cut(a.x + (k - 1) * a.r * .2 * !!heavy, a.y, a.r * (heavy ? 1.5 : .85), L.main, 2.3 + k * .14, 260, 110 + k * 30); boom(heavy ? 0 : 3, a.x, a.y, a.r * (heavy ? 1.5 : .7), L.main, 320, 140, .9); at(140, () => spray(a.x, a.y, heavy ? 9 : 3, L)); if (heavy) { loop(a.x, a.foot, a.r * 1.7, L.main, 420, {delay:140, flat:.32, ground:true}); cracks(a.x, a.y, a.r * 1.4, L.main, 5, 260, 150); } }
    at(140, () => { shake = Math.max(shake, heavy ? .75 : .14); if (heavy) { zoom = Math.max(zoom, .016); dims.push({level:.34, hold:100, fade:280, t:0}); } });
  }
  function foeHeal() { const E = frame?.foe; if (!E) return; const L = {main:'#8ee05a', alt:'#e0ffb0'}; loop(E.x, E.foot, frame.U * .8, L.main, 600, {flat:.32, ground:true}); pillar(E.x, E.foot, frame.U * 1.6, frame.U * .2, L.main, 700); }
  function step(now) { const dt = Math.min(.05, Math.max(0, now - last)); last = now; clock += dt; const ms = dt * 1000; for (const f of [...fx]) { f.t += ms; if (f.t >= 0 && f.start) { f.start(); f.start = null; f.ms = 0; } } fx = fx.filter(f => f.t < f.ms || f.start); const load = fx.reduce((a, f) => a + (f.load && f.t >= 0 ? f.load * (1 - f.t / f.ms) : 0), 0); room = Math.min(1, (1.7 / Math.max(1, load)) ** .5); if (rays && (rays.t += ms) >= rays.ms) rays = null; flash *= Math.exp(-dt * 12); if (flash < .02) flash = 0; shake *= Math.exp(-dt * 6.5); zoom *= Math.exp(-dt * 8); if (shake < .012) shake = 0; if (zoom < .0008) zoom = 0; dims = dims.filter(d => (d.t += ms) < d.hold + d.fade); for (const p of parts) { p.life -= dt * p.d; p.vy += p.grav * dt; const drag = Math.exp(-1.8 * dt); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.w * dt; } parts = parts.filter(p => p.life > 0); }
  // 平滑亂動；放大量永遠蓋得住位移，邊緣不會露出來
  function camera(c, w, h) { if (!shake && !zoom) return; const a = shake ** 1.4, n = s => (Math.sin(clock * 61 + s) + Math.sin(clock * 97 + s * 2.3) * .6 + Math.sin(clock * 37 + s * 4.1) * .5) / 2.1, k = 1 + zoom + a * .045, m = Math.min(w, h); c.translate(w / 2 + n(1) * a * m * .016, h / 2 + n(5) * a * m * .016); c.scale(k, k); c.translate(-w / 2, -h / 2); }
  function paint(c, ground) { c.save(); c.globalCompositeOperation = 'lighter'; for (const f of fx) if (f.draw && f.t >= 0 && !!f.ground === ground) { c.save(); f.draw(c, Math.min(1, f.t / f.ms)); c.restore(); } c.restore(); }
  function drawGround(c, w, h) { let k = 0; for (const d of dims) k = Math.max(k, d.level * Math.min(1, d.t / 60) * (1 - clamp((d.t - d.hold) / d.fade))); if (k > .01) { c.fillStyle = `rgba(3,5,20,${k})`; c.fillRect(-w * .1, -h * .1, w * 1.2, h * 1.2); } paint(c, true); }
  function drawTop(c, w, h, state) {
    c.save(); c.globalCompositeOperation = 'lighter';
    // 持續中的護盾與破綻只留很淡的一層，不搶畫面
    if (state && frame?.foe) {
      const hold = .3 + .08 * Math.sin(clock * 3); for (const a of frame.party) { const L = state.auroraBarrier > 0 ? lookOf('frostbear') : a.front && state.shield > 0 ? shieldLook : a.ward > 0 ? lookOf('selevna') : null; if (L) { const q = a.r * .95; c.globalAlpha = hold; c.drawImage(art.dome(L.main), a.x - q, a.y - q * .98, q * 2, q * 2); } }
      if (state.mark > 0) sight(c, frame.foe, markLook, 1, .5);
    }
    c.restore(); paint(c, false);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of parts) { const a = Math.min(1, p.life * 1.8); c.save(); c.translate(p.x, p.y); blob(c, 0, 0, p.r * 2.4, p.color, a * .5); c.globalAlpha = a;
      if (p.kind === 'spark' || p.kind === 'ember') { c.rotate(Math.atan2(p.vy, p.vx)); const l = Math.min(frame.U * .4, Math.hypot(p.vx, p.vy) * .07 + p.r); c.drawImage(art.blade(p.color), -l, -p.r, l * 1.3, p.r * 2); }
      else if (p.kind === 'star') flare(c, 0, 0, p.r * 2.4, p.color, a, p.rot);
      else if (p.kind === 'ice') { c.rotate(p.rot); c.drawImage(art.spike(p.color), -p.r * 1.5, -p.r * .45, p.r * 3, p.r * .9); }
      else if (p.kind === 'drop' || p.kind === 'note') { c.strokeStyle = p.color; c.lineWidth = Math.max(.8, p.r * .3); c.beginPath(); c.arc(0, 0, p.r * (p.kind === 'note' ? 1.5 - p.life * .8 : .8), 0, TAU); c.stroke(); }
      else { c.rotate(p.rot); c.fillStyle = p.color; c.beginPath(); c.moveTo(-p.r * 1.5, 0); c.quadraticCurveTo(0, -p.r * 1.1, p.r * 1.5, 0); c.quadraticCurveTo(0, p.r * 1.1, -p.r * 1.5, 0); c.fill(); }
      c.restore(); }
    if (rays) { const a = rays.k * Math.min(1, rays.t / 40) * (1 - clamp((rays.t - rays.ms * .5) / (rays.ms * .5))); { const far = Math.hypot(w, h), m = Math.min(w, h); let s = Math.floor(clock * 16) * 7.13 + 1; const rnd = () => (s = Math.sin(s * 91.7) * 43758.5453, s -= Math.floor(s)); for (const [n, col, al] of [[60, rays.color, .75], [26, '#ffffff', .5]]) { c.fillStyle = col; c.globalAlpha = Math.min(1, a * al); c.beginPath(); for (let k = 0; k < n; k++) { const t = rnd() * TAU, i = m * (.34 + rnd() * .34), q = .0012 + rnd() * .0042; c.moveTo(rays.x + Math.cos(t) * i, rays.y + Math.sin(t) * i); c.lineTo(rays.x + Math.cos(t - q) * far, rays.y + Math.sin(t - q) * far); c.lineTo(rays.x + Math.cos(t + q) * far, rays.y + Math.sin(t + q) * far); } c.fill(); } } }
    if (flash > .02) { const f = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .55); f.addColorStop(0, flashColor + '10'); f.addColorStop(1, flashColor + 'b0'); c.globalAlpha = flash; c.fillStyle = f; c.fillRect(0, 0, w, h); }
    c.restore();
  }
  const warmed = new Set();
  // 換色要逐像素算，一格只準備一種顏色，避免第一次出招卡住
  function warm(party) { for (const L of [...party.filter(Boolean).map(m => lookOf(m.id)), {main:FOE, alt:HEAVY}]) { for (const c of [L.main, L.alt]) if (!warmed.has(c)) { if (!art.hit(c)) return; art.ring(c); art.blade(c); warmed.add(c); return; } } }
  return {place, cast, attack, foeHit, foeHeal, step, camera, drawGround, drawTop, warm, busy:() => !!(fx.length || parts.length || dims.length || rays || shake || flash), clear() { fx = []; parts = []; dims = []; rays = null; shake = zoom = flash = 0; }};
}
