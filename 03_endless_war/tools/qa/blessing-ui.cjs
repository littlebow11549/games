// node tools/qa/blessing-ui.cjs http://localhost:8000/index.html zh-Hant /tmp/capture
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const [entry, lang = 'zh-Hant', out = 'bless'] = process.argv.slice(2);

async function check(browser) {
  const url = new URL(entry);
  url.search = new URLSearchParams({lang,stage:'1-1',dev:'all',reduce:'1'});
  const page = await browser.newPage({
    isMobile:true, hasTouch:true, reducedMotion:'no-preference',
    viewport:lang === 'en' ? {width:320,height:568} : {width:390,height:844},
    deviceScaleFactor:lang === 'en' ? 1 : 2,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(60000);
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const frame = await (await page.waitForSelector('#ew-h5')).contentFrame();
  await frame.waitForFunction(() => window.__game?.stage && !document.querySelector('#boot'));

  async function shot(name) {
    const dims = await frame.evaluate(async () => {
      const box = document.querySelector('#ov-extra');
      await document.fonts.ready;
      await Promise.all([...box.querySelectorAll('img')].map(el => el.decode()));
      return [box.scrollWidth-box.clientWidth, box.scrollHeight-box.clientHeight,
        [...box.querySelectorAll('button')].every(el => el.offsetHeight>=44),
        [...box.querySelectorAll('.boon-tier')].every(el => getComputedStyle(el,'::after').animationName==='none')];
    });
    console.log(lang,name,dims);
    assert.deepEqual(dims,[0,0,true,true]);
    await page.screenshot({path:out+'-'+name+'.jpg',quality:94});
  }
  await frame.evaluate(() => {
    const g = __game;
    const make = (id, r) => g.bless.makeCard(g.bless.byId.get(id),r);
    g.hud.showBlessing([make('bless01_d','legendary'),make('bless06_d','common'),make('bless08_d','common')], c=>g.applyBlessing(c));
  });
  await shot('single');
  assert.equal(await frame.locator('.boon img').count(),3);
  await page.keyboard.press('Tab');
  assert.equal(await frame.evaluate(()=>document.activeElement.dataset.blessing),'bless06_d');
  await frame.locator('[data-blessing=bless08_d]').tap();
  await frame.evaluate(() => {
    const g = __game, b = g.bless;
    const make = (id,r) => b.makeCard(b.byId.get(id),r);
    b.pick(make('bless01_a','rare'));
    const duo = b.offer().find(c=>c.duo);
    g.hud.showBlessing([make('bless01_a','rare'),make('bless03_a','legendary'),duo], c=>g.applyBlessing(c));
  });
  await shot('duo');
  assert.equal(await frame.locator('.boon img').count(),4);
  const replace = frame.locator('[data-blessing=bless03_a]');
  await replace.tap();
  await shot('confirm');
  await frame.locator('[data-confirm=no]').tap();
  assert.equal(await frame.evaluate(()=>document.activeElement.dataset.blessing),'bless03_a');
  assert(await frame.evaluate(()=>__game.bless.has('bless08_d')));
  await replace.tap();
  await frame.locator('[data-confirm=yes]').tap();
  assert(await frame.evaluate(()=>__game.bless.has('bless03_a') && !__game.bless.has('bless08_d') && !__game.paused && !__game.blessingOpen));
  assert.deepEqual(errors,[]);
  console.log('PASS');
}
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disk-cache-size=4096']});
  try { await check(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
