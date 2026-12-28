import { paving, sanctuary } from './kunlun-finish.js';
import { chart, surface } from './terrain-art.js';
import { pave, relics } from './relic-art.js';
// Kunlun core surfaces: pale marble, gilt orbit inlays and cyan data channels, painted at load.
import { line, ring, inlay, charge, crack, slabs, scroll } from './storm-surfaces.js';

const TAU = Math.PI * 2;
const marble = [186, 186, 200], worn = [164, 166, 184], lab = [158, 172, 188], cave = [74, 80, 110];
export const floor = (c, w, h, r, base = marble, tw = 2.4) => relics() ? pave(c, w, h, r, base, tw) : surface('heavens') ?
  paving(c,w,h,base[0] < 155 ? 'night-floor' : base[0] < 172 ? 'worn-floor' : 'jade-floor',tw) :
  slabs(c, w, h, r, { tw, th: tw * .75, base,
  finish: base[0] < 155 ? 'night-floor' : base[0] < 172 ? 'worn-floor' : 'jade-floor', groove: '#59608a', edge: '#fff3d588', vary: 16 });
export const orbit = (c, x, z, list) => { for (const rad of list) inlay((k, col) => ring(c, x, z, rad, .065 * k, col)); };
export function frame(c, w, h, d = .55) { inlay((k, col) => line(c, [[d, d], [w - d, d], [w - d, h - d], [d, h - d], [d, d]], .055 * k, col)); }
export function ticks(c, x, z, rad, n, len = .3) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU; line(c, [[x + Math.cos(a) * rad, z + Math.sin(a) * rad], [x + Math.cos(a) * (rad + len), z + Math.sin(a) * (rad + len)]], .05, '#e6bb6c'); }
}
// The dragon's eye: two lids and a slit, the mark of every room the eye commands.
export function eye(c, x, z, s) {
  inlay((k, col) => {
    c.lineWidth = .07 * k; c.strokeStyle = col; c.beginPath();
    c.moveTo(x - s * 1.7, z); c.quadraticCurveTo(x, z - s * 1.5, x + s * 1.7, z); c.quadraticCurveTo(x, z + s * 1.5, x - s * 1.7, z); c.stroke();
    ring(c, x, z, s * .62, .06 * k, col);
  });
  c.fillStyle = '#ffd98a'; c.beginPath(); c.ellipse(x, z, s * .13, s * .55, 0, 0, TAU); c.fill();
}
function moss(c, w, h, r, n = 18) {
  for (let i = 0; i < n; i++) {
    const side = r() * 4 | 0, x = side === 0 ? r() * .8 : side === 1 ? w - r() * .8 : r() * w, z = side === 2 ? r() * .8 : side === 3 ? h - r() * .8 : r() * h;
    c.fillStyle = r() > .5 ? '#4d8a6c88' : '#6fae7f66'; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(x + (r() - .5) * .9, z + (r() - .5) * .9, .07 + r() * .13, 0, TAU); c.fill(); }
  }
}

export const eyeDecks = {
  start(c, w, h, r) { floor(c, w, h, r, worn); frame(c, w, h); eye(c, w / 2, h / 2, 1.5); moss(c, w, h, r); },
  observatory(c, w, h, r) {
    floor(c, w, h, r); frame(c, w, h);
    orbit(c, 13, 12, [2.6, 5.4]); ticks(c, 13, 12, 5.5, 48); ring(c, 13, 12, 8.6, .05, '#e6bb6c88');
    charge((k, col) => { line(c, [[13, 1], [13, 5]], .08 * k, col); line(c, [[13, 19], [13, h - 1]], .08 * k, col); line(c, [[1, 12], [7, 12]], .08 * k, col); line(c, [[19, 12], [w - 1, 12]], .08 * k, col); });
    moss(c, w, h, r);
  },
  lightbridge(c, w, h, r) {
    floor(c, w, h, r, marble, 2); frame(c, w, h, .4);
    for (const z of [2, 14.2, 26.2]) { orbit(c, 2.2, z, [.9]); scroll(c, 2.2, z, .4); }
    charge((k, col) => line(c, [[.9, 1], [.9, h - 1]], .07 * k, col));
  },
  shadowpath(c, w, h, r) {
    floor(c, w, h, r, cave, 2.8);
    // Fox-fire footprints a father once laid for a small child to follow.
    for (let i = 0; i < 26; i++) { const k = i / 25, x = 13.3 + (18.6 - 13.3) * k + Math.sin(k * 7) * 2.2, z = h - 1 - (h - 10) * k; c.fillStyle = '#7dffe0aa'; c.beginPath(); c.ellipse(x + (i % 2 ? .22 : -.22), z, .1, .17, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 30; i++) crack(c, r() * w, r() * h, r, 2);
  },
  crystal(c, w, h, r) {
    floor(c, w, h, r, worn);
    for (const [x, z] of [[4, 4.5], [14.5, 4], [5.5, 10], [15, 14.5], [4.5, 15], [11, 9.6]]) { ring(c, x, z, 1.35, .1, '#f5d48a'); ring(c, x, z, 1.7, .04, '#9fe9ff'); for (let k = 0; k < 6; k++) crack(c, x + (r() - .5) * 2, z + (r() - .5) * 2, r, 1.2); }
    moss(c, w, h, r, 26);
  },
  vault(c, w, h, r) { floor(c, w, h, r, lab, 1.8); frame(c, w, h); orbit(c, w / 2, h / 2, [2.2]); },
  office(c, w, h, r) {
    floor(c, w, h, r, lab, 2); frame(c, w, h);
    charge((k, col) => { line(c, [[4, 3], [4, 10], [w / 2, 10], [w / 2, 16.6]], .08 * k, col); line(c, [[18, 3], [18, 10], [w / 2, 10]], .08 * k, col); });
    for (const [x, z] of [[4, 2.9], [18, 2.9], [11, 16.9]]) orbit(c, x, z, [1.5]);
    // The drawing he brought from home: two foxes and a sun, taped beside the last desk.
    c.save(); c.translate(15.4, 15.6); c.rotate(-.12); c.fillStyle = '#f7ecd2'; c.fillRect(-1, -.7, 2, 1.4); c.fillStyle = '#ffcf4a'; c.beginPath(); c.arc(.55, -.35, .2, 0, TAU); c.fill();
    for (const [x, s] of [[-.45, 1], [.12, .7]]) { c.fillStyle = '#f08a3c'; c.beginPath(); c.arc(x, .15, .24 * s, 0, TAU); c.fill(); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + k * .22 * s, .1); c.lineTo(x + k * .2 * s, -.24 * s); c.lineTo(x, -.02); c.fill(); } }
    c.restore();
  },
  eyealtar(c, w, h, r) { floor(c, w, h, r); frame(c, w, h); orbit(c, 9, 9, [3.4, 7.4]); ticks(c, 9, 9, 7.5, 40); eye(c, 9, 9.2, 1.7); },
  secret(c, w, h, r) { floor(c, w, h, r, cave, 1.6); for (let i = 0; i < 26; i++) crack(c, r() * w, r() * h, r, 1.6); ring(c, 7.8, 4, 1.4, .1, '#c78bff'); ring(c, 7.8, 4, 1.8, .04, '#c78bff88'); },
  elite(c, w, h, r) {
    floor(c, w, h, r, worn); frame(c, w, h);
    // Cable-car rails down the middle of the evacuation bridge.
    for (const x of [8.9, 11.1]) { line(c, [[x, 0], [x, h]], .22, '#1b2140'); line(c, [[x, 0], [x, h]], .08, '#f1dcae'); }
    for (let z = .4; z < h; z += .9) { c.fillStyle = '#2a315688'; c.fillRect(8.5, z, 3, .28); }
    for (let i = 0; i < 16; i++) crack(c, r() * w, r() * h, r, 1.8);
  },
  rest(c, w, h, r) { floor(c, w, h, r, lab, 2); frame(c, w, h); orbit(c, w / 2, h / 2, [2, 2.6]); },
  core(c, w, h, r) {
    floor(c, w, h, r); frame(c, w, h, .4);
    if(surface('heavens'))sanctuary(c,12,12,7);
    else chart(c,12,12,7,.74);
    orbit(c, 12, 12, [3.3, 5.6, 7, 9.6]); ticks(c, 12, 12, 9.7, 72, .22);
    charge((k, col) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, [[12 + dx * 3.6, 12 + dz * 3.6], [12 + dx * 11.2, 12 + dz * 11.2]], .09 * k, col); });
    for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8; scroll(c, 12 + Math.cos(a) * 10.7, 12 + Math.sin(a) * 10.7, .4, i % 2 ? -1 : 1); }
  },
};
