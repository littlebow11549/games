import { sanctuary } from './kunlun-finish.js';
import { chart, surface } from './terrain-art.js';
// Between sky and earth (5-2): pale star-chart stone, gilt orbits and violet lightning inlay, painted at load.
import { line, ring, charge, crack, scroll } from './storm-surfaces.js';
import { floor, orbit, frame, ticks, eye } from './eye-surfaces.js';

const TAU = Math.PI * 2;
const pearl = [190, 184, 206], worn = [166, 160, 188], candle = [150, 138, 160], night = [96, 92, 132];
const bolt = (c, points, w = .09) => { line(c, points, w * 2.2, '#8f6bff55'); line(c, points, w, '#c9b2ff'); line(c, points, w * .35, '#ffffff'); };
// A wide arc of the great ring crosses every outer deck, so the whole place reads as one wheel.
function rim(c, w, h, cx, cz, rad) {
  for (const [d, k, col] of [[0, .34, '#4b4478'], [0, .2, '#f0c67c'], [1.1, .08, '#f0c67c'], [-1.1, .08, '#f0c67c']]) ring(c, cx, cz, rad + d, k, col);
  for (let i = 0; i < 360; i += 1) { const a = i / 360 * TAU, x = cx + Math.cos(a) * (rad + .55), z = cz + Math.sin(a) * (rad + .55); if (x > 0 && x < w && z > 0 && z < h) { c.fillStyle = '#e6bb6c'; c.beginPath(); c.arc(x, z, .09, 0, TAU); c.fill(); } }
}
const cracks = (c, w, h, r, n) => { for (let i = 0; i < n; i++) crack(c, r() * w, r() * h, r, 1.8); };

export const ringDecks = {
  start(c, w, h, r) { floor(c, w, h, r, worn); frame(c, w, h); eye(c, w / 2, h / 2 + 1, 1.4); for (const x of [4, 8]) line(c, [[x, 0], [x, 2.6]], .12, '#f0c67c'); },
  outerW(c, w, h, r) { floor(c, w, h, r, worn); frame(c, w, h); rim(c, w, h, 90, 10, 80); orbit(c, 5, 9, [2.1, 2.7]); cracks(c, w, h, r, 14); },
  outerE(c, w, h, r) {
    floor(c, w, h, r, worn); frame(c, w, h); rim(c, w, h, -70, 10, 80);
    // The monorail bed the carriage runs along.
    for (const z of [8, 10]) { line(c, [[3, z], [w, z]], .24, '#29284e'); line(c, [[3, z], [w, z]], .09, '#ffe2ae'); }
    for (let x = 3.4; x < w; x += .9) { c.fillStyle = '#322f5899'; c.fillRect(x, 7.6, .28, 2.8); }
    cracks(c, w, h, r, 14);
  },
  outerN(c, w, h, r) { floor(c, w, h, r); frame(c, w, h); orbit(c, 12, 10, [2.4, 4.2, 7.4]); ticks(c, 12, 10, 4.3, 60, .35); ticks(c, 12, 10, 7.5, 60); charge((k, col) => { for (const [x, z] of [[5.5, 4.6], [18.5, 4.6], [5.5, 15.6], [18.5, 15.6]]) line(c, [[12, 10], [x, z]], .07 * k, col); }); },
  midW(c, w, h, r) {
    floor(c, w, h, r, candle, 2); frame(c, w, h, .4);
    for (let z = 2; z < h; z += 4) { ring(c, w / 2, z, .7, .05, '#f0c67c'); c.fillStyle = '#ffcf7a55'; c.beginPath(); c.arc(w / 2, z, .5, 0, TAU); c.fill(); }
    // Marks of the sweep: which side the light comes from.
    for (let z = 1; z < h; z += 2) line(c, [[w - .3, z], [w - 1.5, z]], .06, '#ffcf7a');
  },
  midE(c, w, h, r) {
    floor(c, w, h, r); frame(c, w, h); orbit(c, 10, 9, [2.6, 5, 8.2]); ticks(c, 10, 9, 5.1, 48);
    for (const [x, z] of [[4.5, 4.5], [15.5, 4.5], [4.5, 14.5], [15.5, 14.5]]) bolt(c, [[10, 9], [(10 + x) / 2 + .5, (9 + z) / 2 - .6], [(10 + x) / 2 - .3, (9 + z) / 2 + .5], [x, z]]);
    for (const x of [8.4, 11.6]) ring(c, x, 11.9, .9, .07, '#ffe2ae');
  },
  midS(c, w, h, r) { floor(c, w, h, r, worn); frame(c, w, h); for (const [x, z] of [[4.5, 4.5], [12, 3.6], [19.5, 4.5], [7, 14], [17, 14]]) { ring(c, x, z, 1.4, .08, '#f0c67c'); ring(c, x, z, 2.2, .04, '#c9b2ff'); } bolt(c, [[8, 0], [8.4, 3], [7.7, 6], [8.6, 9]], .07); cracks(c, w, h, r, 10); },
  secret(c, w, h, r) { floor(c, w, h, r, night, 1.6); line(c, [[0, h / 2], [w, h / 2]], .12, '#ffd98a88'); for (let x = .4; x < w; x += 1.4) { c.fillStyle = '#ffffff55'; c.fillRect(x, 1.4, .8, .14); } cracks(c, w, h, r, 18); },
  vault(c, w, h, r) { floor(c, w, h, r, pearl, 1.8); frame(c, w, h); orbit(c, w / 2, h / 2, [2.2, 2.6]); for (const s of [-1, 1]) scroll(c, w / 2 + s * 3.4, h / 2, .5, s); },
  rest(c, w, h, r) { floor(c, w, h, r, pearl, 2); frame(c, w, h); orbit(c, w / 2, h / 2, [2, 2.6]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ring(c, w / 2 + Math.cos(a) * 2.3, h / 2 + Math.sin(a) * 2.3, .28, .09, ['#ff8a4a', '#a98bff', '#5fe0b8', '#6fd8ff', '#f3c06a', '#ffe9b0'][i]); } },
  boss(c, w, h, r) {
    floor(c, w, h, r); frame(c, w, h, .4); if(surface('heavens'))sanctuary(c,14,14,7.8); else chart(c,14,14,7.8,.68); orbit(c, 14, 14, [3.3, 5.2, 7.8, 10.1, 13.4]); ticks(c, 14, 14, 10.2, 96, .3); ticks(c, 14, 14, 13, 96, .3);
    charge((k, col) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, [[14 + dx * 3.6, 14 + dz * 3.6], [14 + dx * 13, 14 + dz * 13]], .1 * k, col); });
    for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12; scroll(c, 14 + Math.cos(a) * 11.7, 14 + Math.sin(a) * 11.7, .5, i % 2 ? -1 : 1); }
  },
};
