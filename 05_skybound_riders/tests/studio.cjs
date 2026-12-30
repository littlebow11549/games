const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
// Re-open, inspect, rotate and leave previews, then fly on the same canvas.
(async()=>{
  const mobile=process.env.SR_STUDIO!=='pc';
  const browser=await launch();
  try{
    const {page:p,snap,errors}=await newPage(browser,mobile?390:1280,mobile?844:720,mobile);
    p.setDefaultTimeout(125000);
    const go=v=>p.locator('[data-do="'+v+'"]').first().click();
    const variant=mobile?'portrait':'pc';
    const shot=k=>snap(variant+'-'+k);
    await p.addInitScript(()=>{

      const canvases=new Set(),get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(k,...args){
        const resource=get.call(this,k,...args);
        if(k==='webgl2'&&resource)canvases.add(resource);
        return resource;
      };
      window.studioInfo=()=>({contexts:canvases.size,err:[...canvases].map(x=>x.getError()),status:document.querySelector('.studio')?.dataset.loaded});
    });
    await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
    await p.locator('.title-stack').waitFor();
    await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false});
    await go('modes');await p.click('[data-id=free]');
    await p.evaluate(()=>{document.querySelector('.studio-open').click();document.querySelector('[data-do=back]').click()});
    assert.equal(await p.locator('.selected').getAttribute('data-id'),'blade');
    const roster=process.argv.slice(2);
    for(const id of roster.length?roster:['blade','angel','pilot','psy','armor']){
      await p.click('.card[data-id="'+id+'"]');await go('studio');
      await p.waitForSelector('.studio[data-loaded=yes]');
      const {contexts,err}=await p.evaluate(()=>studioInfo());
      assert.equal(contexts,1);assert.deepEqual(err,[0]);
      await shot(id);
      await go('inspect');await shot(id+'-close');
      await p.evaluate(()=>document.dispatchEvent(new Event('fullscreenchange')));
      assert.equal(await p.locator('.inspect').getAttribute('aria-pressed'),'true');
      await go('inspect');
      await p.selectOption('#motion','Glide');await shot(id+'-pose');
      await p.click('[data-id=special]');
      const r=await p.locator('.orbit-space').boundingBox(),y=r.y+r.height*.5;
      await p.mouse.move(r.width*.18,y);
      await p.mouse.down();await p.mouse.move(r.width*.735,y+8,{steps:4});await p.mouse.up();
      await shot(id+'-skill');
      if(mobile&&['angel','pilot'].includes(id)){
        await p.setViewportSize({width:844,height:390});
        await p.waitForFunction(()=>document.querySelector('#view').width>document.querySelector('#view').height);
        await shot(id+'-wide');
        await p.setViewportSize({width:390,height:844});
        await p.waitForFunction(()=>document.querySelector('#view').width<document.querySelector('#view').height);
      }
      await p.keyboard.press('ArrowLeft');await p.keyboard.press('Escape');
      assert.equal(await p.locator('.selected').getAttribute('data-id'),id);
      console.log('studio',variant,id,'ok');
    }
    await go('maps');
    await p.selectOption('#camera-mode','first');await go('launch');
    await p.waitForFunction(()=>srReview.session&&srReview.state.page==='flight');
    assert.equal(await p.evaluate(()=>srReview.session.chase.view),'first');
    assert.deepEqual(await p.evaluate(()=>studioInfo().err),[0]);
    await go('view');await shot('fly');
    await go('pause');await go('finish');await go('riders');
    await go('studio');await p.waitForSelector('.studio[data-loaded=yes]');
    assert.equal(await p.evaluate(()=>studioInfo().contexts),1);
    assert.deepEqual(errors,[]);console.log('one graphics context, passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
