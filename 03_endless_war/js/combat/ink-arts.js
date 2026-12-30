// 各角色招式、合力技與敵人的疊加特效編排；元件與繪製在 ink-fx.js。
import { tidalSurge } from './tidal-surge.js';
import { InkFx, INK, inkPal, circleOn, CIRCLES } from './ink-fx.js';

const TAU = Math.PI * 2;
/** 聖印圖樣：各角色守護獸一款，對應 ink-fx.js 的 SIGIL。 */
const MOTIF = { light: 0, jade: 1, night: 2, fire: 3, volt: 4, water: 5, earth: 6 };
const motif = (pal) => MOTIF[pal] ?? 0;

export class InkArts extends InkFx {
  // ---------- 共用造型 ----------
  sigil(pal, x, z, r, life, o = {}) { return this.add(INK.SIGIL, pal, { x, y: .08, z, size: r / .92, life, misc: [Math.max(1, life / .9), motif(pal), 0, 0], ...o }); }
  /** 由地面射向天空的光柱。 */
  pillar(pal, x, z, h, w, o = {}) { this.add(INK.BEAM, pal, { x, y: 0, z, axis: [0, h * 1.25, 0], w, misc: [.62, 0, 0, 0], life: o.life ?? .6, at: o.at, bias: o.bias ?? .6 }); }
  /** 狐尾扇：n 條尾巴由腳邊向後上方展開。 */
  tails(x, z, n, len, o = {}) {
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = k * 1.32;
      this.add(INK.TAIL, o.pal ?? 'jade', { x: x + k * .3, y: .35, z: z - .3, axis: [Math.sin(a) * len, Math.cos(a) * len * .82 + .35, -Math.cos(a) * len * .28], w: len * (o.fat ?? .36), life: (o.life ?? .95) - Math.abs(k) * .08, at: (o.at ?? 0) + Math.abs(k) * .09, misc: [i * 1.9, (k < 0 ? -1 : 1) * (.55 + Math.abs(k) * .45), 0, 0], bias: .4 });
    }
  }
  motes(pal, x, z, r, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * TAU, d = r * Math.sqrt(this.rnd());
      this.add(INK.SHARD, pal, { x: x + Math.sin(a) * d, y: this.span(.1, .5), z: z + Math.cos(a) * d, vy: this.span(1.4, 3) * (o.rise ?? 1), w: this.span(.07, .12), h: this.span(.4, .7), along: true, life: this.span(.6, 1), at: (o.at ?? 0) + this.rnd() * (o.spread ?? .3) });
    }
  }

  // ---------- 治療 ----------
  heal(pos, r, life, variant) {
    const on = { get x() { return pos.x; }, get z() { return pos.z; }, vx: 0, vz: 0, gone: false };
    this.ring('jade', pos.x, pos.z, r, { life: .5 });
    if (variant === 'zone') {
      this.dim(.34, .16, .35); this.star('jade', pos.x, .9, pos.z, 1.5, { life: .26 }); this.tails(pos.x, pos.z, 5, 2.1, { life: .7 });
      this.sigil('jade', pos.x, pos.z, r, life, { on });
      this.field({ on, life: life - .4, every: .16, emit: () => {
        const a = this.rnd() * TAU, d = r * this.span(.25, .92);
        this.add(INK.FLAME, 'jade', { x: pos.x + Math.sin(a) * d, y: .3, z: pos.z + Math.cos(a) * d, vy: 1.5, size: this.span(.26, .42), life: .7, step: 18 });
        this.motes('jade', pos.x, pos.z, r * .9, 2, { spread: .1 });
      } });
    } else {
      this.motes('jade', pos.x, pos.z, r * .8, variant === 'storm' ? 20 : 9, { rise: 1.3 }); this.motes('light', pos.x, pos.z, r * .6, 5, { rise: 1.4 });
      if (variant !== 'storm') this.sigil('jade', pos.x, pos.z, r, life);
    }
    return { remove: () => { on.gone = true; } };
  }
  mended(h) { this.star('light', h.x + this.span(-.3, .3), this.span(.8, 1.6), h.z, .42, { n: 6, life: .4 }); this.motes('jade', h.x, h.z, .5, 3); }

  // ---------- 投射物 ----------
  /** 投射物外觀；p.gone 設為 true 後消失。 */
  shot(p) {
    if (this.reduce()) return false;
    const pal = p.team === 'foe' ? 'foe' : inkPal(p.hero?.id), size = Math.max(.34, p.r * 1.7), dir = { x: p.vx, z: p.vz };
    if (this.battleStage?.() && p.team === 'hero' && (pal === 'jade' || pal === 'water')) {
      // Offset is measured along the current projectile direction, including homing turns.
      if (pal === 'water') {
        this.add(INK.SLASH,pal,{on:p,floor:true,x:p.x,y:.95,z:p.z,dir,size:size*1.89,
          off:-size*.62,misc:[2.32,1,.78,0],life:9,hold:.28});
      } else {
        this.add(INK.STAR,pal,{on:p,x:p.x,y:1,z:p.z,size:size*1.12,life:9,hold:.15,misc:[6,0,0,0],spin:4,bias:.54});
        this.add(INK.LANCE,pal,{on:p,x:p.x,y:1,z:p.z,axis:[0,.001,1],h:size*3.1,off:-size*2.7,w:size*.74,life:9,hold:.23});
      }
      this.field({on:p,life:9,every:.064,emit:()=>this.add(INK.SHARD,pal,{
        x:p.x,y:.97+this.span(-.09,.09),z:p.z,vx:-p.vx*.18,vz:-p.vz*.18,
        vy:this.span(-.28,.4),w:.06,h:.41,along:true,life:.18})});
      return true;
    }
    if (pal === 'water') {
      this.add(INK.SLASH, pal, { on: p, floor: true, x: p.x, y: 1, z: p.z, dir, size: size * 2.1, off: -size * .8, misc: [2.5, 1, 1, 0], life: 9, hold: .3 });
      this.field({ on: p, life: 9, every: .05, emit: () => this.add(INK.SHARD, pal, { x: p.x, y: 1 + this.span(-.2, .2), z: p.z, vx: -p.vx * .12, vz: -p.vz * .12, vy: this.span(-.4, 1), w: .08, h: .5, along: true, life: .26 }) });
      return true;
    }
    this.add(INK.LANCE, pal, { on: p, x: p.x, y: 1, z: p.z, axis: [0, .001, 1], h: size * 4.2, off: -size * 3.4, w: size * 1.1, life: 9, hold: .26 });
    this.add(INK.STAR, pal, { on: p, x: p.x, y: 1, z: p.z, size: size * 1.25, life: 9, hold: .16, misc: [9, 0, 0, 0], spin: 7, bias: 1.2 });
    this.field({ on: p, life: 9, every: pal === 'foe' ? .07 : .045, emit: () => this.add(INK.FLAME, pal, { x: p.x - p.vx * .02, y: 1 + this.span(-.1, .1), z: p.z - p.vz * .02, vx: p.vx * .08, vz: p.vz * .08, vy: .7, size: size * this.span(.8, 1.2), grow: [1, .4], life: .3, step: 18 }) });
    return true;
  }

  // ---------- 月璃 ----------
  daylight(h, hit, len, y = 1.15) {
    if (this.reduce()) return false;
    const f = h.face, big = !!hit.heavy, x = h.x + f.x * .55, z = h.z + f.z * .55, L = Math.max(.4, len - .4);
    if (this.battleStage?.()) {
      const axis=[f.x*L,-.1,f.z*L], life=big?.28:.21;
      this.add(INK.BEAM,'light',{x,y,z,axis,w:big?.75:.48,life,bias:.48});
      if(big)this.add(INK.BEAM,'night',{x,y,z,axis,w:1.29,life:.31,at:.02,bias:.26});
      this.star('light',x,y,z,.42,{life:.15,n:6});
      this.star('light',x+axis[0],y-.1,z+axis[2],big?.91:.56,{at:.035,n:8,life:.16});
      this.sparks('light',x+axis[0],y-.1,z+axis[2],big?5:3,5,{dir:f,cone:.83,time:.64});
      return true;
    }
    this.dim(big ? .44 : .28, .08, .22);
    this.add(INK.SIGIL, 'light', { x, y, z, face: true, size: big ? 1.05 : .74, life: big ? .42 : .32, misc: [2.2, 0, 0, 0], bias: 1 });
    this.add(INK.BEAM, 'light', { x, y, z, axis: [f.x * L, -.1, f.z * L], w: big ? 1.15 : .8, life: big ? .4 : .3, bias: .9 });
    if (big) this.add(INK.BEAM, 'night', { x, y, z, axis: [f.x * L, -.1, f.z * L], w: 2.2, life: .46, at: .03, bias: .6 });
    this.star('light', x + f.x * L, y - .1, z + f.z * L, big ? 1.35 : .9, { at: .05, n: 9 });
    this.sparks('light', x + f.x * L, y - .1, z + f.z * L, big ? 8 : 4, 6, { dir: f, cone: 1.2, at: .05 });
    return true;
  }
  /** 晝之盾：地面聖印加上繞行的光羽，跟著目前角色。 */
  shield(on) {
    this.sigil('light', on.x, on.z, 1.7, 99, { on, hold: .4, turn: .9, dir: { x: 0, z: 1 }, misc: [1, 0, 0, 0] });
    for (let i = 0; i < 6; i++) this.add(INK.FEATHER, i % 2 ? 'light' : 'night', { on, orbit: { a: i / 6 * TAU, r: 1.45, w: 1.5 }, x: on.x, y: .35, z: on.z, axis: [0, 1.35, 0], w: .3, life: 99, hold: .16, misc: [.2, 4, 0, 0] });
    this.field({ on, life: 99, every: .22, emit: () => this.motes('light', on.x, on.z, 1.4, 1, { spread: .1 }) });
  }
  /** 瞑之幕：紫色聖印與沿邊界繞行的夜羽。 */
  veil(on, r) {
    this.ring('night', on.x, on.z, r, { life: .6 }); this.star('night', on.x, 1, on.z, 1.7, { life: .28 }); this.dim(.5, .2, .4);
    this.sigil('night', on.x, on.z, r, 99, { on, hold: .4, turn: -.35, dir: { x: 0, z: 1 }, misc: [1, 2, 0, 0] });
    for (let i = 0; i < 9; i++) this.add(INK.FEATHER, 'night', { on, orbit: { a: i / 9 * TAU, r: r * .93, w: -.6 }, x: on.x, y: .1, z: on.z, axis: [0, 1.7, 0], w: .42, life: 99, hold: .18, misc: [.35, 5, 0, 0] });
    this.field({ on, life: 99, every: .12, emit: () => {
      const a = this.rnd() * TAU, d = r * this.span(.2, .95);
      this.add(INK.SMOKE, 'night', { x: on.x + Math.sin(a) * d, y: .4, z: on.z + Math.cos(a) * d, vy: .9, size: this.span(.5, .8), life: .8, step: 15 });
      this.motes('night', on.x, on.z, r * .9, 1, { spread: .1 });
    } });
  }
  /** 詠唱：日月兩層聖印由內往外展開，光羽往中心匯聚。 */
  prayer(x, z, sec) {
    this.dim(.5, sec, .3);
    this.sigil('light', x, z, 4.6, sec + .1); this.sigil('night', x, z, 2.5, sec, { at: .12, misc: [1.6, 2, 0, 0] });
    this.field({ life: sec, every: .07, emit: () => {
      const a = this.rnd() * TAU, d = this.span(2.6, 4.4);
      this.add(INK.SHARD, this.rnd() < .5 ? 'night' : 'light', { x: x + Math.sin(a) * d, y: this.span(.2, 2.2), z: z + Math.cos(a) * d, vx: -Math.sin(a) * d * 1.7, vz: -Math.cos(a) * d * 1.7, w: .08, h: .6, along: true, life: .5 });
    } });
  }
  miracle(x, z, r = 4.6, seal = true) {
    this.dim(.62, .75, .6); this.star('light', x, 1.2, z, 3, { life: .34, n: 17 }); if (seal) this.sigil('light', x, z, r, 1.6);
    this.ring('light', x, z, r, { life: .6 }); this.ring('night', x, z, r * 1.3, { life: .8, at: .12, thick: .16 });
    this.pillar('light', x, z, 7, 1.9, { life: .95, bias: -.2 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.pillar(i % 2 ? 'night' : 'light', x + Math.sin(a) * r * .84, z + Math.cos(a) * r * .84, 3.6, .62, { at: .08 + i * .03, life: .8 }); }
    for (let i = 0; i < 12; i++) { const a = this.rnd() * TAU, d = r * this.span(.2, .9); this.add(INK.FEATHER, 'light', { x: x + Math.sin(a) * d, y: this.span(2.6, 4), z: z + Math.cos(a) * d, vy: -1.5, axis: [this.span(-.3, .3), .8, 0], w: .26, life: 1.15, at: .15 + this.rnd() * .35, misc: [.3, 5, 0, 0] }); }
    this.motes('light', x, z, r * .9, 18, { at: .1, spread: .6, rise: 1.4 });
    return true;
  }

  // ---------- 白芷 ----------
  foxfire(x, z, foes, r, seal = true, tails = true) {
    this.dim(.66, .55, .5); this.star('jade', x, 1.1, z, 2.4, { life: .3, n: 13 }); if (seal) this.sigil('jade', x, z, Math.min(4.6, r), 1.3);
    this.ring('jade', x, z, r * .7, { life: .6 }); if (tails) this.tails(x, z, 9, 4.6, { life: 1.15, fat: .34 });
    foes.slice(0, 8).forEach((f, i) => {
      const at = .16 + i * .05;
      this.add(INK.FEATHER, 'jade', { x, y: 2.2, z, axis: [f.x - x, -1.3, f.z - z], w: .6, life: .34, at, misc: [i % 2 ? .4 : -.4, 6, 0, 0], step: 18 });
      this.star('jade', f.x, 1, f.z, 1.5, { at: at + .08 }); this.flames('jade', f.x, .6, f.z, 4, .8, { at: at + .08, size: .85 }); this.ring('jade', f.x, f.z, 1.4, { at: at + .08 });
    });
    this.motes('jade', x, z, 4, 16, { at: .15, spread: .5, rise: 1.4 });
    return true;
  }

  skill(h, s) {
    if (this.reduce()) return false;
    const f = h.face, x = h.x + f.x * .7, z = h.z + f.z * .7;
    switch (s.kind) {
      case 'heal_zone': case 'self_heal': case 'strike_nearest': case 'debuff_dome': return true;
      case 'homing_orbs': this.dim(.34, .1, .25); this.star('jade', x, 1.1, z, 1.3); this.tails(h.x, h.z, 5, 2.3, { life: .62 }); this.sparks('jade', x, 1.1, z, 7, 7, { dir: f, cone: 1.1 }); return true;
      case 'party_barrier': this.dim(.46, .18, .35); this.star('light', h.x, 1.1, h.z, 1.9, { n: 13 }); this.ring('light', h.x, h.z, 2.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.pillar(i % 2 ? 'night' : 'light', h.x + Math.sin(a) * 1.5, h.z + Math.cos(a) * 1.5, 2.6, .42, { life: .5, at: i * .02 }); } this.sparks('light', h.x, .6, h.z, 10, 6); return true;
      case 'blind_burst': this.blast(h.id, h.x, h.z, s.params.r); return true;
      default: return super.skill(h, s);
    }
  }
  arrive(from, to, x, z, r) {
    if (this.reduce()) return;
    if (to === 'baizhi') { this.dim(.36, .12, .3); this.ring(inkPal(from), x, z, r * .8, { life: .3 }); this.star('jade', x, .9, z, 1.3); this.tails(x, z, 7, 2.5, { life: .75 }); this.sigil('jade', x, z, r, .7); this.motes('jade', x, z, r, 8); return; }
    if (to === 'yueli') { this.dim(.42, .14, .3); this.ring(inkPal(from), x, z, r * .8, { life: .3 }); this.star('light', x, 1, z, 1.7, { n: 13 }); this.pillar('light', x, z, 5.5, 1.3, { life: .5, bias: -.2 }); this.sigil('light', x, z, r, .75); this.sparks('light', x, .7, z, 9, 6.5); return; }
    super.arrive(from, to, x, z, r);
  }

  // ---------- 守護獸型態 ----------
  /** 貫穿光波：一道主束、兩側氣流、沿途地面撕開。 */
  lightWave(pal, a, dir, len, heavy, k = 1) {
    const w = (heavy ? 1.7 : 1) * k, R = { x: dir.z, z: -dir.x }, low = 1.1 - a.y;
    this.dim(heavy ? .42 : .22, .08, .22); this.star(pal, a.x, a.y, a.z, heavy ? 2.3 : 1.5, { life: .24, n: 13 });
    this.add(INK.BEAM, pal, { x: a.x, y: a.y, z: a.z, axis: [dir.x * len, low, dir.z * len], w: 1.5 * w, misc: [.3, 0, 0, 0], life: heavy ? .5 : .36, bias: 2 });
    for (const s of heavy ? [-1, 1, -2, 2] : [-1, 1]) this.add(INK.LANCE, pal, { x: a.x + R.x * s * .3, y: a.y, z: a.z + R.z * s * .3, axis: [dir.x * len * .92 + R.x * s * .5 * w, low, dir.z * len * .92 + R.z * s * .5 * w], w: .55 * w, life: heavy ? .46 : .34, at: Math.abs(s) * .03, bias: 2 });
    for (let i = 1; i <= (heavy ? 4 : 2); i++) { const d = len * i / (heavy ? 4.6 : 3); this.ring(pal, a.x + dir.x * d, a.z + dir.z * d, (heavy ? 1.9 : 1.1) * (1 - i * .08), { at: i * .035, life: .34 }); }
    if (heavy) this.crack(pal, a.x + dir.x * len * .45, a.z + dir.z * len * .45, 2.6, { life: .9 });
    this.sparks(pal, a.x + dir.x * 2, 1.2, a.z + dir.z * 2, heavy ? 16 : 7, 9);
  }
  /** 一枚狐火由口部弧線飛向目標，t 秒後到達。 */
  wisp(pal, a, f, t, at) {
    const vx = (f.x - a.x) / t, vz = (f.z - a.z) / t, vy = (1 - a.y) / t;
    this.add(INK.LANCE, pal, { x: a.x, y: a.y, z: a.z, axis: [vx * .1, vy * .1, vz * .1], vx, vy, vz, w: .5, life: t, at, bias: 2 });
    for (let i = 0; i < 4; i++) this.add(INK.FLAME, pal, { x: a.x, y: a.y, z: a.z, vx, vy: vy + i * .4, vz, size: .75 - i * .12, grow: [.8, 1.1], life: t, at: at + i * .025, step: 24, bias: 2 });
    this.star(pal, f.x, 1, f.z, 1.2, { at: at + t, n: 9 }); this.ring(pal, f.x, f.z, 1.2, { at: at + t, life: .35 });
  }
  // ---------- 敵方：毒池與自爆蓄力 ----------
  pool(x, z, r, life) {
    if (this.reduce()) return false;
    this.add(INK.POOL, 'venom', { x, y: .06, z, size: r / .8, life }); this.ring('venom', x, z, r * 1.1, { life: .34 }); this.sparks('venom', x, .3, z, 7, 4.5, { up: 1.3 });
    const at = { x, z, vx: 0, vz: 0, gone: false };
    this.field({ on: at, life: life * .7, every: .11, emit: () => this.motes('venom', x, z, r * .7, 1, { spread: 0, rise: .6 }) });
    return true;
  }
  /** 自爆蓄力：光絲由四周吸向身體，核心越縮越亮。on 會移動；回傳可提前取消的把手。 */
  fuse(foe, sec) {
    if (this.reduce()) return null;
    const on = { get x() { return foe.x; }, get z() { return foe.z; }, vx: 0, vz: 0, gone: false };
    this.add(INK.STAR, 'foe', { on, x: foe.x, y: 1, z: foe.z, size: 1.5, grow: [.25, 1.1], life: sec, hold: .14, misc: [13, 0, 0, 0], spin: 5, bias: 1.4 });
    this.field({ on, life: Math.max(.1, sec - .12), every: .028, emit: (f) => {
      const a = this.rnd() * TAU, d = this.span(1.7, 2.6), t = this.span(.3, .42) * (1.2 - .5 * f.age / f.life), y = this.span(.2, 1.9);
      this.add(INK.SHARD, 'foe', { x: foe.x + Math.sin(a) * d, y, z: foe.z + Math.cos(a) * d, vx: -Math.sin(a) * d / t, vz: -Math.cos(a) * d / t, vy: (1 - y) / t, w: .15, h: 1.15, along: true, life: t });
    } });
    for (let i = 0; i < 3; i++) this.add(INK.RING, 'foe', { on, x: foe.x, y: .07, z: foe.z, size: 2.1, grow: [1.3, .35], life: sec / 3, at: i * sec / 3, misc: [.12, 0, 0, 0] });
    return { remove: () => { on.gone = true; } };
  }

  // ---------- 祝福 ----------
  /** 蹄波。 */
  hoof(pal, x, z, r) {
    if (this.reduce()) return;
    this.crack(pal, x, z, r * .8, { n: 7, life: .8 }); this.ring(pal, x, z, r, { life: .42 }); this.ring(pal, x, z, r * .6, { at: .06, life: .34 }); this.sparks(pal, x, .3, z, 8, 5.5);
  }
  /** 落石：delay 秒後落地。 */
  meteor(x, z, r, delay) {
    if (this.reduce()) return;
    const t = .22, h = 7, at = Math.max(0, delay - t);
    this.add(INK.LANCE, 'earth', { x: x - .8, y: h, z: z - 1.6, axis: [.35, -2.6, .6], vx: .8 / t, vy: (2.4 - h) / t, vz: 1.6 / t, w: .5, life: t + .06, at, bias: 2 });
    this.star('earth', x, .5, z, r, { at: delay, n: 13 }); this.crack('earth', x, z, r, { at: delay, life: .9 }); this.ring('earth', x, z, r * 1.15, { at: delay, life: .4 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + this.rnd(); this.add(INK.SHARD, 'earth', { x, y: .4, z, vx: Math.sin(a) * 4, vz: Math.cos(a) * 4, vy: this.span(3, 5), g: 14, w: .1, h: .7, along: true, life: .45, at: delay }); }
  }
  /** 投石路線：石柱沿途依序竄起。 */
  stones(a, b) {
    if (this.reduce()) return;
    const n = Math.max(3, Math.min(9, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / .9)));
    for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, at = k * .16; this.pillar('earth', x, z, 1.5 + this.rnd() * .6, .36, { at, life: .42 }); this.crack('earth', x, z, .8, { at, n: 5, life: .7 }); }
    this.star('earth', b.x, .8, b.z, 1.1, { at: .16 });
  }
  /** 水脊：沿線湧起的細浪，持續 sec 秒。 */
  ridge(a, b, sec) {
    if (this.reduce()) return null;
    let step = this.rnd();
    const on = { x: 0, z: 0, gone: false }, L = Math.hypot(b.x - a.x, b.z - a.z), line = (k, life, at = 0) => {
      const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
      this.add(INK.SPLASH, 'water', { x, y: .42, z, w: this.span(.42, .62), h: this.span(.5, .78), life, at });
    };
    const n = Math.round(L * 1.7); for (let i = 0; i <= n; i++) line(i / n, .6, Math.abs(i / n - .5) * .22);
    this.field({ on, life: sec - .4, every: .3 / Math.max(4, L), emit: () => line((step += .618) % 1, this.span(.45, .65)) });
    this.field({ on, life: sec - .3, every: .16, emit: () => { const k = this.rnd(); this.motes('water', a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, .4, 1, { spread: 0, rise: .7 }); } });
    return { remove: () => { on.gone = true; } };
  }
  /** 五羽齊亮：五色羽繞身一圈後收束。 */
  plumes(h) {
    if (this.reduce()) return;
    ['fire', 'light', 'jade', 'water', 'night'].forEach((pal, i) => this.add(INK.FEATHER, pal, { on: h, orbit: { a: i / 5 * TAU, r: 1.05, w: 3.2 }, x: h.x, y: .3, z: h.z, axis: [0, 1.7, 0], w: .34, life: 1.2, at: i * .05, misc: [.25, 5, 0, 0] }));
    this.star('light', h.x, 1.1, h.z, 1.4, { n: 15, life: .3 }); this.ring('light', h.x, h.z, 1.8, { life: .5 });
  }
  /** 免死與復活：光柱、展羽與外擴光環。 */
  rebirth(pal, h) {
    if (this.reduce()) return;
    this.dim(.5, .3, .4); this.pillar(pal, h.x, h.z, 4.5, 1.1, { life: .9 }); this.ring(pal, h.x, h.z, 3, { life: .7 }); this.ring('light', h.x, h.z, 1.8, { at: .1, life: .6 }); this.star('light', h.x, 1.1, h.z, 2, { life: .34, n: 17 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) this.add(INK.FEATHER, pal, { x: h.x + s * .15, y: .7 + i * .16, z: h.z, axis: [s * (1.9 - i * .22), .5 + i * .5, -.3], w: .42, life: .95, at: .05 + i * .03, misc: [s * .3, 5, 0, 0] });
    this.motes(pal, h.x, h.z, 1.4, 16, { rise: 1.4 });
  }
  /** 選定目標：光環由外收攏到腳下。 */
  aim(f) {
    if (this.reduce()) return;
    const r = (f.radius ?? .5) + .7;
    this.add(INK.RING, 'light', { on: f, x: f.x, y: .07, z: f.z, size: r * 1.2, grow: [2, .9], life: .38, misc: [.12, 0, 0, 0] }); this.star('light', f.x, (f.def?.height ?? 1.4) * .59, f.z, .9, { n: 8, life: .24 });
  }

  quake(x, z, r, heavy) {
    this.dim(heavy ? .45 : .24, .1, .3); this.crack('earth', x, z, r, { n: heavy ? 13 : 9 }); this.ring('earth', x, z, r, { life: .5 }); if (heavy) this.ring('light', x, z, r * .7, { at: .08, life: .5 });
    for (let i = 0; i < (heavy ? 9 : 5); i++) { const a = i / (heavy ? 9 : 5) * TAU + this.rnd() * .3, d = r * this.span(.55, .9); this.pillar('earth', x + Math.sin(a) * d, z + Math.cos(a) * d, heavy ? 2.6 : 1.5, .5, { at: .04 + this.rnd() * .06, life: .45 }); }
    this.sparks('earth', x, .4, z, heavy ? 26 : 12, 9);
  }
  stomp(x, z, sec) { this.dim(.62, sec, .4); this.guardian('shenting', x, z, 5.4); this.crack('volt', x, z, 4.2, { n: 13 }); this.ring('volt', x, z, 5, { life: .5 }); this.star('volt', x, .6, z, 2.4, { life: .3, n: 17 }); }
  /** 每輪落雷：敵人頭上必中，其餘落在空地讓雷雨鋪滿場面。 */
  stormRound(x, z, foes, k) {
    const at = foes.slice(0, 7).map((f) => ({ x: f.x, z: f.z, hit: true }));
    for (let i = 0; i < 4; i++) { const a = (i + k * .37) / 4 * TAU + this.rnd(), d = this.span(3, 8); at.push({ x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }); }
    for (const s of at) { this.bolt('volt', [s.x + this.span(-1.4, 1.4), 9, s.z - 3], [s.x, .1, s.z], { w: s.hit ? 1.5 : 1.1, thick: s.hit ? .09 : .06, life: .36, n: 9 }); this.star('volt', s.x, .4, s.z, s.hit ? 1.4 : .8, { n: 9 }); if (s.hit) this.ring('volt', s.x, s.z, 1.3, { life: .35 }); }
  }
  sanctuary(x, z, r) {
    this.dim(.5, .5, .5); this.sigil('jade', x, z, r, 1.5); this.tails(x, z, 9, 4.2, { life: 1.2 }); this.ring('jade', x, z, r, { life: .7 }); this.ring('light', x, z, r * .6, { at: .15, life: .6 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; this.pillar('jade', x + Math.sin(a) * r * .8, z + Math.cos(a) * r * .8, 2.6, .45, { at: i * .03, life: .8 }); }
    this.motes('jade', x, z, r * .85, 30, { at: .1, spread: .6, rise: 2 });
  }
  /** 閉眼成夜：全畫面暗下、月環外擴；最後睜眼放出一圈日光。 */
  nightfall(x, z, sec) {
    this.dim(.86, sec * .75, .35); this.sigil('night', x, z, 5.4, sec + .5); this.star('night', x, 2.2, z, 2.4, { life: .4, n: 13 });
    for (let i = 0; i < 3; i++) this.ring('night', x, z, 4 + i * 3.2, { at: i * .12, life: .8 });
    for (let i = 0; i < 14; i++) { const a = this.rnd() * TAU, d = this.span(2, 9); this.add(INK.FEATHER, 'night', { x: x + Math.sin(a) * d, y: this.span(2.4, 4), z: z + Math.cos(a) * d, vy: -1.8, axis: [this.span(-.3, .3), .9, 0], w: .28, life: 1.1, at: this.rnd() * .3, misc: [.3, 5, 0, 0] }); }
    this.pillar('light', x, z, 6, 1.5, { at: sec * .7, life: .7, bias: -.2 }); this.ring('light', x, z, 6, { at: sec * .7, life: .6 }); this.star('light', x, 2, z, 3, { at: sec * .7, life: .34, n: 17 });
  }
  sweepStart(pal, x, z, sec) { this.dim(.55, sec, .3); this.sigil(pal, x, z, 5.4, sec + .5); this.star(pal, x, 2.2, z, 3, { life: .3, n: 17 }); this.ring(pal, x, z, 5, { life: .5 }); }
  /** 掃過的角度每 .14 弧度留一道殘光，掃射頭端最亮。 */
  sweepRays(pal, x, y, z, from, to, r) {
    const n = Math.max(1, Math.ceil((to - from) / .14));
    for (let i = 1; i <= n; i++) {
      const a = from + (to - from) * i / n, d = { x: Math.sin(a), z: Math.cos(a) }, head = i === n;
      this.add(head ? INK.BEAM : INK.LANCE, pal, { x: x + d.x, y, z: z + d.z, axis: [d.x * r, .5 - y, d.z * r], w: head ? 1.5 : 1, misc: [.34, 0, 0, 0], life: head ? .2 : .3, bias: 2 });
      const e = r * this.span(.35, .8); this.add(INK.FLAME, pal, { x: x + d.x * e, y: .5, z: z + d.z * e, vy: this.span(1.5, 3.4), drag: 1.5, size: this.span(.6, 1.1), grow: [.5, 1.2], life: .5, step: 20 });
    }
  }

  // ---------- 大招與合力技 ----------
  guardian(id, x, z, r = 4.6, at = 0) {
    const slot = circleOn(id) ? this.circleSlot(id) : 0, pal = inkPal(id);
    if (!slot) return this.sigil(pal, x, z, r, 1.7, { at });
    const n = CIRCLES[id][1], life = 2.4, dir = { x: 0, z: -1 };
    this.lay(x, z, r, life, at);
    this.sigil(pal, x, z, r, life, { at, dir, misc: [life / .9, n, slot, 0] });
    for (const [d, k, vy] of [[.7, .84, .9], [.95, .56, 1.7]]) this.sigil(pal, x, z, r * k, 1.15, { at: at + d, y: .15, vy, dir, misc: [1.15 / .9, n, slot, 1] });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = r * this.span(.55, 1); this.add(INK.SHARD, pal, { x: x + Math.sin(a) * q, y: .1, z: z + Math.cos(a) * q, vy: this.span(1.6, 3.4), vx: this.span(-.3, .3), vz: this.span(-.3, .3), w: this.span(.035, .06), h: this.span(.28, .55), along: true, life: this.span(.7, 1.2), at: at + this.span(.35, 1.7) }); }
  }
  update(dt) {
    super.update(dt);
    if (this.surge && !this.surge.step(dt)) this.clearSurge();
  }
  clearSurge() {
    this.surge?.dispose();
    this.surge = null;
  }
  clear() {
    this.clearSurge();
    super.clear();
  }
  outgoingWater(x,z,dir,len,w,bond) {
    this.clearSurge();
    this.surge = tidalSurge(this,x,z,dir,len,w,bond);
    this.dim(.58,.5,.45);
    return true;
  }
  ultimate(b, foes) {
    if (this.reduce()) return false;
    const { ids, x, z, fx, fz, params: p } = b, dir = { x: fx, z: fz }, has = (...n) => n.every((i) => ids.includes(i));
    // Only the six requested casts. Leave approved pairs, beast forms,
    // common skills and free-standing wing/tail layers alone.
    const review = b.auditReview ?? (typeof location !== 'undefined' &&
      new URLSearchParams(location.search).get('auditReview') !== '0');
    const revise = review === 3 || review === true;
    const near = (r) => foes.filter((f) => !f.dead && Math.hypot(f.x - x, f.z - z) <= r);
    // 白芷與月璃的編排自帶聖印；有守護獸法陣時改用法陣，不再疊聖印。
    const ready = (id) => circleOn(id) && !!this.circleSlot(id), own = (id) => (id !== 'baizhi' && id !== 'yueli') || ready(id);
    if (ids.length === 1) {
      if (own(ids[0])) this.guardian(ids[0], x, z);
      if (revise && has('weiyan')) return this.phoenix(x,z,p.r,false);
      if (revise && has('hailan')) return this.outgoingWater(x,z,dir,p.len,p.w,false);
      if (has('baizhi')) return this.foxfire(x, z, near(10), 6, !ready('baizhi'), !revise);
      if (has('yueli')) return this.miracle(x, z, 4.6, !ready('yueli'));
      return super.ultimate(b, foes);
    }
    ids.forEach((id, i) => { if (own(id)) this.guardian(id, x, z, i ? 2.9 : 4.6, i * .1); });
    if (has('weiyan', 'shenting')) { this.phoenix(x, z, p.r * .8, !revise); return this.thunder(x, z, near(p.r).slice(0, 5), p.r); }
    if (has('shenting', 'baizhi')) { this.foxfire(x, z, near(p.r).slice(0, 4), p.r, !ready('baizhi'), !revise); return this.thunder(x, z, near(p.r).slice(0, 5), p.r); }
    if (has('yueli', 'weiyan')) { this.miracle(x, z, p.r * .72, !ready('yueli')); return this.phoenix(x, z, p.r); }
    if (has('weiyan', 'baizhi')) return this.twinFire(x, z, dir, p.len, p.w);
    if (has('hailan', 'shipo')) {
      if (revise) this.outgoingWater(x,z,dir,p.len,p.w,true);
      else this.tide(x, z, dir, p.len, p.w);
      for (let i = 1; i < 5; i++) { const d = p.len * i / 5; this.crack('earth', x + dir.x * d, z + dir.z * d, p.w * .5, { at: i * .08, n: 8 }); this.sparks('earth', x + dir.x * d, .4, z + dir.z * d, 6, 8, { at: i * .08, scale: 1.7, up: 1.5 }); }
      return true;
    }
    return false;
  }
  /** 焰狐並肩：火與狐火兩股交纏，沿實際傷害長條推進。 */
  twinFire(x, z, d, len, w) {
    const R = { x: d.z, z: -d.x }, n = 11, spot = (t, side) => { const u = side * Math.sin(t * Math.PI * 2.4 + .5) * w * .3; return [x + d.x * len * t + R.x * u, z + d.z * len * t + R.z * u]; };
    this.dim(.66, .5, .5); this.star('fire', x, 1.1, z, 2, { n: 13 });
    for (const [pal, side] of [['fire', 1], ['jade', -1]]) {
      this.add(INK.LANCE, pal, { x: x + R.x * side * w * .2, y: .9, z: z + R.z * side * w * .2, axis: [d.x * len, .3, d.z * len], w: w * .3, life: .75, bias: .5 });
      for (let i = 0; i < n; i++) {
        const t = (i + .6) / n, [px, pz] = spot(t, side), at = t * .32;
        this.add(INK.FLAME, pal, { x: px, y: .9, z: pz, vx: d.x * 3, vz: d.z * 3, vy: 1.6, drag: 3, size: this.span(1, 1.4), grow: [.5, 1.2], life: .5, at, step: 18 });
        if (i % 2) { const [qx, qz] = spot(t + .13, side); this.add(pal === 'jade' ? INK.TAIL : INK.FEATHER, pal, { x: px, y: .7, z: pz, axis: [qx - px + R.x * side, 1.6, qz - pz + R.z * side], w: .8, life: .6, at, misc: [side * .4, pal === 'jade' ? side : 6, 0, 0] }); }
        if (i % 3 === 2) this.ring(pal, px, pz, w * .42, { at, life: .45, thick: .2 });
      }
      this.motes(pal, x + d.x * len * .5, z + d.z * len * .5, len * .4, 9, { at: .2, spread: .4 });
    }
    const ex = x + d.x * len, ez = z + d.z * len;
    this.star('fire', ex, 1.1, ez, 2.2, { at: .32 }); this.ring('jade', ex, ez, w * .6, { at: .32 });
    return true;
  }
  /** 衛焰失控：背後火翼持續燃燒。 */
  wings(h, life = 1.5) {
    if (this.reduce()) return;
    this.dim(.5, .3, .4); this.star('fire', h.x, 1.1, h.z, 1.8); this.ring('fire', h.x, h.z, 2.4);
    this.field({ life, every: .16, emit: () => {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = .15 + i * .32, l = 2.5 - i * .35; this.add(INK.FEATHER, 'fire', { x: h.x + s * .25, y: 1.1, z: h.z - .35, axis: [s * Math.cos(a) * l, Math.sin(a) * l * .85, -.5], w: .4, life: .42, misc: [-s * .4, 6, 0, 0], step: 18, bias: .3 }); }
    } });
  }

  // ---------- 敵人 ----------
  /** 敵方命中：形狀與實際判定範圍一致。 */
  strike({ x, z }, dir, q, boss) {
    if (this.reduce()) return false;
    if (boss && this.battleStage?.() === '1-2' && q.shape === 'ring' && q.rIn > 0) {
      const r = q.rOut, inner = q.rIn;
      this.add(INK.RING, 'foe', {x,y:.07,z,size:r/.9,life:.43,misc:[.18,0,.9*inner/r,0]});
      // Tangent-free outward shards keep the drum's central refuge open.
      for (let i=0;i<10;i++) {
        const a = TAU*(i+.5)/10, dx = Math.sin(a), dz = Math.cos(a);
        this.add(INK.SHARD,'foe',{x:x+dx*(inner+.45),y:.1,z:z+dz*(inner+.45),
          vx:dx*(r-inner)*2.6,vz:dz*(r-inner)*2.6,vy:this.span(1,3),g:10,drag:1.6,
          w:.08,h:.64,along:true,life:.32,bias:.15});
      }
      this.dim(.19,.065,.19);
      return true;
    }
    const big = boss ? 1 : .6;
    if (q.shape === 'rect' || q.shape === 'trail') {
      this.add(INK.LANCE, 'foe', { x, y: .8, z, axis: [dir.x * q.len, .1, dir.z * q.len], w: Math.max(.5, q.w * .55), life: boss ? .42 : .3, bias: .8 });
      this.sparks('foe', x + dir.x * q.len, .8, z + dir.z * q.len, boss ? 9 : 4, 7, { dir, cone: 1.1, at: .04 });
    } else if (q.shape === 'cone') {
      this.add(INK.SLASH, 'foe', { floor: true, x, y: .85, z, dir, size: q.r * 1.06, tilt: .2, misc: [q.arc * Math.PI / 180, 1, big, 0], life: boss ? .42 : .3, bias: .9 });
      this.sparks('foe', x + dir.x * q.r * .7, .7, z + dir.z * q.r * .7, boss ? 9 : 4, 7, { dir, cone: 1.1 });
    } else {
      const r = q.rOut ?? q.r;
      this.ring('foe', x, z, r, { life: boss ? .52 : .38, thick: .3 });
      if (q.rIn) this.ring('foe', x, z, (r + q.rIn) / 2, { life: .4, at: .04 });
      else { this.star('foe', x, .7, z, Math.min(2.2, r * .6)); this.crack('foe', x, z, r * .8, { life: .8 }); }
      this.sparks('foe', x, .5, z, boss ? 12 : 6, 4 + r, { up: 1.1 });
    }
    if (boss) this.dim(.36, .1, .26);
    return true;
  }
  /** 敵人倒下：以擊倒者的顏色散開。 */
  perish(id, x, z, r, height = 1.6) {
    if (this.reduce()) return false;
    const pal = inkPal(id), y = Math.min(1.6, height * .5);
    this.star(pal, x, y, z, 1.1 + r * .5, { life: .28, n: 13 }); this.ring(pal, x, z, 1 + r, { life: .42 });
    this.haze(pal, x, y * .6, z, 5, .7 + r * .4, { at: 0 }); this.sparks(pal, x, y, z, 10, 6 + r, { up: 1.2 }); this.motes(pal, x, z, .5 + r * .6, 7);
    return true;
  }
}
