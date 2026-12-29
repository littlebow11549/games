// Exercise all three live projections through the actual input handlers, including rotation.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
const target=origin+'05_skybound_riders/';
(async()=>{
  const b=await launch();
  try{
    for(const touch of [false,true]){
      const label=touch?'portrait':'pc';
      const {page:p,errors,snap}=await newPage(b,touch?390:1152,touch?844:648,touch);
      p.setDefaultTimeout(120000);
      await p.goto(target+'?dev=all');
      await p.locator('.title-stack').waitFor();
      await p.evaluate(async touch=>{
        srReview.freeze();
        await srReview.fly({map:'wild',zone:touch?'grove':'dunes',mode:'free',id:touch?'angel':'pilot',quality:'low',reduced:false});
        srReview.step(touch?1.94:3.32);
      },touch);
      const check=async(view,next)=>{
        const x=await p.evaluate(()=>{
          const {camera,chase,f,review:{renderer}}=srReview.session;
          const ui=document.querySelector('.camera-key');
          return {view:chase.view,selected:srReview.state.settings.view,control:ui.dataset.next,
            label:ui.getAttribute('aria-label'),t:f.time,d:f.distance,origin:camera.position.toArray(),
            gl:renderer.getContext().getError()};
        });
        assert.equal(x.view,view);assert.equal(x.selected,view);assert.equal(x.control,next);
        assert(x.label.length>3&&x.origin.every(Number.isFinite));assert.equal(x.gl,0);console.log(label,x.view,x.d);
        return x;
      };
      const cycle=()=>touch?p.locator('.camera-key').tap():p.keyboard.press('v');
      const start=await check('third','first');
      await snap(label+'-camera-third');
      const seen=[start.origin];
      for(const [v,n] of [['first','third'],['third','first']]){
        await cycle();
        const x=await check(v,n);
        assert.equal(x.t,start.t);assert.equal(x.d,start.d);assert.notDeepEqual(x.origin,seen.at(-1));
        seen.push(x.origin);
        if(v!=='third')await snap(label+'-camera-'+v);
        if(v==='first'&&touch){
          for(const [width,height] of [[844,390],[390,844]]){
            await p.setViewportSize({width,height});
            await p.waitForFunction(r=>Math.abs(srReview.session.camera.aspect-r)<.001,width/height);
            assert.equal((await check(v,n)).d,start.d);
          }
        }
      }
      if(!touch){
        await p.keyboard.down('v');await p.keyboard.down('v');await p.keyboard.up('v');
        await check('first','third');
        await p.keyboard.down('q');
        await p.evaluate(()=>srReview.step(.125));
        assert.equal(await p.evaluate(()=>srReview.session.chase.view),'third');
        await p.keyboard.up('q');await p.evaluate(()=>srReview.step(.125));
        await check('first','third');
      }
      const click=k=>p.locator('[data-do="'+k+'"]').first().click();
      await click('pause');assert.equal(await p.locator('#game').getAttribute('data-page'),'pause');await click('settings');
      await p.selectOption('[data-pref=view]','head');
      await click('back');await click('resume');
      await p.evaluate(()=>srReview.step(.3,{turn:.54,pitch:.33,burst:true}));
      await check('head','third');await snap(label+'-camera-head');
      assert.equal(await p.evaluate(()=>localStorage.getItem('skybound-riders.options.v1')),null);
      await p.goto(target);
      await p.locator('.title-stack').waitFor();
      await click('settings');
      assert.equal(await p.inputValue('[data-pref=view]'),'third');
      assert.equal(await p.locator('#view').count(),1);
      assert(await p.locator('#camera-mode').isVisible());
      await p.selectOption('[data-pref=view]','first');
      await p.reload();await p.locator('.title-stack').waitFor();await click('settings');
      assert.equal(await p.inputValue('[data-pref=view]'),'first');
      assert.equal(await p.evaluate(()=>!!window.srReview),false);
      assert.deepEqual(errors,[]);console.log(label,'cycle, rotation/temporary rear view, resume, storage and isolation OK',seen);
      await p.context().close();
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
