// 載入預算：首屏（index.html、樣式、全部 js 模組、three、啟動時讀的 JSON）≤ 5 MB。
// 首屏另用 slice-smoke.cjs 量測網路請求，檢查大招圖只在進關後載入。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.mjs';

await import('../../js/version.js');
const { STAGES } = await import('../../js/core/data.js');
const BUDGET = 5 * 1024 * 1024;
const COMBAT = ['index', 'heroes', 'enemies', 'bosses', 'presentation', 'resonance', 'blessings', 'progression', 'difficulty', 'encounters'];

test('首屏載入量 ≤ 5 MB', () => {
  const files = ['index.html', 'css/game.css', 'js/version.js', ...globalThis.EW.MODULES.map((m) => `js/${m}`), 'vendor/three/three.module.min.js',
    ...COMBAT.map((k) => `data/combat/${k}.json`), 'i18n/zh-Hant.json', 'data/audio-catalog.json', ...STAGES.map((s) => `levels/${s}.dungeon.json`)];
  let total = 0;
  for (const f of files) { assert.ok(fs.existsSync(path.join(ROOT, f)), f); total += fs.statSync(path.join(ROOT, f)).size; }
  console.log(`首屏未壓縮 ${(total / 1024).toFixed(0)} KB／預算 ${BUDGET / 1024} KB`);
  assert.ok(total <= BUDGET);
});

test('一般圖片限 2 MiB，戰鬥專用的五張無損大招圖不得超過原交付大小', () => {
  // 僅限 2026-12-12 交接的原尺寸構圖。首屏請求任何大招圖均由 slice-smoke 判失敗。
  const combatOnly = new Map([
    ['cutin_baizhi_composition.webp', 2299070],
    ['cutin_yueli_composition.webp', 2314950],
    ['cutin_hailan_composition.webp', 2274772],
    ['cutin_shipo_composition.webp', 2287634],
    ['cutin_divine_composition.webp', 2249100],
  ]);
  const dir = path.join(ROOT, 'assets', 'runtime');
  if (!fs.existsSync(dir)) return;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const gallery = path.join(dir, 'pic', 'ui', 'ult-gallery');
  for (const name of combatOnly.keys()) assert.ok(fs.existsSync(path.join(gallery, name)), name);
  for (const f of walk(dir).filter((x) => /\.(png|webp|jpg)$/.test(x))) {
    const limit = combatOnly.get(path.relative(gallery, f)) ?? 2 * 1024 * 1024;
    assert.ok(fs.statSync(f).size <= limit, f);
  }
});

test('未交付的音檔不算首屏：audio-catalog 狀態為等待外部交付的檔案不會被請求', () => {
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/audio-catalog.json'), 'utf8'));
  const pending = [...cat.sfx, ...cat.music].filter((e) => !fs.existsSync(path.join(ROOT, e.runtime)));
  assert.ok(pending.every((e) => e.status === '\u7b49\u5f85\u5916\u90e8\u4ea4\u4ed8'), '檔案不存在的項目都必須標為等待外部交付，否則執行時會 404');
});
