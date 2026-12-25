// 勇氣超人招式的發光編排。座標、時間與傷害範圍都由呼叫端給，這裡只畫。
import { GlowFx, GLOW } from './glow-fx.js?v=20261225ey';
import { CourageBeam } from './courage-beam.js?v=20261225ey';

const TAU = Math.PI * 2;
/** 樣本階段：網址加 ?fx=new 才啟用。 */
export const glowOn = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('fx') === 'new';

export class CourageArts extends GlowFx {
  /** 正對前進方向的直立衝擊環。 */
  shock(pal, p, f, r, o = {}) {
    this.add(GLOW.RING, pal, { wall: true, x: p.x, y: o.y ?? 1.2, z: p.z, dir: f, size: r, grow: o.grow ?? [.35, 1], vx: f.x * (o.speed ?? 0), vz: f.z * (o.speed ?? 0), life: o.life ?? .34, misc: [o.thick ?? .16, 0, 0, 0], at: o.at, bias: o.bias ?? 3.4 });
  }
  /** 沿 f 方向的細長光針，spread 為左右散開的寬度。 */
  streaks(pal, p, f, n, len, spread, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const s = this.span(-1, 1) * spread;
      this.add(GLOW.SHARD, pal, { x: p.x + f.z * s, y: this.span(o.low ?? .25, o.high ?? 2.2), z: p.z - f.x * s, vx: f.x * speed * this.span(.7, 1.2), vz: f.z * speed * this.span(.7, 1.2), w: this.span(.035, .075), h: len * this.span(.6, 1.2), along: true, drag: o.drag ?? 1.5, life: this.span(.2, .36), at: (o.at ?? 0) + this.rnd() * (o.spread ?? .04) });
    }
  }

  // ---------- 勇氣衝拳 ----------
  punchStart(hero, f, dur) {
    if (this.reduce()) return;
    const p = hero.pos, on = { get x() { return p.x; }, get z() { return p.z; }, vx: f.x, vz: f.z, gone: false };
    this.rush = on; this.dim(.5, dur + .1, .3);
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
    this.dim(.62, .16, .4);
    // 衝過的路徑：中央一道拖光，兩側細線標出實際打到的寬度。
    const L = Math.hypot(p.x - from.x, p.z - from.z);
    for (const [k, w, pal, y] of [[0, .5, 'courage', 1.1], [-.5, .14, 'light', .12], [.5, .14, 'light', .12], [-.24, .1, 'courage', .7], [.24, .1, 'courage', 1.6]]) this.add(GLOW.LANCE, pal, { x: from.x + f.z * k * width, y, z: from.z - f.x * k * width, axis: [f.x * L, 0, f.z * L], w, life: k ? .42 : .3, bias: .3 });
    this.star('courage', q.x, 1.3, q.z, 3.1, { life: .26, n: 13 }); this.star('light', q.x, 1.3, q.z, 1.5, { life: .2, n: 7, at: .03 });
    this.shock('courage', q, f, 3.4, { life: .36, speed: 9 }); this.shock('light', q, f, 2.2, { life: .3, speed: 16, thick: .08, at: .04 });
    this.ring('courage', p.x, p.z, r, { life: .5, thick: .14 }); this.ring('light', p.x, p.z, r * .66, { life: .36, thick: .07, at: .05 });
    this.crack('courage', p.x, p.z, r * .7, { life: 1.1, n: 10 });
    this.streaks('courage', q, f, 18, 3.4, 1.8, 24, { drag: 3 });
    this.sparks('courage', q.x, 1.1, q.z, 16, 13, { dir: f, cone: 1.2, scale: 1.1 });
    this.haze('courage', q.x, .3, q.z, 5, 1.7);
  }

  // ---------- 超勇氣波 ----------
  beam(width, length) { return new CourageBeam(width, length); }
  beamStart(p, f, dur) {
    this.beamAt = 0;
    if (this.reduce()) return;
    this.dim(.66, dur - .1, .45);
    for (let i = 0; i < 16; i++) { // 能量由四周收進掌心
      const a = i / 16 * TAU, r = this.span(1.8, 3), x = p.x + f.x * .9, z = p.z + f.z * .9;
      this.add(GLOW.SHARD, i % 3 ? 'ki' : 'light', { x: x + Math.cos(a) * f.z * r, y: 1.2 + Math.sin(a) * r, z: z - Math.cos(a) * f.x * r, vx: -Math.cos(a) * f.z * r * 6, vy: -Math.sin(a) * r * 6, vz: Math.cos(a) * f.x * r * 6, w: .06, h: .9, along: true, life: .16, at: this.rnd() * .05 });
    }
    this.ring('ki', p.x, p.z, 3.2, { life: .45, thick: .14 }); this.crack('ki', p.x, p.z, 2.6, { life: dur, n: 8 });
    this.star('light', p.x + f.x, 1.25, p.z + f.z, 2.2, { life: .3, n: 13, at: .14 });
    this.shock('ki', { x: p.x + f.x, z: p.z + f.z }, f, 3.6, { life: .4, speed: 5, at: .16 });
  }
  /** 施放中每次更新呼叫；自行控制產生頻率。 */
  beamHold(p, f, t, dur) {
    if (this.reduce() || t < .2 || t > dur * .9 || this.clock - this.beamAt < .06) return;
    this.beamAt = this.clock; this.beats = (this.beats ?? 0) + 1;
    const m = { x: p.x + f.x * 1.05, z: p.z + f.z * 1.05 };
    this.star('light', m.x, 1.25, m.z, this.span(.95, 1.25), { life: .13, n: 9 });
    if (this.beats % 3 === 0) this.shock(this.beats % 2 ? 'ki' : 'light', m, f, 2.7, { life: .55, speed: 30, thick: .07, grow: [.45, 1.25] });
    this.streaks('ki', m, f, 3, 3, 3.6, 30, { drag: .4, low: .15, high: 2.6 });
    this.streaks('light', p, { x: -f.x, z: -f.z }, 1, 1.1, 1.1, 9, { low: .1, high: 1.4 });
  }
  /** 收招：光束前方炸開，再由主角往外清場。 */
  beamEnd(p, end, r) {
    if (this.reduce()) { this.still('ki', p, 9); return; }
    this.dim(.7, .26, .6);
    this.star('light', end.x, 2, end.z, 6, { life: .4, n: 17 }); this.ring('ki', end.x, end.z, r, { life: .6, thick: .12 });
    this.sparks('ki', end.x, 1.5, end.z, 14, 18, { scale: 1.8, up: 1.2 });
    this.star('light', p.x, 1.2, p.z, 2.6, { life: .26, n: 11 });
    for (const [i, k] of [.28, .55, 1].entries()) this.ring(i % 2 ? 'light' : 'ki', p.x, p.z, 26 * k, { life: .5 + i * .14, thick: .1 - i * .02, at: i * .07 });
    this.crack('ki', p.x, p.z, 7, { life: 1.3, n: 12 });
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; this.streaks(i % 3 ? 'ki' : 'light', p, { x: Math.sin(a), z: Math.cos(a) }, 1, 3.4, .3, 26, { drag: 2.2, low: .3, high: 2 }); }
    for (let i = 0; i < 9; i++) { const a = Math.atan2(end.x - p.x, end.z - p.z) + (i - 4) * .3 + this.span(-.1, .1), d = this.span(7, 17); this.add(GLOW.BEAM, i % 3 ? 'ki' : 'light', { x: p.x + Math.sin(a) * d, y: 0, z: p.z + Math.cos(a) * d, axis: [0, this.span(5, 8), 0], w: this.span(.3, .5), life: this.span(.4, .6), at: .06 + d * .018, misc: [.62, 0, 0, 0] }); }
  }
  /** 打中敵人：小而細，讓出主光束。 */
  strike(pos, y, f, big) {
    if (this.reduce()) return;
    const pal = big ? 'courage' : 'ki';
    this.star(pal, pos.x, y, pos.z, big ? 1.7 : .95, { life: big ? .24 : .16, n: big ? 11 : 7 });
    this.sparks(pal, pos.x, y, pos.z, big ? 8 : 3, big ? 11 : 8, { dir: f, cone: 1 });
  }
  /** 減少動態：一圈不擴張的範圍光，看得懂打到哪裡就好。 */
  still(pal, p, r) { this.add(GLOW.RING, pal, { x: p.x, y: .07, z: p.z, size: r / .9, life: .4, hold: .5, misc: [.12, 0, 0, 0] }); }
}
