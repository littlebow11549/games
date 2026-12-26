// Core furnace surfaces: basalt flags, iron plate, rail beds and taotie stonework, painted at load.
import { line, ring, inlay, hazard, crack, slabs, scroll } from './storm-surfaces.js';

const TAU = Math.PI * 2;
const basalt = [92, 76, 76], iron = [96, 88, 92], ash = [112, 90, 80];
const floor = (c, w, h, r, base = basalt) => slabs(c, w, h, r, { finish:'forge-plate', tw: 2.2, th: 1.6, base, groove: '#1b0f10', edge: '#ffd6b044', vary: 18 });
// Raised ledges read as a light lip over a dark drop, never by colour alone.
function ledge(c, x, z, w, h) {
  c.strokeStyle = '#150a0a'; c.lineWidth = .34; c.strokeRect(x, z, w, h);
  c.strokeStyle = '#ffe6b8'; c.lineWidth = .08; c.strokeRect(x - .2, z - .2, w + .4, h + .4);
}
function soot(c, x, z, rad, a = .5) {
  const g = c.createRadialGradient(x, z, .1, x, z, rad);
  g.addColorStop(0, `rgba(12,6,6,${a})`); g.addColorStop(1, 'rgba(12,6,6,0)');
  c.fillStyle = g; c.fillRect(x - rad, z - rad, rad * 2, rad * 2);
}
// A nozzle strip: grate bars between two warning borders.
function grate(c, x, z, w, h) {
  c.fillStyle = '#170c0b'; c.fillRect(x, z, w, h);
  for (let u = x + .2; u < x + w - .1; u += .42) { c.fillStyle = '#6d4a3a'; c.fillRect(u, z + .1, .16, h - .2); }
  hazard(c, x, z - .24, w, .2); hazard(c, x, z + h + .04, w, .2);
}
function rails(c, cx, cz, rx, rz) {
  for (let a = 0; a < TAU; a += .11) {
    const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz, t = Math.atan2(Math.cos(a) * rz, -Math.sin(a) * rx);
    c.save(); c.translate(x, z); c.rotate(t + Math.PI / 2); c.fillStyle = '#2a1710'; c.fillRect(-.95, -.13, 1.9, .26); c.restore();
  }
  for (const d of [-.55, .55]) {
    c.beginPath(); c.ellipse(cx, cz, rx + d, rz + d, 0, 0, TAU);
    c.lineWidth = .2; c.strokeStyle = '#140b08'; c.stroke(); c.lineWidth = .07; c.strokeStyle = '#f1ddc4'; c.stroke();
  }
}

export const forgeDecks = {
  start(c, w, h, r) { floor(c, w, h, r, ash); inlay((k, col) => ring(c, w / 2, h - 4, 2.6, .07 * k, col)); grate(c, 2, 2, 8, 1.8); },
  arena(c, w, h, r) {
    floor(c, w, h, r);
    // Low ground shows once the lava drains: dark stone scratched with old boat names.
    for (const x0 of [6, 17]) {
      c.fillStyle = '#3b2a33'; c.fillRect(x0, 6, 5, 16);
      // Each mark is a hull with its mast and a tally, the way the sea village signs its boats.
      for (let row = 0; row < 7; row++) for (const u of [1.3, 3.5]) {
        const x = x0 + u + (r() - .5) * .5, z = 7.3 + row * 2.1 + (r() - .5) * .5, k = .5 + r() * .25;
        line(c, [[x - k, z], [x - k * .6, z + k * .42], [x + k * .6, z + k * .42], [x + k, z], [x - k, z]], .06, '#e3bf9a99');
        line(c, [[x, z], [x, z - k * .8], [x + k * .55, z - k * .25], [x, z - k * .25]], .05, '#e3bf9a99');
        for (let i = 0; i < 1 + r() * 4; i++) line(c, [[x - k * .7 + i * .2, z + k * .6], [x - k * .7 + i * .2, z + k * .86]], .05, '#e3bf9a77');
      }
      ledge(c, x0, 6, 5, 16);
    }
    for (const x of [11.6, 16.4]) line(c, [[x, 1], [x, h - 1]], .14, '#f0b77a88');
    inlay((k, col) => ring(c, w / 2, h / 2, 2.4, .07 * k, col));
    scroll(c, w / 2, h / 2, 1.2);
  },
  satW(c, w, h, r) {
    floor(c, w, h, r, iron);
    // Safe footing: the pump platform and its catwalks are plate, not stone.
    for (const [x0, z0, x1, z1] of [[13, 8, 20, 11], [9, 12, 12, 18], [3, 3, 7, 8], [13, 3, 17, 8], [3, 10, 7, 15], [6, 6, 14, 13]]) {
      c.fillStyle = '#80727a'; c.fillRect(x0, z0, x1 - x0, z1 - z0);
      for (let x = x0 + .3; x < x1; x += .7) { c.fillStyle = '#4c424a'; c.fillRect(x, z0 + .15, .12, z1 - z0 - .3); }
      ledge(c, x0 + .05, z0 + .05, x1 - x0 - .1, z1 - z0 - .1);
    }
    hazard(c, 6, 6, 8, .35); hazard(c, 6, 12.65, 8, .35);
  },
  ore(c, w, h, r) { floor(c, w, h, r, ash); grate(c, 0, 3, w, 2); grate(c, 0, 11.5, w, 2); for (let i = 0; i < 30; i++) soot(c, r() * w, r() * h, .5 + r(), .3); },
  forge(c, w, h, r) {
    floor(c, w, h, r, iron);
    for (const z of [2.6, 8, 20]) grate(c, 0, z, w, 2);
    c.fillStyle = '#8b7c80'; c.fillRect(2, 10.6, w - 4, 5); ledge(c, 2, 10.6, w - 4, 5);
  },
  vault(c, w, h, r) { floor(c, w, h, r, iron); inlay((k, col) => ring(c, w / 2, h / 2, 2.6, .08 * k, col)); hazard(c, 1, 1, w - 2, .3); },
  satE(c, w, h, r) {
    floor(c, w, h, r, [72, 80, 94]);
    // Two cooling pools with stepping stones.
    for (const x of [1.6, 12]) {
      c.fillStyle = '#27566a'; c.fillRect(x, 8, 6.4, 8.4); ledge(c, x, 8, 6.4, 8.4);
      for (let i = 0; i < 9; i++) ring(c, x + 1 + r() * 4.4, 9 + r() * 6.4, .3 + r() * .7, .04, '#9be8ff77');
      for (const [u, v] of [[1.6, 9.6], [3.2, 11.4], [4.6, 13.4]]) { c.fillStyle = '#7b7280'; c.beginPath(); c.arc(x + u, v, .66, 0, TAU); c.fill(); ring(c, x + u, v, .66, .09, '#f4e6d0'); }
    }
    line(c, [[5, 4], [5, 1], [w - 5, 1], [w - 5, 4]], .5, '#5a2a22');
  },
  secret(c, w, h, r) {
    floor(c, w, h, r);
    for (const [x0, z0, x1, z1] of [[0, 2, 2, 6], [1, 2, 4, 4], [3, 1, 6, 3], [5, 1, 7, 5], [6, 3, 10, 6], [7, 2, 10, 6]]) {
      c.fillStyle = '#8d7a6a'; c.fillRect(x0, z0, x1 - x0, z1 - z0); ledge(c, x0 + .05, z0 + .05, x1 - x0 - .1, z1 - z0 - .1);
    }
    for (const [x, z] of [[1, 4], [2.6, 3], [4.6, 2.2], [6, 3], [8.6, 4]]) { scroll(c, x, z, .5); }
  },
  courier(c, w, h, r) {
    floor(c, w, h, r, ash);
    c.fillStyle = '#7d6a66'; c.beginPath(); c.ellipse(w / 2, h / 2, 7.4, 5.4, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ffe6b8'; c.lineWidth = .1; c.stroke();
    rails(c, w / 2, h / 2, 8.5, 6.5);
    for (const x of [1.4, w - 3.5]) hazard(c, x, h / 2 - .2, 2.1, .4);
  },
  rest(c, w, h, r) { floor(c, w, h, r, [82, 72, 80]); inlay((k, col) => ring(c, w / 2, h / 2, 2.2, .07 * k, col)); },
  boss(c, w, h, r) {
    floor(c, w, h, r);
    soot(c, w / 2, h / 2, 12, .65);
    c.fillStyle = '#2a181688'; c.beginPath(); c.arc(w / 2, h / 2, 8, 0, TAU); c.fill();
    ledge(c, 2.2, 4, w - 4.4, 20);
    for (const rad of [4, 8]) inlay((k, col) => ring(c, w / 2, h / 2, rad, .09 * k, col));
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; scroll(c, w / 2 + Math.cos(a) * 9.4, h / 2 + Math.sin(a) * 9.4, .55, i % 2 ? -1 : 1); }
    for (let i = 0; i < 40; i++) crack(c, r() * w, r() * h, r, 2.4);
  },
};
