// 戰鬥中旋轉：在戰鬥房邊打邊在直式 390x844 與橫式 844x390 之間來回轉 6 次，
// 檢查不重載、不丟進度（階段、存檔點、時間、核心數）、戰鬥中不被閘門擋、畫布跟著重設、角色仍在畫面內。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/proto/qa/rotate.cjs [--out <資料夾>]；未通過時結束碼 1。
const fs = require('fs');
const Q = require('./common.cjs');
const { OUT } = Q;
(async () => {
  const run = await Q.open();
  const { page, errors, S } = run;
  const wait = (ms) => page.waitForTimeout(ms);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__proto.state().phase === 'start', null, { timeout: 5000 });
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__proto.state().player.x > 19, null, { timeout: 20000 });
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyJ');
  await wait(800);
  const rows = [];
  let prev = await S();
  const views = [Q.LANDSCAPE, Q.PORTRAIT, Q.LANDSCAPE, Q.PORTRAIT, Q.LANDSCAPE, Q.PORTRAIT];
  for (let i = 0; i < views.length; i++) {
    const v = views[i];
    await page.keyboard.down(i % 2 ? 'KeyW' : 'KeyS');
    await Q.setView(page, v, 500);
    await page.keyboard.up(i % 2 ? 'KeyW' : 'KeyS');
    const s = await S();
    const info = await page.evaluate(() => {
      const c = document.getElementById('view'), st = window.__proto.state();
      const p = window.__proto.project(st.player.x, 0.9, st.player.z);
      return { cw: c.clientWidth, ch: c.clientHeight, iw: innerWidth, ih: innerHeight, px: Math.round(p.x), py: Math.round(p.y), boot: window.__qaBoot || null };
    });
    const port = v.height > v.width;
    const row = {
      to: `${v.width}x${v.height}`, phase: s.phase, checkpoint: s.checkpoint, portrait: s.portrait, gate: s.gate, rotations: s.rotations,
      time: s.time, frames: s.frames, cores: s.flags.cores, enemies: s.enemies.length, hp: s.party.map((m) => m.hp).join('/'), ...info,
    };
    row.ok = s.portrait === port && s.gate === false && !!info.boot
      && ['combat', 'clear', 'toBoss'].includes(s.phase) && s.checkpoint === prev.checkpoint
      && s.time > prev.time && s.frames > prev.frames && s.flags.cores >= prev.flags.cores
      && info.cw === v.width && info.ch === v.height
      && info.px > 20 && info.px < v.width - 20 && info.py > 60 && info.py < v.height * (port ? 0.72 : 0.85)
      && s.rotations === i + 1;
    rows.push(row);
    console.log(row.ok ? 'PASS' : 'FAIL', JSON.stringify(row));
    await page.screenshot({ path: `${OUT}/rotate_${String(i + 1).padStart(2, '0')}_${row.to}.png` });
    prev = s;
    await wait(700);
  }
  await page.keyboard.up('KeyJ');
  console.log('console errors', errors.length, errors.slice(0, 3));
  fs.writeFileSync(`${OUT}/rotate_results.json`, JSON.stringify({ rows, errors }, null, 1));
  await run.close();
  const ok = rows.every((r) => r.ok) && errors.length === 0;
  console.log(ok ? 'ROTATE PASS' : 'ROTATE FAIL', `${rows.filter((r) => r.ok).length}/${rows.length}`);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
