// Run against the normal index.html, including its desktop letterbox and game iframe.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(origin) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 768 } });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    await page.goto(origin);
    const iframe = await page.locator('#game-frame').elementHandle();
    const game = await iframe.contentFrame();
    await game.locator('.opening-skip').click();
    await game.locator('#ov-btn').click();
    const box = await iframe.boundingBox();
    assert.ok(box.x > 5, 'test needs a visible left margin');
    const clickMargin = () => page.mouse.click(box.x / 2, box.y + box.height / 2);
    await clickMargin();
    await game.locator('#dlg-skip').click();
    await game.waitForFunction(() => __game.game.phase === 'playing');

    const canvasFocused = () => game.evaluate(() => document.activeElement === document.getElementById('scene') && document.hasFocus());
    assert.ok(await canvasFocused(), 'game canvas lost keyboard focus on stage entry');
    const step = frames => game.evaluate(n => __game.step(n), frames);
    const position = () => game.evaluate(() => [__game.hero.pos.x, __game.hero.pos.z]);
    async function move(key) {
      const before = await position();
      await page.keyboard.down(key);
      await step(6);
      await page.keyboard.up(key);
      const after = await position();
      assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) > .5, key + ' did not move the hero');
      await step(4);
      assert.deepEqual(await position(), after, key + ' remained held after release');
    }

    await move('w');
    await game.locator('#btn-pause').click();
    await game.locator('#pm-resume').click();
    assert.ok(await canvasFocused(), 'game canvas lost keyboard focus on resume');
    await move('ArrowDown');

    const otherTab = await context.newPage();
    await otherTab.bringToFront();
    await page.bringToFront();
    if (await game.locator('#pm-resume').isVisible()) await game.locator('#pm-resume').click();
    await move('w');
    await otherTab.close();

    await clickMargin();
    await move('ArrowDown');
    await page.keyboard.press('j');
    await step(1);
    assert.equal(await game.evaluate(() => __game.hero.state), 'attack');
    await step(16);
    await page.keyboard.press('q');
    await step(1);
    assert.ok(await game.evaluate(() => __game.hero.cds.pushPalm > 0), 'Q did not cast Courage Palm');
    console.log('PASS normal campaign keyboard, pause/resume, return from tab, side margin, key release, J and Q');
  } finally {
    await browser.close();
  }
}

verify(process.argv[2] || 'http://127.0.0.1:8765/').catch(error => {
  console.error(error);
  process.exitCode = 1;
});
