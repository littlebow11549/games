const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
const trial=!process.argv.includes('--classic');
(async()=>{
 const browser=await launch();
 try {
  for (const [device,w,h] of [['desktop',1440,900],['mobile',390,844]]){
    const {page:p,snap,errors}=await newPage(browser,w,h,w===390);
    await p.goto(origin+'?game=skybound-riders'+(trial?'&lang=zh-Hant':'&art=classic'));
    for(const lang of ['zh-Hant','en','ja']){
      await p.selectOption('#language',lang);
      await p.locator('#world .art.on').first().waitFor();
      await p.evaluate(async()=>{
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll('#rail img, [data-game-id="skybound-riders"] .tile img')].map(i=>{
          i.loading='eager';return i.decode();
        }));
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      });
      await snap('hub-'+device+'-'+lang);
      const item=p.locator('[data-game-id="skybound-riders"] .tile');
      const url=origin+'05_skybound_riders/'+(trial?'?map=streets&from=game-center&v=r54-infinity&lang=':'?from=game-center&lang=')+lang;
      const bg=await p.locator('#world .art.on img').evaluate(im=>im.currentSrc);
      assert(bg.endsWith('skybound-riders_'+(trial?'flight_':'')+device+'.webp'));
      const logo=await p.locator('#hero-logo').evaluate(im=>im.currentSrc);
      assert.equal(logo.includes('flight_logo_'),trial);
      assert(logo.endsWith('_logo_'+(lang==='zh-Hant'?'zh':lang)+'.webp'));
      if(trial&&lang==='zh-Hant'){
        await item.screenshot({path:require('node:path').join(require('./browser.cjs').out,'tile-'+device+'.png')});
        await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      }
      assert.equal(await item.evaluate(e=>e.href),url);
      assert.equal(await p.locator('#hero-play').evaluate(e=>e.href),url);
      const shape=await p.locator('#hero-logo').evaluate(im=>[im.naturalWidth,im.naturalHeight]);
      assert.deepEqual(shape,[1536,1024]);
      const rail=p.locator('#rail [data-art="skybound-riders"] img');
      assert.equal(await rail.count(),1);
      const [src,width]=await rail.evaluate(el=>[el.currentSrc,el.naturalWidth]);
      assert(src.endsWith(trial?'skybound-riders_flight_icon_v2.webp':'skybound-riders_icon.webp'));
      assert.equal(width,1024);
      const b=await p.locator('#hero-play').boundingBox();
      assert(b.y+b.height<h);
    }
    await p.locator('[data-filter=action]').click();
    await p.locator('[data-favorite-id=skybound-riders]').click();
    await p.locator('[data-filter=favorites]').click();
    assert.equal(await p.locator('[data-game-id=skybound-riders]').count(),1);
    console.log(device,errors);
    assert.equal(errors.length,0);
    await p.context().close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
