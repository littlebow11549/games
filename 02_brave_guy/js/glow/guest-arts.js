// 小天使與惡夢超人招式的發光編排。傷害、範圍與時間都由 guest-combat.js 決定，這裡只畫。
import { GLOW } from './glow-fx.js?v=20261226items';
import { TIERS } from './courage-arts.js?v=20261226items';

const TAU = Math.PI * 2, GOLD = 2.39996;
/** 命中停格秒數，逐級加長。持續型大招的過程只震動不停格，否則會把招式時間拉長。 */
export const HOLD = Object.freeze({ skill1: .075, skill2: .1, skill3: .13, final: .2 });
const TINT = { frost: '#7fd4ff', rose: '#ff8cc0', night: '#b06cff', venom: '#c8ff50' };

export class GuestArts {
  /** punch(level)：震動、拉近、閃光與停格，由主程式提供。 */
  constructor(glow, punch = () => {}) { this.g = glow; this.punch = punch; this.runs = []; }
  clear() { for (const r of this.runs) r.gone = true; this.runs.length = 0; }
  /** 跟著 pos 移動、可提前結束的錨點。 */
  anchor(pos, f = { x: 0, z: 1 }) { const a = { get x() { return pos.x; }, get z() { return pos.z; }, vx: f.x, vz: f.z, gone: false }; this.runs = this.runs.filter((r) => !r.gone).slice(-12); this.runs.push(a); return a; }
  /** 換成角色色的爆擊貼圖；橘紅原色留給命中敵人的那一下。 */
  hit(pal, row, x, y, z, size, o = {}) { const g = this.g; g.add(GLOW.HIT, pal, { x, y, z, size, grow: o.grow ?? [.7, 1.15], life: o.life ?? .36, rot: g.rnd() * TAU, misc: [row, (o.gain ?? .62) / (1 + g.lit() * .08), 1, 0], at: o.at, bias: o.bias ?? -.4 }); }
  /** 大爆炸：角色色爆擊、地環、裂痕與碎光。 */
  boom(pal, x, z, r, at = 0, alt = 'light') {
    const g = this.g; this.hit(pal, Math.floor(g.rnd() * 3), x, r * .42, z, r, { at });
    g.ring(pal, x, z, r * 1.15, { at, life: .45, thick: .12 }); g.crack(pal, x, z, r * .9, { at, life: 1, n: 8 });
    g.sparks(alt, x, .5, z, 6, 5 + r * 2, { at, up: 1.5, scale: 1.2 });
  }
  /** 由地面刺出的尖刺；冰柱與暗影棘共用。 */
  spike(pal, x, z, h, w, o = {}) { const a = this.g.rnd() * TAU, k = h * (o.lean ?? .2); this.g.add(GLOW.LANCE, pal, { x, y: 0, z, axis: [Math.sin(a) * k + (o.dir?.x ?? 0) * h * .3, h, Math.cos(a) * k + (o.dir?.z ?? 0) * h * .3], w, life: o.life ?? .6, at: o.at, bias: .5 }); }
  /** 一對張開的羽翼：初級飛羽往外攤平，內側短羽往上收，每側 n 根。 */
  wings(pal, p, f, size, o = {}) {
    const n = o.n ?? 7;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = i / (n - 1), up = -.18 + t * 1.15, L = size * 1.35 * (1 - t * .5), out = Math.cos(up) * L * s, root = .25 + t * .12;
      this.g.add(GLOW.FEATHER, o.alt && i === n - 2 ? o.alt : pal, { on: o.on, x: p.x + f.z * s * root - f.x * .25, y: 1.1 + t * .5, z: p.z - f.x * s * root - f.z * .25, axis: [f.z * out, Math.sin(up) * L, -f.x * out], w: size * .1, life: o.life ?? .6, misc: [-s * .35, 6, 0, 0], at: (o.at ?? 0) + (1 - t) * .09, bias: .1 });
    }
  }
  sigil(pal, x, z, r, kind, life, at = 0) { this.g.add(GLOW.SIGIL, pal, { on: life > 1.5 ? this.anchor({ x, z }) : null, x, y: .08, z, size: r, life, misc: [Math.max(1, life), kind, 0, 0], at }); }
  lines(p, tier, hold, tint, o = {}) { const g = this.g; g.dim(TIERS[tier].dim, hold, o.fade ?? .4); g.speed({ get x() { return p.x; }, get z() { return p.z; } }, TIERS[tier].lines, hold, { tint: TINT[tint], inner: .52 - TIERS[tier].lines * .13, y: o.y ?? 1, fade: .3 }); }
  /** 由中心往外依序炸開，半徑 r 為實際打到的範圍。 */
  chain(p, r, tier, pal, alt, spike) {
    const g = this.g, T = TIERS[tier]; this.boom(pal, p.x, p.z, T.boom, 0, alt);
    g.ring(pal, p.x, p.z, r, { life: .6, thick: .12 }); g.ring(alt, p.x, p.z, r * .62, { life: .42, thick: .06, at: .05 }); g.crack(pal, p.x, p.z, r * .9, { life: 1.4, n: 13 });
    for (let i = 0; i < T.ring; i++) { const a = i * GOLD, d = r * Math.sqrt((i + 1.2) / (T.ring + 1)) * .92, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, at = .05 + d * .022; this.boom(i % 3 ? pal : alt, x, z, T.boom * g.span(.38, .56), at, alt); }
    const n = T.ring * 2 + 6; for (let i = 0; i < n; i++) { const a = i * GOLD, d = r * Math.sqrt((i + 3) / (n + 3)); this.spike(i % 4 ? pal : alt, p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, g.span(.6, 1) * spike, spike * .14, { at: .04 + d * .024, life: .75, dir: { x: Math.sin(a), z: Math.cos(a) } }); }
  }
  /** 大招收尾：中央巨爆、外圈連爆與光柱，全場清空。 */
  finale(p, r, pal, alt) {
    const g = this.g, n = TIERS.ult.ring; g.dim(TIERS.ult.dim, .7, .7); g.speed({ x: p.x, z: p.z }, TIERS.ult.lines, .6, { fade: .4, tint: TINT[pal], inner: .34, y: 2 });
    this.hit(pal, 0, p.x, 4, p.z, 14, { life: .7, at: .1 }); this.hit(alt, 2, p.x, 2.6, p.z, TIERS.ult.boom, { life: .5 }); g.star('light', p.x, 2, p.z, 5, { life: .4, n: 17 });
    g.pillar('light', p.x, p.z, 28, 2.8, { at: .08, life: .75 }); g.pillar(pal, p.x, p.z, 32, 4.6, { at: .1, life: .85 });
    for (const [i, k] of [.28, .55, 1].entries()) g.ring(i % 2 ? alt : pal, p.x, p.z, r * k, { life: .5 + i * .14, thick: .12 - i * .02, at: i * .07 });
    g.crack(pal, p.x, p.z, 11, { life: 1.6, n: 14 });
    for (let i = 0; i < n; i++) { const a = i * GOLD, d = 3 + (r * .7 - 3) * Math.sqrt(i / n), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, at = .1 + d * .025; this.boom(i % 3 ? pal : alt, x, z, 1.8 + d * .12, at, alt); if (i % 2) g.pillar(i % 4 === 1 ? pal : alt, x, z, g.span(8, 14), .6, { at, life: .6 }); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.streaks(i % 3 ? pal : 'light', p, { x: Math.sin(a), z: Math.cos(a) }, 1, 3.2, .3, 25, { drag: 2.2, low: .3, high: 2.4 }); }
    this.punch('final');
  }

  // ---------- 小天使 ----------
  /** 嘴砲普攻：三段越罵越大聲。 */
  shout(p, f, step) {
    const g = this.g; if (g.reduce()) return; const m = { x: p.x + f.x * .9, z: p.z + f.z * .9 };
    for (let i = 0; i <= step; i++) g.shock(i % 2 ? 'snow' : 'rose', m, f, 1.1 + step * .5 + i * .3, { life: .28, speed: 9 + i * 5, thick: .08, at: i * .05 });
    g.star('rose', m.x, 1.35, m.z, .7 + step * .3, { life: .16, n: 9 }); g.streaks('rose', m, f, 3 + step * 3, .8 + step * .25, .7, 18);
    if (step === 2) { g.ring('rose', p.x, p.z, 2.4, { life: .36, thick: .12 }); g.dim(.2, .06, .2); }
  }
  /** 變態！不要過來：冰浪沿直線一路竄出，width、length 為實際打到的範圍。 */
  scream(p, f, width, length) {
    const g = this.g; if (g.reduce()) { g.still('frost', p, 3); return; }
    this.lines({ x: p.x + f.x * 6, z: p.z + f.z * 6 }, 'skill1', .3, 'frost'); this.wings('snow', p, f, 1.9, { alt: 'rose' });
    g.ring('frost', p.x, p.z, 2.8, { life: .4, thick: .14 }); this.hit('frost', 3, p.x + f.x * 1.5, 1.3, p.z + f.z * 1.5, 1.8);
    for (let i = 0; i < 6; i++) g.shock(i % 2 ? 'snow' : 'frost', { x: p.x + f.x * i * 1.6, z: p.z + f.z * i * 1.6 }, f, 1.8 + i * .42, { life: .42, speed: 20, thick: .08, at: i * .04 });
    for (const [k, w, pal, y] of [[0, .7, 'frost', 1.1], [-.5, .14, 'snow', .12], [.5, .14, 'snow', .12], [-.25, .16, 'rose', .8], [.25, .16, 'rose', .8]]) g.add(GLOW.LANCE, pal, { x: p.x + f.z * k * width, y, z: p.z - f.x * k * width, axis: [f.x * length, 0, f.z * length], w, life: .5, bias: .3 });
    // 兩側冰柱由近到遠依序刺出，標出能打到的寬度。
    for (let d = 2, i = 0; d < length; d += 1.5, i++) for (const s of [-1, 1]) { const k = s * width * g.span(.34, .5); this.spike(i % 3 ? 'frost' : 'snow', p.x + f.x * d + f.z * k, p.z + f.z * d - f.x * k, g.span(1.5, 2.7), .3, { at: d * .013, dir: f }); }
    for (let i = 0; i < 4; i++) { const d = 5 + i * 5; this.boom('frost', p.x + f.x * d, p.z + f.z * d, TIERS.skill1.boom * (.7 + i * .12), .05 + d * .013); }
    g.sparks('snow', p.x + f.x * 2, 1.2, p.z + f.z * 2, 12, 15, { dir: f, cone: .7 }); this.punch('skill1');
  }
  /** 救命啊～色狼！：腳下炸開冰封，之後兩秒餘雪。 */
  freeze(p, r) {
    const g = this.g; if (g.reduce()) { g.still('frost', p, r); return; }
    this.lines(p, 'skill2', .32, 'frost'); this.chain(p, r, 'skill2', 'frost', 'snow', 2.6);
    this.wings('snow', p, { x: 0, z: 1 }, 2.3, { alt: 'frost', life: .7 }); g.pillar('frost', p.x, p.z, 8, 1.2, { life: .5 });
    const on = this.anchor({ x: p.x, z: p.z });
    g.field({ on, life: 1.9, every: .07, emit: () => { const a = g.rnd() * TAU, d = r * Math.sqrt(g.rnd()); g.add(GLOW.STAR, g.rnd() < .3 ? 'rose' : 'frost', { x: p.x + Math.sin(a) * d, y: g.span(2, 4), z: p.z + Math.cos(a) * d, vy: -2, vx: .6, size: g.span(.16, .34), misc: [6, 0, 0, 0], spin: 2, life: .9 }); } }); this.punch('skill2');
  }
  /** 給我站住！：五芒星陣與跟著人走的結界。 */
  ward(pos, points, r, life) {
    const g = this.g; if (g.reduce()) { g.still('frost', pos, r); return; }
    this.lines(pos, 'skill3', .5, 'frost', { fade: .5 }); this.hit('frost', 4, pos.x, 1.3, pos.z, 3.2); this.punch('heavy');
    points.forEach((a, i) => { const b = points[(i + 2) % 5], c = points[(i + 1) % 5]; for (const [q, pal, w, at] of [[b, 'snow', .16, .05], [c, 'frost', .1, .1]]) g.add(GLOW.LANCE, pal, { x: a.x, y: .25, z: a.z, axis: [q.x - a.x, 0, q.z - a.z], w, life: .9, at: at + i * .05, bias: .2 }); g.pillar('frost', a.x, a.z, 3.4, .3, { at: i * .05, life: .9 }); });
    const on = this.anchor(pos), y = (k) => r * Math.sin(k), c = (k) => r * Math.cos(k);
    // 結界是三圈繞行的細光與球面上偶爾掃過的弧，中間留空，不擋主角。
    for (let i = 0; i < 9; i++) g.add(GLOW.STAR, i % 3 ? 'frost' : 'rose', { on, x: pos.x, y: .4 + i % 3 * 1.2, z: pos.z, size: .42, orbit: { r: c((.4 + i % 3 * 1.2) / r), a: i / 9 * TAU, w: i % 3 === 1 ? -2.2 : 2.2 }, life, hold: .15, misc: [7, 0, 0, 0] });
    g.field({ on, life, every: .26, emit: () => { const k = g.span(.05, .5), R = c(k); g.add(GLOW.SLASH, g.rnd() < .5 ? 'frost' : 'snow', { floor: true, on, x: pos.x, y: y(k), z: pos.z, dir: { x: g.span(-1, 1), z: g.span(-1, 1) }, size: R * 1.07, misc: [2.8, g.rnd() < .5 ? 1 : -1, .12, 0], life: .55 }); g.ring('frost', pos.x, pos.z, r, { life: .4, thick: .06 }); } }); this.shield = on;
  }
  star(p, r, last) {
    const g = this.g; if (g.reduce()) { g.still('frost', p, r); return; }
    this.boom('frost', p.x, p.z, TIERS.skill3.boom * (last ? .6 : .42)); if (last) this.hit('rose', 4, p.x, 1.4, p.z, r * .8, { at: .05 }); g.ring('snow', p.x, p.z, r, { life: .5, thick: .1 }); g.pillar('frost', p.x, p.z, 8, .5, { life: .4 }); if (!last) g.dim(.3, .12, .3); else g.dim(TIERS.skill3.dim, .25, .5);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.spike('frost', p.x + Math.sin(a) * r * .6, p.z + Math.cos(a) * r * .6, 2.6, .34, { dir: { x: Math.sin(a), z: Math.cos(a) } }); }
    g.bolt('snow', [p.x, 9, p.z], [p.x, 0, p.z], { w: .7, thick: .12, life: .26 }); this.punch(last ? 'skill3' : 'skill1');
  }
  /** 全都給我過來！：冰風暴把全場往中間捲，最後一次炸開。 */
  storm(p, life, r = 13) {
    const g = this.g; if (g.reduce()) { g.still('frost', p, r); return; }
    this.lines(p, 'ult', life - .2, 'frost', { y: 2 }); 
    this.wings('snow', p, { x: 0, z: 1 }, 3, { alt: 'rose', life: 1 }); this.boom('frost', p.x, p.z, 3.4); this.punch('skill3');
    const on = this.anchor({ x: p.x, z: p.z }); let i = 0;
    g.field({ on, life: life - .1, every: .055, emit: (e) => {
      const rise = e.age / life, a = i * GOLD, d = r * g.span(.5, 1), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, tx = -Math.sin(a) * 1.2 + Math.cos(a), tz = -Math.cos(a) * 1.2 - Math.sin(a), v = 15 + rise * 9; i++;
      for (let k = 0; k < 2; k++) g.add(GLOW.SHARD, i % 4 ? 'frost' : 'snow', { x, y: g.span(.2, 3.4), z, vx: tx * v, vz: tz * v, vy: 1.6, w: .07, h: 2.4, along: true, life: .42 });
      if (i % 3 === 0) g.add(GLOW.SLASH, i % 2 ? 'frost' : 'rose', { floor: true, on, x: p.x, y: g.span(.2, 4.4), z: p.z, dir: { x: Math.sin(a), z: Math.cos(a) }, size: g.span(2, 7) * (.8 + rise * .4), turn: -4, tilt: g.span(-.12, .12), misc: [4.2, -1, .3, 0], life: .5 });
      if (i % 5 === 0) { g.pillar(i % 2 ? 'frost' : 'snow', p.x, p.z, 7 + rise * 13, .8 + rise * 1.2, { life: .4 }); g.add(GLOW.RING, 'frost', { x: p.x, y: .07, z: p.z, size: r, grow: [1, .15], life: .5, misc: [.1, 0, 0, 0] }); }
      if (i % 7 === 0) { this.boom('frost', x, z, 1.4 + rise * 1.8); g.bolt('snow', [x, 10, z], [x, 0, z], { w: .7, thick: .12, life: .22 }); }
      if (i % 12 === 0) this.punch('heavy');
    } });
  }
  stormEnd(p, r = 26) { if (this.g.reduce()) { this.g.still('frost', p, 13); return; } this.finale(p, r, 'frost', 'rose'); this.wings('snow', p, { x: 0, z: 1 }, 5, { life: .9, n: 7 }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, d = 4 + i % 3 * 3; this.spike(i % 4 ? 'frost' : 'snow', p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 5 - i % 3, .5, { at: d * .025, life: .9, dir: { x: Math.sin(a), z: Math.cos(a) } }); } }

  // ---------- 惡夢超人 ----------
  /** 夢的翅膀：三道暗影並排衝過，lane 為影子間距。 */
  dash(hero, f, dur, lane) {
    const g = this.g; if (g.reduce()) return; const p = hero.pos, on = this.anchor(p, f), n = { x: p.x, z: p.z };
    this.lines({ get x() { return p.x + f.x * 6; }, get z() { return p.z + f.z * 6; } }, 'skill1', dur, 'night'); this.wings('night', p, f, 2.4, { on: null, alt: 'venom', life: .5 });
    this.boom('night', n.x, n.z, 1.6, 0, 'venom'); this.rush = on;
    for (const k of [0, -1, 1]) { const at = { get x() { return p.x + f.z * k * lane; }, get z() { return p.z - f.x * k * lane; }, vx: f.x, vz: f.z, get gone() { return on.gone; } }; g.add(GLOW.LANCE, k ? 'venom' : 'night', { on: at, x: at.x, y: 1.1, z: at.z, axis: [0, .001, 1], h: k ? 4.6 : 6.4, off: k ? -3 : -4.2, w: k ? .7 : 1.1, life: dur, hold: .24, bias: .8 }); }
    g.field({ on, life: dur, every: .025, emit: () => { const s = Math.floor(g.span(-1, 1.999)), x = p.x + f.z * s * lane, z = p.z - f.x * s * lane; g.add(GLOW.FLAME, 'night', { x, y: g.span(.4, 1.5), z, vx: -f.x * 2, vz: -f.z * 2, vy: 1, size: g.span(.5, .85), grow: [1, .4], life: .28 }); g.streaks('night', { x, z }, { x: -f.x, z: -f.z }, 2, 2, .8, 8, { low: .1 }); } });
  }
  dashEnd(from, p, f, lane) {
    const g = this.g; if (this.rush) this.rush.gone = true; if (g.reduce()) { g.still('night', p, 3.8); return; }
    const L = Math.hypot(p.x - from.x, p.z - from.z) || .01; for (const k of [-1, 0, 1]) g.add(GLOW.LANCE, k ? 'venom' : 'night', { x: from.x + f.z * k * lane, y: .8, z: from.z - f.x * k * lane, axis: [f.x * L, 0, f.z * L], w: k ? .22 : .5, life: .45, bias: .3 });
    // 兩爪交叉撕開。
    for (const s of [-1, 1]) g.add(GLOW.SLASH, s > 0 ? 'night' : 'venom', { floor: true, x: p.x, y: 1.3, z: p.z, dir: f, size: 4.4, tilt: s * .75, misc: [3, s, .6, 0], life: .4, at: s > 0 ? 0 : .05, bias: 1 });
    this.boom('night', p.x + f.x * 2, p.z + f.z * 2, TIERS.skill1.boom, 0, 'venom'); g.ring('venom', p.x, p.z, 3.8, { life: .45, thick: .12 }); g.shock('night', { x: p.x + f.x * 1.4, z: p.z + f.z * 1.4 }, f, 3.2, { life: .36, speed: 9 }); g.sparks('venom', p.x, 1, p.z, 12, 13, { dir: f, cone: 1.2 }); this.punch('skill1');
  }
  /** 召喚浮游砲。 */
  summon(p, nodes) {
    const g = this.g; if (g.reduce()) { g.still('night', p, 3.5); return; }
    this.lines(p, 'skill2', .3, 'night'); this.sigil('night', p.x, p.z, 4.6, 2, 1.4); this.boom('night', p.x, p.z, TIERS.skill2.boom * .8, 0, 'venom'); this.punch('skill1');
    nodes.forEach((m, i) => { const a = i / nodes.length * TAU, x = p.x + Math.sin(a) * 3.4, z = p.z + Math.cos(a) * 3.4; g.pillar(i % 2 ? 'venom' : 'night', x, z, 5, .5, { at: i * .05, life: .55 }); g.bolt('night', [p.x, 1.2, p.z], [x, 2.3, z], { w: .5, thick: .1, life: .3, at: i * .05 }); g.star('night', x, 2.3, z, 1.1, { at: .06 + i * .05, life: .3 }); });
  }
  /** 浮游砲齊射的砲口。 */
  volley(origin, f, first) { const g = this.g; if (g.reduce()) return; g.star('night', origin.x, origin.y, origin.z, .95, { life: .2, n: 9 }); g.shock('venom', origin, f, 1.1, { y: origin.y, life: .24, speed: 7, thick: .09 }); g.streaks('night', origin, f, 4, 1, .4, 22, { low: origin.y - .4, high: origin.y + .4 }); if (first) { g.dim(.26, .08, .25); this.punch('heavy'); } }
  waveHit(p) { const g = this.g; if (g.reduce() || g.lit() > TIERS.skill2.most) return; this.hit('night', 3, p.x, 1.2, p.z, 1.7); g.ring('venom', p.x, p.z, 2, { life: .32, thick: .1 }); g.sparks('night', p.x, 1.2, p.z, 5, 9); }
  /** 夠了！：先往內塌，再整片掀開，r 為實際範圍。 */
  enough(p, r) {
    const g = this.g; if (g.reduce()) { g.still('night', p, r); return; }
    this.lines(p, 'skill3', .45, 'night'); g.add(GLOW.RING, 'venom', { x: p.x, y: .07, z: p.z, size: r * .7, grow: [1, .1], life: .22, misc: [.12, 0, 0, 0] }); this.sigil('night', p.x, p.z, r * .8, 2, 1.3);
    this.chain(p, r, 'skill3', 'night', 'venom', 3.6); g.pillar('night', p.x, p.z, 12, 2, { life: .6 }); this.wings('night', p, { x: 0, z: 1 }, 3.2, { alt: 'venom', life: .75, n: 6 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, d = r * g.span(.5, .95); g.bolt('night', [p.x, 1.4, p.z], [p.x + Math.sin(a) * d, .1, p.z + Math.cos(a) * d], { w: .8, thick: .13, life: .34, at: .03 * (i % 3), n: 9 }); } this.punch('skill3');
  }
  /** 王之嘴炮開場：身後打開一整排門。 */
  court(pos, f) {
    const g = this.g; if (g.reduce()) { g.still('night', pos, 6); return; }
    this.lines(pos, 'ult', .8, 'night', { y: 3, fade: .8 }); this.sigil('night', pos.x, pos.z, 7, 2, 2.4); this.sigil('venom', pos.x, pos.z, 4, 2, 2.4, .1); this.boom('night', pos.x, pos.z, 4, 0, 'venom'); this.punch('skill3');
    for (let i = 0; i < 9; i++) { const k = (i - 4) * 1.5, b = 3.2 + Math.abs(k) * .1, x = pos.x - f.x * b + f.z * k, z = pos.z - f.z * b - f.x * k; g.pillar(i % 2 ? 'venom' : 'night', x, z, 13 - Math.abs(k), .7, { at: Math.abs(i - 4) * .05, life: .8 }); }
    for (const [i, r] of [5, 9, 14].entries()) g.ring(i % 2 ? 'venom' : 'night', pos.x, pos.z, r, { at: i * .08, life: .6, thick: .1 });
    this.wings('night', pos, f, 4.2, { alt: 'venom', life: 1, n: 7 });
    const on = this.anchor(pos, f); this.reign = on;
    g.field({ on, life: 8.4, every: .4, emit: () => { g.dim(.4, .4, .3); g.crack('night', pos.x + g.span(-3, 3), pos.z + g.span(-3, 3), 2.4, { life: .9 }); g.pillar(g.rnd() < .5 ? 'venom' : 'night', pos.x - f.x * 3 + g.span(-5, 5), pos.z - f.z * 3 + g.span(-2, 2), g.span(4, 8), .3, { life: .5 }); } });
  }
  /** 每一句嘴炮砸中。 */
  verdict(p, r) {
    const g = this.g; if (g.reduce()) { g.still('night', p, r); return; }
    if (g.clock - (this.hitAt ?? -9) < .07) return; this.hitAt = g.clock; this.beat = (this.beat ?? 0) + 1; const big = this.beat % 4 === 0;
    this.boom(this.beat % 2 ? 'night' : 'venom', p.x, p.z, big ? 3 : 2.1, 0, 'venom'); g.ring('night', p.x, p.z, r, { life: .4, thick: .12 }); g.pillar(this.beat % 2 ? 'night' : 'venom', p.x, p.z, big ? 10 : 6, big ? .9 : .5, { life: .4 });
    if (big) { g.speed({ x: p.x, z: p.z }, .6, .1, { tint: TINT.night, inner: .5 }); this.punch('heavy'); }
  }
  courtEnd(p, r = 28) { if (this.reign) this.reign.gone = true; if (this.g.reduce()) { this.g.still('night', p, 13); return; } this.finale(p, r, 'night', 'venom'); this.wings('night', p, { x: 0, z: 1 }, 5.6, { alt: 'venom', life: 1, n: 7 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = this.g.span(6, 14); this.g.bolt('night', [p.x, 9, p.z], [p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d], { w: 1, thick: .13, life: .4, at: .05 * (i % 4), n: 9 }); } }
}
