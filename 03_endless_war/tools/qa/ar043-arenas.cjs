// Run against a served 03_endless_war directory: node tools/qa/ar043-arenas.cjs http://localhost:8000/
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const base = process.argv[2];
if (!base) throw new Error('Pass the game root URL as the first argument');
const out = process.env.AR043_SCREENSHOTS;
const stages = ['zhuyan', 'xiangliu', 'kui', 'paoxiao', 'zhulong', 'dijiang'];

async function main() {
  if (out) fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const query of ['?kaijuArt=dijiang', '?dev=all', '?dev=all&kaijuArt=unknown',
      ...stages.map(slug => '?dev=all&kaijuArt=' + slug)]) {
      const page = await browser.newPage({viewport: {width: 844, height: 390}});
      const art = new Set();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', req => {
        const file = new URL(req.url()).pathname.split('/bg/ar043/')[1];
        if (file) art.add(file);
      });
      await page.goto(new URL('index.html' + query, base).href);
      await page.waitForSelector('html[data-ready="1"]');
      const params = new URLSearchParams(query);
      const slug = params.get('kaijuArt');
      if (!params.has('dev')) {
        assert.equal(await page.evaluate(() => typeof window.__dev), 'undefined');
        assert.equal(art.size, 0);
      } else {
        await page.locator('#dev-toggle').click();
        await page.locator('#kaiju-btn').click();
        await page.waitForSelector('#kj .side.r .nm');
        if (stages.includes(slug)) {
          await page.waitForSelector(`#kj[data-art-stage="${slug}"]`);
          const sources = await page.locator('#kj .review-standing').evaluateAll(imgs =>
            imgs.map(img => [new URL(img.src).pathname.split('/').at(-1), img.naturalHeight]));
          assert.deepEqual(sources.map(([file]) => file), [(slug === 'dijiang' ? 'divine' : 'bifang') + '.webp', slug + '.webp']);
          assert.ok(sources.every(([, height]) => height > 0));
          assert.deepEqual(await page.locator('#kj .review-layer').evaluateAll(planes =>
            planes.map(p => p.dataset.plane)), slug === 'zhuyan' ? [] : ['far', 'mid', 'near']);
          assert.equal(art.size, slug === 'zhuyan' ? 2 : 5);
          if (out && (slug !== 'dijiang' || process.env.AR043_SPOILERS === '1')) {
            await page.screenshot({path: path.join(out, slug + '.png')});
          }
          await page.waitForSelector('#kj.clashing');
          await page.locator('#kj .tg.on:not(.fake)').first().dispatchEvent('pointerdown');
        } else {
          await page.waitForSelector('#kj.clashing');
          assert.equal(await page.locator('#kj[data-art-stage]').count(), 0);
          assert.equal(art.size, 0);
        }
      }
      assert.deepEqual(errors, []);
      console.log('PASS', query, [...art].sort().join(', '));
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
