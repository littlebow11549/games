// 載入預算：首屏（index.html、樣式、全部 js 模組、three、啟動時讀的 JSON）≤ 5 MB。
// 正式素材（assets/runtime）目前沒有檔案，交付後以「首屏會載入的檔案」為準追加到下面清單。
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

test('assets/runtime 下的檔案不得有超過單檔 2 MB 的圖（首屏預算保護）', () => {
  const dir = path.join(ROOT, 'assets', 'runtime');
  if (!fs.existsSync(dir)) return;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(dir).filter((x) => /\.(png|webp|jpg)$/.test(x))) assert.ok(fs.statSync(f).size <= 2 * 1024 * 1024, f);
});

test('未交付的音檔不算首屏：audio-catalog 狀態為等待外部交付的檔案不會被請求', () => {
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/audio-catalog.json'), 'utf8'));
  const pending = [...cat.sfx, ...cat.music].filter((e) => !fs.existsSync(path.join(ROOT, e.runtime)));
  assert.ok(pending.every((e) => e.status === '\u7b49\u5f85\u5916\u90e8\u4ea4\u4ed8'), '檔案不存在的項目都必須標為等待外部交付，否則執行時會 404');
});
