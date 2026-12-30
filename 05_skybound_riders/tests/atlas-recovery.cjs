// One handset and one GL session. Fail individual image requests, never the 3D scene.
const {launch,newPage,origin,out,root}=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');

(async()=>{
  const {atlas,portals,tourFor}=await import('../js/atlas/catalog.js');
  const {translate,langs}=await import('../js/i18n.js');
  const browser=await launch(),log=[];
  const record=value=>{log.push(value);console.log(JSON.stringify(value))};
  try{
    const {page:p,errors,snap}=await newPage(browser,844,390,true);
    p.setDefaultTimeout(120000);
    const query=sel=>p.locator(sel).first();
    const go=id=>query('[data-do='+id+']').tap();
    const cmd=id=>query('[data-cmd='+id+']').tap();
    const field=id=>query('[data-map-field='+id+']');
    const ready=async(status='yes')=>{
      await p.waitForSelector('.survey[data-ready='+status+']');
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    };
    const failed=new Set([atlas.hollywood.base.file,atlas.wild.zones.canyon.detail.file]);
    const injected=[];
    await p.route('**/05_skybound_riders/css/*.css*',route=>{
      const file=path.join(root,new URL(route.request().url()).pathname);
      const body=fs.readFileSync(file,'utf8').replaceAll('env(safe-area-inset-bottom)','21px');
      return route.fulfill({body,contentType:'text/css'});
    });
    await p.route('**/pic/atlas/*.webp*',route=>{
      const name=path.basename(new URL(route.request().url()).pathname);
      if(!failed.has(name))return route.fallback();
      injected.push(name);
      return route.fulfill({status:503,contentType:'image/webp',body:''});
    });
    await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&stage=riders&lang=zh-Hant');
    await p.waitForSelector('.riders');
    await p.evaluate(()=>{
      srReview.freeze();
      Object.assign(srReview.state.settings,{audio:false,quality:'low',reduced:true});
    });
    await go('maps');
    for(const lang of langs){
      await p.evaluate(lang=>{srReview.state.settings.lang=lang},lang);
      await go('chart');
      await ready();
      await p.evaluate(()=>document.fonts.ready);
      assert.equal(await query('.chart').getAttribute('aria-label'),translate(lang,'chart'));
      for(const [width,height] of [[844,390],[568,320]]){
        await p.setViewportSize({width,height});
        await ready();
        const check=await p.evaluate(()=>{
          const credit=document.querySelector('#map-credit').getBoundingClientRect();
          const tools=document.querySelector('.map-tools').getBoundingClientRect();
          const misses=[];
          for(const e of document.querySelectorAll('.chart button,.chart select,#map-credit a')){
            const b=e.getBoundingClientRect();
            if(!b.width||e.disabled)continue;
            if(!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))misses.push(e.outerHTML.slice(0,110));
          }
          return {lang:document.documentElement.lang,w:innerWidth,h:innerHeight,
            orientation:document.documentElement.dataset.orientation,bottom:innerHeight-credit.bottom,
            gap:credit.top-tools.bottom,misses};
        });
        record(check);
        assert.equal(check.orientation,'landscape');
        assert.equal(check.lang,lang);assert.equal(check.w,width);assert.equal(check.h,height);
        assert(Math.abs(check.bottom-21)<.5&&check.gap>=0);assert.deepEqual(check.misses,[]);
        await cmd('recenter');
        await ready();
        if(lang==='en')await snap('atlas-safe-'+width);
      }
      await go('back');
    }
    // The coast lies outside the Hollywood detail tile. Retry the required overview.
    await query('[data-id=hollywood]').tap();
    await p.selectOption('#departure','2');
    await go('chart');
    await field('spot').selectOption('coast');
    await ready('error');
    const base=atlas.hollywood.base.file;
    assert.equal(await query('.survey').getAttribute('data-sheet'),base);
    assert(await query('.chart-reload').isVisible());
    record({failed:base,location:await field('spot').inputValue()});
    failed.delete(base);
    await cmd('reload');await ready();
    assert.equal(await field('spot').inputValue(),'coast');
    await cmd('go');
    assert.equal(await p.evaluate(()=>srReview.state.plan),'coast');
    record({recovered:base,plan:'coast'});
    await query('[data-id=wild]').tap();
    assert.equal(await p.evaluate(()=>srReview.state.plan),'');
    await p.selectOption('#zone','frost');
    await go('chart');await ready();await cmd('go');
    assert.equal(await p.evaluate(()=>srReview.state.plan),'tour');
    // Give the world overview enough space for the surveyed portal and
    // its tap area. Compact landscape layouts can offset crowded badges.
    await p.setViewportSize({width:390,height:844});
    await go('launch');await p.waitForSelector('#game[data-page=flight]');
    const pose=()=>p.evaluate(()=>{
      const {f}=srReview.session;
      return [f.x,f.y,f.z,f.time,f.speed,f.yaw,f.pitch,f.distance,f.skillCooldown];
    });
    const start=await pose(),spawn=atlas.wild.zones.frost.start;
    assert.deepEqual(start.slice(0,3),[spawn.x,spawn.y,spawn.z]);
    const first=tourFor({map:'wild',zone:'frost'})[0].key;
    assert.equal(await p.evaluate(()=>srReview.session.goals.target.key),first);
    record({start,first});
    p.setDefaultTimeout(30000);
    await p.evaluate(()=>srReview.step(2.4));
    const before=await pose();
    // Tap the actual surveyed coordinates on the north-up world overview.
    await go('chart');await ready();
    const point=portals.find(p=>p.key==='canyon');
    const canvas=query('.survey');
    async function tapPortal(){
      await cmd('overview');
      await p.waitForSelector('.survey[data-sheet="'+atlas.wild.base.file+'"][data-ready=yes]');
      const box=await canvas.boundingBox(),scale=Number(await canvas.getAttribute('data-scale'));
      const x=box.x+box.width/2+point.x*scale,y=box.y+box.height/2+point.z*scale;
      await p.touchscreen.tap(x,y);
      const target=await query('.chart').getAttribute('data-target');
      record({tap:[x,y],target});
      assert.equal(target,point.key);
    }
    await tapPortal();
    await ready('error');
    const detail=atlas.wild.zones.canyon.detail.file;
    assert.equal(await canvas.getAttribute('data-sheet'),detail);
    assert(await query('.chart-reload').isVisible());
    await snap('atlas-offline');
    await go('back');
    assert.equal(await p.evaluate(()=>srReview.state.page),'flight');
    assert.deepEqual(await pose(),before);
    assert.equal(await p.evaluate(()=>srReview.session.goals.target.key),first);
    record({failed:detail,resumed:before,preserved:first});
    await go('chart');await ready();
    await field('zone').selectOption('canyon');await ready('error');
    failed.delete(detail);await cmd('reload');await ready();
    assert.equal(await field('zone').inputValue(),'canyon');
    await tapPortal();await ready();
    await cmd('go');
    assert.deepEqual(await pose(),before);
    const actual=await p.evaluate(()=>{
      const {goals,options}=srReview.session;
      return {origin:options.zone,key:goals.target.key,xyz:[goals.target.x,goals.target.y,goals.target.z],tour:goals.tour};
    });
    assert.deepEqual(actual,{origin:'frost',key:'canyon',xyz:[point.x,point.y,point.z],tour:''});
    await go('chart');await ready();await cmd('clear');
    assert.equal(await p.evaluate(()=>srReview.session.goals.target),null);
    assert.deepEqual(await pose(),before);
    await p.evaluate(()=>srReview.step(.15));
    assert((await pose())[3]>before[3]);
    assert.deepEqual([...new Set(injected)],[base,detail]);
    const unexpected=errors.filter(e=>!/Failed to load resource.*503/i.test(e));
    record({actual,injected,unexpected});assert.deepEqual(unexpected,[]);
  }finally{
    fs.writeFileSync(path.join(out,'atlas-recovery.json'),JSON.stringify(log,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e.stack);process.exitCode=1});
