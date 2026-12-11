// 《無盡之戰》?v= 的唯一來源（全專案只有這裡出現版本字串）。
// index.html 以一般 <script> 載入本檔（不帶 ?v=）。本檔寫入 import map、樣式表與入口模組，
// 全部使用同一個版本鍵；各模組之間的 import 一律寫不帶 ?v= 的相對路徑，由 import map 補上。
// 新增或刪除 js 檔時必須同步更新 MODULES；tools/tests/version.test.mjs 會比對磁碟上的檔案。
(function (g) {
  const VERSION = '20261211b1';
  const MODULES = [
    'main.js',
    'core/config.js', 'core/assets.js', 'core/data.js', 'core/save.js', 'core/i18n.js', 'core/audio.js', 'core/orientation.js', 'core/camera.js', 'core/input.js', 'core/dev.js', 'core/game.js',
    'world/dungeon.js', 'world/greybox.js',
    'combat/shapes.js', 'combat/fx.js', 'combat/proj.js', 'combat/difficulty.js', 'combat/blessings.js', 'combat/bless-fx.js', 'combat/overdrive.js', 'combat/summon.js', 'combat/foes.js', 'combat/party.js', 'combat/stage.js',
    'ui/limiter.js', 'ui/presentation.js', 'ui/settings.js', 'ui/hud.js',
  ];
  g.EW = { VERSION, MODULES, THREE_REV: 'r170' };
  if (typeof document === 'undefined') return;
  const here = new URL(document.currentScript.src);
  const jsBase = new URL('./', here);
  const root = new URL('../', jsBase);
  const imports = { three: new URL(`vendor/three/three.module.min.js?v=${VERSION}`, root).href };
  for (const m of MODULES) { const u = new URL(m, jsBase).href; imports[u] = `${u}?v=${VERSION}`; }
  document.write(`<script type="importmap">${JSON.stringify({ imports })}<\/script>`);
  document.write(`<link rel="stylesheet" href="${new URL('css/game.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="modulepreload" href="${imports[new URL('main.js', jsBase).href]}">`);
  document.write(`<script type="module">import(${JSON.stringify(new URL('main.js', jsBase).href)});<\/script>`);
})(globalThis);
