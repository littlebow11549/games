// 死亡與重來：進戰鬥房後不反擊，等小隊全滅，再按 R 從本房重來。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/proto/qa/death.cjs [--view 390x844|844x390] [--out <資料夾>]；未通過時結束碼 1。
// 橫式時：全滅畫面要被直式閘門擋下，轉回直式才看得到並重來，重來後轉回橫式繼續戰鬥。
const Q = require('./common.cjs');
const { OUT, TAG } = Q;
(async () => {
  const run = await Q.open();
  const { page, errors, S } = run;
  await Q.beginRun(page);
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__proto.state().player.x > 21, null, { timeout: 20000 });
  await page.keyboard.up('KeyD');
  let s = await S();
  console.log('in combat:', s.phase, 'checkpoint', s.checkpoint, 'portrait', s.portrait, 'gate', s.gate);
  const combatClear = s.gate === false && s.portrait === !Q.LAND;
  const t0 = Date.now();
  const downs = [];
  while (Date.now() - t0 < 150000) {
    s = await S();
    const d = s.party.filter((m) => !m.alive).map((m) => m.id).join(',');
    if (d !== downs[downs.length - 1]) { downs.push(d); console.log(((Date.now() - t0) / 1000).toFixed(1) + 's down:', d || '-', 'active', s.active); }
    if (s.phase === 'dead') break;
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${TAG}19_wipe.png` });
  const wiped = s.phase === 'dead';
  // 全滅畫面屬於非戰鬥畫面：橫拿擋下
  let gate = { blockedInLandscape: null, visibleInPortrait: null };
  if (Q.LAND) gate.blockedInLandscape = await Q.gateOn(page);
  else { await Q.setView(page, Q.LANDSCAPE); gate.blockedInLandscape = await Q.gateOn(page); await page.screenshot({ path: `${OUT}/${TAG}19b_wipe_landscape_gate.png` }); }
  await Q.setView(page, Q.PORTRAIT);
  gate.visibleInPortrait = !(await Q.gateOn(page)) && await page.evaluate(() => !document.getElementById('overlay').hidden);
  await page.screenshot({ path: `${OUT}/${TAG}19c_wipe_overlay_portrait.png` });
  console.log('phase', s.phase, 'gate', JSON.stringify(gate));
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(600);
  if (Q.LAND) await Q.setView(page, Q.LANDSCAPE);
  s = await S();
  console.log('after R:', s.phase, 'checkpoint', s.checkpoint, 'portrait', s.portrait, 'gate', s.gate, 'party', s.party.map((m) => `${m.id}:${m.hp}/${m.max}:${m.alive}`).join(' '), 'player', s.player.x, s.player.z, 'doors', JSON.stringify(s.doors), 'cores', s.enemies.filter((e) => e.type === 'core').length);
  await page.screenshot({ path: `${OUT}/${TAG}20_after_restart.png` });
  const reloaded = await page.evaluate(() => !window.__qaBoot);
  console.log('console errors', errors.length, errors.slice(0, 3));
  await run.close();
  const restarted = s.phase === 'toCombat' && s.checkpoint === 1 && s.gate === false && s.portrait === !Q.LAND
    && s.party.every((m) => m.alive && m.hp === m.max) && s.enemies.filter((e) => e.type === 'core').length === 2;
  const ok = combatClear && wiped && gate.blockedInLandscape && gate.visibleInPortrait && restarted && !reloaded && errors.length === 0;
  console.log(ok ? 'DEATH PASS' : 'DEATH FAIL', `${Q.VIEW.width}x${Q.VIEW.height}`, { combatClear, wiped, ...gate, restarted, reloaded, errors: errors.length });
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
