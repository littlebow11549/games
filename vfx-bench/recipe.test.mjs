// node --test vfx-bench/recipe.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { KINDS, LOOK, PALETTES, normalise, playRecipe } from './recipe.js';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8'), recipes = JSON.parse(read('recipes.json'));
const engines = { brave: '../02_brave_guy/js/glow/glow-fx.js', endless: '../03_endless_war/js/combat/ink-fx.js' };
/** 假引擎：只記錄發出的光點，不需要瀏覽器。 */
function fake() {
  const fx = { items: [], fields: [], reduce: () => false, calls: {}, rnd: () => .5, add(shape, pal, o) { const it = { shape, pal, ...o, p: o.p ?? [] }; fx.items.push(it); return it; }, field(f) { if (fx.fields.length < 12) fx.fields.push(f); return f; } };
  return new Proxy(fx, { get: (o, k) => k in o || typeof k === 'symbol' ? o[k] : (...a) => { o.calls[k] = (o.calls[k] ?? 0) + 1; return a; } });
}
test('範例配方全部合格，編號不重複', () => {
  for (const r of recipes) assert.deepEqual(normalise(r).problems, [], r.id);
  assert.equal(new Set(recipes.map((r) => r.id)).size, recipes.length);
});
test('造型編號和色名與兩款遊戲的引擎一致', (t) => {
  for (const [game, file] of Object.entries(engines)) {
    const url = new URL(file, import.meta.url); if (!existsSync(url)) { t.diagnostic('這份工作區沒有 ' + file); continue; }
    const src = readFileSync(url, 'utf8'), table = src.match(/export const (?:GLOW|INK) = \{([^}]+)\}/)[1], real = Object.fromEntries([...table.matchAll(/(\w+):\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]));
    for (const [k, v] of Object.entries(LOOK)) if (game === 'brave' || k in real) assert.equal(real[k], v, `${game} ${k}`);
    for (const k of Object.keys(PALETTES[game])) assert.match(src, new RegExp(`\\b${k}:\\s*\\[`), `${game} 沒有色盤 ${k}`);
  }
});
test('不合格的配方會擋下並說明', () => {
  const ok = recipes[0], bad = (x) => normalise({ ...ok, ...x }).problems.length;
  assert.ok(bad({ format: 'x' })); assert.ok(bad({ game: 'nope' })); assert.ok(bad({ layers: [] })); assert.ok(bad({ layers: [{ kind: 'nope' }] })); assert.ok(normalise(null).problems.length);
  assert.ok(normalise({ ...recipes.find((r) => r.game === 'endless'), layers: [{ kind: 'speed' }] }).problems.length, '無盡之戰沒有速度線');
});
test('離譜的數值會收進安全範圍', () => {
  const { recipe } = normalise({ ...recipes[0], duration: 9999, layers: [{ kind: 'star', at: -5, n: 1e9 }] });
  assert.ok(recipe.duration <= 8 && recipe.layers[0].at >= 0 && recipe.layers[0].n <= 40);
});
test('滿載時不播、減少動態時不閃', () => {
  const full = fake(); full.fields.push(...Array(12).fill({})); assert.equal(playRecipe(full, normalise(recipes[0]).recipe, {}), false);
  const calm = fake(); calm.reduce = () => true; const r = normalise(recipes[0]).recipe; playRecipe(calm, r, {}); assert.equal(calm.fields.length, 1); for (let k = 0; k * calm.fields[0].every < calm.fields[0].life; k++) calm.fields[0].emit(); assert.ok(calm.calls.ring, '地環要留著');
  for (const k of ['dim', 'speed', 'bolt', 'sparks', 'star']) assert.ok(!calm.calls[k], k);
});
test('每種造型都有中文名，網頁沒有把文字當成網頁碼', () => {
  for (const k of Object.values(KINDS)) assert.match(k.zh, /[\u4e00-\u9fff]/);
  assert.doesNotMatch(read('bench.js'), /innerHTML|insertAdjacentHTML/);
  assert.match(read('index.html'), /name="robots" content="noindex"/);
});
