import { studioDeck } from './studio-light.js';
import { artOn } from '../core/config.js';
import { scoring, turbine } from './terrace-detail.js';
import { surface, tile, grain } from './terrain-art.js';
// Storm city surfaces. Every map is painted at load, one deck per island plus shared hull finishes.
import * as THREE from 'three';
import { project } from './maze-surfaces.js';

const PPM = 44; // Deck pixels per metre.
export function stream(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// Four tileable channels: broad cloud, fine cloud, ridges and grain.
export function noiseMap() {
  const n = 256, data = new Uint8Array(n * n * 4), rand = stream(9187);
  const lattice = Float32Array.from({ length: 64 * 64 }, rand);
  const at = (x, y, p, o) => lattice[((y % p + p) % p + o * 7) % 64 * 64 + ((x % p + p) % p + o * 13) % 64];
  const layer = (u, v, p, o) => {
    const x = Math.floor(u * p), y = Math.floor(v * p), a = u * p - x, b = v * p - y;
    const s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
    return (at(x, y, p, o) * (1 - s) + at(x + 1, y, p, o) * s) * (1 - t) + (at(x, y + 1, p, o) * (1 - s) + at(x + 1, y + 1, p, o) * s) * t;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = (y * n + x) * 4;
    const a = layer(u, v, 4, 0), b = layer(u, v, 8, 1), c = layer(u, v, 16, 2), d = layer(u, v, 32, 3);
    data[i] = 255 * (a * .5 + b * .27 + c * .15 + d * .08);
    data[i + 1] = 255 * (b * .45 + c * .33 + d * .22);
    data[i + 2] = 255 * (1 - Math.abs(2 * (b * .6 + c * .4) - 1));
    data[i + 3] = 255 * rand();
  }
  const map = new THREE.DataTexture(data, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}

function canvasMap(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return { c: canvas.getContext('2d'), map };
}

// ---------- shared hull finishes ----------
const finishes = {
  steel(c, r) {
    c.fillStyle = '#7d86a4'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) for (let x = -(y % 128) / 2; x < 256; x += 128) {
      const v = 112 + r() * 34 | 0;
      c.fillStyle = `rgb(${v},${v + 8},${v + 38})`; c.fillRect(x + 2, y + 2, 124, 60);
      c.fillStyle = '#d5defb'; c.fillRect(x + 2, y + 2, 124, 2);
      c.fillStyle = '#2b3050'; c.fillRect(x, y + 60, 128, 4); c.fillRect(x + 124, y, 4, 64);
      for (const [a, b] of [[10, 12], [114, 12], [10, 50], [114, 50]]) {
        c.fillStyle = '#2a2f4b'; c.fillRect(x + a - 3, y + b - 3, 7, 7);
        c.fillStyle = '#c9d2ee'; c.fillRect(x + a - 2, y + b - 3, 4, 3);
      }
    }
    for (let i = 0; i < 46; i++) { c.fillStyle = i % 3 ? '#1d213c30' : '#8a5a4340'; c.fillRect(r() * 256, r() * 256, 1 + r() * 5, 12 + r() * 60); }
  },
  brass(c, r) {
    c.fillStyle = '#c18a4c'; c.fillRect(0, 0, 256, 256);
    // Squared thunder scroll, the city's repeating mark.
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(i % 2 * 128, (i >> 1) * 128);
      for (const [w, col] of [[17, '#54331f'], [9, '#e6a55c'], [3, '#ffe9ad']]) {
        c.lineWidth = w; c.strokeStyle = col; c.beginPath();
        for (const [x, y] of [[4, 116], [4, 14], [114, 14], [114, 100], [32, 100], [32, 44], [84, 44], [84, 72], [58, 72]]) c.lineTo(x + 6, y);
        c.stroke();
      }
      c.restore();
    }
    for (let i = 0; i < 300; i++) { c.fillStyle = i % 2 ? '#2a5d5a30' : '#3a201540'; c.fillRect(r() * 256, r() * 256, 2 + r() * 9, 1 + r() * 4); }
  },
  rock(c, r) {
    c.fillStyle = '#626285'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const x = r() * 256, y = r() * 256, w = 30 + r() * 80, v = 58 + r() * 70 | 0;
      c.fillStyle = `rgba(${v},${v - 3},${v + 32},.6)`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + r() * 20 - 10); c.lineTo(x + w * .8, y + 16 + r() * 28); c.lineTo(x + 8, y + 10 + r() * 20); c.fill();
      c.strokeStyle = '#b8b9dc66'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + 1); c.stroke();
    }
    c.strokeStyle = '#1c1c3680'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { let x = r() * 256, y = r() * 256; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x += r() * 22 - 8, y += r() * 24); c.stroke(); }
  },
  wood(c, r) {
    for (let j = 0; j < 8; j++) {
      const v = 82 + r() * 40 | 0;
      c.fillStyle = `rgb(${v + 22},${v - 2},${v - 8})`; c.fillRect(0, j * 32, 256, 32);
      for (let k = 0; k < 18; k++) { c.fillStyle = k % 3 ? '#27192755' : '#f1c79a40'; c.fillRect(r() * 256, j * 32 + r() * 31, 30 + r() * 100, 1 + r()); }
      c.fillStyle = '#17131f'; c.fillRect(0, j * 32, 256, 3);
      c.fillStyle = '#e5b98955'; c.fillRect(0, j * 32 + 3, 256, 1.5);
    }
  },
  cloth(c, r) {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 4) { c.fillStyle = i % 8 ? '#9a8ca526' : '#fff'; c.fillRect(i, 0, 2, 256); c.fillRect(0, i, 256, 1.5); }
    for (let i = 0; i < 26; i++) { c.fillStyle = '#5a406030'; c.fillRect(r() * 256, r() * 256, 10 + r() * 50, 20 + r() * 50); }
    c.strokeStyle = '#4d2a4470'; c.setLineDash([7, 5]); c.lineWidth = 2; c.strokeRect(8, 8, 240, 240);
  },
};
const finishSize = { steel: 2.4, brass: 1.1, rock: 3.2, wood: 1.9, cloth: 2.2 };

export function hullMaterials(keep, clock) {
  const out = {};
  for (const [role, paint] of Object.entries(finishes)) {
    const { c, map } = canvasMap(256, 256);
    paint(c, stream(role.length * 977 + 31));
    const sheet = role === 'steel' && (surface('sky-steel') || surface('forge-plate'));
    if (sheet) c.drawImage(sheet,0,0,512,512,0,0,256,256);
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.setScalar(1 / finishSize[role]);
    keep(map);
    const mat = keep(new THREE.MeshStandardMaterial({ map, vertexColors: true, metalness: role === 'brass' ? .35 : role === 'steel' ? .3 : .04,
      roughness: role === 'steel' ? .42 : role === 'brass' ? .38 : .84, side: role === 'cloth' ? THREE.DoubleSide : THREE.FrontSide }));
    mat.onBeforeCompile = shader => {
      project(shader);
      if (role !== 'cloth') return;
      // Free ends of flags and awnings lift with the wind; uv.x is the distance from the seam.
      shader.uniforms.time = clock.time;
      shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float wave = sin(time*5.2 + position.x*2.1 + position.y*3.) * uv.x;
        transformed += normal * wave * .16 + vec3(0., wave*.05, 0.);`);
    };
    mat.customProgramCacheKey = () => 'storm-' + role;
    out[role] = mat;
  }
  out.glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  out.ceramic = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .02 }));
  return out;
}

// ---------- decks ----------
export function slabs(c, w, h, r, { tw, th, base, vary = 16, shift = .5, groove = '#15172b', edge = '#c4cdf455', skew = 0, finish = 'sky-steel' }) {
  c.fillStyle = groove; c.fillRect(0, 0, w, h);
  let row = 0;
  for (let z = 0; z < h; z += th, row++) for (let x = -(row % 2) * tw * shift; x < w; x += tw) {
    const d = (r() - .5) * vary, [a, b, e] = base, tint = r() > .86 ? 9 : 0;
    c.fillStyle = `rgb(${a + d + tint | 0},${b + d | 0},${e + d * 1.3 | 0})`;
    c.fillRect(x + .025, z + .025, tw - .05, th - .05);
    tile(c,finish,x,z,tw,th,Math.round(x/tw + (row%2)*shift),row,finish === 'sky-steel' ? .72 : .9);
    c.fillStyle = edge; c.fillRect(x + .03, z + .03, tw - .06, .022); c.fillRect(x + .03, z + .03, .018, th - .06);
    c.fillStyle = '#0b0c1c66'; c.fillRect(x + .03, z + th - .07, tw - .06, .04);
    if (r() > .8) crack(c, x + r() * tw, z + r() * th, r, .5 + skew);
  }
  if(finish==='forge-plate' && artOn())scoring(c,w,h);
}
export function crack(c, x, z, r, len) {
  c.strokeStyle = '#0d0f20aa'; c.lineWidth = .025; c.beginPath(); c.moveTo(x, z);
  for (let k = 0; k < 5; k++) c.lineTo(x += (r() - .5) * len, z += (r() - .3) * len * .6);
  c.stroke();
}
export function line(c, pts, w, col) {
  c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'miter'; c.beginPath();
  pts.forEach(([x, z]) => c.lineTo(x, z)); c.stroke();
}
export function ring(c, x, z, rad, w, col, from = 0, to = Math.PI * 2) {
  c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(x, z, rad, from, to); c.stroke();
}
export const inlay = (draw) => { for (const [k, col] of [[2.6, '#15172b'], [1.5, '#7d5634'], [.8, '#dba664'], [.22, '#ffedba']]) draw(k, col); };
// Cyan channels are picked out by the deck shader and carry a slow charge.
export const charge = (draw) => { draw(2.4, '#11142a'); draw(1, '#34b9ff'); };
export function hazard(c, x, z, w, h) {
  c.save(); c.beginPath(); c.rect(x, z, w, h); c.clip();
  c.fillStyle = '#1a1b2c'; c.fillRect(x, z, w, h); c.fillStyle = '#e39a3b';
  for (let k = -h; k < w + h; k += .56) { c.beginPath(); c.moveTo(x + k, z + h); c.lineTo(x + k + h, z); c.lineTo(x + k + h + .28, z); c.lineTo(x + k + .28, z + h); c.fill(); }
  c.fillStyle = '#0c0e1c55'; for (let k = 0; k < (w + h) * 5; k++) c.fillRect(x + (k * .618 % 1) * w, z + (k * .377 % 1) * h, .1, .04);
  c.restore();
}
export function scroll(c, x, z, s, flip = 1) {
  const p = [[-1, 1], [-1, -1], [1, -1], [1, .7], [-.5, .7], [-.5, -.45], [.5, -.45], [.5, .2], [0, .2]].map(([a, b]) => [x + a * s * flip, z + b * s]);
  inlay((k, col) => line(c, p, .07 * k, col));
}

const slate = [58, 64, 98], violet = [66, 60, 98], stone = [84, 84, 112];
export const decks = {
  start(c, w, h, r) {
    slabs(c, w, h, r, { tw: 2, th: 1.25, base: slate });
    const x = w / 2, z = h / 2 + .4;
    c.fillStyle = '#262a4a'; c.beginPath(); c.arc(x, z, 3.5, 0, 7); c.fill();
    if(artOn())turbine(c,x,z);
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; ring(c, x, z, 3.2, .26, k % 2 ? '#d9913c' : '#20233f', a, a + Math.PI / 12); }
    inlay((k, col) => ring(c, x, z, 2.75, .07 * k, col));
    charge((k, col) => ring(c, x, z, 2.35, .045 * k, col));
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) line(c, [[x + s * (.5 + k * .62), z - .5], [x + s * (1 + k * .62), z], [x + s * (.5 + k * .62), z + .5]], .15, k ? '#d08d43' : '#ffe0a0');
  },
  track(c, w, h, r) {
    slabs(c, w, h, r, { tw: 2.5, th: 1.6, base: slate });
    const x = 15; // World x 105.
    for (const s of [-1, 1]) { hazard(c, x + s * 2.05 - .2, 0, .4, h); line(c, [[x + s * 2.34, 0], [x + s * 2.34, h]], .05, '#ffd48e'); }
    c.fillStyle = '#1c1f36'; c.fillRect(x - 1.85, 0, 3.7, h);
    for (let i = 0; i < w * h * 5; i++) { const v = 44 + r() * 60 | 0; c.fillStyle = `rgb(${v},${v},${v + 24})`; c.fillRect(x - 1.8 + r() * 3.6, r() * h, .05 + r() * .09, .04 + r() * .07); }
    for (let z = .3; z < h; z += .72) { c.fillStyle = '#5a4a5c'; c.fillRect(x - 1.5, z, 3, .3); c.fillStyle = '#a78b86'; c.fillRect(x - 1.5, z, 3, .05); }
    for (const s of [-1, 1]) { c.fillStyle = '#12142a'; c.fillRect(x + s * .92 - .13, 0, .26, h); c.fillStyle = '#dfe9ff'; c.fillRect(x + s * .92 - .055, 0, .11, h); }
    charge((k, col) => line(c, [[x, 0], [x, h]], .06 * k, col));
    for (const [a, b] of [[3.4, 3], [8.6, 3], [3.4, h - 3], [8.6, h - 3]]) { inlay((k, col) => c.strokeRect && line(c, [[a - 1.7, b - 1], [a + 1.7, b - 1], [a + 1.7, b + 1], [a - 1.7, b + 1], [a - 1.7, b - 1]], .05 * k, col)); }
    inlay((k, col) => ring(c, 6.4, h / 2, 2.6, .07 * k, col)); scroll(c, 6.4, h / 2, 1.25);
  },
  bridge(c, w, h, r) {
    c.fillStyle = '#0a0b18'; c.fillRect(0, 0, w, h);
    for (let z = 0; z < h; z += .5) {
      const v = 66 + r() * 30 | 0, a = r() * .3, b = r() * .3;
      c.fillStyle = `rgb(${v + 12},${v - 4},${v + 12})`; c.fillRect(a, z + .03, w - a - b, .43);
      c.fillStyle = '#d6b9ae48'; c.fillRect(a, z + .03, w - a - b, .035);
      for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? '#17132066' : '#e2bca526'; c.fillRect(r() * w, z + .06 + r() * .34, 1 + r() * 3, .02); }
      if (r() > .72) { c.fillStyle = '#0a0b18'; c.fillRect(r() > .5 ? 0 : w - 1.4, z, 1.4, .47); }
    }
    grain(c, 'cedar', w, h, 10, .7, 'overlay');
    for (const x of [1.7, w / 2, w - 1.7]) {
      c.fillStyle = '#23263f'; c.fillRect(x - .32, 0, .64, h); c.fillStyle = '#747fa8'; c.fillRect(x - .26, 0, .52, h);
      c.fillStyle = '#c3cdf0'; c.fillRect(x - .26, 0, .05, h);
      for (let z = .25; z < h; z += .5) { c.fillStyle = '#20243d'; c.beginPath(); c.arc(x, z, .1, 0, 7); c.fill(); c.fillStyle = '#e4b06d'; c.beginPath(); c.arc(x - .02, z - .02, .055, 0, 7); c.fill(); }
    }
    hazard(c, 0, 0, .32, h); hazard(c, w - .32, 0, .32, h);
  },
  mill(c, w, h, r) {
    slabs(c, w, h, r, { tw: 1.5, th: 1.5, base: [70, 78, 92], vary: 24, shift: .33 });
    for (let i = 0; i < 260; i++) {
      const x = r() * w, z = r() * h, s = .2 + r() * .8, g = c.createRadialGradient(x, z, 0, x, z, s);
      g.addColorStop(0, i % 3 ? '#4d7f6aaa' : '#7ca27a88'); g.addColorStop(1, '#3a615800'); c.fillStyle = g; c.fillRect(x - s, z - s, 2 * s, 2 * s);
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 3 ? '#8ac29a77' : '#20413f88'; c.fillRect(r() * w, r() * h, .03, .1 + r() * .16); }
    inlay((k, col) => { ring(c, w / 2, h / 2, 5.4, .08 * k, col); });
    for (let k = 0; k < 4; k++) { c.save(); c.translate(w / 2, h / 2); c.rotate(k * Math.PI / 2 + .35); c.fillStyle = '#cdb28c40'; c.fillRect(.5, -.7, 4.5, 1.1); for (let j = 0; j < 6; j++) { c.fillStyle = '#e8cf9f66'; c.fillRect(.6 + j * .75, -.7, .07, 1.1); } c.restore(); }
  },
  secret(c, w, h, r) {
    c.fillStyle = '#1a2348'; c.fillRect(0, 0, w, h);
    const pane = 2;
    for (let x = 0; x < w; x += pane) for (let z = 0; z < h; z += pane) {
      const g = c.createLinearGradient(x, z, x + pane, z + pane); g.addColorStop(0, '#5a79b6'); g.addColorStop(.45, '#2b3b72'); g.addColorStop(1, '#4a4f97');
      c.fillStyle = g; c.fillRect(x + .09, z + .09, pane - .18, pane - .18);
      line(c, [[x + .2, z + 1.3], [x + 1.3, z + .2]], .09, '#d2e6ff40');
      if (r() > .5) for (let k = 0; k < 6; k++) crack2(c, x + 1, z + 1, r);
    }
    grain(c, 'thunder-jade', w, h, 7, .7, 'overlay');
    for (let x = 0; x <= w; x += pane) line(c, [[x, 0], [x, h]], .15, '#a57a49');
    for (let z = 0; z <= h; z += pane) line(c, [[0, z], [w, z]], .15, '#a57a49');
    hazard(c, 0, 0, w, .3); hazard(c, 0, h - .3, w, .3);
  },
  echo(c, w, h, r) {
    slabs(c, w, h, r, { tw: 1.8, th: 1.2, base: stone, vary: 18 });
    const x = w / 2, z = h / 2;
    // Sound rings: broken arcs that widen from the centre stage.
    for (let k = 1; k < 9; k++) {
      const rad = 1.1 * k;
      for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3 + k * .37; c.globalAlpha = .9; inlay((n, col) => ring(c, x, z, rad, (.035 + .008 * k) * n, col, a, a + .72)); }
      ring(c, x, z, rad + .5, .4, '#1c1e3640');
    }
    c.globalAlpha = 1;
    charge((k, col) => { for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + j * Math.PI * 2 / 3; line(c, [[x + Math.cos(a) * 1.4, z + Math.sin(a) * 1.4], [x + Math.cos(a) * 6.2, z + Math.sin(a) * 6.2]], .05 * k, col); } });
    c.fillStyle = '#23264a'; c.beginPath(); c.arc(x, z, 1.25, 0, 7); c.fill(); scroll(c, x, z, .7);
  },
  weather(c, w, h, r) {
    slabs(c, w, h, r, { tw: 1.5, th: 1.5, base: [52, 72, 102], vary: 14, shift: 0 });
    const x = w / 2, z = h / 2;
    c.fillStyle = '#1b2546'; c.beginPath(); c.arc(x, z, 7.2, 0, 7); c.fill();
    for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, l = k % 6 ? .3 : .75; line(c, [[x + Math.cos(a) * 6.9, z + Math.sin(a) * 6.9], [x + Math.cos(a) * (6.9 - l), z + Math.sin(a) * (6.9 - l)]], k % 6 ? .05 : .12, '#d8a45f'); }
    inlay((k, col) => ring(c, x, z, 7.1, .08 * k, col)); inlay((k, col) => ring(c, x, z, 4.4, .06 * k, col));
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 - Math.PI / 2, len = k % 2 ? 3 : 6, cx = Math.cos(a), cz = Math.sin(a), wide = k % 2 ? .38 : .62;
      for (const [s, col] of [[-1, k % 2 ? '#5a7fae' : '#c98f4d'], [1, k % 2 ? '#2b416d' : '#6a4732']]) {
        c.fillStyle = col; c.beginPath(); c.moveTo(x, z); c.lineTo(x + cx * len, z + cz * len); c.lineTo(x + cx * .95 - cz * wide * s, z + cz * .95 + cx * wide * s); c.fill();
      }
    }
    charge((k, col) => ring(c, x, z, 5.5, .05 * k, col));
    c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(x, z, .28, 0, 7); c.fill();
  },
  market(c, w, h, r) {
    c.fillStyle = '#1a1a30'; c.fillRect(0, 0, w, h);
    for (let z = 0; z < h; z += .42) for (let x = -(Math.round(z / .42) % 2) * .3; x < w; x += .6) {
      const v = 70 + r() * 34 | 0, warm = r() * 22 | 0;
      c.fillStyle = `rgb(${v + warm},${v - 4},${v + 20 - warm / 2})`; c.beginPath(); c.roundRect(x + .03, z + .03, .54, .36, .1); c.fill();
      c.fillStyle = '#ffe8d02e'; c.fillRect(x + .1, z + .05, .38, .04);
    }
    grain(c, 'thunder-jade', w, h, 5, .7, 'overlay');
    for (const [x, z, a, col] of [[5.4, 6, .12, '#8d3440'], [18.2, 7, -.1, '#35568d'], [6, 16.4, -.06, '#9a6a31'], [17.6, 16.6, .1, '#5b3f86']]) {
      c.save(); c.translate(x, z); c.rotate(a); c.fillStyle = '#120f20aa'; c.fillRect(-2.05, -1.2, 4.2, 2.6);
      c.fillStyle = col; c.fillRect(-2, -1.25, 4, 2.5); c.lineWidth = .1; c.strokeStyle = '#e9bd78'; c.strokeRect(-1.8, -1.05, 3.6, 2.1);
      for (let k = -1; k < 2; k++) { c.save(); c.translate(k * 1.05, 0); c.rotate(Math.PI / 4); c.strokeRect(-.4, -.4, .8, .8); c.fillStyle = '#f0c98a55'; c.fillRect(-.22, -.22, .44, .44); c.restore(); }
      for (let k = -2; k <= 2; k += .16) { c.fillStyle = '#e9bd78'; c.fillRect(k, -1.36, .05, .12); c.fillRect(k, 1.24, .05, .12); }
      c.restore();
    }
    inlay((k, col) => ring(c, w / 2, h / 2, 3.3, .08 * k, col)); charge((k, col) => ring(c, w / 2, h / 2, 2.8, .05 * k, col));
  },
  vault(c, w, h, r) {
    slabs(c, w, h, r, { tw: 2.5, th: 1, base: [86, 98, 122], vary: 10 });
    hazard(c, .4, .4, w - .8, .32); hazard(c, .4, h - .72, w - .8, .32);
    for (const x of [2.4, 7.6]) { c.strokeStyle = '#ffd48e'; c.lineWidth = .1; c.strokeRect(x - 1.3, 2, 2.6, 4); c.strokeStyle = '#ffd48e66'; line(c, [[x - 1.3, 2], [x + 1.3, 6]], .05, '#ffd48e66'); }
  },
  train(c, w, h, r) {
    for (let z = 0; z < h; z += .32) for (let x = -r() * 2; x < w; x += 2.4) {
      const v = 82 + r() * 26 | 0; c.fillStyle = `rgb(${v + 34},${v + 2},${v - 6})`; c.fillRect(x, z, 2.38, .3); c.fillStyle = '#f5cd9a33'; c.fillRect(x, z, 2.38, .03);
    }
    grain(c, 'cedar', w, h, 9, .7, 'overlay');
    c.fillStyle = '#171426'; c.fillRect(0, h / 2 - 1.15, w, 2.3); c.fillStyle = '#7f2f45'; c.fillRect(0, h / 2 - 1.05, w, 2.1);
    for (const s of [-1, 1]) line(c, [[0, h / 2 + s * .88], [w, h / 2 + s * .88]], .08, '#e9bd78');
    for (let x = 1; x < w; x += 2) scroll(c, x, h / 2, .42, x % 4 < 2 ? 1 : -1);
    for (const s of [0, h - .5]) { c.fillStyle = '#242845'; c.fillRect(0, s, w, .5); }
  },
  platform(c, w, h, r) {
    slabs(c, w, h, r, { tw: 3, th: 2, base: violet, vary: 12 });
    const x = w / 2;
    c.fillStyle = '#20224a'; c.fillRect(x - 2.4, 0, 4.8, h);
    for (const s of [-1, 1]) { inlay((k, col) => line(c, [[x + s * 2.4, 0], [x + s * 2.4, h]], .08 * k, col)); charge((k, col) => line(c, [[x + s * 2.05, 0], [x + s * 2.05, h]], .05 * k, col)); }
    for (let z = 2; z < h; z += 3.6) scroll(c, x, z, 1.05, z % 7 < 3.6 ? 1 : -1);
    for (const s of [-1, 1]) for (const z of [5.5, 11, 16.5]) { inlay((k, col) => ring(c, x + s * 6.9, z, 2, .06 * k, col)); scroll(c, x + s * 6.9, z, .85, s); }
    hazard(c, 0, h - .5, w, .5);
  },
};
function crack2(c, x, z, r) {
  let a = r() * 7, l = 0; c.strokeStyle = '#e2efffaa'; c.lineWidth = .02; c.beginPath(); c.moveTo(x, z);
  for (let k = 0; k < 4; k++) { a += (r() - .5) * .8; l += r() * .28; c.lineTo(x + Math.cos(a) * l * 1.2, z + Math.sin(a) * l * 1.2); } c.stroke();
}

export function wear(c, w, h, r, warm) {
  for (let i = 0; i < w * h * .14; i++) {
    const x = r() * w, z = r() * h, s = .3 + r() * 1.5, g = c.createRadialGradient(x, z, 0, x, z, s);
    g.addColorStop(0, i % 4 ? '#0a0b1c4d' : '#8fa0e02b'); g.addColorStop(1, '#0a0b1c00'); c.fillStyle = g; c.fillRect(x - s, z - s, s * 2, s * 2);
  }
  // Contact shade from the railings, then the lamp pools at the four corners.
  for (const [x0, z0, x1, z1] of [[0, 0, 1.5, 0], [w, 0, w - 1.5, 0], [0, 0, 0, 1.7], [0, h, 0, h - 1.2]]) {
    const g = c.createLinearGradient(x0, z0, x1, z1); g.addColorStop(0, '#05061499'); g.addColorStop(1, '#05061400'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  c.globalCompositeOperation = 'lighter';
  for (const [x, z] of [[.8, .8], [w - .8, .8], [.8, h - .8], [w - .8, h - .8]]) {
    const g = c.createRadialGradient(x, z, 0, x, z, 4.6); g.addColorStop(0, warm); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  c.globalCompositeOperation = 'source-over';
}

export function deckMaterial(keep, room, clock, noise, paint = decks[room.id], look = {}) {
  const { c, map } = canvasMap(Math.round(room.w * PPM), Math.round(room.h * PPM));
  c.scale(PPM, PPM);
  const r = stream(room.id.length * 731 + room.x0 * 17 + 5);
  c.save(); paint(c, room.w, room.h, r, room); c.restore();
  if (look.finish) look.finish(c);
  else wear(c, room.w, room.h, r, look.warm ?? (room.id === 'market' || room.id === 'train' ? '#8a4a1c' : '#5a3418'));
  keep(map);
  const mat = keep(new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: .12 }));
  const dry = look.wet ?? (room.id === 'train' ? '0.' : room.id === 'bridge' || room.id === 'mill' ? '.4' : '1.');
  const polish = artOn() && !look.finish && (surface('sky-steel') || surface('thunder-jade') || surface('forge-plate'));
  const tint = !polish ? '' : surface('forge-plate') ? '1.,.45,.13' : '.38,.74,1.';
  const detail = polish ? studioDeck() : "";
  mat.customProgramCacheKey = () => 'storm-deck' + dry + tint + detail.length;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { time: clock.time, flash: clock.flash, noise: { value: noise } });
    s.vertexShader = 'varying vec3 deck;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndeck=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = `varying vec3 deck; uniform float time,flash; uniform sampler2D noise;
      ` + s.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec4 broad=texture2D(noise,deck.xz*.031), fine=texture2D(noise,deck.xz*.21);
      diffuseColor.rgb*=.72+fine.g*.62;
      float wet=smoothstep(.47,.6,broad.r+.18*(fine.g-.5))*${dry};
      // Rain rings, one per cell, only where water stands.
      vec2 cell=deck.xz*1.35, id=floor(cell), q=fract(cell)-.5;
      float h=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5), age=fract(time*.85+h);
      float drop=smoothstep(.045,.0,abs(length(q-vec2(h-.5,fract(h*7.)-.5)*.4)-age*.2))*(1.-age)*wet*step(.6,fract(h*13.));
      vec3 charge=vec3(.10,.55,1.)*smoothstep(.16,.42,diffuseColor.b-diffuseColor.r*1.75)*(.7+.3*sin(time*2.6-deck.z*.8));
      diffuseColor.rgb*=1.-wet*.42;
      `).replace('#include <opaque_fragment>', `
      // Lamps and sky smear toward the viewer in standing water.
      vec2 smear=vec2(deck.x*.23+cameraPosition.x*.05,deck.z*.022);
      float col=texture2D(noise,smear).g, tone=texture2D(noise,smear*.6+.37).r;
      float streak=smoothstep(.5,.74,col+.10*(fine.r-.5));
      vec3 sky=mix(vec3(.30,.34,1.),vec3(1.,.47,.16),smoothstep(.52,.62,tone));
      outgoingLight+=sky*streak*wet*(.13+flash*.35)+vec3(.55,.62,1.)*drop*.42+wet*vec3(.035,.03,.10)+charge*.85;
      ${tint ? `
      vec3 ray=normalize(cameraPosition-deck);
      float split=abs(ray.x+.16+(ray.z-.62)*.47+(fine.r-.5)*.065);
      float gleam=.18*exp(-split*28.)+.047*exp(-split*6.);
      outgoingLight+=vec3(${tint})*gleam*max(0.,fine.r*1.3+.08-broad.g*.31);
      ` : ''}
      ${detail}
      outgoingLight+=vec3(.30,.28,.60)*flash*(.1+.16*wet);
      #include <opaque_fragment>`);
  };
  return mat;
}
