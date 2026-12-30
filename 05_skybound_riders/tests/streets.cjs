// Test the hub flight, its data credits and the original game's network budget.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const game=origin+'05_skybound_riders/flight/';
(async()=>{
  const b=await launch();
  try{
    const mode=process.argv[2]||'mobile',base=mode==='base',touch=mode!=='pc';
    const {page:p,errors,snap}=await newPage(b,touch?390:1000,touch?844:576,touch);
    const fetched=[];
    p.on('request',r=>{if(/\/models\/|\/geo-/.test(r.url()))fetched.push(r.url().split('/').at(-1));});
    p.setDefaultTimeout(185000);
    await p.goto(game+'?dev=all&lang=zh-Hant&view=first&from=dive&quality='+(touch?'low':'medium')+(base?'':'&map=streets'));
    await p.waitForFunction(()=>['fault','ready'].includes(document.body.dataset.phase));
    assert.equal(await p.locator('body').getAttribute('data-phase'),'ready');
    await p.evaluate(()=>{srAir.freeze();srAir.settings.audio=false;srAir.settings.reduced=false;srAir.session.options.reduced=false;});
    console.log(mode,fetched.join(' '));
    const credits=p.locator('#mapCredit');
    if(base){
      assert.equal(await credits.count(),0);
      assert.deepEqual(fetched,[]);assert.deepEqual(errors,[]);return;
    }
    assert.equal(fetched.filter(f=>f.endsWith('.bin')).length,3);
    assert.equal(await p.evaluate(()=>srAir.session.world.count+srAir.session.world.replacements.replaced),104827);
    const testHUD=async screen=>{
      assert(await credits.isVisible());
      assert.equal(await p.locator('#mapCredit a').count(),3);
      const issues=await p.evaluate(()=>{
        const bad=[];
        const box=document.querySelector('#mapCredit').getBoundingClientRect();
        if(box.left<0||box.right>innerWidth+.1||box.bottom>innerHeight+.1)bad.push('credit offscreen');
        for(const e of document.querySelectorAll('#shell button,#shell a,#metrics,[data-stick],.hint')){
          const r=e.getBoundingClientRect();
          if(!r.height)continue;
          if(r.bottom>box.top+.2&&r.right>box.left+.2&&r.left<box.right-.2)bad.push(e.innerText||e.getAttribute('aria-label')||e.className);
        }
        for(const a of document.querySelectorAll('#mapCredit a')){
          const r=a.getBoundingClientRect();
          if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==a)bad.push('credit link');
        }
        return bad;
      });
      assert.deepEqual(issues,[],screen);
      assert.deepEqual(errors,[]);
      await snap('geo-'+mode+'-'+screen);
    };
    const click=sel=>p.locator(sel)[touch?'tap':'click']();
    await testHUD('ready');
    await click('[data-action=start]');
    await p.evaluate(()=>srAir.step(1.04,{}));
    await testHUD('first');
    await click('[data-camera-choice=third]');
    await testHUD('third');
    await click('[data-action=hide]');
    await testHUD('quiet');
    await click('[data-action=hide]');
    await click('[data-action=pause]');
    await click('[data-spot="2"]');
    await click('[data-action=start]');
    await p.evaluate(()=>srAir.step(3.51,{}));
    assert.equal(await p.evaluate(()=>srAir.session.f.hits),0);
    await testHUD('span');
    if(touch){
      for(const [w,h] of [[844,390],[568,320],[360,740]]){
        await p.setViewportSize({width:w,height:h});
        await p.waitForFunction(w=>Math.abs(srAir.session.camera.aspect-w[0]/w[1])<.001,[w,h]);
        await testHUD('flying-'+w);
        await click('[data-action=pause]');await testHUD('paused-'+w);await click('[data-action=start]');
      }
    }
    const popup=p.context().waitForEvent('page');
    await click('#mapCredit a:last-child');
    const data=await popup;await data.waitForLoadState('domcontentloaded');
    assert.equal(await p.evaluate(()=>srAir.phase),'paused');
    for(const lang of ['zh-Hant','en','ja']){
      await data.goto(game+'data.html?lang='+lang);
      assert.equal(await data.evaluate(()=>document.documentElement.lang),lang);
      const urls=await data.locator('a[download]').evaluateAll(links=>links.map(a=>a.href).sort());
      const cities={taipei:'01',shanghai:'03',tokyo:'04',hollywood:'05'};
      assert.deepEqual(urls,Object.entries(cities).flatMap(([city,n])=>
        [city,'paths','relief'].map(k=>new URL('../assets/runtime/models/skybound_riders_map'+n+'_'+k+'.bin',game).href)).sort());
      console.log(lang,await data.title());
    }
    for(const link of await data.locator('a[download]').all()){
      // Browser-managed downloads bypass route.fulfill on a synthetic origin.
      // Read the actual download target via the page, including the server's bytes.
      const [name,sha]=await link.evaluate(async a=>{
        const url=new URL(a.href);
        if(url.origin!==location.origin)throw Error('External map file');
        const r=await fetch(url);
        if(!r.ok)throw Error('Map file '+r.status);
        const digest=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
        return [url.pathname.split('/').at(-1),Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')];
      });
      assert.match(name,/^skybound_riders_map0[1345]_(taipei|shanghai|tokyo|hollywood|relief|paths)\.bin$/);
      assert.equal(sha,hash('assets/runtime/models/'+name));
    }
    assert.deepEqual(errors,[]);console.log('PASS',mode);
  }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
