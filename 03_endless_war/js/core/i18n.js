// 多語文字：程式只用 key 取字，所有玩家看得到的字都在 i18n/<lang>.json。
// 資料檔（data/combat、levels）自帶的 nameZh／label 屬於資料，不在這裡。
let dict = {};
export const setDict = (d) => { dict = d ?? {}; };
/** 併入額外字典（劇情文字 i18n/story.<lang>.json）。 */
export const addDict = (d) => { Object.assign(dict, d ?? {}); };
export const hasKey = (k) => k in dict;

/** 取字；{name} 形式的佔位符以 vars 代入；缺 key 時回傳 key 本身（測試會抓缺漏）。 */
export function t(key, vars) {
  let s = dict[key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  return s;
}

export async function loadLang(fetchJson, lang = 'zh-Hant') {
  const d = await fetchJson(`i18n/${lang}.json`);
  setDict(d);
  return d;
}

/** 把 data-i18n（文字）、data-i18n-aria（aria-label）、data-i18n-title（title）套到 DOM。 */
export function applyDom(root) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  const ti = root.ownerDocument?.querySelector('title[data-i18n]');
  if (ti) root.ownerDocument.title = t(ti.dataset.i18n);
}
