// Run against the normal game URL. Only the seven-shot candidate uses this layout.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
async function check(origin) {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing']});
  try {
    const page = await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:360,height:640}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    const url = new URL(origin);
    url.searchParams.set('opening','story');
    url.searchParams.set('dev','all');
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    const frame = await (await page.waitForSelector('#game-frame')).contentFrame();
    await frame.waitForSelector('#opening.reel:not([hidden])',{timeout:90000});
    for (const [width,height] of [[280,512],[320,568],[360,640],[390,844],[768,1024],[432,768]]) {
      await page.setViewportSize({width,height});
      const records = await frame.evaluate(async()=>{
        const root=document.querySelector('#opening');
        const get=s=>root.querySelector(s);
        const box=s=>get(s).getBoundingClientRect();
        const next=get('.opening-next'), play=get('.reel-play');
        const records=[];
        for(let scene=0;scene<=7;scene++){
          if(scene) next.click();
          if(scene===1) play.click();
          await get('.reel-close img').decode();
          if(scene===6){
            await Promise.all([...root.querySelectorAll('.reel-mobs img')].map(img=>img.decode()));
            if(!get('.reel-gang').src.includes('waiting_1_cutout') || !get('.reel-heckler').src.includes('transform_reactions_route-1'))throw Error('Wrong enemy for 1-0');
          }
          if(!get('.reel-wide').hidden) await get('.reel-wide').decode();
          for(const lang of ['zh-Hant','en','ja']){
            get('select').value=lang;
            get('select').dispatchEvent(new Event('change'));
            await document.fonts.ready;
            const art=box('.reel-art'), close=box('.reel-close'), strip=box('.reel-wide');
            const check=(ok,what)=>{if(!ok)throw Error([innerWidth,scene,lang,what].join(' '));};
            check(art.width>=innerWidth-1 && close.width>=innerWidth-1 && close.height>0,'collapsed art');
            check(box('footer').bottom<=innerHeight+1 && box('header').right<=innerWidth+1,'controls');
            check(get('header').scrollWidth<=innerWidth+1,'overflow');
            if(scene){
              check(box('article').top>=art.bottom-.5 && box('article').bottom<=box('footer').top+.5,'paper');
              check(box('h1').top>=box('article').top && box('p').bottom<=box('article').bottom,'caption');
            }
            if(scene>=3 && scene<=5){
              const img=get('.reel-wide');
              check(Math.abs(strip.height/strip.width-img.naturalHeight/img.naturalWidth)<.002,'strip aspect');
              check(strip.top>=close.bottom && strip.bottom<=art.bottom+1,'cropped strip');
            }
            if(scene===6){
              const speech=box('.reel-mobs span');
              check(speech.left>0 && speech.right<innerWidth && speech.bottom<box('.reel-gang').top,'speech');
            }
            // Replay the extrema and midpoint of the camera transform while paused.
            const image=get('.reel-close img'), saved=image.style.transform;
            for (const scale of [1,1.0175,1.035]) {
              image.style.transform='scale('+scale+')';
              const rect=image.getBoundingClientRect();
              check(rect.left<=.5 && rect.right>=innerWidth-.5 && rect.top<=close.top+.5 && rect.bottom>=close.bottom-.5,'blank edge');
              if(scene===5){
                const [top,bottom]=[.05,.55];
                check(rect.top+top*rect.height>=close.top && rect.top+bottom*rect.height<=close.bottom,'hand/feet');
              }
            }
            image.style.transform=saved;
            records.push([innerWidth,scene,lang]);
          }
        }
        next.click();
        return records;
      });
      console.log(width,height,records.length,'localized compositions');
      assert.equal(records.length,24);
      await frame.locator('#ov-opening').click();
    }
    await frame.locator('.opening-skip').click();
    await frame.waitForFunction(()=>__game.game.phase==='ready');
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
check(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1;});
