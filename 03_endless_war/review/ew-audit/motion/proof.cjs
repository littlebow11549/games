// Screenshot evidence + scrub / mobile / model switching smoke tests.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const errors=[],page=await browser.newPage({viewport:{width:1180,height:945}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',res=>{if(!res.ok()&&res.status()!==304)errors.push(res.url()+': '+res.status())});
    await page.goto((process.argv[2]||'http://127.0.0.1:8965')+'/03_endless_war/review/ew-audit/motion/');
    async function shot(name,expected,progress){
      await page.waitForFunction(()=>!document.querySelector('#pending').textContent&&document.querySelector('#time').textContent);
      assert.match(await page.locator('#title').innerText(),expected);
      await page.evaluate(value=>{
        const slider=document.querySelector('#transport');slider.value=value;slider.dispatchEvent(new Event('input'));
      },progress);
      await page.waitForTimeout(350);
      assert.equal(await page.locator('#play').innerText(),'播放');
      assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
      await page.evaluate(()=>scrollTo(0,0));
      if(name)await page.screenshot({path:path.join(__dirname,name+'.png')});
    }
    await shot('interrupt',/衛焰/,475);
    await page.click('[data-id=shipo]');
    await page.selectOption('#tab','clips');
    await page.click('text=震地');
    await shot('quake',/石破/,262);
    await page.selectOption('#people select','ar114/xuangui.glb');
    await page.locator('#list button').filter({hasText:'跑步'}).click();
    await shot('turtle',/旋龜/,513);
    await page.setViewportSize({width:390,height:900});
    await page.click('[data-id=shenting]');
    await page.selectOption('#tab','actions');
    await shot('mobile',/沈霆/,475);
    await page.selectOption('#people select','ar112/miner.glb');
    await shot(null,/礦工/,200);
    await page.click('[data-id=weiyan]');
    await page.selectOption('#tab','source');
    await shot(null,/衛焰/,220);
    assert.deepEqual(errors,[]);
    console.log('PASS 4 screenshots, 6 switches, no horizontal overflow or page errors.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
