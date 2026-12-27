// 勇氣超人招式的發光編排。座標、時間與傷害範圍都由呼叫端給，這裡只畫。
import { GlowFx, GLOW } from './glow-fx.js?v=20261227rush1';
import { CourageBeam } from './courage-beam.js?v=20261227rush1';

const TAU = Math.PI * 2;
export { placeCourageBeam } from './courage-beam.js?v=20261227rush1';
export { glowOn } from './blend.js?v=20261227rush1';

/** 招式級距：由小招到大招逐級加大。dim 壓暗、lines 速度線、boom 主爆半徑、ring 周圍連爆數、hit 命中爆光大小、most 同屏爆光上限。 */
export const TIERS = Object.freeze({
  attack: { dim: 0, lines: 0, boom: 0, ring: 0, hit: 1, most: 8 },
  skill1: { dim: .3, lines: .42, boom: 2.1, ring: 0, hit: 1.15, most: 8 },
  skill2: { dim: .44, lines: .62, boom: 3.2, ring: 5, hit: 1.4, most: 14 },
  skill3: { dim: .58, lines: .82, boom: 4.2, ring: 9, hit: 1.6, most: 20 },
  ult: { dim: .74, lines: 1.15, boom: 9, ring: 16, hit: 1.1, most: 26 },
});

export class CourageArts extends GlowFx {
  /** 正對前進方向的直立衝擊環。 */
  shock(pal, p, f, r, o = {}) {
    this.add(GLOW.RING, pal, { wall: true, x: p.x, y: o.y ?? 1.2, z: p.z, dir: f, size: r, grow: o.grow ?? [.35, 1], vx: f.x * (o.speed ?? 0), vz: f.z * (o.speed ?? 0), life: o.life ?? .34, misc: [o.thick ?? .16, 0, 0, 0], at: o.at, socket: o.socket, bias: o.bias ?? 3.4 });
  }
  /** 沿 f 方向的細長光針，spread 為左右散開的寬度。 */
  streaks(pal, p, f, n, len, spread, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const s = this.span(-1, 1) * spread;
      this.add(GLOW.SHARD, pal, { x: p.x + f.z * s, y: this.span(o.low ?? .25, o.high ?? 2.2), z: p.z - f.x * s, vx: f.x * speed * this.span(.7, 1.2), vz: f.z * speed * this.span(.7, 1.2), w: this.span(.035, .075), h: len * this.span(.6, 1.2), along: true, drag: o.drag ?? 1.5, life: this.span(.2, .36), at: (o.at ?? 0) + this.rnd() * (o.spread ?? .04) });
    }
  }

  pillar(pal, x, z, h, w, o = {}) { this.add(GLOW.BEAM, pal, { x, y: 0, z, axis: [0, h * 1.25, 0], w, misc: [.62, 0, 0, 0], life: o.life ?? .55, at: o.at, bias: .6 }); }
  /** 橘紅爆擊貼圖：row 0–2 為重爆三種角度，3 為碎光圈，4 為十字環。 */
  hit(row, x, y, z, size, o = {}) { this.add(GLOW.HIT, 'courage', { x, y, z, size, grow: o.grow ?? [.75, 1.12], life: o.life ?? .3, rot: this.rnd() * TAU, misc: [row, (o.gain ?? 1) / (1 + this.lit() * .09), 0, 0], at: o.at, bias: o.bias ?? .9 }); }
  /** 同屏爆光數：越多張疊在一起，新的一張就越收斂，避免洗成全白。 */
  lit() { return this.items.reduce((n, e) => n + (e.type === GLOW.HIT ? 1 : 0), 0); }
  /** 大爆炸：爆擊貼圖、地環、裂痕、火團與碎光一次到位。 */
  boom(x, z, r, at = 0, pal = 'courage') {
    this.hit(Math.floor(this.rnd() * 3), x, r * .42, z, r, { at, gain: .78, life: .42, bias: -.6 }); // 往後推，主角的輪廓留在前面
    this.ring(pal, x, z, r * 1.15, { at, life: .45, thick: .12 }); this.crack(pal, x, z, r * .9, { at, life: 1, n: 8 });
    this.flames('courage', x, .4, z, 5, r * .5, { at, size: r * .3, time: 1.2 }); this.sparks(pal, x, .5, z, 9, 5 + r * 2, { at, up: 1.5, scale: 1.3 });
  }
  /** 主爆加外圍連爆：半徑 r 就是實際打到的範圍，由內往外依序炸開。 */
  chain(p, r, tier, pal = 'courage') {
    const T = TIERS[tier];
    this.dim(T.dim, .14 + T.ring * .012, .4); this.speed({ x: p.x, z: p.z }, T.lines, .1 + T.ring * .012, { y: .8, inner: .5 - T.lines * .12, tint: pal === 'ki' ? '#d8ff70' : '#ff9a1c' });
    this.boom(p.x, p.z, T.boom, 0, pal); this.ring(pal, p.x, p.z, r, { life: .55, thick: .12 }); this.ring('light', p.x, p.z, r * .62, { life: .4, thick: .06, at: .05 });
    for (let i = 0; i < T.ring; i++) {
      const a = i * 2.39996 + this.span(-.2, .2), d = r * Math.sqrt((i + 1.2) / (T.ring + 1)) * .92, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, at = .05 + d * .022;
      this.boom(x, z, T.boom * this.span(.4, .58), at, i % 2 ? 'courage' : pal); if (i % 2) this.pillar(pal, x, z, T.boom * this.span(.9, 1.4), .18 + T.boom * .05, { at, life: .42 });
    }
  }
  /** 氣功彈出手：掌前炸氣，彈體飛過的地面一路炸開。 */
  kiShot(p, f, shot, dur) {
    if (this.reduce()) return;
    const T = TIERS.skill2, on = { get x() { return shot.position.x; }, get z() { return shot.position.z; }, vx: f.x, vz: f.z, get gone() { return !shot.parent; } }, m = { x: p.x + f.x * 1.4, z: p.z + f.z * 1.4 };
    this.dim(T.dim, dur * .8, .35); this.speed(on, T.lines, dur * .8, { fade: .3, tint: '#d8ff70', inner: .5 });
    this.shock('ki', m, f, 3, { life: .34, speed: 7 }); this.shock('light', m, f, 1.9, { life: .28, speed: 14, thick: .08, at: .04 });
    this.ring('ki', p.x, p.z, 4.6, { life: .45, thick: .12 }); this.crack('ki', p.x, p.z, 3.4, { life: 1, n: 9 }); this.streaks('ki', p, { x: -f.x, z: -f.z }, 12, 1.8, 1.4, 12);
    let i = 0;
    this.field({ on, life: dur, every: .075, emit: () => {
      const q = shot.position, k = i++ % 2 ? 1 : -1, w = this.span(1.6, 2.8) * k, x = q.x + f.z * w, z = q.z - f.x * w;
      this.boom(x, z, 1.5, 0, 'ki'); this.pillar('ki', x, z, this.span(2, 3.4), .26, { life: .35 });
      this.bolt('ki', [q.x, q.y, q.z], [q.x + f.z * w * 1.5, .1, q.z - f.x * w * 1.5], { w: .6, thick: .1, life: .15, n: 7 });
    } });
  }
  /** 氣功彈命中或飛到底。 */
  kiBlast(p, r) { if (this.reduce()) { this.still('ki', p, r); return; } this.chain(p, r, 'skill2', 'ki'); }
  quake(p, r) { this.chain(p, r, 'skill3'); this.crack('courage', p.x, p.z, r * .9, { life: 1.4, n: 13 }); }
  /** 震地餘波：外圈再竄起一輪光柱。 */
  quakeEcho(p, r) {
    this.speed({ x: p.x, z: p.z }, TIERS.skill3.lines * .7, .12, { y: .8 }); this.ring('light', p.x, p.z, r, { life: .5, thick: .07 }); this.ring('courage', p.x, p.z, r * .9, { life: .55, thick: .12 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, d = r * .86, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; this.pillar('courage', x, z, this.span(2.6, 5), .36, { at: .1 + (i % 3) * .03, life: .45 }); this.sparks('courage', x, .2, z, 3, 8, { up: 1.8, at: .1 }); }
  }

  // ---------- 勇氣衝拳 ----------
  punchStart(hero, f, dur) {
    if (this.reduce()) return;
    const p = hero.pos, on = { get x() { return p.x; }, get z() { return p.z; }, vx: f.x, vz: f.z, gone: false };
    this.rush = on; this.dim(TIERS.skill1.dim, dur + .1, .3);
    this.speed({ get x() { return p.x + f.x * 6; }, get z() { return p.z + f.z * 6; } }, TIERS.skill1.lines, dur, { fade: .18, inner: .55 });
    this.star('courage', p.x + f.x * .5, 1.2, p.z + f.z * .5, 1.1, { life: .16, n: 9 });
    this.ring('courage', p.x, p.z, 2.4, { life: .34, thick: .16 });
    this.streaks('courage', p, { x: -f.x, z: -f.z }, 9, 1.6, .9, 11);
    // 拳壓：貼在拳前的尖錐與兩道側風，跟著人走。
    this.add(GLOW.LANCE, 'courage', { on, x: p.x, y: 1.25, z: p.z, axis: [0, .001, 1], h: 5.6, off: -3.6, w: 1.05, life: dur, hold: .24, bias: .9 });
    this.add(GLOW.LANCE, 'courage', { on, x: p.x, y: .55, z: p.z, axis: [0, .001, 1], h: 4, off: -3, w: .6, life: dur, hold: .3, bias: .6 });
    this.field({ on, life: dur, every: .022, emit: () => {
      const s = this.span(-1, 1) * 1.5;
      this.add(GLOW.FLAME, 'courage', { x: p.x - f.x * .7 + f.z * s * .4, y: this.span(.5, 1.6), z: p.z - f.z * .7 - f.x * s * .4, vx: -f.x * 1.6, vz: -f.z * 1.6, vy: .9, size: this.span(.42, .7), grow: [1, .4], life: .2 });
      this.streaks('courage', p, { x: -f.x, z: -f.z }, 2, 1.9, 2.3, 7, { low: .1 });
    } });
    this.field({ on, life: dur, every: .09, emit: () => this.shock('courage', p, f, 1.15, { life: .17, thick: .07, grow: [.6, 1.1], bias: .4 }) });
  }
  punchEnd(from, p, f, r, width) {
    if (this.rush) this.rush.gone = true;
    if (this.reduce()) { this.still('courage', p, r); return; }
    const q = { x: p.x + f.x * 1.3, z: p.z + f.z * 1.3 };
    this.dim(TIERS.skill1.dim, .1, .3);
    // 衝過的路徑：中央一道拖光，兩側細線標出實際打到的寬度。
    const L = Math.hypot(p.x - from.x, p.z - from.z);
    for (const [k, w, pal, y] of [[0, .5, 'courage', 1.1], [-.5, .14, 'light', .12], [.5, .14, 'light', .12], [-.24, .1, 'courage', .7], [.24, .1, 'courage', 1.6]]) this.add(GLOW.LANCE, pal, { x: from.x + f.z * k * width, y, z: from.z - f.x * k * width, axis: [f.x * L, 0, f.z * L], w, life: k ? .42 : .3, bias: .3 });
    this.boom(q.x + f.x * 1.4, q.z + f.z * 1.4, TIERS.skill1.boom);
    this.star('courage', q.x, 1.3, q.z, 1.7, { life: .24, n: 11, at: .02 });
    this.shock('courage', q, f, 3.4, { life: .36, speed: 9 }); this.shock('light', q, f, 2.2, { life: .3, speed: 16, thick: .08, at: .04 });
    this.ring('courage', p.x, p.z, r, { life: .5, thick: .14 }); this.ring('light', p.x, p.z, r * .66, { life: .36, thick: .07, at: .05 });
    this.crack('courage', p.x, p.z, r * .7, { life: 1.1, n: 10 });
    this.streaks('courage', q, f, 18, 3.4, 1.8, 24, { drag: 3 });
    this.sparks('courage', q.x, 1.1, q.z, 16, 13, { dir: f, cone: 1.2, scale: 1.1 });
    this.haze('courage', q.x, .3, q.z, 5, 1.7);
  }

  // ---------- 超勇氣波 ----------
  beam(width, length) { return new CourageBeam(width, length); }
  beamStart(p, f, dur, socket) {
    this.beamAt = 0;
    if (this.reduce()) return;
    this.dim(TIERS.ult.dim, dur - .1, .45);
    this.speed({ get x() { return p.x; }, get z() { return p.z; } }, 1, dur - .15, { fade: .3, tint: '#d8ff70', inner: .42, y: 1.6 });
    const m = socket ?? { x: p.x + f.x, y: 1.25, z: p.z + f.z };
    for (let i = 0; i < 16; i++) { // 能量由四周收進掌心
      const a = i / 16 * TAU, r = this.span(1.8, 3), x = socket?.x ?? p.x + f.x * .9, z = socket?.z ?? p.z + f.z * .9;
      this.add(GLOW.SHARD, i % 3 ? 'ki' : 'light', { socket, x: x + Math.cos(a) * f.z * r, y: (socket?.y ?? 1.2) + Math.sin(a) * r, z: z - Math.cos(a) * f.x * r, vx: -Math.cos(a) * f.z * r * 6, vy: -Math.sin(a) * r * 6, vz: Math.cos(a) * f.x * r * 6, w: .06, h: .9, along: true, life: .16, at: this.rnd() * .05 });
    }
    this.ring('ki', p.x, p.z, 3.2, { life: .45, thick: .14 }); this.crack('ki', p.x, p.z, 2.6, { life: dur, n: 8 });
    this.star('light', m.x, m.y, m.z, 2.2, { socket, life: .3, n: 13, at: .14 });
    this.shock('ki', m, f, 3.6, { socket, y: socket?.y, life: .4, speed: 5, at: .16 });
  }
  /** 施放中每次更新呼叫；自行控制產生頻率。 */
  beamHold(p, f, t, dur, socket) {
    if (this.reduce() || t < .2 || t > dur * .9 || this.clock - this.beamAt < .06) return;
    this.beamAt = this.clock; this.beats = (this.beats ?? 0) + 1;
    const m = socket ?? { x: p.x + f.x * 1.05, y: 1.25, z: p.z + f.z * 1.05 };
    this.star('light', m.x, m.y, m.z, this.span(.95, 1.25), { socket, life: .13, n: 9 });
    if (this.beats % 3 === 0) this.shock(this.beats % 2 ? 'ki' : 'light', m, f, 2.7, { y: socket?.y, life: .55, speed: 30, thick: .07, grow: [.45, 1.25] });
    this.streaks('ki', m, f, 3, 3, 3.6, 30, { drag: .4, low: .15, high: 2.6 });
    this.streaks('light', p, { x: -f.x, z: -f.z }, 1, 1.1, 1.1, 9, { low: .1, high: 1.4 });
    // 光束掃過的地面往兩側炸開，並有電弧纏上光束。
    const d = this.span(4, 22), s = (this.beats % 4 < 2 ? 1 : -1) * this.span(1.6, 5), rise = t / dur, x = p.x + f.x * d + f.z * s, z = p.z + f.z * d - f.x * s;
    if (this.beats % 2) this.boom(x, z, this.span(1.6, 2.4) * (1 + rise)); else { this.pillar('ki', x, z, this.span(3, 6) * (1 + rise), .45, { life: .35 }); this.crack('ki', x, z, 2.2, { life: .8, n: 7 }); }
    // 每隔幾拍由腳下震出一圈，外圍同時爆起，越放越大。
    if (this.beats % 5 === 0) {
      const R = 6 + rise * 8; this.ring(this.beats % 10 ? 'light' : 'ki', p.x, p.z, R, { life: .55, thick: .1 }); this.crack('ki', p.x, p.z, R * .7, { life: .9, n: 11 });
      for (const k of [-1, 1]) { const a = Math.atan2(f.x, f.z) + k * this.span(.5, 1.25), D = R * .8; this.boom(p.x + Math.sin(a) * D, p.z + Math.cos(a) * D, 2.6 + rise * 2, .06); this.pillar('ki', p.x + Math.sin(a) * D, p.z + Math.cos(a) * D, 7 + rise * 7, .7, { at: .06, life: .5 }); }
    }
    const e = this.span(3, 10), w = this.span(-2.4, 2.4);
    this.bolt('ki', [m.x, socket?.y ?? 1.3, m.z], [p.x + f.x * e + f.z * w, this.span(.1, 3), p.z + f.z * e - f.x * w], { w: .7, thick: .12, life: .16, n: 8 });
  }
  /** 收招：光束前方炸開，再由主角往外清場。 */
  beamEnd(p, end, r, socket) {
    if (this.reduce()) { this.still('ki', p, 9); return; }
    this.dim(TIERS.ult.dim, .75, .7); this.speed({ x: end.x, z: end.z }, TIERS.ult.lines, .6, { fade: .4, tint: '#ffb040', inner: .34, y: 2 });
    const far = Math.hypot(end.x - p.x, end.z - p.z) || 1, f = { x: (end.x - p.x) / far, z: (end.z - p.z) / far };
    // 由近到遠的連鎖爆炸，最後在盡頭炸出最大的一發。
    for (let i = 0; i < TIERS.ult.ring; i++) { const d = 4 + i * 1.15, s = (i % 2 ? 1 : -1) * this.span(.6, 4.4); this.boom(p.x + f.x * d + f.z * s, p.z + f.z * d - f.x * s, 2.2 + i * .16, i * .032); }
    for (let i = 0; i < TIERS.ult.ring; i++) { const a = i / TIERS.ult.ring * TAU, d = i % 2 ? 7 : 12; this.boom(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 3.2, .3 + d * .02); this.pillar(i % 2 ? 'ki' : 'courage', p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, this.span(9, 15), .8, { at: .3 + d * .02, life: .65 }); }
    this.hit(0, end.x, 5, end.z, 17, { at: .42, life: .7 }); this.hit(2, end.x, 3, end.z, TIERS.ult.boom, { at: .28, life: .5 });
    this.pillar('light', end.x, end.z, 30, 3.6, { at: .4, life: .7 }); this.pillar('ki', end.x, end.z, 34, 5.4, { at: .42, life: .8 });
    this.star('light', end.x, 2, end.z, 6, { life: .4, n: 17 }); this.ring('ki', end.x, end.z, r, { life: .6, thick: .12 });
    this.sparks('ki', end.x, 1.5, end.z, 14, 18, { scale: 1.8, up: 1.2 });
    // The brief afterglow stays at the last muzzle. The nova still spreads from the hero.
    this.star('light', socket?.x ?? p.x, socket?.y ?? 1.2, socket?.z ?? p.z, 2.6, { socket, life: .26, n: 11 });
    for (const [i, k] of [.28, .55, 1].entries()) this.ring(i % 2 ? 'light' : 'ki', p.x, p.z, 26 * k, { life: .5 + i * .14, thick: .1 - i * .02, at: i * .07 });
    this.crack('ki', p.x, p.z, 7, { life: 1.3, n: 12 });
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; this.streaks(i % 3 ? 'ki' : 'light', p, { x: Math.sin(a), z: Math.cos(a) }, 1, 3.4, .3, 26, { drag: 2.2, low: .3, high: 2 }); }
    for (let i = 0; i < 9; i++) { const a = Math.atan2(end.x - p.x, end.z - p.z) + (i - 4) * .3 + this.span(-.1, .1), d = this.span(7, 17); this.add(GLOW.BEAM, i % 3 ? 'ki' : 'light', { x: p.x + Math.sin(a) * d, y: 0, z: p.z + Math.cos(a) * d, axis: [0, this.span(5, 8), 0], w: this.span(.3, .5), life: this.span(.4, .6), at: .06 + d * .018, misc: [.62, 0, 0, 0] }); }
  }
  /** 命中：重擊用巨靈戰橘紅爆擊三種角度輪替，輕擊用碎光圈與十字環；擋下時維持冷色。 */
  strike(pos, y, f, kind, boss = false, crowded = false, tier = 'attack') {
    if (this.reduce()) return;
    if (kind === 'guard') { this.star('water', pos.x, y, pos.z, .9, { n: 6 }); this.sparks('water', pos.x, y, pos.z, 4, 7); return; }
    const big = kind !== 'light' || boss, live = this.lit(), R = TIERS[tier].hit * (boss ? 1.3 : 1) * (crowded ? .75 : 1);
    if (live >= TIERS[tier].most) { if (big) this.sparks('courage', pos.x, y, pos.z, 4, 10); return; }
    this.turnHit = ((this.turnHit ?? -1) + 1) % 6;
    if (big) { this.hit(this.turnHit % 3, pos.x, y, pos.z, R * 1.35, { life: .34 }); this.hit(3, pos.x, y, pos.z, R * 1.15, { life: .36, at: .03, gain: .8 }); }
    else this.hit(this.turnHit % 2 ? 4 : 3, pos.x, y, pos.z, R, { life: .26 });
    this.sparks('courage', pos.x, y, pos.z, big ? 9 : 3, big ? 12 : 8, f ? { dir: f, cone: 1.1 } : {});
  }
  /** 減少動態：一圈不擴張的範圍光，看得懂打到哪裡就好。 */
  still(pal, p, r) { this.add(GLOW.RING, pal, { x: p.x, y: .07, z: p.z, size: r / .9, life: .4, hold: .5, misc: [.12, 0, 0, 0] }); }
}
