// 巨獸決戰灰模冒煙＋截圖：844×390 橫式、dsf 2。?dev=all 進 __dev.kaiju(1)，截對拼／出招選擇／防禦箭頭，console 0 錯誤。
// 用法：NODE_PATH=$(npm root -g) node tools/qa/kaiju-smoke.cjs [--out <dir>]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const oi = process.argv.indexOf('--out');
const OUT = oi > 0 ? process.argv[oi + 1] : '/tmp/claude-0/s/037063657405/scratchpad/kaiju';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const NOISE = /GL Driver Message|GPU stall|swiftshader/i;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await new Promise((res) => { const s = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end('404'); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, () => res(s)); });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400 && !/\.(mp3|ogg|webm)/.test(r.url())) errs.push(`HTTP ${r.status()} ${r.url()}`); });
  await page.goto(`http://localhost:${srv.address().port}/index.html?dev=all`);
  await page.waitForSelector('html[data-ready="1"]', { timeout: 30000 });
  await page.evaluate(() => __dev.kaiju(1, { seed: 5 }));
  const ui = () => page.evaluate(() => __dev.kaijuState());
  const until = async (name, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await ui(); if (s?.ui === name) return s; await page.waitForTimeout(40); } throw new Error('timeout ' + name + ' ' + JSON.stringify(await ui())); };
  await until('clash');
  // 分布圖：把本回合全部點擊區同時顯示，檢查散布範圍與避讓（HUD 與左下支援鈕）
  await page.addStyleTag({ content: '#kj .tg{display:block!important;animation:none!important}', }).then(async (h) => { await page.waitForTimeout(100); await page.screenshot({ path: path.join(OUT, '1-clash-v2-spread.png') }); await h.evaluate((n) => n.remove()); });
  for (let g = 0; g < 300; g++) { if (await page.evaluate(() => document.querySelectorAll('#kj .tg.on').length) >= 4) break; await page.waitForTimeout(30); }
  await page.screenshot({ path: path.join(OUT, '1-clash-v2.png') });
  // 機器人玩家：收縮圈到中心附近就點（模擬約 55% 準度，讓 CPU 也會贏）
  await page.evaluate(() => { setInterval(() => { for (const e of document.querySelectorAll('#kj .tg.on:not(.fake)')) { if (!e.dataset.c) { e.dataset.c = 1; if (Math.random() < 0.9) setTimeout(() => e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), 120); } } }, 30); });
  let s;
  const flow = { choose: false, defend: false };
  for (let g = 0; g < 400 && !(flow.choose && flow.defend); g++) {
    s = await page.evaluate(() => __dev.kaijuState());
    if (s.ui === 'choose' && !flow.choose) { await page.screenshot({ path: path.join(OUT, '2-choose.png') }); flow.choose = true; await page.keyboard.press('2'); }
    else if (s.ui === 'defend' && !flow.defend) { await page.waitForTimeout(80); await page.screenshot({ path: path.join(OUT, '3-defend.png') }); flow.defend = true; await page.keyboard.press('ArrowUp'); }
    else if (s.ui === 'clash') { /* CPU 贏時才會到 defend：讓對拼自然結束 */ await page.waitForTimeout(200); }
    else await page.waitForTimeout(100);
  }
  const snap = await ui();
  console.log(JSON.stringify({ flow, snap, errs }));
  await browser.close(); srv.close();
  if (errs.length || !flow.choose || !flow.defend) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
