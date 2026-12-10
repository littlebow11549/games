// 死亡與重來：進戰鬥房後不反擊，等小隊全滅，再按 R 從本房重來。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/proto/qa/death.cjs [--out <資料夾>]；未通過時結束碼 1。
const { chromium } = require('playwright');
const os = require('os');
const path = require('path');
const serve = require('./serve.cjs');
const argOut = process.argv.indexOf('--out');
const OUT = argOut > 0 ? process.argv[argOut + 1] : path.join(os.tmpdir(), 'endless-proto-qa');
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__proto && window.__proto.state().frames > 5);
  const S = () => page.evaluate(() => window.__proto.state());
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__proto.state().player.x > 21, null, { timeout: 20000 });
  await page.keyboard.up('KeyD');
  let s = await S();
  console.log('in combat:', s.phase, 'checkpoint', s.checkpoint);
  const t0 = Date.now();
  let downs = [];
  while (Date.now() - t0 < 150000) {
    s = await S();
    const d = s.party.filter((m) => !m.alive).map((m) => m.id).join(',');
    if (d !== downs[downs.length - 1]) { downs.push(d); console.log(((Date.now() - t0) / 1000).toFixed(1) + 's down:', d || '-', 'active', s.active); }
    if (s.phase === 'dead') break;
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + '/19_wipe_overlay.png' });
  const wiped = s.phase === 'dead' && await page.evaluate(() => !document.getElementById('overlay').hidden);
  console.log('phase', s.phase, 'overlay shown', wiped);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(600);
  s = await S();
  console.log('after R:', s.phase, 'checkpoint', s.checkpoint, 'party', s.party.map((m) => `${m.id}:${m.hp}/${m.max}:${m.alive}`).join(' '), 'player', s.player.x, s.player.z, 'doors', JSON.stringify(s.doors), 'cores', s.enemies.filter((e) => e.type === 'core').length);
  await page.screenshot({ path: OUT + '/20_after_restart.png' });
  console.log('console errors', errors.length);
  await browser.close();
  srv.close();
  const restarted = s.phase === 'toCombat' && s.checkpoint === 1 && s.party.every((m) => m.alive && m.hp === m.max) && s.enemies.filter((e) => e.type === 'core').length === 2;
  const ok = wiped && restarted && errors.length === 0;
  console.log(ok ? 'DEATH PASS' : 'DEATH FAIL', { wiped, restarted, errors: errors.length });
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
