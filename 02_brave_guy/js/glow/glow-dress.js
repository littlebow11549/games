// 把 Fx 的共用畫法換成加色版本；半徑、時間與命中判定仍由呼叫端決定。
import { GLOW } from './glow-fx.js?v=20261226items';
import { lighten } from './blend.js?v=20261226items';

const TAU = Math.PI * 2;
export function palOf(color) {
  const c = typeof color === 'number' ? color : 0xffc061, r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (hi - lo < 90 && hi > 200) return 'light';
  if (r === hi) return b > g + 12 ? b > 200 && r < 225 ? 'night' : 'rose' : g > 225 && b > 150 ? 'light' : g > 125 ? 'courage' : 'foe';
  if (b === hi) return r > g ? 'night' : 'water';
  return b > 170 ? 'jade' : 'ki';
}
export function dressGlow(fx, glow) {
  const quiet = () => glow.reduce(), add = fx.add.bind(fx);
  const dir = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
  const own = {
    slash(pos, yaw, radius, arc, color, side = 1, y = .9) {
      if (quiet()) return glow.still(palOf(color), pos, radius);
      const pal = palOf(color), full = arc > 5, R = radius * 1.12, f = dir(yaw);
      glow.dim(full ? .34 : .2, .06, .2);
      glow.add(GLOW.SLASH, pal, { floor: true, x: pos.x, y: Math.max(.6, y), z: pos.z, dir: f, size: R, tilt: side * .28, pitch: .1, misc: [Math.min(6.1, arc + .5), side, .8, 0], life: full ? .4 : .3, bias: .9 });
      if (full) glow.add(GLOW.SLASH, pal, { floor: true, x: pos.x, y: .55, z: pos.z, dir: { x: -f.x, z: -f.z }, size: R * .8, tilt: -side * .2, misc: [5.6, side, .4, 0], life: .34, at: .05, bias: .6 });
      glow.sparks(pal, pos.x + f.x * R * .7, y, pos.z + f.z * R * .7, full ? 10 : 4, 8, full ? {} : { dir: f });
    },
    ring(pos, r0, r1, color) {
      // 由外往內收的圓保留方向感：半徑由大到小。
      const pal = palOf(color), R = Math.max(r0, r1); if (quiet()) return glow.still(pal, pos, r1);
      glow.add(GLOW.RING, pal, { x: pos.x, y: .07, z: pos.z, size: R / .9, grow: r0 > r1 ? [1, r1 / R] : undefined, life: .42, misc: [.14, 0, 0, 0] });
    },
    releaseWave(pos, radius, color) {
      const pal = palOf(color); if (quiet()) return glow.still(pal, pos, radius);
      glow.ring(pal, pos.x, pos.z, radius, { life: .44, thick: .12 }); glow.ring(pal, pos.x, pos.z, radius * .6, { life: .3, thick: .07, at: .04 });
      glow.sparks(pal, pos.x, .3, pos.z, Math.min(10, 4 + Math.round(radius)), 3 + radius * 1.4);
    },
    trail(from, to, width, color) {
      if (quiet()) return;
      const pal = palOf(color), dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz); if (L < .025) return;
      for (const k of [0, -.34, .34]) glow.add(GLOW.LANCE, pal, { x: from.x + dz / L * k * width, y: .5 + Math.abs(k) * 1.6, z: from.z - dx / L * k * width, axis: [dx, 0, dz], w: k ? .13 : Math.min(.6, width * .16), life: .3, bias: .4 });
    },
    dome(pos, radius, color) {
      const pal = palOf(color); if (quiet()) return glow.still(pal, pos, radius);
      glow.dim(.45, .12, .35); glow.star(pal, pos.x, 1.2, pos.z, Math.min(5, radius * .45), { life: .3, n: 15 });
      glow.ring(pal, pos.x, pos.z, radius, { life: .55, thick: .1 }); glow.crack(pal, pos.x, pos.z, Math.min(8, radius * .6), { life: .9 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; glow.streaks(pal, pos, { x: Math.sin(a), z: Math.cos(a) }, 1, 1.8, .3, radius * 2.2, { drag: 3 }); }
    },
    pillar(pos, radius, height, color) {
      if (quiet()) return;
      const pal = palOf(color); glow.pillar(pal, pos.x, pos.z, height * .75, radius * .6); glow.ring(pal, pos.x, pos.z, radius * 1.6, { life: .4, thick: .12 });
    },
    burst(pos, color, count = 14, speed = 6, y = 1, size = .22) { if (!quiet()) glow.sparks(palOf(color), pos.x, y, pos.z, Math.min(18, Math.ceil(count * .6)), speed * 1.05, { scale: Math.min(1.6, size * 4) }); },
    punchTrace(points, color) {
      if (quiet() || points.length < 2) return;
      const a = points[0], b = points.at(-1), pal = palOf(color);
      glow.add(GLOW.LANCE, pal, { x: a.x, y: a.y, z: a.z, axis: [(b.x - a.x) * 1.25, (b.y - a.y) * 1.25, (b.z - a.z) * 1.25], w: .26, life: .16, bias: .5 });
    },
    projectileWake(mesh, velocity, radius, color) {
      if (quiet()) return;
      const pal = palOf(color), p = mesh.position, on = { get x() { return p.x; }, get z() { return p.z; }, get vx() { return velocity.x; }, get vz() { return velocity.z; }, get gone() { return !mesh.parent; } };
      const r = Math.min(1.6, radius);
      glow.add(GLOW.STAR, pal, { on, x: p.x, y: p.y, z: p.z, size: r * .9, life: 6, hold: .16, misc: [9, 0, 0, 0], spin: 5, bias: r + .6 });
      glow.add(GLOW.LANCE, pal, { on, x: p.x, y: p.y, z: p.z, axis: [0, .001, 1], h: r * 4, off: -r * 3.4, w: r * .8, life: 6, hold: .26 });
      glow.field({ on, life: 6, every: .05, emit: () => glow.streaks(pal, p, { x: -velocity.x * .05, z: -velocity.z * .05 }, 1, r, r * .7, 4, { low: p.y - r * .5, high: p.y + r * .5 }) });
    },
    braveQuake(pos, radius, beat) {
      if (quiet()) return glow.still('courage', pos, radius);
      if (beat === 'echo') { glow.quakeEcho(pos, radius); return; }
      glow.quake(pos, radius);
    },
    groundFracture(pos, radius, color) { const pal = palOf(color); if (quiet()) return glow.still(pal, pos, radius); glow.crack(pal, pos.x, pos.z, radius * .8, { life: 1, n: 11 }); glow.haze(pal, pos.x, .3, pos.z, 5, radius * .4); },
    hitSpark(pos, y = 1, kind = 'light', aimX = 0, aimY = 0, boss = false, crowded = false) {
      if (typeof kind === 'boolean') kind = kind ? 'heavy' : 'light';
      glow.strike(pos, y, null, kind, boss, crowded);
    },
    add(obj, life, tick) { if (!obj.userData.warning && !/warning|target|danger/i.test(obj.name)) lighten(obj, true); return add(obj, life, tick); },
  };
  return own;
}
