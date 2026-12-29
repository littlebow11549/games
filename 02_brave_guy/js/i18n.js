// 語系切換。中文原文就是鍵：t('中文') 在英文語系下回傳翻譯，找不到就回傳原文。
import EN from './lang_en.js?v=20261227rush1';
import JA from './lang_ja.js?v=20261227rush1';

const KEY = 'braveguy.lang';
const DICTS = { en: EN, ja: JA };
export const LANGS = [['zh-Hant', '中文'], ['en', 'English'], ['ja', '日本語']];

// The loading screen and game must agree even before the dictionaries arrive.
const params = new URLSearchParams(location.search);
export const hubLang = params.get('from') === 'game-center';
export function localeCode(value) {
  if (typeof value !== 'string') return null;
  const base = value.toLowerCase().split(/[-_]/)[0];
  return base === 'zh' ? 'zh-Hant' : base === 'en' || base === 'ja' ? base : null;
}
function initial() {
  const explicit = localeCode(params.get('lang'));
  if (explicit) return explicit;
  try {
    const hub = hubLang && localeCode(localStorage.getItem('gamehub_language'));
    return hub || localeCode(localStorage.getItem(KEY)) || 'zh-Hant';
  } catch { return 'zh-Hant'; }
}
export let lang = initial();

export function t(text) {
  const d = DICTS[lang];
  return d && Object.hasOwn(d, text) ? d[text] : text;
}
// 帶參數的句子：tf('第 {0} 波', 3)
export function tf(text, ...args) {
  return t(text).replace(/\{(\d)\}/g, (_, i) => args[+i]);
}
// 把 HTML 裡標了 data-i18n 的元素換成目前語系
export function applyStatic() {
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'Brave Guy' : t('勇氣超人') + ' · Brave Guy';
  document.getElementById('boot-scene')?.setAttribute('aria-label', t('讀取中'));
  const original = document.getElementById('ov-logo');
  const localized = document.getElementById('ov-local-logo');
  if (original && localized) {
    const path = lang === 'en' ? localized.dataset.en : lang === 'ja' ? localized.dataset.src : original.getAttribute('src');
    for (const img of [localized, document.getElementById('boot-logo')]) {
      if (img.getAttribute('src') !== path) img.src = path;
      img.alt = t('勇氣超人');
    }
    // CSS custom properties resolve relative URLs against the consuming stylesheet.
    document.querySelector('.menu-logo-fx').style.setProperty('--logo-mask', `url("${localized.src}")`);
  }
  for(const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label',t(el.dataset.i18nAria));
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-key]')) el.dataset.key = t(el.dataset.i18nKey);
  // 點按語言名稱可直接選擇，鍵盤或地球圖示可輪替。
  for (const el of document.querySelectorAll('[data-lang-toggle]')) {
    el.replaceChildren();
    el.append(document.createElement('i'));
    for (const [code, label] of LANGS) {
      const chip = document.createElement('span');
      chip.textContent = label;
      chip.dataset.lang = code;
      chip.lang = code;
      chip.classList.toggle('on', code === lang);
      el.append(chip);
    }
    el.setAttribute('aria-label', t('切換語言'));
  }
}
export function setLang(code) {
  const next = localeCode(code);
  if (!next) return;
  // Opened from Game Center: hand the choice back so both show the same language.
  try { localStorage.setItem(KEY, next); if (hubLang) localStorage.setItem('gamehub_language', next); } catch { /* 存不了也沒關係 */ }
  if (lang === next) return;
  lang = next;
  // A direct link may specify its own initial language. Keep it in sync on reload.
  if (params.has('lang')) {
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', next);
      history.replaceState(history.state, '', url);
    } catch { /* Some embedded browsers disallow history changes. */ }
  }
  applyStatic();
}
export function nextLang() {
  setLang(LANGS[(LANGS.findIndex(([c]) => c === lang) + 1) % LANGS.length][0]);
}
