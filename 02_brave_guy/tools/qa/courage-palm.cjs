// Serve 02_brave_guy/ first, then run: node tools/qa/courage-palm.cjs http://127.0.0.1:8765/
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(page, origin, stage, form, portrait) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  const url = new URL('play.html?dev=all&lang=zh-Hant&q=0', origin);
  if (form === 'worker') {
    // This preview must also start untransformed on an evaluation save with four clears.
    await page.addInitScript(() => localStorage.setItem('braveguy.save.dev', JSON.stringify({rounds:4})));
    url.searchParams.set('previewStage', stage);
    url.searchParams.set('previewCharacter', form);
  }
  await page.goto(url.href);
  await page.waitForFunction(() => window.__dev && window.__booted, null, {timeout: 90000});
  if (!url.searchParams.has('previewStage')) await page.evaluate(id => __dev.start(id), stage);
  await page.waitForFunction(() => {
    __dev.skipDialog();
    return __dev.state().phase === 'playing' && !__dev.state().dialog;
  }, null, { timeout: 90000 });
  assert.deepEqual(await page.evaluate(() => [__dev.state().stage, __game.hero.form]), [stage, form]);
  if (form === 'worker') assert.equal(await page.evaluate(() => __game.save.rounds), 4);
  const card = page.locator('.skill-callout[data-character=brave][data-action=pushPalm]');
  // Keep the input and CSS timeline live without software WebGL stalls.
  await page.evaluate(() => { __dev.walkTest(); __game.renderer.render=()=>{}; });

  for (const [locale, name] of [
    ['zh-Hant', '勇氣推掌'],
    ['en', 'Courage Palm!'],
    ['ja', '勇気の掌打！'],
  ]) {
    const button = page.getByRole('button', { name, exact: true });
    if (locale !== 'zh-Hant') {
      await page.locator('#btn-pause').click();
      await page.locator(`#pause-menu [data-lang="${locale}"]`).click();
      assert.equal(await page.locator('.push-palm').getAttribute('aria-label'), name);
      await page.locator('#pm-resume').click();
    }
    await button.waitFor({ state: 'visible' });
    await page.keyboard.press('q');
    await card.waitFor({ state: 'visible' });
    const art = await card.evaluate(el => ({
      duration: el.getAnimations().find(a => a.animationName === 'comic-cast').effect.getTiming().duration,
      name: el.querySelector('.cast-line').textContent,
      lang: el.lang,
      form: el.dataset.form,
      fits: el.querySelector('.cast-line').scrollWidth <= el.querySelector('.cast-line').clientWidth + 1,
      portrait: getComputedStyle(el.querySelector('.cast-eyes'),'::before').backgroundImage,
      start: el.getAnimations().find(a => a.animationName === 'comic-cast').startTime
        ?? performance.now(),
    }));
    assert.equal(art.name, name);
    assert.equal(art.lang, locale);
    assert.equal(art.form, form);
    assert(art.fits, `${form}/${locale} overflow`);
    assert(decodeURI(art.portrait).includes(portrait), art.portrait);
    assert.equal(art.duration, 1650);
    // Software renderers may queue several seconds of frames before animationstart.
    await card.waitFor({ state: 'detached', timeout: 15000 });
    const elapsed = await page.evaluate(start => performance.now() - start, art.start);
    assert(elapsed >= 1100, `Premature dismissal in ${locale}: ${elapsed} ms`);
    assert.equal(await button.getAttribute('aria-disabled'), 'true');
    await page.keyboard.press('q');
    await page.evaluate(() => __game.step());
    assert.equal(await card.count(), 0, 'Cooldown must suppress the next cast title');
    await page.evaluate(() => { __game.step(190, 1 / 30); __game.updateHud(); });
  }

  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => { __game.hero.courage = __game.GAUGE.courageMax; __game.updateHud(); });
  const palm = await page.locator('.push-palm').boundingBox();
  const transform = await page.locator('[data-action="transform"]').boundingBox();
  assert(palm && transform, 'Both landscape controls must be visible');
  assert(palm.x + palm.width <= transform.x || transform.x + transform.width <= palm.x ||
         palm.y + palm.height <= transform.y || transform.y + transform.height <= palm.y,
         'Palm and transform controls overlap in landscape');
  // Hold the card on screen, transform, then change language before its exit.
  await page.addStyleTag({content:'.skill-callout{animation-play-state:paused!important;animation-delay:-.4s!important}'});
  await page.keyboard.press('q');
  await card.waitFor({state:'visible'});
  await page.evaluate(() => __game.step(22));
  await page.keyboard.press('Space');
  await page.evaluate(() => { __game.step(120, 1/30); __game.updateHud(); });
  await page.waitForFunction(() => __game.hero.form === 'brave' && !document.querySelector('.act.s1.push-palm'));
  await page.evaluate(() => document.querySelector('[data-lang-toggle] [data-lang="en"]').click());
  assert.equal(await card.getAttribute('data-form'), form);
  assert.equal(await card.locator('.cast-line').textContent(), 'Courage Palm!');
  const image = el => decodeURI(getComputedStyle(el.querySelector('.cast-eyes'),'::before').backgroundImage);
  assert((await card.evaluate(image)).includes(portrait));
  await page.keyboard.press('q');
  const rush = page.locator('.skill-callout[data-character=brave][data-action=skill1]');
  await rush.waitFor({state:'visible'});
  assert.match(await rush.evaluate(image), /hero_portrait_brave\.webp/);
  assert.equal(await card.count(), 0);
  assert.deepEqual(errors, []);

}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH,
    args: ['--disable-gpu-compositing', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [stage, form, portrait] of [
      ['1-0', 'student', 'brave_guy_ui16_主角頭像.webp'],
      ['3-1', 'worker', 'brave_guy_ui39_上班族戰鬥頭像.webp'],
    ]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      await verify(page, process.argv[2] || 'http://127.0.0.1:8765', stage, form, portrait);
      await page.close();
      console.log('PASS', stage, form, 'localized Palm, cooldown, duration, landscape, transformation and language switch');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
