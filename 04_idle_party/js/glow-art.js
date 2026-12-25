// 發光貼圖：全部畫在黑色透明底上，只用加色疊加。每種顏色只產生一次。
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), cache = new Map();
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function make(key, w, h, paint) {
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d'); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    paint(g, w, h); cache.set(key, canvas);
  }
  return cache.get(key);
}
export const glow = color => make('glow' + color, 128, 128, g => {
  const [r, a, b] = rgb(color), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [s, al] of [[0, .9], [.18, .48], [.45, .15], [1, 0]]) f.addColorStop(s, `rgba(${r},${a},${b},${al})`);
  g.fillStyle = f; g.fillRect(0, 0, 128, 128);
});
// 細絲光環：很多條長短深淺不一的細弧，不是一圈粗邊
export const ring = color => make('ring' + color, 512, 512, g => {
  g.translate(256, 256); const [r, a, b] = rgb(color);
  for (const [w, al] of [[30, .05], [16, .08], [7, .13]]) { g.lineWidth = w; g.strokeStyle = `rgba(${r},${a},${b},${al})`; g.beginPath(); g.arc(0, 0, 216, 0, TAU); g.stroke(); }
  for (let k = 0; k < 70; k++) {
    const hot = k % 7 === 0, s = R(0, TAU), q = 216 + R(-13, 13) * (hot ? .4 : 1);
    g.lineWidth = hot ? R(1.4, 2.4) : R(1.2, 2.6); g.strokeStyle = hot ? `rgba(255,255,255,${R(.5, .95)})` : `rgba(${r},${a},${b},${R(.4, .95)})`;
    g.beginPath(); g.ellipse(R(-3, 3), R(-3, 3), q, q + R(-4, 4), 0, s, s + R(.25, 1.7)); g.stroke();
  }
});
// 光刃：亮芯兩端收尖，外面纏細絲
export const blade = color => make('blade' + color, 1024, 160, (g, W, H) => {
  const [r, a, b] = rgb(color), m = H / 2, env = u => Math.sin(Math.PI * u) ** .55;
  for (const [h, c] of [[56, `rgba(${r},${a},${b},.10)`], [32, `rgba(${r},${a},${b},.26)`], [16, `rgba(${r},${a},${b},.7)`], [4, 'rgba(255,255,255,.9)']]) {
    g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(i / 80 * W, m - h * env(i / 80)); for (let i = 80; i >= 0; i--) g.lineTo(i / 80 * W, m + h * env(i / 80)); g.fill();
  }
  for (let k = 0; k < 24; k++) {
    const p = R(0, TAU), f = R(5, 17), amp = R(8, 58), s = R(0, .6), e = s + R(.25, .5), hot = k % 4 === 0;
    g.lineWidth = hot ? 2 : 1.4; g.strokeStyle = hot ? `rgba(255,255,255,${R(.5, .9)})` : `rgba(${r},${a},${b},${R(.4, .9)})`;
    g.beginPath(); for (let u = s; u <= Math.min(.99, e); u += .01) g.lineTo(u * W, m + Math.sin(u * f + p) * amp * env(u) * Math.sin((u - s) / (e - s) * Math.PI) ** .5); g.stroke();
  }
});
// 彎月斬光：外緣亮、往內散成細絲，兩端收尖
export const slash = color => make('slash' + color, 512, 512, g => {
  const [r, a, b] = rgb(color); g.translate(256, 256);
  const arc = (q, thick, style, from = -1.15, to = 1.15) => { g.fillStyle = style; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = from + (to - from) * i / 60; g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } for (let i = 60; i >= 0; i--) { const t = from + (to - from) * i / 60, w = thick * Math.sin(Math.PI * i / 60) ** .8; g.lineTo(Math.cos(t) * (q - w), Math.sin(t) * (q - w)); } g.fill(); };
  arc(232, 74, `rgba(${r},${a},${b},.10)`); arc(232, 40, `rgba(${r},${a},${b},.22)`); arc(230, 17, `rgba(${r},${a},${b},.6)`); arc(229, 6, 'rgba(255,255,255,.95)');
  for (let k = 0; k < 26; k++) { const s = R(-1.1, .5); arc(228 - R(4, 78), R(1.4, 3.4), k % 4 ? `rgba(${r},${a},${b},${R(.35, .85)})` : `rgba(255,255,255,${R(.4, .8)})`, s, s + R(.4, 1.1)); }
});
// 晶刺：面很淡，亮的是稜線
export const spike = color => make('spike' + color, 256, 72, g => {
  const [r, a, b] = rgb(color), c = al => `rgba(${r},${a},${b},${al})`; g.translate(4, 36); g.lineJoin = 'round';
  g.fillStyle = c(.3); g.beginPath(); g.moveTo(0, 0); g.lineTo(54, 28); g.lineTo(246, 0); g.fill(); g.fillStyle = c(.55); g.beginPath(); g.moveTo(0, 0); g.lineTo(54, -28); g.lineTo(246, 0); g.fill();
  const edge = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(54, -28); g.lineTo(246, 0); g.lineTo(54, 28); g.closePath(); g.moveTo(0, 0); g.lineTo(54, 6); g.lineTo(246, 0); g.stroke(); };
  g.lineWidth = 7; g.strokeStyle = c(.25); edge(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.85)'; edge();
});
// 護罩：蜂巢細線，越靠邊越亮，底部淡出
export const dome = color => make('dome' + color, 384, 384, g => {
  const [r, a, b] = rgb(color), c = al => `rgba(${r},${a},${b},${al})`; g.save(); g.beginPath(); g.arc(192, 192, 180, 0, TAU); g.clip(); g.lineWidth = 1.8;
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const px = x * 34 + (y % 2) * 17 - 10, py = y * 29.5 - 4, d = Math.hypot(px - 192, py - 192) / 180; if (d > 1.05) continue; g.strokeStyle = c(.06 + .55 * d ** 3); g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(px + Math.cos(k * TAU / 6 + Math.PI / 6) * 18, py + Math.sin(k * TAU / 6 + Math.PI / 6) * 18); g.closePath(); g.stroke(); }
  const f = g.createRadialGradient(192, 192, 100, 192, 192, 180); f.addColorStop(0, c(0)); f.addColorStop(.8, c(.14)); f.addColorStop(1, c(.5)); g.fillStyle = f; g.fillRect(0, 0, 384, 384); g.restore();
  g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(192, 192, 180, 3.5, 5.6); g.stroke();
  g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 230, 0, 384); m.addColorStop(0, '#fff'); m.addColorStop(1, '#fff0'); g.fillStyle = m; g.fillRect(0, 0, 384, 384);
});
let sheet;
const hits = new Image(); hits.decoding = 'async'; hits.onload = () => { sheet = hits; };
hits.src = new URL('../assets/runtime/pic/glow-fx/idle_party_fx_glow_hits_6x5.webp', import.meta.url).href;
// 橘紅爆擊依亮度換成角色色；貼圖沒載到時只是少了爆光
export const HIT = 96;
export function hit(color) {
  if (!sheet) return null;
  return make('hit' + color, 576, 480, g => {
    g.globalCompositeOperation = 'source-over'; g.drawImage(sheet, 0, 0, 576, 480);
    if (color === FIRE) return;
    const d = g.getImageData(0, 0, 576, 480), p = d.data, c = rgb(color);
    for (let i = 0; i < p.length; i += 4) { const l = Math.max(p[i], p[i + 1] * .9 + p[i + 2] * .3) / 255, w = Math.max(0, (l - .88) / .12) * .7; for (let k = 0; k < 3; k++) p[i + k] = l * (c[k] + (255 - c[k]) * w); }
    g.putImageData(d, 0, 0);
  });
}
export const FIRE = '#ff8a1c';
