// 實機畫面巡檢：截下整條流程的畫面，交給遊戲總監審（GAME_DEV_PROCESS 鐵則第 21 條）。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/tools/qa/screen-tour.cjs <輸出資料夾>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.resolve(process.argv[2] || 'screen-tour');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (q.url.split('?')[0].endsWith('/')) f = path.join(f, 'index.html'); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise((r) => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/?dev=all`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => errs.push(e.message));
  const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${n}.png` }); };
  const ev = (f) => p.evaluate(f);
  await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); await p.waitForTimeout(800);
  // 主選單（OP 背景）→ 設定 → 開始遊戲 → 世界地圖 → 第 1 區作戰簡報
  await shot('00_main_menu'); await p.click('#title-settings'); await shot('02_settings'); await ev(() => __game.hud.closeOverlay());
  await p.click('#title-start'); await shot('00b_worldmap'); await p.click('#worldmap .wm-node[data-zone="2"]', { force: true }); await shot('00c_worldmap_locked_hint');
  await p.click('#worldmap .wm-node[data-zone="1"]'); await shot('01_title');
  await ev(() => __dev.story('1-1')); await p.waitForSelector('#story'); await shot('03_story'); await p.click('#story .st-skip').catch(() => {});
  await ev(() => { const el = document.querySelector('#loading'); const [a, l] = el.querySelectorAll('img'); a.src = 'assets/runtime/bg/bg_loading.webp'; l.src = 'assets/runtime/ui/ui_logo_title.webp'; document.querySelector('#ld-title').textContent = '進入末世都市'; el.querySelector('.ld-bar i').style.width = '60%'; document.querySelector('#ld-pct').textContent = '60%'; el.hidden = false; });
  await shot('04_loading'); await ev(() => { document.querySelector('#loading').hidden = true; });
  await ev(() => __game.startStage('1-1')); await shot('05_briefing'); await ev(() => __dev.skipDialog());
  await p.waitForTimeout(800); await shot('06_combat_hud'); await p.click('#btn-help'); await shot('07_pause'); await ev(() => __game.hud.closeOverlay());
  await ev(() => __game.stage.offerBlessing(Object.values(__game.stage.map.byId)[1])); await shot('08_blessing'); await ev(() => __game.hud.closeOverlay());
  await ev(() => __dev.start('1-2')); await ev(() => __dev.god(true)); await ev(() => __dev.jumpToBoss()); await p.waitForTimeout(1500); await ev(() => __dev.skipDialog()); await shot('09_boss');
  await ev(() => __game.stage.complete()); await shot('10_victory'); await ev(() => __game.toMenu());
  await ev(() => __dev.start('1-1')); await ev(() => __game.stage.onWipe()); await shot('11_defeat'); await ev(() => __game.toMenu());
  await p.setViewportSize({ width: 844, height: 390 }); await ev(() => __dev.start('1-1')); await ev(() => __dev.skipDialog()); await shot('12_combat_landscape');
  await p.click('#btn-help'); await shot('12e_pause_landscape'); await ev(() => __game.hud.closeOverlay()); await ev(() => __game.stage.complete()); await shot('12f_victory_landscape');
  await ev(() => __game.toMenu()); await shot('12b_brief_landscape'); await p.click('#menu-back'); await shot('12c_worldmap_landscape'); await p.click('#wm-back'); await shot('12d_main_menu_landscape');
  await ev(() => __dev.kaiju(1)); await p.waitForTimeout(2500); await shot('13_kaiju_clash'); await p.waitForTimeout(5500); await shot('14_kaiju_after');
  console.log(JSON.stringify({ out: OUT, errors: errs })); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
