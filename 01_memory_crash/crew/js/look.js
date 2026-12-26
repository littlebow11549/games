// 正式造型（2026-12-26 使用者核准）：新 Logo、藝術字、太空艙介面、3D 小巴。只換外觀，不碰規則、分數與存檔。
import { usePug, useStill } from './pug.js?v=s9';
import { t, lang } from './i18n.js';
const A = n => `../assets/runtime/pic/branding/pug-captain/pug_captain_${n}_${lang}.webp`;
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const art = (n, alt) => `<img class="word" src="${A('word_' + n)}" alt="${alt}">`;
let shown = 0;
export function word(n, alt, ms = 1000) {
  const box = document.querySelector('.boardbox'); box.querySelector('.pop')?.remove();
  const el = document.createElement('div'); el.className = 'pop'; el.innerHTML = art(n, alt); box.append(el);
  const id = ++shown; setTimeout(() => { if (id === shown) el.classList.add('out'); setTimeout(() => el.remove(), 220); }, still.matches ? ms * .8 : ms);
}
export function dress() {
  document.querySelector('#title').innerHTML = `<img src="${A('logo')}" alt="${t('title')} ${t('part')}">`;
  for (const n of ['start', 'clear', 'close', 'frenzy', 'right']) new Image().src = A('word_' + n);
  // ?pug=toon：卡通渲染預覽，認可後改成預設。
  const q = new URLSearchParams(location.search), toon = q.get('pug') === 'toon';
  if (q.get('bg') === 'new') document.documentElement.dataset.bg = 'new'; // AR-080 V2 水晶星背景預覽
  import('./pug3d.js?v=s9').then(m => m.loadPug(toon)).then(usePug).catch(e => { console.warn('3D pug unavailable, using the still', e); useStill(); });
}
