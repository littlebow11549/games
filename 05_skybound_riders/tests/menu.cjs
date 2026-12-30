const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try {
  const sizes=[['pc',1440,810,false,'zh-Hant'],['phone',844,390,true,'zh-Hant'],
    ['tablet',1024,768,true,'en'],['small',667,320,true,'ja'],['compact',568,320,true,'en']];
  sizes.push(['portrait',390,844,true,'zh-Hant'],['pocket',320,568,true,'en'],['tall',412,915,true,'ja'],['pad',768,1024,true,'zh-Hant']);
  for(const [kind,w,h,touch,lang] of sizes){
    if(process.argv.length>2&&!process.argv.slice(2).includes(kind))continue;
    const {page:p,snap,errors}=await newPage(browser,w,h,touch);
    const go=key=>p.locator('[data-do="'+key+'"]').first().click();
    p.on('pageerror',e=>console.error(e.stack));
    await p.goto(origin+'05_skybound_riders/?lang='+lang,{waitUntil:'domcontentloaded'});
    await p.locator('.title-stack').waitFor();
    await p.evaluate(()=>document.fonts.ready);
    assert.equal(await p.locator('html').getAttribute('lang'),lang);
    const verify=async name=>{
      await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
      if(process.env.SR_ALL||['pc','phone','portrait'].includes(kind)||['title','roles','places'].includes(name))await snap(kind+'-'+name);
      const clipping=await p.evaluate(()=>[...document.querySelectorAll('#menu button,#menu select,#menu small,#menu .name b')].filter(el=>{
        const r=el.getBoundingClientRect();if(!r.width||el.closest('.card .name')&&document.documentElement.dataset.orientation==='portrait')return false;
        return r.top<-.5||r.bottom>innerHeight+.5||r.left<-.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+3;
      }).map(el=>[el.tagName,el.textContent.trim().slice(0,36),el.scrollWidth-el.clientWidth]));
      assert.deepEqual(clipping,[],kind+' '+name+' '+JSON.stringify(clipping));
    };
    await verify('title');await go('settings');await verify('settings');
    await p.selectOption('[data-pref=quality]','high');
    await go('motion');await go('motion');await go('back');
    await go('controls');await verify('help');await go('back');
    await go('modes');await verify('modes');
    await p.locator('[data-id=rank]').click();await verify('rank');await go('back');
    await p.locator('[data-id=free]').click();
    await p.locator('[data-id=psy]').click();await verify('roles');
    await go('maps');await verify('places');
    assert.equal(await p.locator('#departure').inputValue(),'1');
    await p.locator('[data-id=wild]').click();
    await p.selectOption('#zone','grove');
    await p.locator('[data-id=taipei]').click();await verify('city');
    await go('back');await go('back');await go('back');
    if(touch){await p.setViewportSize({width:h,height:w});await p.locator('.title-stack').waitFor();assert(await p.locator('[data-do=modes]').isVisible());}
    console.log(kind,'errors',errors);assert.deepEqual(errors,[]);
    await p.context().close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
