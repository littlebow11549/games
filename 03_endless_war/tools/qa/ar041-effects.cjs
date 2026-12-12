// Run against a served 03_endless_war directory. Use CHROMIUM_PATH for a system browser.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2];
if (!base) throw new Error('Pass the game root URL as the first argument');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const requests = [], errors = [];
    page.on('request', request => {
      if (request.url().includes('/fx/elements/')) requests.push(request.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    for (const query of ['?dev=all&stage=1-1', '?dev=all&artReview=ar041']) {
      await page.goto(new URL(query, base).href);
      await page.waitForFunction(() => !!window.__game);
      assert.equal(requests.length, 0);
    }

    await page.goto(new URL('?dev=all&stage=1-2&artReview=ar041', base).href);
    await page.waitForFunction(() => window.__game?.fx.elementArt?.cells.size === 9);
    await page.evaluate(() => { __game.dev.god = true; });
    await page.locator('[data-act=skill]').first().tap();
    await page.waitForFunction(() => __game.fx.elementArt.active.some(e => e.node.name === 'ar041-flame'));
    await page.waitForFunction(() => !__game.party.dash && __game.party.atkLock <= 0);
    const dodge = page.locator('[data-act=dodge]').first();
    const hit = await dodge.evaluate(button => {
      const rect = button.getBoundingClientRect();
      for (const y of [.3, .5, .7, .15]) {
        for (const x of [.5, .3, .7, .85]) {
          if (button.contains(document.elementFromPoint(rect.left + rect.width*x, rect.top + rect.height*y))) {
            return { x: Math.floor(rect.width*x), y: Math.floor(rect.height*y) };
          }
        }
      }
      return null;
    });
    assert.ok(hit, 'dodge remains reachable beside the developer toolbar');
    await dodge.tap({ position: hit });
    await page.waitForFunction(() => __game.fx.elementArt.active.some(e => e.node.name === 'ar041-dodge_echo'));

    const midpointsAgree = await page.evaluate(() => {
      const g = __game;
      g.party.switchTo(1, true);
      const h = g.party.active;
      const target = g.stage.spawnNow('elite02', h.x + .9, h.z + .5);
      const expectedX = (h.x + target.x) / 2, expectedZ = (h.z + target.z) / 2;
      const chain = h.def.skills.find(skill => skill.kind === 'chain');
      g.party.runSkill(chain, h, {});
      const bolt = g.fx.elementArt.active.find(e => e.node.name === 'ar041-lightning_blue');
      return !!bolt && Math.hypot(bolt.node.position.x - expectedX, bolt.node.position.z - expectedZ) < .001;
    });
    assert.ok(midpointsAgree, 'the lightning strip connects the actual strike targets');

    await page.evaluate(() => {
      const art = __game.fx.elementArt;
      window.ar041BossFrames = [];
      const show = art.show.bind(art);
      art.show = (...args) => {
        show(...args);
        if (art.active.some(e => e.node.name === 'ar041-' + args[0])) window.ar041BossFrames.push(args[0]);
      };
      __dev.jumpToBoss();
    });
    await page.waitForFunction(() => !!__game.stage.boss);
    await page.waitForFunction(() => {
      if (__game.storyOn) document.querySelector('#story .st-skip')?.click();
      else if (!__game.stage.awakenFoe) __dev.killBoss();
      return !!__game.stage.awakenFoe;
    });
    await page.evaluate(() => __dev.awaken());
    await page.waitForFunction(() => {
      document.querySelector('#story .st-skip')?.click();
      return window.ar041BossFrames.includes('awakening');
    });
    assert.ok(await page.evaluate(() => window.ar041BossFrames.includes('beast_core')));
    await page.evaluate(() => __game.fx.clear());
    assert.equal(await page.evaluate(() => __game.fx.elementArt.active.length), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: default and title requests, touch skill, dodge, chain endpoints, boss down, awakening, cleanup');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
