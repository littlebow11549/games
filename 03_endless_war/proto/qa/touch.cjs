// 觸控操作驗證：用 CDP 觸控事件拖曳左下搖桿、點右下按鈕（含多指同時操作），並檢查直式閘門。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/proto/qa/touch.cjs [--view 390x844|844x390] [--out <資料夾>]；任一項未通過時結束碼 1。
const fs = require('fs');
const Q = require('./common.cjs');
const { OUT, TAG } = Q;
(async () => {
  const run = await Q.open();
  const { page, ctx, errors, S } = run;
  const cdp = await ctx.newCDPSession(page);
  const wait = (ms) => page.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p.x, y: p.y, id: p.id, radiusX: 4, radiusY: 4, force: 1 })) });
  const tapAt = async (p, id) => { await touch('touchStart', [{ ...p, id }]); await wait(80); await touch('touchEnd', []); };
  const center = async (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const visible = (sel) => page.evaluate((s) => { const el = document.querySelector(s); return !!el && !el.hidden && getComputedStyle(el).display !== 'none'; }, sel);
  const results = [];
  const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };

  // 0. 開場說明（非戰鬥畫面）：橫拿擋下且按鍵無效，轉回直式後點「開始」
  await Q.setView(page, Q.LANDSCAPE);
  let blocked = await Q.gateOn(page);
  await page.keyboard.press('Enter'); await wait(200);
  let s0 = await S();
  await page.screenshot({ path: `${OUT}/${TAG}touch_00_intro_landscape_gate.png` });
  check('開場說明橫拿 → 顯示「請轉回直式」且按鍵被擋', blocked && s0.phase === 'intro', `gate=${blocked} phase=${s0.phase}`);
  await Q.setView(page, Q.PORTRAIT);
  blocked = await Q.gateOn(page);
  await page.screenshot({ path: `${OUT}/${TAG}touch_00b_intro_portrait.png` });
  await tapAt(await center('#intro [data-cmd="begin"]'), 1); await wait(300);
  s0 = await S();
  check('轉回直式 → 閘門消失，點「開始」進入起點', !blocked && s0.phase === 'start' && !(await visible('#intro')), `gate=${blocked} phase=${s0.phase}`);
  if (Q.LAND) await Q.setView(page, Q.LANDSCAPE);
  s0 = await S();
  check(`戰鬥中${Q.LAND ? '橫式' : '直式'}可玩（不擋）`, s0.gate === false && s0.portrait === !Q.LAND, `gate=${s0.gate} portrait=${s0.portrait}`);

  // 1. 搖桿往右拖（起點取搖桿提示圈中心）
  const joy = await center('#joy-hint');
  const drag = async (dx, dy, id, hold) => {
    await touch('touchStart', [{ ...joy, id }]);
    for (let i = 1; i <= 5; i++) { await touch('touchMove', [{ x: joy.x + dx * i / 5, y: joy.y + dy * i / 5, id }]); await wait(30); }
    await wait(hold);
  };
  await drag(60, 0, 2, 700);
  await page.screenshot({ path: `${OUT}/${TAG}touch_01_joystick.png` });
  await touch('touchEnd', []);
  let s1 = await S();
  check('搖桿往右拖 → 角色往右移動', s1.player.x - s0.player.x > 1.5, `x ${s0.player.x} → ${s1.player.x}`);
  // 2. 搖桿往上拖（畫面上方 = 北 = -z）
  s0 = s1;
  await drag(0, -60, 3, 500);
  await touch('touchEnd', []);
  s1 = await S();
  check('搖桿往上拖 → 角色往畫面上方移動', s0.player.z - s1.player.z > 1.0, `z ${s0.player.z} → ${s1.player.z}`);
  // 3. 點普攻
  const btns = { atk: await center('.btn.atk'), dodge: await center('.btn.dodge'), skill: await center('.btn.skill'), swap: await center('.btn.swap'), ult: await center('.btn.ult') };
  const vw = Q.VIEW.width, vh = Q.VIEW.height;
  const inThumb = Object.values(btns).every((b) => b.x > vw * (Q.LAND ? 0.6 : 0.4) && b.y > vh * (Q.LAND ? 0.4 : 0.7));
  check('按鈕都在右下拇指區', inThumb, JSON.stringify(btns));
  s0 = await S();
  await tapAt(btns.atk, 4); await wait(250);
  s1 = await S();
  check('點普攻按鈕 → 出招', s1.stats.attacks > s0.stats.attacks, `attacks ${s0.stats.attacks} → ${s1.stats.attacks}`);
  // 4. 按住普攻 → 連打
  s0 = s1;
  await touch('touchStart', [{ ...btns.atk, id: 5 }]); await wait(1200); await touch('touchEnd', []); await wait(100);
  s1 = await S();
  check('按住普攻 → 連打', s1.stats.attacks - s0.stats.attacks >= 3, `attacks +${s1.stats.attacks - s0.stats.attacks}`);
  // 5. 技能、閃避
  s0 = s1;
  await tapAt(btns.skill, 6); await wait(600);
  await tapAt(btns.dodge, 7); await wait(400);
  s1 = await S();
  check('點技能按鈕 → 放技能', s1.stats.skills > s0.stats.skills, `skills ${s0.stats.skills} → ${s1.stats.skills}`);
  check('點閃避按鈕 → 閃避', s1.stats.dodges > s0.stats.dodges, `dodges ${s0.stats.dodges} → ${s1.stats.dodges}`);
  // 6. 切換按鈕與頭像
  s0 = s1;
  await tapAt(btns.swap, 8); await wait(1000);
  s1 = await S();
  check('點切換按鈕 → 換下一位', s1.activeIndex !== s0.activeIndex, `${s0.active} → ${s1.active}`);
  await tapAt(await center('.pm[data-i="2"]'), 9); await wait(300);
  const s2 = await S();
  check('點白芷頭像 → 切到白芷', s2.active === 'baizhi', `${s1.active} → ${s2.active}`);
  // 7. 多指：左手拖搖桿同時右手按住普攻
  s0 = await S();
  await touch('touchStart', [{ ...joy, id: 10 }]);
  await touch('touchMove', [{ x: joy.x + 60, y: joy.y, id: 10 }]);
  await touch('touchStart', [{ x: joy.x + 60, y: joy.y, id: 10 }, { ...btns.atk, id: 11 }]);
  await wait(900);
  await page.screenshot({ path: `${OUT}/${TAG}touch_02_multitouch.png` });
  await touch('touchEnd', [{ x: joy.x + 60, y: joy.y, id: 10 }]);
  await touch('touchEnd', []);
  await wait(150);
  s1 = await S();
  check('雙手同時：移動＋普攻', s1.player.x - s0.player.x > 0.5 && s1.stats.attacks > s0.stats.attacks, `dx ${(s1.player.x - s0.player.x).toFixed(2)}, attacks +${s1.stats.attacks - s0.stats.attacks}`);
  // 8. 說明面板（? 按鈕）：說明只用直式，橫拿時被閘門擋下
  await tapAt(await center('#btn-help'), 12); await wait(300);
  const helpOpen = await page.evaluate(() => !document.getElementById('help').hidden);
  const helpBlocked = await Q.gateOn(page);
  await page.screenshot({ path: `${OUT}/${TAG}touch_03_help.png` });
  check(Q.LAND ? '橫式點 ? → 說明開啟但被「請轉回直式」擋下' : '直式點 ? → 開啟操作說明（不擋）', helpOpen && helpBlocked === Q.LAND, `help=${helpOpen} gate=${helpBlocked}`);
  if (Q.LAND) await Q.setView(page, Q.PORTRAIT);
  const helpReadable = (await visible('#help')) && !(await Q.gateOn(page));
  await tapAt(await center('#help [data-cmd="close"]'), 13); await wait(300);
  const helpClosed = await page.evaluate(() => document.getElementById('help').hidden);
  check('直式看得到說明，點「繼續」關閉', helpReadable && helpClosed, `readable=${helpReadable} closed=${helpClosed}`);
  // 9. 回到戰鬥後轉另一個方向仍可玩（戰鬥中不擋）
  await Q.setView(page, Q.LAND ? Q.PORTRAIT : Q.LANDSCAPE);
  s0 = await S();
  await page.screenshot({ path: `${OUT}/${TAG}touch_04_combat_other_orientation.png` });
  check('戰鬥中轉另一方向 → 不擋、可繼續', s0.gate === false && s0.portrait === Q.LAND, `gate=${s0.gate} portrait=${s0.portrait}`);
  const reloaded = await page.evaluate(() => !window.__qaBoot);
  check('全程沒有重載', !reloaded);
  console.log('console errors', errors.length, errors.slice(0, 3));
  fs.writeFileSync(`${OUT}/${TAG}touch_results.json`, JSON.stringify({ view: Q.VIEW, results, errors }, null, 1));
  await run.close();
  const ok = results.every((r) => r.ok) && errors.length === 0;
  console.log(ok ? 'TOUCH PASS' : 'TOUCH FAIL', `${Q.VIEW.width}x${Q.VIEW.height}`, `${results.filter((r) => r.ok).length}/${results.length}`);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
