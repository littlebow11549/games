const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try {
  for (const [device,w,h] of [['desktop',1440,900],['mobile',390,844]]){
    const {page:p,snap,errors}=await newPage(browser,w,h,w===390);
    await p.goto(origin+'?game=skybound-riders');
    for(const lang of ['zh-Hant','en','ja']){
      await p.selectOption('#language',lang);
      await p.locator('#world .art.on').first().waitFor();
      await p.evaluate(()=>document.fonts.ready);
      await snap('hub-'+device+'-'+lang);
      const item=p.locator('[data-game-id="skybound-riders"] .tile');
      const url=origin+'05_skybound_riders/?from=game-center&lang='+lang;
      assert.equal(await item.evaluate(e=>e.href),url);
      assert.equal(await p.locator('#hero-play').evaluate(e=>e.href),url);
      const shape=await p.locator('#hero-logo').evaluate(im=>[im.naturalWidth,im.naturalHeight]);
      assert.deepEqual(shape,[1536,1024]);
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
