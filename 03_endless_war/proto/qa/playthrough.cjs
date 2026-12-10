// 灰模實際試玩：用真實鍵盤輸入走完核心迴圈（不用 ?dev=all），沿途截圖並記錄 console。
// 用法：NODE_PATH=$(npm root -g) node 03_endless_war/proto/qa/playthrough.cjs [--view 390x844|844x390] [--out <資料夾>]
// 一律從直式開場說明開始；--view 橫式時進戰鬥前轉成橫式，全滅與結算畫面要轉回直式才能操作。
// 通過條件：走到「副本完成」、console 0 錯誤、角色沒有穿牆、召喚只能用一次、三人都有上場、非戰鬥畫面橫拿會擋下。未通過時結束碼 1。
const fs = require('fs');
const Q = require('./common.cjs');
const { OUT, TAG } = Q;
const LIMIT = 520000;

(async () => {
  const t0 = Date.now();
  const run = await Q.open();
  const { page } = run;
  const log = { view: Q.VIEW, errors: run.errors, warnings: run.warnings, shots: [], deaths: 0, events: [], gate: [] };
  const hist = [];
  let nanReported = false;
  const S = async () => {
    const st = await page.evaluate(() => window.__proto.state());
    hist.push(st); if (hist.length > 6) hist.shift();
    if (!st.player.inside) { log.outside = (log.outside || 0) + 1; if (log.outside === 1) console.log('OUTSIDE walkable area at', st.player); }
    const bad = st.player.x === null || st.player.z === null || st.enemies.some((e) => e.x === null || e.z === null) || st.boss.x === null;
    if (bad && !nanReported) { nanReported = true; log.nan = true; fs.writeFileSync(`${OUT}/${TAG}nan_hist.json`, JSON.stringify({ events: log.events, hist }, null, 1)); console.log('NaN detected'); }
    return st;
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const held = new Set();
  const elapsed = () => Date.now() - t0;
  async function keys(want) {
    for (const k of [...held]) if (!want.has(k)) { await page.keyboard.up(k); held.delete(k); }
    for (const k of want) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
  }
  function moveKeys(dx, dz, extra = []) {
    const want = new Set(extra);
    const l = Math.hypot(dx, dz);
    if (l > 0.01) {
      const nx = dx / l, nz = dz / l;
      if (nz < -0.38) want.add('KeyW'); if (nz > 0.38) want.add('KeyS');
      if (nx < -0.38) want.add('KeyA'); if (nx > 0.38) want.add('KeyD');
    }
    return want;
  }
  async function tap(k) { await page.keyboard.press(k); }
  async function shot(name) { const f = `${OUT}/${TAG}${name}.png`; await page.screenshot({ path: f }); log.shots.push(f); }
  const note = (s) => { log.events.push(`${(elapsed() / 1000).toFixed(1)}s ${s}`); console.log(log.events[log.events.length - 1]); };

  // 卡住偵測：一段時間沒移動就往側邊繞
  let lastPos = null, lastPosT = 0, side = null, sideT = 0;
  function steer(p, dx, dz) {
    const now = Date.now();
    if (side && now < sideT) return side;
    if (!lastPos || now - lastPosT > 700) {
      if (lastPos && Math.hypot(p.x - lastPos.x, p.z - lastPos.z) < 0.25 && Math.hypot(dx, dz) > 0.5) {
        const sgn = Math.random() < 0.5 ? 1 : -1;
        side = { x: -dz * sgn, z: dx * sgn }; sideT = now + 600;
        lastPos = { ...p }; lastPosT = now;
        return side;
      }
      lastPos = { ...p }; lastPosT = now;
    }
    side = null;
    return { x: dx, z: dz };
  }

  async function walkTo(x, z, tol = 0.7, maxMs = 12000) {
    const end = Date.now() + maxMs;
    while (Date.now() < end) {
      const s = await S();
      const dx = x - s.player.x, dz = z - s.player.z;
      if (Math.hypot(dx, dz) < tol) break;
      const d = steer(s.player, dx, dz);
      await keys(moveKeys(d.x, d.z));
      await wait(50);
    }
    await keys(new Set());
  }

  const RANGE = { weiyan: 1.5, shenting: 3.0, baizhi: 7.5 };
  const SKILL_RANGE = { weiyan: 6, shenting: 8, baizhi: 99 };
  let combatStartT = 0, teleShot = 0, lastSwitch = Date.now(), dodgedFor = null, fightShot = false;

  async function fight(until, maxMs, label) {
    const end = Date.now() + maxMs;
    while (Date.now() < end && elapsed() < LIMIT) {
      const s = await S();
      if (until(s)) { await keys(new Set()); return true; }
      if (s.phase === 'dead') {
        log.deaths++; note(`小隊全滅（第 ${log.deaths} 次），按 R 從 ${s.checkpoint} 號房重來`);
        await keys(new Set());
        if (log.deaths === 1) await shot('xx_wipe_overlay');
        const g = await Q.restartViaPortrait(page); if (Q.LAND) log.gate.push({ at: 'wipe', ...g });
        await wait(150);
        continue;
      }
      if (s.phase === 'awakening' || s.phase === 'done') { await keys(new Set()); await wait(100); continue; }
      if (s.phase === 'ambush' && s.flags.summonUsed && !s.summonActive && !log.summonRetest && s.enemies.some((e) => e.type === 'grunt' || e.type === 'shooter')) {
        await tap('KeyQ'); await wait(300);
        const r = await S();
        log.summonRetest = { pressedQAgain: true, summonActiveAfter: r.summonActive };
        note(`召喚用完後再按 Q：召喚體出現=${r.summonActive}（應為 false）`);
      }
      const p = s.player, me = s.party[s.activeIndex];
      const ratio = me.hp / me.max;
      // 合力技
      if (s.meter >= 100 && (s.phase === 'boss' || s.enemies.length >= 3)) { note('合力技（L）'); await tap('KeyL'); await wait(150); continue; }
      // 低血量切換到最健康的隊員；白芷技能好了就放治療區
      if (ratio < 0.35 && Date.now() - lastSwitch > 900) {
        let best = -1, br = 0;
        s.party.forEach((m, i) => { if (m.alive && i !== s.activeIndex && m.hp / m.max > br) { br = m.hp / m.max; best = i; } });
        if (best >= 0 && br > ratio + 0.15) { note(`低血量，切換到 ${s.party[best].id}（${best + 1}）`); await tap('Digit' + (best + 1)); lastSwitch = Date.now(); continue; }
      }
      const bz = s.party[2];
      const anyLow = s.party.some((m) => m.alive && m.hp / m.max < 0.6);
      if (anyLow && bz.alive && bz.skillCd === 0 && Date.now() - lastSwitch > 900 && (s.activeIndex === 2 || s.party[s.activeIndex].skillCd > 0)) {
        if (s.activeIndex !== 2) { await tap('Digit3'); lastSwitch = Date.now(); await wait(80); }
        note('白芷：治療區・淨化（K）'); await tap('KeyK'); continue;
      }
      // 定期輪替，讓三人都上場
      if (Date.now() - lastSwitch > 7000) { await tap('Tab'); lastSwitch = Date.now(); note('Tab 輪替隊員'); continue; }

      // 首領預警：放開普攻、往垂直方向跑，接近結束時閃避
      const boss = s.boss;
      if (s.phase === 'boss' && boss.state === 'tele') {
        if (teleShot < 2 && (boss.attack !== 'slam' || teleShot === 0)) { teleShot++; await shot(`13_boss_telegraph_${boss.attack}`); }
        const bx = p.x - boss.x, bz2 = p.z - boss.z, bl = Math.hypot(bx, bz2) || 1;
        const perp = { x: -bz2 / bl, z: bx / bl };
        const sgn = p.z > 0 ? -1 : 1;
        let mx = perp.x * sgn + (bx / bl) * 0.6, mz = perp.z * sgn + (bz2 / bl) * 0.6;
        if (p.x + mx * 3 < 46.5 || p.x + mx * 3 > 73.5) mx = -mx;
        if (p.z + mz * 3 < -10 || p.z + mz * 3 > 10) mz = -mz;
        const key = `${boss.attack}-${Math.round(boss.x)}-${Math.round(boss.z)}`;
        await keys(moveKeys(mx, mz));
        if (dodgedFor !== key) { await wait(260); dodgedFor = key; await tap('Space'); }
        await wait(60);
        continue;
      }
      // 選目標
      let list = s.enemies.filter((e) => e.type !== 'dummy');
      const tgts = list.map((e) => ({ ...e, r: e.type === 'core' ? 0.9 : 0.45 }));
      if (s.phase === 'boss' && (boss.state !== 'dormant' && boss.state !== 'down' && boss.state !== 'gone' && boss.state !== 'awaken')) tgts.push({ type: 'boss', x: boss.x, z: boss.z, r: 1.8 });
      if (!tgts.length) { await keys(new Set()); await wait(80); continue; }
      tgts.forEach((t) => { t.d = Math.hypot(t.x - p.x, t.z - p.z) - t.r; });
      tgts.sort((a, b) => a.d - b.d);
      let t = tgts[0];
      if (s.phase === 'combat' && t.d > 3) { const core = tgts.find((q) => q.type === 'core'); if (core) t = core; }
      const range = RANGE[me.id];
      if (me.skillCd === 0 && t.d < SKILL_RANGE[me.id] && !(me.id === 'baizhi' && !anyLow)) { await tap('KeyK'); note(`${me.id} 技能（K）`); }
      const dx = t.x - p.x, dz = t.z - p.z;
      if (s.phase === 'combat' && !fightShot && Date.now() - combatStartT > 4000 && (s.enemies.some((e) => e.state === 'windup' || e.state === 'aim') || Date.now() - combatStartT > 7000)) { fightShot = true; await shot('09_combat_fight'); }
      if (t.d > range) {
        const d = steer(p, dx, dz);
        await keys(moveKeys(d.x, d.z, t.d < range + 2.5 ? ['KeyJ'] : []));
      } else {
        // 在射程內：站定攻擊；首領太近時往後退一點
        const back = t.type === 'boss' && t.d < 1.0 && me.id !== 'weiyan';
        await keys(moveKeys(back ? -dx : 0, back ? -dz : 0, ['KeyJ']));
      }
      await wait(60);
    }
    await keys(new Set());
    return false;
  }

  await Q.beginRun(page);
  let s = await S();
  log.gate.push({ at: 'combat-start', blocked: await Q.gateOn(page), portrait: s.portrait });
  {
  // ---------- 1. 起點：移動、三人切換、普攻、技能、閃避 ----------
  note(`載入完成：phase=${s.phase}，操控 ${s.active}`);
  await shot('01_start_room');
  await walkTo(1.6, -2.5, 0.5);
  s = await S(); note(`移動後位置 (${s.player.x}, ${s.player.z})`);
  await shot('02_move');
  await keys(new Set(['KeyJ'])); await wait(500); await shot('03_weiyan_combo'); await wait(400); await keys(new Set());
  await tap('KeyK'); await wait(120); await shot('04_weiyan_flame_dash'); await wait(400);
  await walkTo(1.2, 0, 0.5);
  await tap('Digit2'); await wait(250);
  s = await S(); note(`按 2 → 操控 ${s.active}`); await shot('05_switch_shenting');
  await keys(new Set(['KeyJ'])); await wait(380); await shot('06_shenting_thrust'); await keys(new Set());
  await tap('KeyK'); await wait(90); await shot('07_shenting_chain'); await wait(400);
  await tap('Digit3'); await wait(250);
  s = await S(); note(`按 3 → 操控 ${s.active}`);
  await keys(new Set(['KeyJ'])); await wait(500); await keys(new Set());
  await tap('KeyK'); await wait(300); await shot('08_baizhi_heal_zone');
  await tap('Tab'); await wait(250);
  s = await S(); note(`按 Tab → 操控 ${s.active}`);
  await keys(new Set(['KeyS'])); await tap('Space'); await wait(80); await shot('08b_dodge'); await keys(new Set()); await wait(300);
  s = await S(); note(`閃避次數 ${s.stats.dodges}，技能次數 ${s.stats.skills}，切換次數 ${s.stats.switches}`);

  // ---------- 2. 戰鬥房 ----------
  await walkTo(10.5, 0, 0.8);
  await walkTo(16.5, 0, 0.8);
  await wait(200);
  s = await S(); note(`進入戰鬥房：phase=${s.phase}，門 d1=${s.doors.d1}，敵人 ${s.enemies.length}`);
  await shot('09a_combat_enter');
  combatStartT = Date.now();
  await fight((q) => q.phase === 'toBoss', 200000, 'combat');
  s = await S(); note(`戰鬥房淨空：phase=${s.phase}，核心 ${s.flags.cores}/2，門 d2=${s.doors.d2}，擊倒 ${s.stats.kills}`);
  // 灰模透視閘門：角色走到高柱後方，柱子應變半透明
  await walkTo(22, -0.5, 0.35);
  await wait(400);
  await shot('10_occlusion_behind_pillar');
  await walkTo(36, 0, 0.8);
  await walkTo(38.5, 0, 0.6);
  await shot('11_door_passage');
  }

  // ---------- 3. 首領房 ----------
  await walkTo(48.5, 0, 0.8);
  await wait(500);
  s = await S(); note(`進入首領房：phase=${s.phase}，門 d3=${s.doors.d3}，首領 ${s.boss.state}`);
  await shot('12_boss_intro');
  await wait(1200);
  await fight((q) => q.phase === 'awaken' || q.phase === 'awakening' || q.phase === 'ambush', 300000, 'boss');
  s = await S(); note(`首領倒下：phase=${s.phase}，首領 ${s.boss.state} hp=${s.boss.hp}`);
  await wait(500);
  await shot('14_boss_down');

  // ---------- 4. 喚醒 ----------
  s = await S();
  if (s.phase === 'awaken') {
    await walkTo(s.boss.x - 2.5, s.boss.z, 1.0);
    s = await S(); note(`可喚醒：${s.canAwaken}`);
    await shot('15_awaken_prompt');
    await tap('KeyE');
    await wait(1300);
    await shot('16_awakening');
    await page.waitForFunction(() => window.__proto.state().phase === 'ambush', null, { timeout: 15000 });
  }
  s = await S(); note(`喚醒完成：phase=${s.phase}，awakened=${s.flags.awakened}`);
  await page.waitForFunction(() => window.__proto.state().flags.ambushSpawned, null, { timeout: 8000 });
  await wait(700);
  s = await S(); note(`殘黨出現：${s.enemies.length} 隻`);
  await tap('KeyQ');
  await wait(1100);
  s = await S(); note(`召喚：summonUsed=${s.flags.summonUsed}，召喚體存在=${s.summonActive}`);
  await shot('17_summon');
  await wait(900);
  await shot('17b_summon_slam');
  await fight((q) => q.phase === 'done', 120000, 'ambush');
  await wait(400);
  s = await S(); note(`結束：phase=${s.phase}，召喚已用=${s.flags.summonUsed}，死亡 ${log.deaths} 次，統計 ${JSON.stringify(s.stats)}`);
  await shot('18_result');
  // 結算畫面只用直式：橫拿要擋下，轉回直式才看得到
  if (!Q.LAND) await Q.setView(page, Q.LANDSCAPE);
  const resultBlocked = await Q.gateOn(page);
  await shot('18b_result_landscape_gate');
  await Q.setView(page, Q.PORTRAIT);
  const resultClear = !(await Q.gateOn(page)) && await page.evaluate(() => !document.getElementById('overlay').hidden);
  log.gate.push({ at: 'result', blockedInLandscape: resultBlocked, visibleInPortrait: resultClear });
  log.reloaded = await page.evaluate(() => !window.__qaBoot);
  // 召喚只能用一次：再按 Q 不應出現召喚體
  log.final = s;
  log.elapsedSec = elapsed() / 1000;
  fs.writeFileSync(`${OUT}/${TAG}playlog.json`, JSON.stringify(log, null, 2));
  console.log('console errors:', log.errors.length, log.errors.slice(0, 5));
  console.log('warnings (non-GL):', log.warnings.length, log.warnings.slice(0, 5));
  await run.close();
  const f = log.final, checks = {
    '走到副本完成': f.phase === 'done',
    'console 0 錯誤': log.errors.length === 0,
    '沒有穿牆或 NaN': !log.outside && !log.nan,
    '首領被擊倒並喚醒': f.flags.awakened === true,
    '召喚用過且只能用一次': f.flags.summonUsed === true && !!log.summonRetest && log.summonRetest.summonActiveAfter === false,
    '三人都上場（切換 ≥ 3）': f.stats.switches >= 3,
    '技能 ≥ 3、閃避 ≥ 1': f.stats.skills >= 3 && f.stats.dodges >= 1,
    [`戰鬥用 ${Q.LAND ? '橫式' : '直式'} 進行且未被擋`]: log.gate[0].blocked === false && log.gate[0].portrait === !Q.LAND,
    '結算畫面橫拿擋下、直式可見': resultBlocked && resultClear,
    '全程沒有重載': !log.reloaded,
    ...(Q.LAND && log.deaths ? { '全滅畫面橫拿擋下、轉直式後可重來': log.gate.filter((g) => g.at === 'wipe').every((g) => g.blockedInLandscape && g.clearInPortrait) } : {}),
  };
  let ok = true;
  for (const [k, v] of Object.entries(checks)) { console.log(v ? 'PASS' : 'FAIL', k); ok = ok && v; }
  console.log('視窗', `${Q.VIEW.width}x${Q.VIEW.height}`, '截圖與紀錄：', OUT);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SCRIPT FAIL', e); process.exit(1); });
