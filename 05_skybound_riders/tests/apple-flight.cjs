// Touch controls through real DOM hit-testing. Physical rotation follows the
// tested engine's reported orientation. This does not measure iPhone FPS.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const webkit=!!process.env.SR_WEBKIT;
const selected=process.argv.slice(2);
const rows=[],ids=selected.length?selected:['blade','angel','pilot','psy','armor'];
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors,snap}=await newPage(b,390,844,true);
  p.setDefaultTimeout(240000);
  p.on('pageerror',e=>console.log(e.stack));
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-510));});
  const act=k=>p.locator('[data-do='+k+']').first().tap();
  const cdp=webkit?null:await p.context().newCDPSession(p);
  const press=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const fingertip=async(selector,id,offset=0)=>{
    const r=await p.locator(selector).boundingBox();
    assert(r&&r.width>=43.98&&r.height>=43.98,selector+' tappable');
    return {id,x:r.x+r.width*(.5+offset),y:r.y+r.height*.5};
  };
  const sizes=async(width,height)=>{
    await p.setViewportSize({width,height});
    await p.waitForFunction(a=>Math.abs(srReview.session.camera.aspect-a)<.002,width/height);
  };
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant&stage=riders');
  await p.waitForSelector('.riders');
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false;});
  for(const id of ids){
   await p.locator('button[data-do=select][data-id='+id+']').tap();
   const first=await p.locator('[data-tip=Skill]').innerText();
   await p.locator('[data-do=skillInfo][data-id=Alt]').tap();
   assert(await p.locator('[data-tip=Alt]').isVisible());
   assert(!await p.locator('[data-tip=Skill]').isVisible());
   assert.notEqual(first,await p.locator('[data-tip=Alt]').innerText());
   await snap('duo-info-'+id);
  }
  for(const id of ids){
    await p.evaluate(async id=>{
      const a=srReview;
      await a.fly({id,map:'taipei',mode:'free',departure:0,quality:'low',view:'third',reduced:false});
      if(!a.session)throw Error('No flight');
      a.step(.37,{throttle:1});
    },id);
    const action=await fingertip('[data-do=skill]',3);
    const second=await fingertip('[data-do=alt]',4);
    const stick=await fingertip('[data-stick]',1,-.2);
    const boost=await fingertip('[data-key=boost]',2);
    if(cdp){
      await press('touchStart',[stick]);
      await press('touchStart',[stick,boost]);
      await p.evaluate(()=>srReview.step(.22,null,false));
      await press('touchStart',[stick,boost,action]);
      await press('touchStart',[stick,boost,action,second]);
    }else{
      // WebKit's single-pointer tap API cannot hold a thumb while tapping
      // a second one. Test real taps, plus keys held across both of them.
      await p.keyboard.down('a');await p.keyboard.down('Space');
      await p.evaluate(()=>srReview.step(.22,null,false));
      await act('skill');await act('alt');
    }
    const start=await p.evaluate(()=>{
      const a=srReview,f=a.session.f,steer=a.controller.read().turn;
      a.step(.42);
      return {steer,side:f.altSide,skill:f.skillTime,second:f.altTime,primaryCD:f.skillCooldown,altCD:f.altCooldown,burn:f.burn,
        yaw:f.yaw,speed:f.speed,x:f.x,y:f.y,z:f.z,hit:f.hits,gl:a.session.review.renderer.getContext().getError(),
        active:[...document.querySelectorAll('.skill-key.live')].map(e=>[e.title,e.disabled])};
    });
    assert(start.steer<-.1&&start.side===-1&&start.burn&&start.gl===0);
    assert(start.skill>0&&start.second>0&&start.active.length===2&&start.active.every(k=>k[1]),JSON.stringify(start));
    await snap('duo-'+id);
    if(cdp)await press('touchEnd');
    else{await p.keyboard.up('a');await p.keyboard.up('Space');}
    await act('view');
    await p.evaluate(()=>srReview.step(.24,{burst:true}));
    await snap('duo-first-'+id);
    await sizes(844,390);
    const wide=await p.evaluate(()=>{
      const a=srReview,f=a.session.f;
      const keys=[...document.querySelectorAll('.skill-key')].map(b=>b.getBoundingClientRect().x);
      return [f.altTime,a.session.options.view,f.hits,a.controller.read().turn,a.session.review.renderer.getContext().getError(),Math.abs(keys[0]-keys[1])];
    });
    assert(wide[0]>0&&wide[1]==='first'&&!wide[2]&&!wide[3]&&!wide[4]&&wide[5]>50,JSON.stringify(wide));
    await snap('duo-wide-'+id);
    await sizes(390,844);
    await act('view');
    const released=await p.evaluate(()=>{
      const a=srReview,f=a.session.f;
      a.step(1.1,{});
      return [f.altCooldown,f.skillCooldown,a.session.options.view,a.controller.buttons.size,f.burn];
    });
    assert(released[0]>0&&released[1]>0&&released[2]==='third'&&!released[3]);
    const row={id,start,wide,released};rows.push(row);
    console.log(id,'both casts',start.steer,start.second,'landscape gap',wide[5]);
  }
  // Exercise scheduling, the real pause button, stats and settings using
  // the same session. No fake per-frame clock in this section.
  await p.evaluate(()=>srReview.freeze(false));
  await p.waitForFunction(()=>srReview.performance.frames>=5);
  await act('pause');
  await p.waitForSelector('[data-do=performance]');
  const before=await p.evaluate(()=>srReview.state.perf);
  assert(before.frames>=5&&before.seconds>0&&before.fps>0);
  await snap('pause');
  await act('performance');
  await p.waitForSelector('.meter-details');
  await snap('meter');
  await act('back');await act('resume');
  await p.waitForFunction(n=>srReview.performance.frames>=n+4,before.frames);
  await act('pause');
  const after=await p.evaluate(()=>srReview.state.perf);
  assert(after.frames>=before.frames+4&&after.seconds>before.seconds);
  await act('settings');
  const config=p.locator('[data-pref=fps]');
  await config.selectOption(String(before.target===30?60:30));
  await act('back');await act('resume');
  await p.waitForFunction(v=>srReview.performance.target!==v&&srReview.performance.frames>=1,before.target);
  await act('pause');
  const fresh=await p.evaluate(()=>srReview.state.perf);
  assert(fresh.target!==before.target);
  console.log('pause, resume and FPS reset',before.frames,after.frames,fresh.target);
  const environment=await p.evaluate(()=>[navigator.userAgent,devicePixelRatio]);
  fs.writeFileSync(path.join(out,'apple-flow.json'),JSON.stringify({rows,before,after,fresh,environment,errors},null,2));
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
