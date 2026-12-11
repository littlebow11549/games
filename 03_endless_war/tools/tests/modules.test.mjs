// 模組可以 import（不碰 DOM、沒有循環錯誤），且版本字串全專案唯一。
import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, jsFiles } from './helpers.mjs';

await import('../../js/version.js');
const EW = globalThis.EW;

test('version.js 的模組清單等於磁碟上的 js 檔', () => {
  const disk = jsFiles().filter((f) => f !== 'version.js').sort();
  assert.deepEqual([...EW.MODULES].sort(), disk);
});

test('所有模組都能在 node 載入', async () => {
  for (const m of EW.MODULES) {
    if (m === 'main.js') continue; // 入口會讀 location 與 DOM，由 Playwright 冒煙測試覆蓋
    await assert.doesNotReject(import(path.join(ROOT, 'js', m)), m);
  }
});

test('?v= 只出現在 version.js，版本字串全專案唯一', () => {
  const VERSION = EW.VERSION;
  assert.match(VERSION, /^\d{8}[a-z]\d$/);
  const files = [path.join(ROOT, 'index.html'), path.join(ROOT, 'css', 'game.css'), ...jsFiles().map((f) => path.join(ROOT, 'js', f))];
  let verHits = 0;
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    const rel = path.relative(ROOT, f);
    if (rel !== 'js/version.js') {
      assert.ok(!s.includes(VERSION), `${rel} 不可寫死版本字串`);
      assert.ok(!/\?v=\d/.test(s), `${rel} 不可寫死 ?v=<數字>`);
    }
    verHits += s.split(VERSION).length - 1;
  }
  assert.equal(verHits, 1, '版本字串只能在 version.js 定義一次');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(/<script src="js\/version\.js"><\/script>/.test(html), 'index.html 以不帶 ?v= 的 script 載入 version.js');
});

test('模組之間的 import 不帶 ?v=，且指向存在的檔案或 three', () => {
  for (const f of jsFiles()) {
    const s = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
    for (const m of s.matchAll(/from\s+'([^']+)'/g)) {
      const spec = m[1];
      assert.ok(!spec.includes('?'), `${f}: ${spec}`);
      if (spec === 'three') continue;
      assert.ok(fs.existsSync(path.resolve(ROOT, 'js', path.dirname(f), spec)), `${f}: 找不到 ${spec}`);
    }
  }
});

test('單檔不超過 800 行', () => {
  for (const f of jsFiles()) assert.ok(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').length <= 800, f);
});
