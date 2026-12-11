// 垂直切片冒煙測試：390×844 直式進 1-1、1-2，打 6 秒、跳首領、截圖；console 0 錯誤、無 404、首屏載入量 ≤ 5 MB。
// 用法：NODE_PATH=$(npm root -g) node tools/qa/slice-smoke.cjs [--out <dir>]
// 啟動方式照 game-workflow SKILL 第 2 節：自帶靜態伺服器，用軟體 WebGL。軟體 WebGL 的幀時間不是效能證據。
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const outArg = process.argv.indexOf('--out');
const OUT = outArg > 0 ? process.argv[outArg + 1] : '/tmp/claude-0/s/037063657405/scratchpad/slice';
const BUDGET = 5 * 1024 * 1024;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
const NOISE = /GL Driver Message|GPU stall|swiftshader/i;

function serve() {
  return new Promise((res) => {
    const s = http.createServer((q, r) => {
      const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end('404'); }
      r.writeHead(200, { 'content-type': MIME[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
    }).listen(0, () => res(s));
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(); const base = `http://localhost:${srv.address().port}`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const problems = []; const report = { stages: {} };
  for (const stage of ['1-1', '1-2']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    let bytes = 0; const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url()}`); });
    page.on('requestfinished', async (rq) => { try { bytes += (await rq.sizes()).responseBodySize; } catch { /* 略過 */ } });
    await page.goto(`${base}/index.html?dev=all`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    const firstScreenBytes = bytes;
    const ver = await page.evaluate(() => __dev.state().version);
    await page.evaluate((s) => __dev.start(s), stage);
    await page.evaluate(() => { __dev.god(true); __dev.goto(__dev.state().stage === '1-1' ? 'plaza' : 'street'); });
    // 打 6 秒：往前走並連按普攻／技能／閃避，中途切換隊員
    const t0 = Date.now(); let n = 0;
    await page.keyboard.down('w');
    while (Date.now() - t0 < 6000) {
      await page.keyboard.press('j'); if (n % 4 === 0) await page.keyboard.press('k'); if (n % 7 === 3) await page.keyboard.press('Space'); if (n === 12) await page.keyboard.press('Tab');
      await page.waitForTimeout(150); n++;
    }
    await page.keyboard.up('w');
    const play = await page.evaluate(() => __dev.state());
    await page.screenshot({ path: path.join(OUT, `${stage}-play.png`) });
    await page.evaluate(() => { __dev.fill(); __dev.jumpToBoss(); });
    await page.waitForTimeout(1500);
    const t1 = Date.now();
    await page.keyboard.down('d');
    while (Date.now() - t1 < 4000) { await page.keyboard.press('j'); await page.waitForTimeout(150); }
    await page.keyboard.up('d');
    const boss = await page.evaluate(() => __dev.state());
    await page.screenshot({ path: path.join(OUT, `${stage}-boss.png`) });
    const info = await page.evaluate(() => ({ drawCalls: __game.stats.maxDrawCalls }));
    report.stages[stage] = { ver, firstScreenBytes, totalBytes: bytes, play: { room: play.room, enemies: play.enemies, meter: play.meter, pres: play.pres }, boss: { room: boss.room, boss: boss.boss, core: boss.core, fighting: boss.fighting, hero: boss.hero }, errs, ...info };
    if (errs.length) problems.push(`${stage}: console/網路錯誤 ${errs.length} 則：${errs[0]}`);
    if (firstScreenBytes > BUDGET) problems.push(`${stage}: 首屏 ${firstScreenBytes} B 超過預算`);
    if (!boss.boss && !boss.core) problems.push(`${stage}: 跳首領後沒有首領`);
    await page.close();
  }
  // 正式入口（非評測）：選單、1-2 鎖定、簡報後出擊
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    const menu = await page.evaluate(() => ({ menu: !document.querySelector('#menu').hidden, lock12: document.querySelector('[data-stage="1-2"]').disabled, dev: typeof window.__dev }));
    await page.click('[data-stage="1-1"]'); await page.waitForTimeout(500);
    const brief = await page.evaluate(() => !document.querySelector('#overlay').hidden);
    await page.click('.ov-actions button'); await page.waitForTimeout(1500);
    const after = await page.evaluate(() => document.querySelector('#overlay').hidden);
    await page.screenshot({ path: path.join(OUT, 'normal-entry.png') });
    report.normalEntry = { ...menu, brief, started: after, errs };
    if (!menu.menu || !menu.lock12 || menu.dev !== 'undefined' || !brief || !after || errs.length) problems.push(`正式入口異常 ${JSON.stringify(report.normalEntry)}`);
    await page.close();
  }
  await browser.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'slice-smoke.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  if (problems.length) { console.error('FAIL\n' + problems.join('\n')); process.exit(1); }
  console.log('PASS slice-smoke');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
