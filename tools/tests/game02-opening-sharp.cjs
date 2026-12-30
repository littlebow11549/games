// Run from the real index URL. Test a first visit, a returning player and the
// two isolated QA links without modifying an existing player's browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',
    args:['--disable-gpu-compositing','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,
      ignoreHTTPSErrors:process.env.QA_IGNORE_TLS==='1'});
    p.setDefaultTimeout(120000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    p.on('request',r=>{if(r.url().includes('prologue_dream_route-3'))errors.push('retired illustration requested');});
    const base=new URL(process.env.GAME_URL||'http://127.0.0.1:8000/02_brave_guy/');
    async function enter(params={}){
      const url=new URL(base);
      for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
      await p.goto(url.href,{waitUntil:'domcontentloaded'});
      const frame=await (await p.waitForSelector('#game-frame')).contentFrame();
      await frame.waitForFunction(()=>window.__booted);
      return frame;
    }
    let f=await enter();
    const shot=async name=>{
      if(process.env.SHOT_DIR)await p.screenshot({path:path.join(process.env.SHOT_DIR,name+'.png')});
    };
    const scene=async name=>{
      await f.waitForSelector('#opening.reel[data-scene="'+name+'"]:not([hidden])');
      const width=await f.locator('.reel-close img').evaluate(async im=>{await im.decode();return im.naturalWidth;});
      if(name==='cover'||name==='resolve')assert.equal(width,1024);
      assert(await f.evaluate(()=>document.querySelector('.reel-art').offsetWidth===innerWidth));
      assert(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };
    const save=()=>f.evaluate(()=>localStorage.getItem('braveguy.save.v1'));
    const stages=async()=>{
      await f.waitForSelector('#overlay.stages #ov-stages');
      assert.deepEqual(await f.locator('#ov-stages button:enabled i').allTextContents(),
        ['1-0','1-1','1-2','1-3','1-4','2-1','2-2','3-0','3-1','3-2','3-3','3-4','3-6','3-7','3-5','4-1']);
      assert(await f.evaluate(()=>!!window.__dev));
    };
    await scene('cover');
    await shot('opening-cover');
    await f.locator('.opening-skip').click();
    await f.waitForSelector('#ov-opening');
    assert(JSON.parse(await save()).seenOpening);
    f=await enter();
    assert.equal(await f.evaluate(()=>__game.game.phase),'ready');
    assert.equal(await f.evaluate(()=>!!window.__dev),false);
    assert.equal(await f.locator('#ov-stages button:enabled').count(),1);
    const original=await save();
    for(const [width,height] of [[390,844],[320,568],[1280,900]]){
      await p.setViewportSize({width,height});
      await f.locator('#ov-opening').click();
      await scene('cover');
      await f.locator('.opening-next').click();
      await f.locator('.reel-play').click();
      for(const name of ['noise','sleep','door','fall','angel','fear','resolve']){
        await scene(name);
        if(name==='angel'||name==='fear'){
          const art=f.locator(name==='angel'?'.reel-wide':'.reel-heckler');
          assert.equal(await art.evaluate(async im=>{await im.decode();return im.naturalWidth;}),name==='angel'?1024:627);
          if(name==='fear')assert.equal(await f.locator('.reel-gang').evaluate(async im=>{await im.decode();return im.naturalWidth;}),1672);
          const box=await art.boundingBox();
          assert(box.width>80&&box.height>100&&await art.isVisible());
          await shot('opening-'+name+'-'+width);
        }
        await f.locator('.opening-next').click();
      }
      await f.waitForSelector('#ov-opening');
    }
    await p.setViewportSize({width:390,height:844});
    for(const opening of ['story',null]){
      f=await enter({dev:'all',...(opening?{opening}:{}),previewStage:'all'});
      if(opening){
        await scene('cover');
        await f.locator('.opening-skip').click();
      }
      await stages();
      await shot(opening?'after-story':'direct-all');
      assert.equal(await save(),original);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS first play, persisted skip, replay in three sizes, actual art, both 16-stage links, save isolation');
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
