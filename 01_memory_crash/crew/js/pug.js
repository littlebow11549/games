// 小巴隊長的狀態與畫面更新。本體是 pug3d.js 的 3D 模型；載不到時用新小巴的靜態圖。
const still = matchMedia('(prefers-reduced-motion: reduce)');
let body = null, last = 0, state = 'idle', until = 0;
export function pug(name, ms = 0) { state = name; until = ms ? performance.now() + ms : 0; }
export function usePug(p) { body = p; last = performance.now(); }
export async function useStill() {
  const i = new Image(); i.src = '../assets/runtime/pic/character/pug_captain_3d_still.webp'; await i.decode();
  usePug({ play() {}, draw(cs) { for (const c of cs) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); } } });
}
// 每秒最多 30 格；沒有露出的畫布不畫。
function tick(now) {
  requestAnimationFrame(tick); if (until && now > until) pug('idle');
  if (!body || now - last < 32) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
  const on = [...document.querySelectorAll('canvas[data-pug]')].filter(c => c.offsetParent); if (!on.length || document.hidden) return;
  body.play(state); body.draw(on, still.matches ? 0 : dt);
}
requestAnimationFrame(tick);
