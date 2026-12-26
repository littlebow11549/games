// 樣本先用現有的八格連續圖；3D 巴哥交付後只換這個檔。
const root = '../assets/runtime/pic/character/memory_crash_charactor01_太空巴哥_';
const FPS = { idle: 3, happy: 9, sad: 5, celebrate: 9 }, art = {};
const get = n => art[n] ||= Object.assign(new Image(), { src: root + n + '.webp' });
const still = matchMedia('(prefers-reduced-motion: reduce)');
let state = 'idle', from = 0, until = 0, shown = '';
export function pug(name, ms = 0) { state = name; from = performance.now(); until = ms ? from + ms : 0; get(name); }
export function preload() { Object.keys(FPS).forEach(get); }
const nodes = () => document.querySelectorAll('canvas[data-pug]');
// 3D 小巴接手後，2D 圖不再畫；每秒最多 30 格。
let body = null, last = 0;
export function use3d(p) { body = p; from = 0; last = performance.now(); }
function draw3d(now) {
  if (now - last < 32) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
  const on = [...nodes()].filter(c => c.offsetParent); if (!on.length || document.hidden) return;
  body.play(state); body.draw(on, still.matches ? 0 : dt);
}
function tick(now) {
  requestAnimationFrame(tick); if (until && now > until) pug('idle');
  if (body) return draw3d(now);
  const i = get(state); if (!i.complete || !i.naturalWidth) return;
  const f = still.matches ? 0 : Math.floor((now - from) / 1000 * FPS[state]) % 8, key = state + f;
  if (key === shown) return; shown = key;
  for (const c of nodes()) { if (!c.offsetParent) continue; const g = c.getContext('2d'), w = i.naturalWidth / 4, h = i.naturalHeight / 2; g.clearRect(0, 0, c.width, c.height); g.drawImage(i, (f % 4) * w + w * .15, f > 3 ? h : 0, w * .7, h, 0, 0, c.width, c.height); }
}
export const redraw = () => { shown = ''; };
requestAnimationFrame(tick);
