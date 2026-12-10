// 《無盡之戰》?v= 的唯一來源。
// index.html 以一般 <script> 載入本檔（和 index.html 一樣不帶 ?v=）；本檔在任何模組載入前寫入
// import map、樣式表、modulepreload 與入口模組，全部使用同一個版本鍵。
// 各模組之間的 import 一律寫成不帶 ?v= 的相對路徑，由 import map 統一補上版本。
// 新增或刪除 js 檔時必須同步更新下面的清單；tools/module-version.test.mjs 會比對磁碟上的檔案。
(function (g) {
  const VERSION = '20261210s1';
  const THREE_REV = 'r170';

  // 首屏（標題、選關、劇情）就需要的模組：預先載入
  const BOOT_MODULES = [
    'main.js',
    'core/build.js',
    'core/flags.js',
    'core/save.js',
    'core/orientation.js',
    'core/motion.js',
    'core/screens.js',
    'core/loader.js',
    'core/dev.js',
    'ui/strings.js',
    'ui/menus.js',
    'world/levels.js',
  ];
  // 進入戰鬥才載入（選關畫面閒置時預取）
  const GAME_MODULES = [
    'core/game.js',
    'core/loop.js',
    'core/renderer.js',
    'core/camera.js',
    'core/input.js',
    'ui/hud.js',
    'combat/tuning.js',
    'combat/rules.js',
    'combat/session.js',
    'actors/meshes.js',
    'actors/party.js',
    'actors/enemies.js',
    'actors/boss.js',
    'fx/fx.js',
    'world/greybox.js',
    'world/greybox-layout.js',
  ];
  const STYLES = ['css/base.css', 'css/ui/hud.css'];

  const withV = (path, v) => `${path}?v=${v}`;
  function importMap() {
    const imports = { three: withV('./vendor/three/three.module.min.js', THREE_REV) };
    for (const m of [...BOOT_MODULES, ...GAME_MODULES]) imports[`./js/${m}`] = withV(`./js/${m}`, VERSION);
    return { imports };
  }

  g.EW_BUILD = Object.freeze({ VERSION, THREE_REV, BOOT_MODULES, GAME_MODULES, STYLES, importMap, withV });

  const d = g.document;
  if (!d || !d.currentScript) return; // Node 測試只讀清單
  const head = d.head;
  const map = d.createElement('script');
  map.type = 'importmap';
  map.textContent = JSON.stringify(importMap());
  head.appendChild(map);
  for (const href of STYLES) {
    const l = d.createElement('link');
    l.rel = 'stylesheet';
    l.href = withV(href, VERSION);
    head.appendChild(l);
  }
  for (const m of BOOT_MODULES) {
    const l = d.createElement('link');
    l.rel = 'modulepreload';
    l.href = withV(`js/${m}`, VERSION);
    head.appendChild(l);
  }
  const entry = d.createElement('script');
  entry.type = 'module';
  entry.src = withV('js/main.js', VERSION);
  head.appendChild(entry);
})(globalThis);
