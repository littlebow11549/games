// Regression for SR-20.1. A long press can end on top of a new button.
// Keep the real 5-second timer and use the normal entry without dev mode.
const assert=require('node:assert/strict');
const {launch,newPage,origin}=require('./browser.cjs');
const langText={
  'zh-Hant':['開啟無限衝刺？','開啟密技','取消'],
  ja:['無限ブーストをオンにする？','オンにする','キャンセル'],
  en:['Enable Infinite Boost?','Enable','Cancel']
};
const webkit=!!process.env.SR_WEBKIT;
async function check(browser,lang,preview,width,height){
  const {page,errors}=await newPage(browser,width,height,true);
  try{
    const tag=preview?'r56-art&art=celestial':'r55-flight';
    await page.goto(origin+'05_skybound_riders/?map=streets&from=game-center&v='+tag+'&lang='+lang);
    const logo=page.locator('.title-stack .logo');
    const dialog=page.locator('.boost-pass[open]');
    const version=page.locator('.version');
    const enabled=async()=>/∞/.test(await version.innerText());
    await logo.waitFor();
    assert.equal(await logo.getAttribute('data-locale'),lang);
    assert.equal(await page.evaluate(()=>typeof window.srReview),'undefined');
    const cdp=webkit?null:await page.context().newCDPSession(page);
    const press=async(x,y)=>{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      else{await page.mouse.move(x,y);await page.mouse.down()}
    };
    const release=async()=>{
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.mouse.up();
    };
    const details=()=>page.evaluate(()=>{
      const dialog=document.querySelector('.boost-pass');
      return {
        labels:['name','yes','no'].map(k=>document.getElementById('boost-'+k).innerText.trim()),
        buttons:['no','yes'].map(k=>{
          const {x,y,width,height}=document.getElementById('boost-'+k).getBoundingClientRect();
          return {x,y,width,height};
        }),
        overflow:dialog.scrollWidth-dialog.clientWidth
      };
    });
    const title=await logo.boundingBox();
    let x=Math.round(title.x+.5*title.width),y=Math.round(title.y+.5*title.height);
    for(const key of ['no','yes']){
      const started=Date.now();
      await press(x,y);
      await dialog.waitFor({timeout:25000});
      assert(Date.now()-started>=4970);
      const {buttons,labels,overflow}=await details();
      assert.deepEqual(labels,langText[lang]);
      assert(overflow<=1);
      for(const box of buttons){
        assert(box.width>=44&&box.height>=44);
        assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
      }
      await release();
      // In Chromium a compatible click can arrive after the finger is up.
      // Exercise both targets explicitly even on engines without that quirk.
      for(const id of ['yes','no']){
        await page.locator('#boost-'+id).dispatchEvent('click',{detail:1});
        assert.equal(await dialog.count(),1);
        assert.equal(await enabled(),false);
      }
      if(key==='no'){
        const yes=page.locator('#boost-yes');
        const finger={pointerId:9,pointerType:'touch',isPrimary:true,button:0};
        for(const issue of ['secondary','mismatch','pointercancel','blur']){
          await yes.dispatchEvent('pointerdown',{...finger,isPrimary:issue!=='secondary'});
          if(issue==='pointercancel')await yes.dispatchEvent('pointercancel',finger);
          if(issue==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
          await yes.dispatchEvent('pointerup',{...finger,pointerId:issue==='mismatch'?8:9});
          await yes.dispatchEvent('click',{detail:1});
          assert.equal(await dialog.count(),1,issue);
          assert.equal(await enabled(),false);
        }
      }
      if(lang==='en'&&key==='yes'){
        await page.locator('#boost-yes').focus();
        await page.keyboard.press('Enter');
      }else await page.locator('#boost-'+key).tap();
      await dialog.waitFor({state:'hidden'});
      assert.equal(await enabled(),key==='yes');
      if(key==='no'&&width===390&&height===844){
        // Put the next finger right where the confirm button will appear.
        x=Math.round(buttons[1].x+buttons[1].width*.5);
        y=Math.round(buttons[1].y+buttons[1].height*.5);
        assert(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('.intro-page')&&
          !document.elementFromPoint(x,y)?.closest('button,a'),[x,y]));
      }
    }
    await page.reload();
    await logo.waitFor();
    assert.equal(await enabled(),false);
    assert.deepEqual(errors,[]);
    console.log(lang,tag,width,height,'release, cancel, consent, reset OK');
  }finally{await page.context().close()}
}
(async()=>{
  const browser=await launch();
  try{
    for(const row of [['ja',true,390,844],['zh-Hant',false,390,844],['en',true,320,568],
      ['ja',false,844,390],['zh-Hant',true,844,390],['en',false,320,568]]){
      await check(browser,...row);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
