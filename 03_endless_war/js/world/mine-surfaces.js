import { artOn } from '../core/config.js';
import { schist } from './terrace-detail.js';
import { grain, tile } from './terrain-art.js';
// Wasteland mine surfaces: packed earth, ore dust, rail beds and steel plate, painted at load.
import { line, ring, inlay, hazard, crack } from './storm-surfaces.js';

const TAU = Math.PI * 2;

/** Dry ground with layered grit, tyre ruts and fracture lines. */
function dirt(c, w, h, r, base, vary = 22) {
  c.fillStyle = `rgb(${base})`; c.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h * 1.3; i++) {
    const x = r() * w, z = r() * h, s = .2 + r() * 1.1, d = (r() - .5) * vary * 2;
    c.fillStyle = `rgba(${base[0] + d | 0},${base[1] + d * .9 | 0},${base[2] + d * .7 | 0},.55)`;
    c.beginPath(); c.ellipse(x, z, s, s * (.3 + r() * .5), r() * TAU, 0, TAU); c.fill();
  }
  grain(c, 'mine-schist', w, h, 9.6, .67);
  if(artOn())schist(c,w,h);
  for (let i = 0; i < w * h * 7; i++) {
    const x = r() * w, z = r() * h, s = .02 + r() * r() * .12;
    c.fillStyle = '#1a0f0c88'; c.fillRect(x + .025, z + .03, s, s * .7);
    c.fillStyle = r() > .5 ? '#e8c39a88' : '#8b6a5699'; c.fillRect(x, z, s, s * .7);
  }
  for (let i = 0; i < w * h * .06; i++) crack(c, r() * w, r() * h, r, 1.1);
}
function ruts(c, pts, wide = .34) {
  for (const s of [-.6, .6]) {
    const p = pts.map(([x, z]) => [x + s, z + s * .25]);
    line(c, p, wide, '#2b191266'); line(c, p, wide * .35, '#e6bd9240');
  }
}
function plates(c, x0, z0, w, h, r, tone = [104, 98, 96]) {
  for (let x = x0; x < x0 + w - .05; x += 1.6) for (let z = z0; z < z0 + h - .05; z += 1.6) {
    const d = r() * 18 - 9, a = Math.min(1.56, x0 + w - x), b = Math.min(1.56, z0 + h - z);
    c.fillStyle = `rgb(${tone[0] + d | 0},${tone[1] + d | 0},${tone[2] + d | 0})`; c.fillRect(x + .02, z + .02, a, b);
    tile(c,'forge-plate',x,z,a,b,Math.round((x-x0)/1.6),Math.round((z-z0)/1.6),.84);
    c.fillStyle = '#ffe6c233'; c.fillRect(x + .04, z + .04, a - .05, .035);
    for (const [u, v] of [[.14, .14], [a - .14, .14], [.14, b - .14], [a - .14, b - .14]]) { c.fillStyle = '#1b1413'; c.beginPath(); c.arc(x + u, z + v, .055, 0, TAU); c.fill(); }
  }
}
function rails(c, x, from, to, r) {
  for (let z = from; z < to; z += .75) { c.fillStyle = '#3d261a'; c.fillRect(x - 1.05, z, 2.1, .3); c.fillStyle = '#b98b6055'; c.fillRect(x - 1.05, z, 2.1, .05); }
  for (const s of [-.62, .62]) { c.fillStyle = '#17100e'; c.fillRect(x + s - .1, from, .2, to - from); c.fillStyle = '#e9d8c2'; c.fillRect(x + s - .035, from, .07, to - from); }
}
function oreVeins(c, w, h, r, n) {
  for (let i = 0; i < n; i++) {
    let x = r() * w, z = r() * h; const pts = [[x, z]];
    for (let k = 0; k < 5; k++) pts.push([x += (r() - .5) * 1.4, z += (r() - .5) * 1.4]);
    line(c, pts, .16, '#2a0f3a99'); line(c, pts, .05, '#c98bff');
  }
}

const sand = [126, 88, 62], ochre = [112, 74, 52], slate = [88, 72, 70], dark = [66, 50, 52];
export const mineDecks = {
  start(c, w, h, r) { dirt(c, w, h, r, sand); ruts(c, [[w / 2, h], [w / 2 - .4, h / 2], [w / 2, 0]]); hazard(c, w / 2 - 2, h - .5, 4, .35); },
  camp(c, w, h, r) {
    dirt(c, w, h, r, sand);
    ruts(c, [[w / 2, h], [w / 2, h * .6], [w, 7.3]]); ruts(c, [[w / 2, h], [w * .45, h * .4], [w / 2, 0]]); ruts(c, [[0, 11], [w / 2, h * .55]]);
    plates(c, w / 2 - 3.2, 1.6, 6.4, 4.8, r); hazard(c, w / 2 - 3.2, 6.4, 6.4, .3);
    inlay((k, col) => ring(c, w / 2, h / 2 + 1, 3.2, .06 * k, col));
  },
  conveyor(c, w, h, r) {
    dirt(c, w, h, r, slate);
    hazard(c, 1.8, 9.25, w - 3.4, .34); hazard(c, 1.8, 12.62, w - 3.4, .34);
    for (let x = 2; x < w - 2; x += 4) line(c, [[x, 2], [x + 2.5, 2]], .2, '#e0a45c66');
    rails(c, 14, 0, 9, r);
  },
  pit(c, w, h, r) {
    dirt(c, w, h, r, ochre);
    // Three benches cut into the pit floor, each edge lit on its near side.
    for (const [inset, tone] of [[1.4, '#00000026'], [4.4, '#00000030'], [7.4, '#0000003d']]) {
      c.fillStyle = tone; c.beginPath(); c.roundRect(inset, inset, w - inset * 2, h - inset * 2, 2.6); c.fill();
      c.lineWidth = .3; c.strokeStyle = '#2a160f'; c.beginPath(); c.roundRect(inset, inset, w - inset * 2, h - inset * 2, 2.6); c.stroke();
      c.lineWidth = .09; c.strokeStyle = '#f0b77a'; c.beginPath(); c.roundRect(inset + .2, inset + .2, w - inset * 2 - .4, h - inset * 2 - .4, 2.4); c.stroke();
    }
    const g = c.createRadialGradient(w / 2, h / 2, .5, w / 2, h / 2, 5); g.addColorStop(0, '#ff7a2a88'); g.addColorStop(1, '#ff5a1a00'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    oreVeins(c, w, h, r, 9);
  },
  prison(c, w, h, r) {
    dirt(c, w, h, r, slate);
    for (const [x, z] of [[6, 5], [14, 5], [10, 13.5]]) { plates(c, x - 1.6, z - 1.6, 3.2, 3.2, r, [96, 90, 100]); inlay((k, col) => ring(c, x, z, 1.9, .06 * k, col)); hazard(c, x - 1.6, z + 2.1, 3.2, .25); }
    ruts(c, [[0, 9], [w, 9]]);
  },
  shaft(c, w, h, r) { dirt(c, w, h, r, dark); rails(c, w / 2, 0, h, r); oreVeins(c, w, h, r, 14); },
  secret(c, w, h, r) {
    dirt(c, w, h, r, [80, 72, 64], 10);
    for (let q = 1; q < 4.5; q += .7) inlay((k, col) => ring(c, 2.2, h / 2, q, .035 * k, col));
  },
  vault(c, w, h, r) { plates(c, 0, 0, w, h, r, [84, 82, 90]); hazard(c, .4, .4, w - .8, .32); hazard(c, .4, h - .72, w - .8, .32); oreVeins(c, w, h, r, 4); },
  plant(c, w, h, r) {
    plates(c, 0, 0, w, h, r, [100, 88, 80]);
    for (let i = 0; i < 60; i++) { const x = r() * w, z = r() * h, s = .4 + r() * 1.3, g = c.createRadialGradient(x, z, 0, x, z, s); g.addColorStop(0, '#3a1d1088'); g.addColorStop(1, '#3a1d1000'); c.fillStyle = g; c.fillRect(x - s, z - s, s * 2, s * 2); }
    rails(c, 9, 0, h, r); hazard(c, 0, 0, w, .3); hazard(c, 0, h - .3, w, .3);
  },
  rest(c, w, h, r) { dirt(c, w, h, r, sand); plates(c, 2.4, 2, 7.2, 5.6, r, [120, 92, 70]); inlay((k, col) => ring(c, w / 2, h / 2, 2, .05 * k, col)); },
  lift(c, w, h, r) {
    dirt(c, w, h, r, sand);
    plates(c, 0, 4, 6, 10, r); hazard(c, 6, 4, .35, 10);
    for (const q of [4, 7.5]) inlay((k, col) => ring(c, 3, h / 2, q, .07 * k, col));
    ruts(c, [[w, 9], [6.4, 9]]);
    for (let x = 8; x < 16; x += 2.4) line(c, [[x + .8, 8.3], [x, 9], [x + .8, 9.7]], .16, '#ffd27acc');
  },
};
