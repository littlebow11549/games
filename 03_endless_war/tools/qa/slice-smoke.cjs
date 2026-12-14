// 垂直切片冒煙測試：390×844 直式進 1-1、1-2，打 6 秒、跳首領、截圖；console 0 錯誤、無 404、首屏載入量 ≤ 5 MB。
// 第二輪加：選祝福後數值改變、三種難度、合力技與大招、召喚、喚醒、全滅規則、靜音／背景分頁／缺檔 console 0 錯誤、844×390 橫式截圖。
// 用法：NODE_PATH=$(npm root -g) node tools/qa/slice-smoke.cjs [--out <dir>]
// 啟動方式照 game-workflow SKILL 第 2 節：自帶靜態伺服器，用軟體 WebGL。軟體 WebGL 的幀時間不是效能證據。
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const outArg = process.argv.indexOf('--out');
const OUT = outArg > 0 ? process.argv[outArg + 1] : '/tmp/claude-0/s/037063657405/scratchpad/slice';
const BUDGET = 5 * 1024 * 1024;
const MIME = { '.mp4': 'video/mp4', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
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
    const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    let bytes = 0; const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url()}`); });
    page.on('requestfinished', async (rq) => { try { bytes += (await rq.sizes()).responseBodySize; } catch { /* 略過 */ } });
    const earlyCutIns = [];
    const trackCutIns = rq => {
      if (rq.url().includes('/ult-gallery/')) earlyCutIns.push(rq.url());
    };
    page.on('request', trackCutIns);
    await page.goto(`${base}/index.html?dev=all`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    page.off('request', trackCutIns);
    if (earlyCutIns.length) problems.push('首屏提前載入大招圖 ' + earlyCutIns.join(', '));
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
    // 1-2 首領登場劇情卡（CG03）：戰鬥暫停，跳過後繼續
    const intro = await page.evaluate(() => __dev.storyState());
    if (stage === '1-2' && !(intro?.cg === 'cg03' && intro.paused)) problems.push(`1-2 首領登場沒有播 CG03 或沒暫停 ${JSON.stringify(intro)}`);
    if (stage === '1-1' && intro) problems.push(`1-1 首領不應有劇情卡 ${JSON.stringify(intro)}`);
    await page.evaluate(() => __dev.skipStory()); await page.waitForTimeout(200);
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
  // ---------- 第二輪系統：同一頁 1-2 評測模式依序驗證 ----------
  {
    const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); const errs = []; const audioReq = [];
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url()}`); });
    page.on('request', (r) => { if (/assets\/runtime\/audio|\.ogg|\.mp3|\.wav/.test(r.url())) audioReq.push(r.url()); });
    const ev = (f, a) => page.evaluate(f, a);
    const until = (f, a, ms = 20000) => page.waitForFunction(f, a, { timeout: ms });
    await page.goto(`${base}/index.html?dev=all`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    const waitForTrack = (id) => until(expected => {
      const track = __game.audio.curMusic;
      return track?.id === expected && !track.deck.el.paused && track.deck.el.currentTime > 0;
    }, id);
    const replayButton = page.locator('#title-replay');
    if (await replayButton.isVisible()) problems.push('首次進入主選單即顯示重播');
    await page.click('#title-start');
    await page.click('#op-skip');
    await page.click('#wm-back');
    if (await replayButton.isVisible()) problems.push('首次跳過 OP 即解鎖重播');
    await page.click('#title-start');
    await until(() => document.querySelector('#opening video').readyState >= 2);
    await ev(() => { const v = document.querySelector('#opening video'); v.playbackRate = 16; return v.play(); });
    await page.click('#wm-back');
    await page.reload();
    await replayButton.click();
    await page.click('#op-skip');
    await waitForTrack('bgm_title');
    if (!await page.locator('#title-replay:focus').count()) problems.push('主題曲重播跳過後未回到主選單的重播按鈕');
    await page.click('#title-start');
    await page.click('#op-skip');
    await waitForTrack('bgm_map');
    await page.click('#wm-back');
    await waitForTrack('bgm_title');
    await page.click('#title-start');
    await page.click('#op-skip');
    await page.click('.wm-node.open[data-zone="1"]');
    await page.click('#menu-back');
    await waitForTrack('bgm_map');
    await page.click('.wm-node.open[data-zone="1"]');
    const sys = report.systems = {};

    // 難度：選單按鈕寫入存檔，首領 HP 依倍率
    sys.difficulty = {};
    for (const d of ['easy', 'normal', 'hard']) {
      await page.click('#menu-gear'); await page.click(`#overlay [data-diff="${d}"]`); await ev(() => __game.hud.closeOverlay());
      const saved = await ev(() => JSON.parse(localStorage.getItem('endless_war.dev.v1')).settings.difficulty);
      await ev(() => __dev.start('1-2')); await ev(() => __dev.jumpToBoss());
      await until(() => { __dev.skipStory(); return !!__game.stage.boss && !__game.storyOn; });
      const hp = await ev(() => ({ id: __game.diff.id, max: __game.stage.boss?.maxHp ?? null }));
      sys.difficulty[d] = { saved, ...hp };
      if (saved !== d || hp.id !== d) problems.push(`難度 ${d} 沒有生效 ${JSON.stringify(sys.difficulty[d])}`);
      await ev(() => __game.toMenu());
    }
    const hpOf = (d) => sys.difficulty[d].max;
    if (!(hpOf('easy') === 6000 && hpOf('normal') === 8000 && hpOf('hard') === 10400)) problems.push(`首領 HP 倍率不對 ${JSON.stringify(sys.difficulty)}`);
    await page.click('#menu-gear'); await page.click('#overlay [data-diff="normal"]'); await ev(() => __game.hud.closeOverlay());

    // 祝福：開三選一、點第一張，數值確實改變；再用 dev 指令驗最大 HP
    await ev(() => __dev.start('1-2')); await ev(() => __dev.god(true));
    const b0 = await ev(() => ({ ids: __game.bless.ids.length, hp: __game.party.heroes.map((h) => h.maxHp), fp: [__game.bless.dmgTakenMul(), __game.bless.moveBonus(), __game.bless.healMul(), __game.bless.maxHpMul()].join() }));
    await ev(() => __game.stage.offerBlessing(__game.stage.map.byId.rooftop));
    const cards = await ev(() => [...document.querySelectorAll('#ov-extra .card')].map((c) => ({ id: c.dataset.blessing, rarity: c.dataset.rarity, text: c.textContent })));
    await page.screenshot({ path: path.join(OUT, 'bless-cards.png') });
    await page.click('#ov-extra .card');
    if (await ev(() => !!document.querySelector('#ov-extra [data-confirm="yes"]'))) await page.click('#ov-extra [data-confirm="yes"]');
    const picked = await ev(() => ({ ids: __game.bless.ids, v: __game.bless.ids.map((i) => __game.bless.v(i)), overlay: !document.querySelector('#overlay').hidden }));
    await ev(() => __dev.blessing('bless05_c'));
    const b1 = await ev(() => ({ hp: __game.party.heroes.map((h) => h.maxHp), has: __game.bless.has('bless05_c') }));
    sys.blessing = { cards: cards.length, rarities: cards.map((c) => c.rarity), picked, b0: b0.hp, b1: b1.hp };
    if (cards.length !== 3 || picked.ids.length !== 1 || !(picked.v[0] > 0) || picked.overlay) problems.push(`祝福三選一流程異常 ${JSON.stringify(sys.blessing)}`);
    if (!(b1.hp[0] > b0.hp[0] && b1.hp[1] > b0.hp[1])) problems.push('選祝福後最大 HP 沒有改變');

    // 合力技：切換後 2 秒內按大招鍵＝合力技；沒切換＝角色大招
    await ev(() => { __dev.fill(); __dev.god(true); __dev.goto('street'); }); await page.waitForTimeout(1500);
    await page.keyboard.press('Tab');
    await until(() => !!__game.party.bondFor());
    await page.keyboard.press('l');
    await until(() => !!__game.party.cast);
    const bond = await ev(() => ({ bond: !!__game.party.cast?.bond, name: __game.party.cast?.ult?.nameZh ?? null, meter: Math.round(__game.meter), cut: __dev.state().pres.cutIns }));
    await page.screenshot({ path: path.join(OUT, 'bond-cutin.png') });
    await until(() => !__game.party.cast && !__game.pres.cutActive, null, 30000); await page.waitForTimeout(500);
    await until(() => !__game.party.bondFor()); await ev(() => { __dev.fill(); }); await page.keyboard.press('l'); await until(() => !!__game.party.cast);
    const ult = await ev(() => ({ bond: !!__game.party.cast?.bond, cast: !!__game.party.cast, name: __game.party.cast?.ult?.nameZh ?? null }));
    await until(() => !__game.party.cast && !__game.pres.cutActive, null, 30000);
    sys.bond = { bond, ult };
    if (!bond.bond || bond.meter !== 100) problems.push(`合力技沒有放出 ${JSON.stringify(bond)}`);
    if (!ult.cast || ult.bond) problems.push(`一般大招異常 ${JSON.stringify(ult)}`);

    // 召喚（評測模式已解鎖）：Q 鍵，獸魂重砸，評測不扣共鳴也不進冷卻
    await ev(() => { __dev.goto('street'); }); await page.waitForTimeout(1500);
    await ev(() => { const h = __game.party.active; __game.stage.spawnAround('enemy01', 2, h.x, h.z, 4); });
    const foes0 = await ev(() => __game.foes.filter((f) => !f.dead).length);
    await page.keyboard.press('q'); await page.waitForTimeout(300);
    const s1 = await ev(() => ({ ...__dev.state().summon, btn: !document.querySelector('.btn.summon').hidden }));
    await page.screenshot({ path: path.join(OUT, 'summon.png') });
    await until(() => !__game.summons.run && !__game.pres.cutActive, null, 40000);
    const s2 = await ev(() => ({ cd: __game.summons.cd, dmg: __game.foes.filter((f) => !f.dead).some((f) => f.hp < f.maxHp) || __game.foes.length < 99 }));
    sys.summon = { foes0, s1, s2 };
    if (!s1.active || s1.cd !== 0 || !s1.btn) problems.push(`召喚沒有發動 ${JSON.stringify(sys.summon)}`);

    // 喚醒：朱厭倒地 → 靠近按住互動鍵 → 巨靈決戰 → 召喚可用 → 過關
    await ev(() => { __dev.fill(); __dev.jumpToBoss(); }); await page.waitForTimeout(1200);
    await ev(() => __dev.killBoss());
    const down = await ev(() => ({ awaken: __dev.state().awaken, hp: __game.stage.boss.hp, dead: __game.stage.boss.dead }));
    await ev(() => { const b = __game.stage.boss; __game.party.place(b.x, b.z + b.radius + 1.2); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, 'awaken-prompt.png') });
    await page.keyboard.down('e');
    await until(() => __game.stage.done || !__game.stage.awakenFoe, null, 40000); await page.keyboard.up('e');
    // 評測導演版 CG06 在巨靈戰之後。stage.done 只表示迷宮已結束。
    const cgSeen = [];
    const readScenes = async () => {
      for (let i = 0; i < 40; i++) {
        const st = await ev(() => __dev.storyState());
        if (!st) break;
        if (st.cg && cgSeen.at(-1) !== st.cg) cgSeen.push(st.cg);
        await page.click('#story .st-cap');
        await page.waitForTimeout(80);
      }
    };
    await readScenes();
    if (await ev(() => !!__game.flags.director)) {
      if (cgSeen.join() !== 'cg04,cg05') problems.push('巨靈戰前的劇情順序不對');
      const intro = page.locator('.ew-encounter-film .ew-film-skip, .city-intro .st-skip');
      await intro.click();
      await until(() => __game.kaijuOn && !!document.querySelector('#kj .kj-skip'));
      await page.locator('#kj .kj-skip').dispatchEvent('click');
      await until(() => __dev.storyState()?.cg === 'cg06');
      await readScenes();
    }
    if (cgSeen.join() !== 'cg04,cg05,cg06') problems.push('喚醒劇情卡順序不對 ' + cgSeen.join());
    await until(() => __game.result === 'win', null, 40000);
    const aw = await ev(() => ({
      unlocked: __game.flags.director ? __game.summons.unlocked : __game.save.data.summons.unlocked,
      reward: __game.flags.director ? __game.stage.pendingSummon?.id : __game.save.data.summons.unlocked[0],
      done: __game.stage.done && __game.save.data.cleared.includes('1-2'),
      win: !document.querySelector('#overlay').hidden
    }));
    sys.awaken = { down, aw, cgSeen };
    if (!down.awaken || down.dead || down.hp !== 0) problems.push(`首領沒有倒地等待喚醒 ${JSON.stringify(down)}`);
    if (aw.reward !== 'summon_zhuyan' || !aw.unlocked.includes('summon_zhuyan') || !aw.done || !aw.win) problems.push(`喚醒後沒有解鎖召喚或過關 ${JSON.stringify(aw)}`);

    // 全滅規則：easy 從這間房重來、normal 回休息房（起點）、hard 整關重來且祝福清空
    sys.wipe = {};
    for (const d of ['easy', 'normal', 'hard']) {
      await ev((x) => { __game.save.data.settings.difficulty = x; }, d);
      await ev(() => __dev.start('1-2')); await ev(() => { __dev.god(false); __dev.blessing('bless05_c'); __game.stage.__mark = 1; __dev.goto('market'); });
      await page.waitForTimeout(1200);
      await ev(() => { for (let i = 0; i < 3; i++) __game.party.applyHurt(9999, { from: { name: 'qa' } }); });
      const over = await ev(() => ({ lose: !document.querySelector('#overlay').hidden, rule: document.querySelector('#ov-extra .rule')?.textContent }));
      await page.click('.ov-actions button');
      await page.waitForTimeout(800);
      const after = await ev(() => ({ same: __game.stage.__mark === 1, bless: __game.bless.ids.length, alive: __game.party.heroes.every((h) => h.alive && h.hp > 0), room: __game.stage.current?.id ?? null, marketCleared: __game.stage.rooms.market.cleared, phase: __game.phase }));
      sys.wipe[d] = { over, after };
      const ok = d === 'hard' ? !after.same && after.bless === 0 : after.same && after.bless === 1;
      if (!over.lose || !over.rule || !after.alive || after.phase !== 'combat' || !ok) problems.push(`全滅規則 ${d} 異常 ${JSON.stringify(sys.wipe[d])}`);
    }

    // 音訊：解鎖、缺檔靜音、靜音開關存檔、背景分頁
    await ev(() => __dev.start('1-1')); await page.waitForTimeout(800);
    await page.click('#btn-help'); await page.screenshot({ path: path.join(OUT, 'pause-settings.png') });
    await page.click('#overlay [data-set="muted"]');
    const a1 = await ev(() => ({ ...__dev.state().audio, savedMuted: JSON.parse(localStorage.getItem('endless_war.dev.v1')).settings.muted }));
    await page.click('#overlay .ov-close'); await page.waitForTimeout(600);
    await ev(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const hid = await ev(() => ({ hidden: __game.audio.hidden, gain: __game.audio.master.gain.value }));
    await ev(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const a2 = await ev(() => ({ ...__dev.state().audio, hidden: __game.audio.hidden }));
    sys.audio = { a1, hid, a2, audioRequests: audioReq.length };
    if (!a1.unlocked || !a1.muted || !a1.savedMuted || a1.missingFiles !== 0 || !audioReq.some((u) => /bgm_.*\.mp3/.test(u))) problems.push(`音訊狀態異常 ${JSON.stringify(sys.audio)}`);
    if (!hid.hidden || hid.gain !== 0 || a2.hidden) problems.push(`背景分頁靜音異常 ${JSON.stringify(sys.audio)}`);
    if (!/bgm_/.test(a2.music ?? '')) problems.push(`沒有切換 BGM ${a2.music}`);
    await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    const muted2 = await ev(() => __game.audio.muted); if (!muted2) problems.push('靜音設定沒有跨重新載入保留');
    if (errs.length) problems.push(`系統驗證 console/網路錯誤 ${errs.length} 則：${errs[0]}`);
    report.systemsErrs = errs;
    await page.close();
  }

  // ---------- 844×390 橫式（手機）截圖：選單、戰鬥、首領、祝福、喚醒提示 ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const page = await ctx.newPage(); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    await page.goto(`${base}/index.html?dev=all`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    await page.screenshot({ path: path.join(OUT, 'land-menu.png') });
    await page.evaluate(() => { __dev.start('1-2'); __dev.god(true); __dev.goto('street'); }); await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 'land-play.png') });
    await page.evaluate(() => __game.stage.offerBlessing(__game.stage.map.byId.rooftop)); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'land-bless.png') });
    await page.click('#ov-extra .card'); if (await page.evaluate(() => !!document.querySelector('#ov-extra [data-confirm="yes"]'))) await page.click('#ov-extra [data-confirm="yes"]');
    await page.evaluate(() => { __dev.fill(); __dev.jumpToBoss(); }); await page.waitForTimeout(1500);
    // 橫拿時劇情卡要蓋上轉直式提示
    const landStory = await page.evaluate(() => ({ story: __dev.storyState(), rotate: document.querySelector('#rotate').classList.contains('on') }));
    await page.screenshot({ path: path.join(OUT, 'land-story.png') });
    if (!landStory.story || !landStory.rotate) problems.push(`橫式劇情卡沒有轉直式提示 ${JSON.stringify(landStory)}`);
    await page.evaluate(() => __dev.skipStory()); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, 'land-boss.png') });
    await page.evaluate(() => { __dev.killBoss(); const b = __game.stage.boss; __game.party.place(b.x, b.z + b.radius + 1.2); }); await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, 'land-awaken.png') });
    report.landscape = { landStory, errs, size: await page.evaluate(() => [innerWidth, innerHeight]), awaken: await page.evaluate(() => __dev.state().awaken) };
    if (errs.length) problems.push(`橫式 console 錯誤：${errs[0]}`);
    await ctx.close();
  }

  // 正式入口（非評測）：選單、1-2 鎖定、簡報後出擊
  {
    const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 20000 });
    await page.waitForSelector('#title:not([hidden]) .title-flames');
    await page.click('#title-start');
    await page.click('#op-skip');
    if (await page.locator('.wm-node').count() !== 5 || !await page.locator('#menu').isHidden()) problems.push('世界地圖未正確顯示五個公開區域');
    await page.locator('.wm-node[data-zone="2"]').dispatchEvent('click');
    await page.waitForSelector('.wm-hint.on');
    await page.click('#wm-back');
    await page.click('#title-start');
    await page.click('#op-skip');
    await page.click('.wm-node.open[data-zone="1"]');
    await page.click('#menu-back');
    await page.click('.wm-node.open[data-zone="1"]');
    const menu = await page.evaluate(() => ({ menu: !document.querySelector('#menu').hidden, lock12: document.querySelector('#stage-list button[data-stage="1-2"]').disabled, dev: typeof window.__dev }));
    await page.click('#stage-list button[data-stage="1-1"]'); await page.click('#menu-start'); await page.waitForSelector('#story .st-skip'); await page.click('#story .st-skip'); await page.waitForSelector('#overlay:not([hidden])', { timeout: 5000 }); await page.waitForTimeout(300);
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
