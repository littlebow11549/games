// 正式造型（2026-12-26 使用者核准）：新 Logo、藝術字、太空艙介面、3D 小巴。只換外觀，不碰規則、分數與存檔。
import { usePug, useStill } from './pug.js?v=s15';
import { t, lang } from './i18n.js';
const A = n => `../assets/runtime/pic/branding/pug-captain/pug_captain_${n}_${lang}.webp`;
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const art = (n, alt) => `<img class="word" src="${A('word_' + n)}" alt="${alt}">`;
// 每章十二座地標；還沒交件的章節沿用圓形關卡鈕。
// 第二章冰霜星（13–24 關）先在 ?art=new 預覽。
const SITES = new URLSearchParams(location.search).get('art') === 'new' ? 2 : 1;
export const station = (chapter, j) => chapter < SITES ? `<img src="../assets/runtime/pic/pug-captain/station_${String(chapter * 12 + j + 1).padStart(2, '0')}.webp" alt="">` : '';
let shown = 0;
export function word(n, alt, ms = 1000) {
  const box = document.querySelector('.boardbox'); box.querySelector('.pop')?.remove();
  const el = document.createElement('div'); el.className = 'pop'; el.innerHTML = art(n, alt); box.append(el);
  const id = ++shown; setTimeout(() => { if (id === shown) el.classList.add('out'); setTimeout(() => el.remove(), 220); }, still.matches ? ms * .8 : ms);
}
export function dress() {
  document.querySelector('#title').innerHTML = `<img src="${A('logo')}" alt="${t('title')} ${t('part')}">`;
  for (const n of ['start', 'clear', 'close', 'frenzy', 'right']) new Image().src = A('word_' + n);
  import('./pug3d.js?v=s15').then(m => m.loadPug()).then(usePug).catch(e => { console.warn('3D pug unavailable, using the still', e); useStill(); });
}
