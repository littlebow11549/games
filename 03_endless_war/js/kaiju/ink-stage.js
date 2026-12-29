// 巨獸戰的疊加特效層：一張只在出招時顯示的加色畫布，元件與色盤沿用 combat/ink-fx.js。
import * as THREE from 'three';
import { InkArts } from '../combat/ink-arts.js';
import { INK } from '../combat/ink-fx.js';
import { revisedDuelLayer } from './duel-review.js';
import { bifangBeak } from './attack-fx.js';

const TAU = Math.PI * 2, TALL = 8, FLOOR = .8, FOV = 20, PITCH = .2;
const CAST = new Set(['bifang-big', 'dijiang-small']);
const lerp = (a, b, t) => a + (b - a) * t;

/** 各招編排。A 出招點、T 命中點、o 朝向（1 向右）、d 兩者向量；單位為舞台高度的八分之一。 */
export class KaijuInk extends InkArts {
  slash(pal, x, y, size, rot, o = {}) { this.add(INK.SLASH, pal, { face: true, x, y, z: .2, size, rot, misc: [o.arc ?? 2.2, o.flip ?? 1, o.fat ?? .5, 0], life: o.life ?? .38, at: o.at, bias: 1 }); }
  halo(pal, x, y, size, o = {}) { this.add(INK.RING, pal, { face: true, x, y, z: 0, size, grow: o.grow, life: o.life ?? .5, at: o.at, misc: [o.thick ?? .2, pal === 'volt' ? 1 : 0, 0, 0] }); }
  lance(pal, a, b, w, o = {}) { this.add(o.beam ? INK.BEAM : INK.LANCE, pal, { x: a.x, y: a.y, z: .1, axis: [b.x - a.x, b.y - a.y, 0], w, life: o.life ?? .45, at: o.at, bias: 1 }); }
  spray(pal, p, n, speed, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.to !== undefined ? o.to + this.span(-1, 1) * (o.cone ?? .7) : this.rnd() * TAU, v = speed * this.span(.45, 1.1);
      this.add(INK.SHARD, pal, { x: p.x, y: p.y, z: this.span(-.3, .5), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g ?? 7, drag: 1.8, w: this.span(.06, .12), h: this.span(.7, 1.5), along: true, life: this.span(.34, .68), at: (o.at ?? 0) + this.rnd() * .05 });
    }
  }
  puffs(pal, p, n, r, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * TAU, d = r * this.rnd();
      this.add(INK.FLAME, pal, { x: p.x + Math.cos(a) * d * .5, y: p.y + Math.sin(a) * d * .5, z: 0, vx: Math.cos(a) * r * 1.6, vy: Math.sin(a) * r * 1.3 + 1.1, drag: 3, size: this.span(.7, 1.15) * (o.size ?? 1), grow: [.5, 1.3], life: this.span(.42, .7), rot: this.span(-.5, .5), at: (o.at ?? 0) + this.rnd() * .06, step: 20 });
    }
  }
  /** 命中：芒星、細環、噴濺；大招才有火團。 */
  hitAt(pal, p, big, at = 0) {
    this.star(pal, p.x, p.y, .4, big ? 2.7 : 1.9, { at, life: .3, n: 17 });
    this.halo(pal, p.x, p.y, big ? 2.7 : 1.8, { at, life: .46 });
    this.spray(pal, p, big ? 26 : 14, big ? 11 : 8, { at });
    if (big) this.puffs(pal, p, 7, 1.1, { at, size: 1.1 });
  }
  /** 一批物件由 A 飛向 T，回傳第一個抵達的時間。 */
  volley(type, pal, A, T, n, o = {}) {
    const t = o.t ?? .34, len = o.len ?? 1.9;
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) * 2 - 1 : 0, at = i * (o.gap ?? .045), sy = A.y + k * (o.spread ?? .9), ey = T.y + k * .5, dx = T.x - A.x, dy = ey - sy, L = Math.hypot(dx, dy) || 1;
      this.add(type, pal, { x: A.x, y: sy, z: k * .3, axis: [dx / L * len, dy / L * len, 0], vx: dx / t * .82, vy: dy / t * .82, w: o.w ?? .5, life: t * 1.25, at, misc: o.misc ?? [k * .25, 6, 0, 0], bias: 1 });
      this.star(pal, T.x + this.span(-.5, .5), ey, .3, .8, { at: at + t, n: 9 }); this.spray(pal, { x: T.x, y: ey }, 4, 7, { at: at + t });
    }
    return t;
  }
  floorCracks(pal, x, r, o = {}) { this.crack(pal, x, 0, r, { n: 11, life: 1.2, at: o.at }); this.ring(pal, x, 0, r * 1.15, { at: o.at, life: .6 }); }
  gather(pal, p, r, n, life = .4) { for (let i = 0; i < n; i++) { const a = this.rnd() * TAU, d = r * this.span(.6, 1); this.add(INK.SHARD, pal, { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, z: 0, vx: -Math.cos(a) * d / life, vy: -Math.sin(a) * d / life, w: .09, h: .9, along: true, life, at: this.rnd() * .25 }); } }

  strikeMove(key, A, T, o) {
    const move = MOVES[key]; if (!move || this.reduce()) return false;
    const big = key.endsWith('big'); this.dim(big ? .5 : .3, big ? .42 : .2, .34); move(this, A, T, o); return true;
  }
}
const mid = (A, T, k, y = 0) => ({ x: lerp(A.x, T.x, k), y: lerp(A.y, T.y, k) + y });
const ang = (A, T) => Math.atan2(T.y - A.y, T.x - A.x);

export const MOVES = Object.freeze({
  'bifang-small': (f, A, T) => { f.star('fire', A.x, A.y, .2, 1.2); f.volley(INK.FEATHER, 'fire', A, T, 7, { t: .32, len: 2.3, w: .5, spread: 1.1 }); },
  'bifang-big': (f, A, T) => {
    const a = ang(A, T), L = Math.hypot(T.x - A.x, T.y - A.y);
    f.star('fire', A.x, A.y, .3, 1.7, { life: .3 });
    for (let i = 0; i < 3; i++) f.lance('fire', A, mid(A, T, 1.05, (i - 1) * .45), .8, { at: .04 + i * .16, life: .46 });
    f.field({ life: .72, every: .02, emit: () => { const s = a + f.span(-.2, .2), v = L / f.span(.3, .44); f.add(INK.FLAME, 'fire', { x: A.x, y: A.y, z: f.span(-.4, .4), vx: Math.cos(s) * v, vy: Math.sin(s) * v, drag: .6, size: 1.5, grow: [.12, 1.05], life: f.span(.36, .5), rot: s - Math.PI / 2 + f.span(-.3, .3), step: 24 }); } });
    f.hitAt('fire', T, true, .3); f.floorCracks('fire', T.x, 2.6, { at: .34 });
  },
  'zhuyan-small': (f, A, T) => { f.hitAt('fire', T, false); f.floorCracks('earth', T.x, 1.7); f.spray('earth', T, 12, 9, { g: 16 }); },
  'zhuyan-big': (f, A, T, o) => {
    for (let i = 0; i < 5; i++) { const x = lerp(A.x, T.x, i / 4), at = i * .07; f.floorCracks(i % 2 ? 'fire' : 'earth', x, 1.5 + i * .3, { at }); f.spray('earth', { x, y: .15 }, 8, 10, { to: Math.PI / 2 - o * .3, cone: .6, g: 15, at }); f.pillar('fire', x, -.4, 2.2 + i * .45, .7, { at, life: .5 }); }
    f.hitAt('fire', { x: T.x, y: T.y * .7 }, true, .3);
  },
  'xiangliu-small': (f, A, T, o) => { f.slash('water', T.x - o * .3, T.y + .5, 2.2, 0, { arc: 2.5, fat: .6 }); f.slash('water', T.x - o * .3, T.y - .5, 2.2, Math.PI, { arc: 2.5, flip: -1, fat: .6, at: .05 }); f.hitAt('water', T, false, .13); },
  'xiangliu-big': (f, A, T, o) => {
    for (let i = 0; i < 5; i++) { const k = i - 2, S = { x: A.x, y: A.y + k * .75 }, E = { x: T.x - o * .2, y: T.y + k * .35 }; f.lance('water', S, E, .8, { at: i * .06, life: .5 }); f.slash('water', E.x, E.y, 1.3, o * (Math.PI / 2 - k * .3), { at: .16 + i * .06, arc: 2.1 }); f.spray('water', E, 5, 8, { at: .18 + i * .06 }); }
    f.hitAt('water', T, true, .42); for (let i = 0; i < 5; i++) f.add(INK.SPLASH, 'water', { x: T.x + (i - 2) * .8, y: .9, z: .3, w: 1.1, h: 1.4, life: .7, at: .42 + Math.abs(i - 2) * .05, misc: [5, 0, 0, 0] });
  },
  'kui-small': (f, A, T) => { f.floorCracks('volt', A.x, 2.2); for (let i = 0; i < 5; i++) { const a = mid(A, T, i / 5), b = mid(A, T, (i + 1) / 5); f.bolt('volt', [a.x, .15, 0], [b.x, .2, 0], { w: .7, thick: .1, at: i * .035, life: .36 }); } f.bolt('volt', [T.x, 8.5, 0], [T.x, .1, 0], { w: 1.8, thick: .08, at: .17, life: .4, n: 10 }); f.hitAt('volt', T, false, .17); },
  'kui-big': (f, A, T) => {
    f.gather('volt', A, 2.4, 16, .2); f.star('volt', A.x, A.y, .3, 1.8, { life: .4 });
    for (let i = 0; i < 6; i++) { const k = (i % 3 - 1) * .5; f.bolt('volt', [A.x, A.y, 0], [T.x, T.y + k, 0], { w: 1.4 + (i % 2) * .7, thick: i % 2 ? .05 : .1, at: .08 + i * .07, life: .34, n: 11 }); }
    f.lance('volt', A, T, .7, { beam: true, at: .1, life: .55 });
    for (let i = 0; i < 4; i++) f.bolt('volt', [T.x + f.span(-2, 2), 8.5, 0], [T.x + (i - 1.5) * .8, .1, 0], { w: 1.7, thick: .07, at: .2 + i * .07, life: .36, n: 10 });
    f.hitAt('volt', T, true, .22); f.floorCracks('volt', T.x, 2.6, { at: .26 });
  },
  'paoxiao-small': (f, A, T, o) => { for (let i = 0; i < 3; i++) f.slash('rose', T.x - o * 1.3 + i * .22, T.y + (1 - i) * .55, 2.4, -o * (Math.PI / 2 + .35), { arc: 1.8, flip: -o, at: i * .05, fat: .35 }); f.hitAt('rose', T, false, .1); },
  'paoxiao-big': (f, A, T) => {
    for (let i = 0; i < 4; i++) f.halo('rose', A.x, A.y, 3.4, { grow: [1.2, .15], at: i * .1, life: .42 });
    f.field({ life: .5, every: .018, emit: () => { const p = mid(A, T, f.span(.35, 1.15), f.span(-1.8, 1.8)); f.add(INK.SHARD, f.rnd() < .7 ? 'rose' : 'light', { x: p.x, y: p.y, z: 0, vx: (A.x - p.x) / .34, vy: (A.y - p.y) / .34, w: .1, h: 1.3, along: true, life: .34 }); } });
    f.star('rose', A.x, A.y, .3, 2.2, { at: .5, life: .3 }); f.slash('rose', T.x, T.y + 1, 2.6, 0, { arc: 2.7, fat: .7, at: .5 }); f.slash('rose', T.x, T.y - 1, 2.6, Math.PI, { arc: 2.7, flip: -1, fat: .7, at: .5 }); f.hitAt('rose', T, true, .58);
  },
  'zhulong-small': (f, A, T) => { f.sigilAt('light', A, 1.3, .7); f.halo('fire', A.x, A.y, 1.5, { life: .5 }); f.lance('fire', A, T, 1, { beam: true, at: .1, life: .5 }); f.lance('light', A, T, .5, { beam: true, at: .12, life: .42 }); f.hitAt('fire', T, false, .15); },
  'zhulong-big': (f, A, T) => { for (let i = 0; i < 7; i++) { const x = lerp(A.x, T.x + (T.x - A.x) * .12, i / 6), at = i * .06, h = 3.4 + Math.sin(i * 2.1) * 1.1 + i * .28; f.pillar('fire', x, -.2, h, 1.1, { at, life: .62 }); f.floorCracks('fire', x, 1.2, { at }); for (let j = 0; j < 3; j++) f.add(INK.FLAME, 'fire', { x: x + f.span(-.3, .3), y: .5, z: .2, vy: f.span(3, 6.5), drag: 1.4, size: f.span(.8, 1.3), grow: [.5, 1.2], life: .6, at: at + j * .05, step: 20 }); } f.hitAt('fire', T, true, .4); },
  'weiyan-small': (f, A, T) => { f.volley(INK.LANCE, 'fire', A, T, 3, { t: .3, len: 3, w: .55, gap: .07, spread: .5 }); f.hitAt('fire', T, false, .4); },
  'weiyan-big': (f, A, T, o) => { f.lance('fire', A, T, 1.2, { life: .4 }); f.slash('fire', T.x, T.y, 2.7, -o * .5, { arc: 2.9, flip: o, fat: .8, at: .12 }); f.slash('fire', T.x, T.y, 2.4, Math.PI - o * .4, { arc: 2.9, flip: o, fat: .7, at: .22 }); f.fan('fire', T, 7, 3.4, { at: .26 }); f.hitAt('fire', T, true, .24); f.floorCracks('fire', T.x, 2.6, { at: .28 }); },
  'sijing-small': (f, A, T, o) => { for (let i = 0; i < 3; i++) f.add(INK.SLASH, 'night', { face: true, x: A.x, y: A.y + (i - 1) * .7, z: 0, size: 1.5, rot: -o * Math.PI / 2, vx: (T.x - A.x) / .42, misc: [2.1, 1, .5, 0], life: .5, at: i * .07, hold: .3, bias: 1 }); f.volley(INK.SHARD, 'light', A, T, 8, { t: .36, len: 1.2, w: .16, spread: 1.3, gap: .03 }); f.hitAt('night', T, false, .38); },
  'sijing-big': (f, A, T, o) => { for (let i = 0; i < 4; i++) { const r = [.6, -.6, 1.2, -.1][i]; f.slash(i % 2 ? 'light' : 'night', T.x, T.y, 2.9 - i * .2, r * o, { arc: 2.5, flip: i % 2 ? -1 : 1, fat: .35, at: i * .07 }); } f.hitAt('night', T, true, .24); },
  'dijiang-small': (f, A, T) => { f.sigilAt('night', A, 1.9, .9); for (let i = 0; i < 4; i++) f.halo(i % 2 ? 'jade' : 'night', A.x, A.y, 4.2, { grow: [.2, 1.1], at: i * .12, life: .7 }); f.spray('jade', A, 14, 7, { g: 0 }); f.star('night', T.x, T.y, .3, 1.5, { at: .32 }); },
  'dijiang-big': (f, A, T) => {
    const C = mid(A, T, .55); C.y = 3; f.lance('night', { x: C.x, y: -.4 }, { x: C.x, y: 7 }, 1.5, { life: .9 }); f.lance('jade', { x: C.x, y: 0 }, { x: C.x, y: 6.4 }, .6, { at: .08, life: .8 }); f.sigilAt('night', C, 2.6, 1); f.sigilAt('jade', C, 1.6, .9);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; f.bolt(i % 2 ? 'jade' : 'night', [C.x, C.y, 0], [C.x + Math.cos(a) * 3.2, C.y + Math.sin(a) * 2.4, 0], { w: .9, thick: .08, at: .1 + i * .05, life: .45, n: 7 }); }
    f.gather('night', C, 3.6, 34, .42); f.halo('night', C.x, C.y, 4, { grow: [1.2, .2], life: .45 }); f.halo('jade', C.x, C.y, 4.4, { at: .48, life: .5 }); f.hitAt('night', T, true, .5);
  },
  'divine-small': (f, A, T) => { f.sigilAt('light', A, 1.1, .5); f.volley(INK.FEATHER, 'light', A, T, 6, { t: .3, len: 2.1, w: .45, spread: 1.2 }); f.lance('fire', A, T, .8, { at: .08, life: .42 }); f.hitAt('light', T, false, .34); },
  'divine-big': (f, A, T) => { f.fan('light', A, 9, 3.6, {}); f.fan('fire', A, 7, 2.9, { at: .06 }); f.sigilAt('light', T, 2.6, 1.1); for (let i = 0; i < 5; i++) f.pillar(i % 2 ? 'fire' : 'light', T.x + (i - 2) * .85, -.2, 8.5, i === 2 ? 1.7 : .7, { at: .16 + Math.abs(i - 2) * .06, life: .75 }); f.lance('light', A, T, 1.1, { beam: true, at: .1, life: .5 }); f.hitAt('light', T, true, .24); f.puffs('fire', T, 8, 1.6, { at: .28 }); f.floorCracks('light', T.x, 2.8, { at: .3 }); },
});
Object.assign(KaijuInk.prototype, {
  sigilAt(pal, p, r, life) { this.sigil(pal, p.x, 0, r, life, { y: p.y, face: true }); },
  fan(pal, p, n, len, o) { for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, a = Math.PI / 2 - k * 1.25; this.add(INK.FEATHER, pal, { x: p.x, y: p.y - .2, z: -.2, axis: [Math.cos(a) * len, Math.sin(a) * len, 0], w: len * .16, life: .72, at: (o.at ?? 0) + Math.abs(k) * .08, misc: [k * .3, 6, 0, 0], bias: .6 }); } },
});

export function createInkStage(battle, makeRenderer = () => new THREE.WebGLRenderer({ alpha: false, antialias: false, powerPreference: 'low-power' })) {
  const { v } = battle, motion = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => battle.reduce || v.el.classList.contains('still') || motion.matches;
  const revised = revisedDuelLayer(battle,still);
  let gl = null, alive = true, last = null, shownW = 0, shownH = 0;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 2, .1, 80), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ink = new KaijuInk(scene, still); scene.remove(ink.shade);
  const far = TALL / 2 / Math.tan(FOV * Math.PI / 360), eye = TALL * (FLOOR - .5);
  camera.position.set(0, eye + far * Math.sin(PITCH), far * Math.cos(PITCH)); camera.lookAt(0, eye, 0);
  const dark = document.createElement('div'); dark.className = 'kj-ink-dark'; dark.setAttribute('aria-hidden', 'true');
  function resize() {
    const w = v.world.clientWidth, h = v.world.clientHeight; if (!w || !h) return false;
    if (w !== shownW || h !== shownH) { shownW = w; shownH = h; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); gl.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
    return true;
  }
  function open() {
    if (gl) return true;
    try { gl = makeRenderer(); } catch { return false; }
    gl.setClearColor(0, 1); gl.domElement.className = 'kj-ink'; gl.domElement.setAttribute('aria-hidden', 'true'); gl.domElement.hidden = dark.hidden = true;
    v.world.append(dark, gl.domElement); return true;
  }
  /** 畫面座標（相對舞台，像素）換成特效平面座標。 */
  function toStage(px, py) {
    ray.setFromCamera(new THREE.Vector2(px / shownW * 2 - 1, 1 - py / shownH * 2), camera);
    const p = ray.ray.intersectPlane(plane, new THREE.Vector3()); return { x: p.x, y: p.y };
  }
  function tick(now) {
    const dt = Math.min(.05, Math.max(0, now - (last ?? now)) / 1000); last = now;
    if (still()) { clear(); return; }
    ink.update(dt); dark.style.opacity = ink.shade.material.uniforms.k.value.toFixed(3); gl.render(scene, camera);
    if (!ink.items.length && !ink.fields.length && !ink.dims.length) clear();
  }
  function clear() { battle.tickers.delete(tick); ink.clear(); last = null; if (gl) gl.domElement.hidden = dark.hidden = true; }
  function show() { gl.domElement.hidden = dark.hidden = false; battle.tickers.add(tick); }
  function centre(who) {
    const w = v.world.getBoundingClientRect(), r = (who === 'p' ? v.fp : v.fc).getBoundingClientRect(), side = who === 'p' ? 1 : -1;
    const x = Math.max(.2, Math.min(.8, (r.left + r.width * .5 - w.left) / w.width)), y = Math.max(.4, Math.min(.66, (r.top + r.height * .53 - w.top) / w.height));
    return { x: x * shownW, y: y * shownH, front: (x + side * .09) * shownW };
  }
  const ready = () => alive && !still() && open() && resize();
  open();
  return {
    ink: true, clear() { clear(); revised?.clear(); },
    play(actor, kind, who, anchor) {
      const key = actor + '-' + kind;
      if (alive && !still() && revised?.play(key,who,anchor)) return true;
      if (!MOVES[key] || !ready()) return false;
      const w = v.world.getBoundingClientRect(), from = centre(who), to = centre(who === 'p' ? 'c' : 'p');
      let ax = from.front, ay = from.y - shownH * .05;
      if (key === 'bifang-big') [ax, ay] = bifangBeak(v.fp, w, anchor);
      else if (Number.isFinite(anchor?.x) && Number.isFinite(anchor?.y)) { ax = Math.max(.08, Math.min(.92, (anchor.x - w.left) / shownW)) * shownW; ay = Math.max(.28, Math.min(.8, (anchor.y - w.top) / shownH)) * shownH; }
      ink.strikeMove(key, toStage(ax, ay), toStage(to.x, to.y), who === 'p' ? 1 : -1); show(); return true;
    },
    /** 一般命中、格擋與反射的火花。 */
    impact(who, kind, actor) {
      if (!ready()) return false;
      const c = centre(who), p = toStage(c.x, c.y);
      if (kind === 'block') { ink.dim(.25, .06, .2); ink.sigilAt('jade', p, 1.7, .55); ink.halo('jade', p.x, p.y, 2, { life: .4 }); ink.spray('jade', p, 14, 8); }
      else ink.hitAt(PALETTE[actor] ?? 'fire', p, kind === 'big');
      show(); return true;
    },
    castsEarly: (actor, kind) => CAST.has(actor + '-' + kind),
    pendingBifangBreath: () => revised?.pending() ?? null,
    close() { alive = false; revised?.close(); clear(); ink.mesh.geometry.dispose(); ink.mesh.material.dispose(); gl?.dispose(); gl?.forceContextLoss?.(); gl?.domElement.remove(); dark.remove(); gl = null; },
  };
}
const PALETTE = { weiyan: 'fire', bifang: 'fire', divine: 'light', zhuyan: 'fire', xiangliu: 'water', kui: 'volt', paoxiao: 'rose', zhulong: 'fire', sijing: 'night', dijiang: 'night' };
