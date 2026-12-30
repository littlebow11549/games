// BG-07. Run against the real index URL in an isolated browser context.
// GAME_URL=http://127.0.0.1:8168/02_brave_guy/ node tools/qa/playtest-regressions.cjs
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = new URL(process.env.GAME_URL || 'http://127.0.0.1:8867/02_brave_guy/');
const mobile = {isMobile:true, hasTouch:true, viewport:{width:320,height:568},
  ignoreHTTPSErrors:process.env.QA_IGNORE_TLS==='1'};

async function enter(page, params) {
  const url = new URL(base);
  for(const [k,v] of Object.entries(params)) url.searchParams.set(k,v);
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const frame = await (await page.waitForSelector('#game-frame')).contentFrame();
  await frame.waitForFunction(()=>window.__booted || document.querySelector('#boot-retry')?.hidden === false);
  assert(await frame.evaluate(()=>!!window.__booted),'boot unexpectedly offered a retry');
  return frame;
}

async function fontFailure(browser, lang, stall) {
  const page = await browser.newPage(mobile);
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  const pending = [];
  let loads=0;
  await page.route('**/*notosansjp*.woff2*',route=>{
    loads++;
    if(stall) pending.push(route);
    else return route.abort('failed');
  });
  try {
    const f = await enter(page,{lang});
    await f.locator('.opening-skip').tap();
    await f.locator('#ov-opening').waitFor();
    assert.equal(await f.locator('html').getAttribute('lang'),lang);
    assert.equal(await f.locator('#ov-stages button:enabled').count(),1);
    assert.equal(loads,lang==='ja'?1:0);
    if (lang==='en') {
      // A first-time player has no character picker. A confirmed restart must
      // still close the pause menu and restart 1-0 immediately.
      await f.locator('#ov-btn').tap();
      await f.locator('#dlg-skip').tap();
      await f.locator('#btn-pause').tap();
      await f.locator('#pm-restart').tap();
      await f.locator('#dlg-skip').waitFor();
      assert(await f.locator('#pause-menu').isHidden());
      assert(await f.locator('#roster-picker').isHidden());
      assert.deepEqual(await f.evaluate(()=>[__game.game.stage,__game.game.paused]),[0,false]);
      console.log('PASS regular single-character restart');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS boot and skip',lang,stall?'stalled font':'offline font','requests',loads);
  } finally {
    for(const route of pending) await route.abort();
    await page.close();
  }
}

async function battleChecks(browser) {
  const page=await browser.newPage(mobile);
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  try {
    const f=await enter(page,{dev:'all',previewStage:'1-2',previewCharacter:'brave',lang:'en'});
    const tap=selector=>f.locator(selector).tap();
    const shot=async name=>{
      if(process.env.SHOT_DIR)await page.screenshot({path:require('node:path').join(process.env.SHOT_DIR,name+'.png')});
    };
    const play=async()=>{
      await tap('#dlg-skip');
      await f.waitForFunction(()=>__game.game.phase==='playing' && !__game.dialog);
    };
    await play();
    await f.waitForFunction(()=>__game.game.time > 0);
    await tap('#btn-pause');
    const snapshot=()=>f.evaluate(()=>[__game.game.time,__game.hero.hp,__game.game.paused,
      document.querySelector('#btn-pause').classList.contains('on'),!document.querySelector('#pause-menu').hidden]);
    const before=await snapshot();
    assert.deepEqual(before.slice(2),[true,true,true]);
    for(const via of ['back','escape']){
      await tap('#pm-restart');
      await f.locator('#roster-picker[open]').waitFor();
      if(via==='back') await tap('.roster-cancel');
      else await page.keyboard.press('Escape');
      await f.locator('#roster-picker').waitFor({state:'hidden'});
      await f.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert.deepEqual(await snapshot(),before,'cancel via '+via);
    }
    await shot('pause-cancel');
    await tap('#pm-resume');
    await f.waitForFunction(t=>__game.game.time>t,before[0]);
    await tap('#btn-pause');
    await tap('#pm-restart');
    await tap('.roster-card[data-character=brave]');
    await play();
    assert.deepEqual((await snapshot()).slice(2),[false,false,false]);
    console.log('PASS restart cancel by touch and Escape, resume and confirmed restart');
    const ult=f.locator('[data-action=ult]');
    const coach=f.locator('#coach');
    await f.waitForFunction(()=>!document.querySelector('#coach').hidden && document.querySelector('#coach').textContent.includes('ultimate'));
    assert(await ult.isVisible());
    assert(await ult.evaluate(e=>e.classList.contains('ready')));
    await f.locator('#route-guide').waitFor();
    assert(await f.evaluate(()=>{
      const hint = document.querySelector('#route-guide').getBoundingClientRect();
      const lesson = document.querySelector('#coach').getBoundingClientRect();
      return hint.top >= lesson.bottom;
    }),'the direction and the ultimate lesson should both be readable');
    await shot('ult-on');
    await f.evaluate(()=>{__game.hero.silenceT=30;});
    await f.waitForFunction(()=>!document.querySelector('[data-action=ult]').classList.contains('ready'));
    assert(await coach.isHidden() || !/ultimate|Use your skills/i.test(await coach.textContent()));
    await f.evaluate(()=>{__game.hero.silenceT=0;});
    await f.waitForFunction(()=>document.querySelector('[data-action=ult]').classList.contains('ready'));
    assert.match(await coach.innerText(),/ultimate/);
    await f.evaluate(()=>{__game.hero.courage=0;});
    await ult.waitFor({state:'hidden'});
    assert(await coach.isHidden() || !(await coach.textContent()).includes('ultimate'));
    assert(!await f.evaluate(()=>__game.save.tips.includes('ult')));
    await f.locator('#angel-bubble').waitFor();
    assert(await f.evaluate(()=>{
      const hint=document.querySelector('#route-guide');
      const a=hint.getBoundingClientRect(), b=document.querySelector('#angel-bubble').getBoundingClientRect();
      return getComputedStyle(hint).visibility==='hidden' ||
        a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom;
    }),'route label covers the support line');
    await shot('ult-off');
    await f.locator('#angel-bubble').waitFor({state:'hidden'});
    await f.locator('#route-guide').waitFor();
    assert.equal(await f.locator('#route-guide').evaluate(e=>e.style.translate),'');
    console.log('PASS silence, recovery, transformation expiry and unlearned ultimate');
    await tap('#btn-quick-clear');
    await f.waitForFunction(()=>{__dev.skipDialog();return __game.cinematics.state?.mode==='boss';});
    await tap('.cinema-skip');
    await f.waitForFunction(()=>__game.game.bossSpawned && __game.game.phase==='playing');
    await f.evaluate(()=>__game.endGame(false));
    await f.locator('#cinema[data-mode="defeat"]').waitFor();
    await tap('.cinema-skip');
    await f.locator('#overlay[data-outcome="defeat"]').waitFor();
    for (const [lang,pattern] of [['en',/wave 1/],['ja',/第1波/],['zh-Hant',/第 1 波/]]) {
      await tap('#overlay [data-lang="'+lang+'"]');
      assert.match(await f.locator('#ov-load').innerText(),pattern);
      assert(await f.locator('#ov-btn').evaluate(e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().bottom<=innerHeight));
      // The atlas for a newly selected language may still be downloading.
      const asset = await f.locator('#ov-title .word-art').evaluate(async el=>{
        const img = new Image();
        img.src = getComputedStyle(el).backgroundImage.slice(5,-2);
        await img.decode();
        return [img.naturalWidth, new URL(img.src).pathname];
      });
      assert.equal(asset[0],1536);
      assert(asset[1].endsWith('_'+(lang==='zh-Hant'?'zh':lang)+'.webp'));
      await shot('boss-defeat-'+lang);
    }
    await tap('#ov-btn');
    await tap('.roster-card[data-character=brave]');
    await play();
    assert.deepEqual(await f.evaluate(()=>[__dev.state().stage,__game.game.bossSpawned,__dev.gates().map(g=>g.open)]),['1-2',false,[false,false]]);
    assert.equal(await f.evaluate(()=>localStorage.getItem('braveguy.save.v1')),null);
    console.log('PASS three boss retry messages, restart back at the beginning and isolated save');
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}

async function run() {
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--disable-gpu-compositing','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    await battleChecks(browser);
    for(const lang of ['en','zh-Hant','ja']) await fontFailure(browser,lang,false);
    await fontFailure(browser,'ja',true);
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
