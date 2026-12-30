// Follow the actual center link and activate the normal on-screen controls.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  for(const [id,point,w,h] of [['blade',1,1060,596],['angel',0,390,844],['pilot',2,844,390],['psy',1,768,432],['armor',0,768,432]]){
   if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
   const {page:p,snap,errors}=await newPage(b,w,h,w===390||h===390);
   p.setDefaultTimeout(120000);
   p.on('pageerror',e=>console.error(e.stack));
   p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
   const act=k=>p.locator('[data-do='+k+']').first().click();
   await p.goto(origin+'?game=skybound-riders&lang=zh-Hant');
   const url=new URL(await p.locator('#hero-play').evaluate(el=>el.href));
   assert.equal(url.pathname,'/05_skybound_riders/');
   assert.equal(url.searchParams.get('map'),'streets');
   url.searchParams.set('dev','all');
   await p.goto(url.href);
   await p.locator('.title-stack').waitFor();
   await p.evaluate(()=>{srReview.freeze();srReview.state.settings.quality='low';});
   await act('modes');await p.locator('[data-id=free]').click();
   assert.equal(await p.locator('.choices button').count(),5);
   await p.locator('button[data-id='+id+']').click();
   assert(await p.locator('.skill-brief').isVisible());
   await act('maps');assert.equal(await p.locator('.choices button').count(),5);
   await p.selectOption('#departure',String(point));await act('launch');
   await p.locator('#game:is([data-page=flight],[data-page=error])').waitFor();
   assert.equal(await p.locator('#game').getAttribute('data-page'),'flight');
   const state=await p.evaluate(()=>{
    const {f,options,world}=srReview.session;
    srReview.step(.35);
    return [f.id,options.departure,world.count+world.replacements.replaced,options.view,f.hits];
   });
   console.log(id,state);
   assert.deepEqual(state,[id,point,104827,'third',0]);
   assert(await p.locator('#map-credit').isVisible());
   await snap('taipei-'+id);
   const skill=p.locator('[data-do=skill]');
   assert(await skill.isEnabled());
   assert(await skill.evaluate(el=>{
     const a=el.getBoundingClientRect();
     return [...document.querySelectorAll('.camera-key,.hold,.touch-key,.dial')].every(b=>{
       const r=b.getBoundingClientRect();
       return r.right<=a.left||r.left>=a.right||r.top>=a.bottom||r.bottom<=a.top;
     });
   }));
   if(w===390){
     const cdp=await p.context().newCDPSession(p);
     const finger=async(el,id,offset=0)=>{
       const r=await el.boundingBox();
       return {id,x:r.x+r.width*(.5+offset),y:r.y+r.height*.5};
     };
     const stick=await finger(p.locator('[data-stick]'),1,.22);
     const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
     await touch('touchStart',stick);
     await touch('touchStart',stick,await finger(skill,2));
     assert(await p.evaluate(()=>srReview.controller.read().turn>0&&srReview.session.f.skillTime>0));
     await touch('touchEnd');
     await cdp.detach();
   }else if(h===390)await skill.tap();else await p.keyboard.press('f');
   assert(await p.evaluate(()=>{srReview.step(.17);return srReview.session.f.skillTime>0;}));
   assert(await skill.isDisabled());
   await snap('skill-'+id);
   await act('view');
   assert.equal(await p.evaluate(()=>{srReview.step(.41,{turn:1});return srReview.session.chase.view;}),'first');
   await snap('first-'+id);
   await act('pause');await p.locator('[data-do=resume]').waitFor();
   const cooldown=await p.evaluate(()=>srReview.session.f.skillCooldown);
   await p.keyboard.press('f');
   await act('resume');await act('view');
   assert.equal(await p.evaluate(()=>srReview.session.f.skillCooldown),cooldown);
   assert(await p.evaluate(()=>{srReview.draw();return srReview.session.rider.root.visible;}));
   await act('pause');await act('finish');
   assert(await p.locator('#map-credit').isHidden());
   await snap('result-'+id);
   await act('riders');
   assert.equal(await p.locator('button.selected').getAttribute('data-id'),id);
   assert.deepEqual(errors,[]);
   await p.context().close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
