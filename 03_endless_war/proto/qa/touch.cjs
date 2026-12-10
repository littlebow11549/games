// 觸控操作驗證：用 CDP 觸控事件拖曳左側搖桿、點右側按鈕（含多指同時操作）。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/proto/qa/touch.cjs [--out <資料夾>]；任一項未通過時結束碼 1。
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
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__proto && window.__proto.state().frames > 5);
  const cdp = await ctx.newCDPSession(page);
  const S = () => page.evaluate(() => window.__proto.state());
  const wait = (ms) => page.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p.x, y: p.y, id: p.id, radiusX: 4, radiusY: 4, force: 1 })) });
  const center = async (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const results = [];
  const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };

  // 1. 左側搖桿往右拖
  let s0 = await S();
  await touch('touchStart', [{ x: 150, y: 300, id: 1 }]);
  for (let i = 1; i <= 5; i++) { await touch('touchMove', [{ x: 150 + i * 12, y: 300, id: 1 }]); await wait(30); }
  await wait(700);
  await page.screenshot({ path: OUT + '/touch_01_joystick.png' });
  await touch('touchEnd', []);
  let s1 = await S();
  check('搖桿往右拖 → 角色往右移動', s1.player.x - s0.player.x > 1.5, `x ${s0.player.x} → ${s1.player.x}`);
  // 2. 搖桿往上拖（畫面上方 = 北 = -z）
  s0 = s1;
  await touch('touchStart', [{ x: 150, y: 300, id: 2 }]);
  for (let i = 1; i <= 5; i++) { await touch('touchMove', [{ x: 150, y: 300 - i * 12, id: 2 }]); await wait(30); }
  await wait(500);
  await touch('touchEnd', []);
  s1 = await S();
  check('搖桿往上拖 → 角色往畫面上方移動', s0.player.z - s1.player.z > 1.0, `z ${s0.player.z} → ${s1.player.z}`);
  // 3. 點普攻
  const btns = { atk: await center('.btn.atk'), dodge: await center('.btn.dodge'), skill: await center('.btn.skill'), swap: await center('.btn.swap'), ult: await center('.btn.ult') };
  s0 = await S();
  await touch('touchStart', [{ ...btns.atk, id: 3 }]); await wait(120); await touch('touchEnd', []); await wait(200);
  s1 = await S();
  check('點普攻按鈕 → 出招', s1.stats.attacks > s0.stats.attacks, `attacks ${s0.stats.attacks} → ${s1.stats.attacks}`);
  // 4. 按住普攻 → 連打
  s0 = s1;
  await touch('touchStart', [{ ...btns.atk, id: 4 }]); await wait(1200); await touch('touchEnd', []); await wait(100);
  s1 = await S();
  check('按住普攻 → 連打', s1.stats.attacks - s0.stats.attacks >= 3, `attacks +${s1.stats.attacks - s0.stats.attacks}`);
  // 5. 技能、閃避
  s0 = s1;
  await touch('touchStart', [{ ...btns.skill, id: 5 }]); await wait(100); await touch('touchEnd', []); await wait(600);
  await touch('touchStart', [{ ...btns.dodge, id: 6 }]); await wait(100); await touch('touchEnd', []); await wait(400);
  s1 = await S();
  check('點技能按鈕 → 放技能', s1.stats.skills > s0.stats.skills, `skills ${s0.stats.skills} → ${s1.stats.skills}`);
  check('點閃避按鈕 → 閃避', s1.stats.dodges > s0.stats.dodges, `dodges ${s0.stats.dodges} → ${s1.stats.dodges}`);
  // 6. 切換按鈕與頭像
  s0 = s1;
  await touch('touchStart', [{ ...btns.swap, id: 7 }]); await wait(100); await touch('touchEnd', []); await wait(1000);
  s1 = await S();
  check('點切換按鈕 → 換下一位', s1.activeIndex !== s0.activeIndex, `${s0.active} → ${s1.active}`);
  const pm3 = await center('.pm[data-i="2"]');
  await touch('touchStart', [{ ...pm3, id: 8 }]); await wait(100); await touch('touchEnd', []); await wait(300);
  const s2 = await S();
  check('點左上白芷頭像 → 切到白芷', s2.active === 'baizhi', `${s1.active} → ${s2.active}`);
  // 7. 多指：左手拖搖桿同時右手按住普攻
  s0 = await S();
  await touch('touchStart', [{ x: 150, y: 300, id: 10 }]);
  await touch('touchMove', [{ x: 210, y: 300, id: 10 }]);
  await touch('touchStart', [{ x: 210, y: 300, id: 10 }, { ...btns.atk, id: 11 }]);
  await wait(900);
  await page.screenshot({ path: OUT + '/touch_02_multitouch.png' });
  await touch('touchEnd', [{ x: 210, y: 300, id: 10 }]);
  await touch('touchEnd', []);
  await wait(150);
  s1 = await S();
  check('雙手同時：移動＋普攻', s1.player.x - s0.player.x > 0.5 && s1.stats.attacks > s0.stats.attacks, `dx ${(s1.player.x - s0.player.x).toFixed(2)}, attacks +${s1.stats.attacks - s0.stats.attacks}`);
  // 8. 說明面板（? 按鈕）
  const help = await center('#btn-help');
  await touch('touchStart', [{ ...help, id: 12 }]); await wait(80); await touch('touchEnd', []); await wait(300);
  const helpOpen = await page.evaluate(() => !document.getElementById('help').hidden);
  await page.screenshot({ path: OUT + '/touch_03_help.png' });
  check('點 ? → 開啟操作說明', helpOpen, '');
  await page.click('#help [data-cmd="close"]'); await wait(200);
  const helpClosed = await page.evaluate(() => document.getElementById('help').hidden);
  check('說明面板「繼續」→ 關閉', helpClosed, '');
  // 9. 直式提示
  await page.setViewportSize({ width: 390, height: 844 }); await wait(400);
  const rotateShown = await page.evaluate(() => getComputedStyle(document.getElementById('rotate')).display !== 'none');
  await page.screenshot({ path: OUT + '/touch_04_portrait_gate.png' });
  check('直式 → 顯示「請轉橫式」', rotateShown, '');
  console.log('console errors', errors.length, errors.slice(0, 3));
  require('fs').writeFileSync(OUT + '/touch_results.json', JSON.stringify({ results, errors }, null, 1));
  await browser.close();
  srv.close();
  const ok = results.every((r) => r.ok) && errors.length === 0;
  console.log(ok ? 'TOUCH PASS' : 'TOUCH FAIL', `${results.filter((r) => r.ok).length}/${results.length}`);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
