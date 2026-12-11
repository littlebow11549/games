// Run with Playwright installed: HUB_URL=http://localhost:8000/ node tools/check_hub.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({locale:'zh-TW'});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=process.env.HUB_URL||'http://127.0.0.1:8000/';await page.goto(url);
 assert.deepEqual(await page.locator('#language option').evaluateAll(opts=>opts.map(x=>x.value)),['zh-Hant','en','ja']);
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:960});
  for(const language of ['zh-Hant','en','ja']){
   await page.selectOption('#language',language);
   await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('[data-game-logo],.game-icon img')].map(x=>x.decode()));});
   const pairs=await page.evaluate(()=>[...document.querySelectorAll('.game-card')].map(card=>card.querySelector('.game-icon img').getAttribute('src')===document.querySelector(`[data-game-logo="${card.dataset.gameId}"]`).getAttribute('src')));
   assert.deepEqual(pairs,[true,true,true]);
   const layout=await page.evaluate(()=>({language:document.documentElement.lang,overflow:document.documentElement.scrollWidth>innerWidth,columns:getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length,heading:document.querySelector('h1').getBoundingClientRect().bottom,bannerBottom:document.querySelector('.banner').getBoundingClientRect().bottom,images:[...document.images].every(i=>i.complete&&i.naturalWidth)}));
   assert.equal(layout.language,language);assert.equal(layout.overflow,false,`${width}/${language}: overflow`);assert.ok(layout.heading<layout.bannerBottom,`${width}/${language}: banner overlap`);
   assert.equal(layout.columns,width>760?4:2);assert.equal(await page.locator('.empty-slot').count(),1);
  }
 }
 await page.selectOption('#language','ja');await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'ja');
 await page.locator('[data-filter="favorites"]').click();assert.equal(await page.locator('.game-card').count(),0);assert.ok(await page.locator('#result-status').textContent());
 await page.locator('[data-filter="all"]').click();
 await page.locator('.favorite-button').first().click();assert.equal(await page.locator('.favorite-button').first().getAttribute('aria-pressed'),'true');
 await page.locator('[data-filter="favorites"]').click();assert.equal(await page.locator('.game-card').count(),1);
 await page.reload();assert.equal(await page.locator('.favorite-button').first().getAttribute('aria-pressed'),'true');
 await page.locator('[data-filter="action"]').click();assert.equal(await page.locator('.game-card').count(),2);assert.ok((await page.locator('.game-card a').first().getAttribute('href')).endsWith('02_brave_guy/'));await page.locator('[data-filter="casual"]').click();assert.equal(await page.locator('.game-card').count(),0);
 await page.locator('[data-filter="puzzle"]').click();assert.equal(await page.locator('.game-card').count(),1);
 await page.locator('[data-filter="favorites"]').click();await page.locator('.favorite-button').first().click();assert.equal(await page.locator('.game-card').count(),0);assert.equal(await page.locator('#favorite-count').textContent(),'0');
 await page.locator('[data-filter="all"]').click();await page.selectOption('#language','zh-Hant');
 await page.setViewportSize({width:1440,height:1080});await page.screenshot({path:require('node:path').join(__dirname,'..','assets','preview')+'/game_center_branding02_hub_banner_desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:require('node:path').join(__dirname,'..','assets','preview')+'/game_center_branding03_hub_banner_mobile.png',fullPage:true});
 await page.selectOption('#language','ja');await page.screenshot({path:require('node:path').join(__dirname,'..','assets','preview')+'/game_center_branding04_hub_banner_japanese.png',fullPage:true});
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.banner-orbit').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 const popupPromise=page.waitForEvent('popup');await page.locator('.primary').click();const popup=await popupPromise;await popup.waitForLoadState();assert.ok(popup.url().endsWith('/01_memory_crash/'));assert.equal(page.url(),url);const closed=popup.waitForEvent('close');await popup.locator('#btnExitGame').click();await closed;
 const restricted=await browser.newContext({locale:'zh-CN'});await restricted.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled');}}));const rp=await restricted.newPage();await rp.goto(url);assert.equal(await rp.locator('html').getAttribute('lang'),'zh-Hant');await rp.selectOption('#language','en');await rp.locator('.favorite-button').first().click();assert.equal(await rp.locator('.favorite-button').first().getAttribute('aria-pressed'),'true');await restricted.close();
 const corrupt=await browser.newContext({locale:'en-US'});await corrupt.addInitScript(()=>{localStorage.setItem('gamehub_language','invalid');localStorage.setItem('gamehub_favorites','{broken');});const cp=await corrupt.newPage();await cp.goto(url);assert.equal(await cp.locator('html').getAttribute('lang'),'en');assert.equal(await cp.locator('#favorite-count').textContent(),'0');await corrupt.close();
 assert.deepEqual(errors,[]);console.log('PASS: 12 locale/viewport layouts; language and favorite persistence; filters; empty states; blocked/corrupt storage; reduced motion; play link.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
