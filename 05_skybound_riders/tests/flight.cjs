const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
const type=process.argv[2]||'pc',portrait=type==='portrait',phone=type==='phone'||portrait;
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors,snap}=await newPage(b,portrait?390:phone?844:1280,portrait?844:phone?390:720,phone);
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>console.error(e.stack));
  p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  const go=async k=>p.locator('[data-do="'+k+'"]').first().click();
  await p.goto(origin+'05_skybound_riders/?dev=all');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.reduced=false;});
  await go('modes');
  await p.locator('[data-id=free]').click();
  await p.locator('[data-id='+(portrait?'angel':phone?'psy':'pilot')+']').click();
  await go('maps');await p.selectOption('#zone','dunes');
  const start=Date.now();
  await go('launch');
  await p.locator('#game[data-page=flight]').waitFor();
  console.log('entered',Date.now()-start);
  const frame=async (t,name,keys)=>{
    const data=await p.evaluate(([t,k])=>{
      const {session:s}=srReview;srReview.step(t,k);
      const {f}=s;
      return {time:f.time,y:f.y,alt:f.alt,x:f.x,z:f.z,kmh:f.speed*3.6,track:f.track,hit:f.hits,energy:f.energy,cargo:f.collected,
        warning:s.encounters.warning,render:s.review.renderer.info.render,ctx:srReview.sound.ctx?.state};
    },[t,keys]);
    console.log(name,JSON.stringify(data));if(name)await snap(type+'-'+name);return data;
  };
  await frame(2.9,'flight');
  const input=await p.context().newCDPSession(p);
  const touch=async (...points)=>input.send('Input.dispatchTouchEvent',{type:points.length?'touchStart':'touchEnd',touchPoints:points});
  const pad=async(selector,id,dx=0,dy=0)=>{
    const box=await p.locator(selector).boundingBox();return {id,x:box.x+box.width*(.5+dx),y:box.y+box.height*(.5+dy)};
  };
  if(phone)await touch(await pad('[data-stick]',1,.18,-.1),await pad('[data-key=boost]',2));
  else{await p.keyboard.down('Space');await p.keyboard.down('w');}
  let result=await frame(2.44,'sonic');
  assert(result.kmh>1234);
  if(phone){
    assert(result.track>.3);
    if(portrait){
      for(const [width,height] of [[844,390],[390,844]]){
        await p.setViewportSize({width,height});
        await p.waitForFunction(r=>Math.abs(srReview.session.camera.aspect-r)<.001&&
          !srReview.controller.read().burst&&srReview.controller.read().turn===0,width/height);
        if(width===844)await touch();
        assert.equal(await p.locator('#game').getAttribute('data-page'),'flight');
        assert.equal(await p.evaluate(()=>srReview.session.f.time),result.time);
        await snap('rotate-'+width);
      }
      await touch(await pad('[data-key=up]',1),await pad('[data-key=accelerate]',2));
      const climbing=await frame(.45,'climb');
      assert(climbing.y>result.y+15);await touch();
      await touch(await pad('[data-key=down]',1),await pad('[data-key=brake]',2));
      const diving=await frame(.65,'dive');
      assert(diving.kmh<climbing.kmh);
      assert((await p.evaluate(()=>srReview.session.f.pitch))<-.5);await touch();
    }else await touch();
  }
  else{await p.keyboard.up('Space');await p.keyboard.up('w');}
  if(phone)await go('pause');else await p.keyboard.press('Escape');
  await p.locator('[data-dialog=paused]').waitFor();
  await snap(type+'-pause');await p.selectOption('#waypoint','grove');
  await go('settings');await go('motion');await go('back');await go('resume');
  if(!phone){
    await p.mouse.move(610,235);await p.mouse.down();await p.mouse.move(660,196);
    const input=await p.evaluate(()=>srReview.controller.read());assert(input.turn>.31&&input.pitch>.24);
    let moved=await frame(.62,'bank');assert(moved.track>result.track+.05&&moved.y>result.y+10);
    await p.mouse.up();
  }
  await go('pause');await go('finish');
  await snap(type+'-result');await go('main');await go('modes');
  await p.locator('[data-id=rank]').click();await snap(type+'-board');
  assert.equal(await p.locator('tbody tr').count(),1);
  assert.equal(await p.evaluate(()=>localStorage.getItem('skybound-riders.log.v1')),null);
  console.log('errors',errors);assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
