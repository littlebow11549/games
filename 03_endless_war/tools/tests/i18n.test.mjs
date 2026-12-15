// 多語文字：程式碼與 index.html 不得有中文字面字串（註解除外）；所有 key 都在 i18n/zh-Hant.json。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, jsFiles, readJson } from './helpers.mjs';

const dict = readJson('i18n/zh-Hant.json');
const { t, setDict, applyDom } = await import('../../js/core/i18n.js');
const CJK = /[　-〿㐀-鿿＀-￯]/;

/** 去掉 JS 註解（遇到字串、樣板字串、正規式時不誤判）。 */
export function stripJsComments(src) {
  let out = '', i = 0, q = null;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (q) { out += c; if (c === '\\') { out += n; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    out += c; i++;
  }
  return out;
}

test('stripJsComments：保留字串裡的 //，移除註解', () => {
  assert.equal(stripJsComments("a('x//y'); // 中文\nb"), "a('x//y'); \nb");
  assert.equal(stripJsComments('/* 中 */ c'), ' c');
});

test('js/ 底下不得再有中文字面字串', () => {
  const bad = [];
  for (const f of jsFiles()) {
    stripJsComments(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).split('\n').forEach((ln, i) => { if (CJK.test(ln)) bad.push(`${f}:${i + 1} ${ln.trim().slice(0, 60)}`); });
  }
  assert.deepEqual(bad, []);
});

test('index.html 的可見文字全部走 data-i18n（沒有中文）', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  assert.deepEqual(html.split('\n').filter((l) => CJK.test(l)), []);
});

test('程式與 HTML 用到的 key 都存在於 zh-Hant.json', () => {
  const src = jsFiles().map((f) => stripJsComments(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'))).join('\n') + fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const keys = new Set();
  for (const m of src.matchAll(/data-i18n(?:-aria|-title)?="([^"]+)"/g)) keys.add(m[1]);
  for (const m of src.matchAll(/'((?:[a-z]+)\.[A-Za-z0-9_.]+)'/g)) if (/^(hud|act|btn|banner|toast|end|death|bless|awaken|summon|od|set|menu|obj|pause|dev|boot|rarity|diff|rotate|grant|briefing)\./.test(m[1])) keys.add(m[1]);
  for (const k of ['rarity.common', 'rarity.rare', 'rarity.legendary', 'diff.easy', 'diff.normal', 'diff.hard', 'grant.floodlight', 'grant.valve1', 'grant.valve2', 'grant.card']) keys.add(k);
  const missing = [...keys].filter((k) => !(k in dict));
  assert.deepEqual(missing, []);
  assert.ok(keys.size > 50);
});

test('t()：代入變數、缺 key 回傳 key、字典沒有空字串', () => {
  setDict(dict);
  assert.equal(t('toast.wave', { n: 2, total: 3 }), '第 2 / 3 波'); assert.equal(t('no.such.key'), 'no.such.key');
  assert.equal(t('hud.meter', { n: 5 }), '共鳴 5');
  for (const [k, v] of Object.entries(dict)) assert.ok(typeof v === 'string' && v.length > 0, k);
  for (const [k, v] of Object.entries(dict)) for (const m of v.matchAll(/\{(\w+)\}/g)) assert.ok(['n', 'total', 'room', 'name', 'id', 'text', 'cause', 'shards', 'bless', 'who', 'move', 'old', 'p', 'c', 'area', 'speed', 'meter', 'sec'].includes(m[1]), `${k} 的 {${m[1]}} 沒人提供`);
});

test('applyDom：套用 data-i18n 與 aria', () => {
  setDict(dict);
  const mk = (a) => ({ dataset: a, textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  const a = mk({ i18n: 'act.dodge' }), b = mk({ i18nAria: 'hud.pause' });
  applyDom({ querySelectorAll: (s) => (s === '[data-i18n]' ? [a] : s === '[data-i18n-aria]' ? [b] : []), ownerDocument: null });
  assert.equal(a.textContent, '閃避'); assert.equal(b.attrs['aria-label'], '暫停');
});
