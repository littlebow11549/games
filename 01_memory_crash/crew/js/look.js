// 新造型預覽（?look=new）：新 Logo、藝術字、太空艙介面、3D 小巴。只換外觀，不碰規則、分數與存檔。
import { use3d } from './pug.js';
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
export async function dress() {
  document.documentElement.dataset.look = 'new';
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/look.css?v=l1';
  const ready = new Promise(r => { css.onload = css.onerror = r; }); document.head.append(css);
  document.querySelector('#title').innerHTML = `<img src="${A('logo')}" alt="${t('title')} ${t('part')}">`;
  for (const n of ['start', 'clear', 'close', 'frenzy', 'right']) new Image().src = A('word_' + n);
  await ready;
  import('./pug3d.js').then(m => m.loadPug()).then(use3d).catch(e => console.warn('3D pug unavailable, keeping the 2D one', e));
}
