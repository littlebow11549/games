// Usage: node tools/qa/expedition.cjs http://localhost:8080/index.html /tmp/h4
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [entry,out]=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try {
    for (const [width,height,lang] of [[320,568,'zh-Hant'],[390,844,'zh-Hant'],[375,812,'ja'],[360,800,'en']]) {
      const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('response',r=>{if(r.status()>=400 && /expedition|radar-frame/.test(r.url())) errors.push(r.url());});
      p.setDefaultTimeout(90000);
      const load=async params=>{
        const url=new URL(entry);
        url.search=new URLSearchParams({lang,reduce:'1',...params});
        await p.goto(url.href,{waitUntil:'domcontentloaded'});
        const f=await (await p.waitForSelector('#ew-h5')).contentFrame();
        await f.waitForFunction(()=>!document.querySelector('#boot')&&!!document.querySelector('#title-start'));
        return f;
      };
      const shot=n=>p.screenshot({path:out+'/'+width+'-'+n+'.jpg',type:'jpeg',quality:90});
      let f=await load({});
      const title='#title-start';
      await f.locator(title).waitFor();
      const old=await f.locator(title).boundingBox();
      assert.ok(await f.locator(title).getAttribute('data-caption'));
      await f.locator(title+' span').waitFor();
      assert.ok(old.width>0 && old.height>=44);
      const label=await f.locator(title+' span').boundingBox();
      assert.ok(Math.abs((label.x+label.width/2)+6-(old.x+old.width/2))<1);
      assert.ok(label.x>=old.x && label.x+label.width<=old.x+old.width*.88);
      assert.match(await f.locator(title).evaluate(b=>getComputedStyle(b).backgroundImage),/start-plate/);
      if(lang==='ja') {
        const font=await f.locator(title+' span').evaluate(async el=>{
          await document.fonts.ready;
          return [getComputedStyle(el).fontWeight,document.fonts.check('900 20px "EW Sprint JP"',el.textContent)];
        });
        assert.deepEqual(font,['900',true]);
      }
      for(const tool of ['#enable-music','#title-settings']) {
        assert.doesNotMatch(await f.locator(tool).evaluate(el=>getComputedStyle(el).backgroundImage),/expedition-frame/);
      }
      await shot('title');
      await f.locator('#review-confirm').evaluate(d=>d.showModal());
      for(const btn of await f.locator('#review-confirm button').all()){
        assert.match(await btn.evaluate(el=>getComputedStyle(el).backgroundImage),/expedition-frame/);
      }
      await shot('confirm');
      await f.locator('#review-confirm [value=cancel]').tap();
      await f.locator(title).tap();
      await f.locator('#opening').waitFor();
      f=await load({quickpass:'1',show:'skills',stage:'1-1'});
      await f.locator('#pad .ult.ready').waitFor();
      const keys=await f.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#pad button:not(.interact)')].map(b=>{
        const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        return [b.dataset.act,{x,y,hit:document.elementFromPoint(x,y)?.closest('button')===b}];
      })));
      assert.equal(Object.keys(keys).length,7);
      assert.ok(Object.values(keys).every(k=>k.hit));
      assert.ok(keys.ult.y<keys.switch.y && keys.switch.y<keys.attack.y && keys.attack.y<keys.skill.y && keys.skill.y<keys.dodge.y);
      assert.ok(keys.skill.x<keys.attack.x && keys.bond.x>keys.attack.x && keys.switch.x<keys.cycleTarget.x);
      for(const sel of ['#btn-help','summary.ew-quick-trigger']) {
        assert.doesNotMatch(await f.locator(sel).evaluate(el=>getComputedStyle(el).backgroundImage),/expedition-frame/);
      }
      await shot('combat');
      const map=f.locator('.ew-mm-toggle');
      await map.tap();
      assert.equal(await map.getAttribute('aria-expanded'),'true');
      await shot('map');
      await map.tap();
      await f.locator('summary.ew-quick-trigger').tap();
      const buttons=f.locator('.ew-quick-actions button');
      await buttons.nth(3).waitFor();
      const [go,story,fight,boss]=await buttons.evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()));
      assert.ok(fight.y<go.y && boss.y<story.y && fight.x<boss.x && go.x<story.x);
      await shot('panel');
      f=await load({quickpass:'1',show:'panel'});
      await f.locator('#ew-quick-stage').selectOption('3-1');
      const short=f.locator('.ew-quick-actions button');
      await short.nth(3).waitFor({state:'hidden'});
      assert.ok((await short.nth(2).boundingBox()).width>(await short.first().boundingBox()).width*1.8);
      await shot('panel-short');
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS',width,lang);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
