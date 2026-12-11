// 先啟動遊戲的靜態伺服器，再用 node tools/qa/foe-status.cjs <遊戲網址>。
// CHROMIUM_PATH 可指定本機 Chromium。軟體 WebGL 僅用於驗證互動。
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check() {
  const url = new URL(process.argv[2]);
  url.search = new URLSearchParams({ dev: 'all', stage: '1-1', combatUi: 'foes', lang: 'zh-Hant' });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    const active = page.locator('.foe-state:not([hidden]) img');
    await page.waitForFunction(() => document.querySelectorAll('.foe-state:not([hidden]) img').length === 3);
    await page.evaluate(() => window.__dev.god());
    const labels = () => active.evaluateAll(images => images.map(image => image.alt).sort());
    assert.deepEqual(await labels(), ['中毒', '標記', '濕潤']);
    assert.equal(await active.first().evaluate(image => image.getBoundingClientRect().width), 24);

    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#rotate')).display === 'none');
    for (const [key, remaining] of [['poison', ['標記','濕潤']], ['wet', ['標記']], ['mark', []]]) {
      await page.locator(`.foe-state[data-state="${key}"]:not([hidden])`).waitFor({ state: 'hidden' });
      assert.deepEqual(await labels(), remaining);
    }
    await page.evaluate(() => window.__game.toMenu());
    assert.equal(await page.locator('.foe-marker').count(), 0);

    url.searchParams.delete('combatUi');
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    assert.equal(await page.locator('.foe-overlays').count(), 0);
    const reviewRequests = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(resource => /\/foe\/[^/]+_v[23]\.png/.test(resource.name)).length);
    assert.equal(reviewRequests, 0);
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
