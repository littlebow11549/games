// AR-080 棋盤七道具與共用數字（2026-12-26 使用者核准換正式版）。只換畫面；規則、分數、計時與存檔都不碰。
import { View } from './view.js';
const A = '../assets/runtime/pic/pug-captain/', NAMES = ['power_row', 'power_col', 'power_blast', 'power_color', 'timed_bomb', 'ice', 'treasure_locked'];
const GLYPHS = '0123456789+×/:.-,', calm = matchMedia('(prefers-reduced-motion: reduce)');
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });

// 網頁數字：每格同寬，千分位逗號佔半格；讀屏讀到的是原本的文字。顏色由 CSS 的 --digits 決定。
// 用自訂標籤，避開版面裡大量針對 span、i、b 的既有樣式。
export function num(value) {
  const text = typeof value === 'number' ? value.toLocaleString() : String(value);
  return `<pug-num${text.length > 8 ? ' class="long"' : ''}><pug-say>${text}</pug-say>${[...text].map(c => { const i = GLYPHS.indexOf(c); return i < 0 ? `<pug-gap aria-hidden="true">${c}</pug-gap>` : `<pug-digit aria-hidden="true"${c === ',' ? ' class="comma"' : ''} style="--d:${i}"></pug-digit>`; }).join('')}</pug-num>`;
}

// 畫布數字：依實際大小先烤好，避免每格都縮放大圖
const STEP = 80 / 128, atlas = {}, baked = new Map();
function glyph(tone, n, h) {
  const key = `${tone}${n}|${h}`; let c = baked.get(key); if (c) return c;
  if (baked.size > 600) baked.clear();
  c = document.createElement('canvas'); c.width = Math.ceil(h * .75); c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(atlas[tone], n * 96, 0, 96, 128, 0, 0, h * .75, h); baked.set(key, c); return c;
}
// h 是整格高度（字身約佔八成），x、y 是中心點；回傳寬度
const widthOf = (s, h) => [...s].reduce((w, c) => w + (c === ' ' ? .2 : STEP) * h, 0);
function digits(g, s, x, y, h, tone, scale) {
  let at = x - widthOf(s, h) / 2; const px = Math.max(8, Math.round(h * scale / 2) * 2);
  for (const c of s) { if (c !== ' ') g.drawImage(glyph(tone, GLYPHS.indexOf(c), px), at - h * .0625, y - h / 2, h * .75, h); at += (c === ' ' ? .2 : STEP) * h; }
}

export async function install(view) {
  const [props] = await Promise.all([Promise.all(NAMES.map(n => load(`${A}prop_${n}.webp`))), ...['neutral', 'gold', 'cyan', 'danger'].map(async n => { atlas[n] = await load(`${A}digits/${n}.svg`); })]);
  const art = Object.fromEntries(NAMES.map((n, i) => [n, props[i]])), oldItem = view.item, oldTexts = View.prototype.drawTexts;
  const put = (img, x, y, s) => view.g.drawImage(img, x - s / 2, y - s / 2, s, s);
  view.power = (x, y, k, kind) => put(art['power_' + kind], x, y, view.cell * .92 * k);
  view.ice = (x, y, r) => put(art.ice, x, y, r * 2.12);
  view.item = function (x, y, kind, a, T) {
    if (kind !== 'locked') return oldItem.call(this, x, y, kind, a, T);
    const g = this.g; g.save(); g.globalAlpha = a; put(art.treasure_locked, x, y, this.cell * .82 * (.6 + .4 * a)); g.restore();
  };
  view.bomb = function (x, y, k, c, T) {
    const g = this.g, hot = c.t < 5, s = this.cell * .96 * k * (hot && !calm.matches ? 1 + .05 * Math.sin(T * 14) : 1), gone = 1 - Math.max(0, Math.min(1, c.t / c.max));
    put(art.timed_bomb, x, y, s);
    // 燒完的部分蓋暗，剩下的亮環就是剩餘時間
    if (gone > 0) { g.save(); g.lineWidth = s * .088; g.strokeStyle = '#120b30e0'; g.beginPath(); g.arc(x, y, s * .305, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gone); g.stroke(); g.restore(); }
    digits(g, String(Math.ceil(Math.max(0, c.t))), x, y, s * .5, hot ? 'danger' : 'neutral', this.dpr);
  };
  // 飄字：純數字改用共用字形，連鎖倍數冰藍、扣分危險色、狂熱與獎勵金色；含文字的照舊
  View.prototype.drawTexts = function (dt) {
    const mine = this.texts.filter(t => /^[\d+×\/:.\- ]+$/.test(t.text)), rest = this.texts.filter(t => !mine.includes(t));
    this.texts = rest; oldTexts.call(this, dt);
    const g = this.g, cell = this.cell;
    for (const t of mine) {
      t.t += dt; const a = Math.min(1, t.t * 9) * Math.min(1, (1 - t.t) * 3.2); if (a <= 0) continue;
      const grow = .7 + .3 * (q => { const s = 1.4; q -= 1; return q * q * ((s + 1) * q + s) + 1; })(Math.min(1, t.t * 6));
      let h = cell * .56 * t.big * grow; const parts = t.text.split(/ +/), full = parts.join(' '), room = this.size - cell * .2; h = Math.min(h, room / widthOf(full, 1));
      const w = widthOf(full, h), x = Math.max(w / 2 + 2, Math.min(this.size - w / 2 - 2, t.x)), y = t.y - cell * t.lift * (1 - (1 - Math.min(1, t.t)) ** 3); let at = x - w / 2;
      g.save(); g.globalAlpha = a; g.shadowColor = '#030a24'; g.shadowBlur = h * .16 * this.dpr;
      for (let pass = 0; pass < 2; pass++, at = x - w / 2) for (const p of parts) { const pw = widthOf(p, h); digits(g, p, at + pw / 2, y, h, p[0] === '×' ? 'cyan' : p[0] === '-' ? 'danger' : t.color === '#fff' ? 'neutral' : 'gold', this.dpr); at += pw + .2 * h; }
      g.restore();
    }
    this.texts.push(...mine.filter(t => t.t < 1));
  };
  document.querySelector('#i-bomb').innerHTML = `<image href="${A}prop_timed_bomb.webp" width="24" height="24"/>`;
}
