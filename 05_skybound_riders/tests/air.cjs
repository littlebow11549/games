const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict');
const study=process.argv[2]||'pc',mobile=study!=='pc'&&study!=='wide';
const [w,h]=({pc:[1280,720],compact:[568,320],phone:[844,390],portrait:[390,844],tall:[360,740],wide:[1500,784],pad:[768,1024]})[study];
const prefix=process.env.SR_PREFIX||('air-'+study+'-');
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors,snap}=await newPage(b,w,h,mobile);
  const click=k=>p.locator('[data-action="'+k+'"]').click();
  const go=i=>p.locator('[data-spot="'+i+'"]').click();
  const shot=async k=>{
    await snap(prefix+k);
    console.log(k,await p.evaluate(()=>{const {f,review}=srAir.session;
      return [f.x,f.y,f.z,f.speed,f.hits,review.renderer.info.render.triangles].map(x=>Math.round(x));}));
  };
  p.setDefaultTimeout(130000);
  p.on('pageerror',e=>console.error(e.stack));
  p.on('console',e=>{if(e.type()==='error')console.error(e.text());});
  await p.goto(origin+'05_skybound_riders/flight/?dev=all&lang='+(process.env.SR_LANG||'zh-Hant'));
  await p.waitForFunction(()=>['fault','ready'].includes(document.body.dataset.phase),null,{timeout:160000});
  assert.equal(await p.evaluate(()=>document.body.dataset.phase),'ready');
  await p.evaluate(()=>{srAir.freeze();srAir.settings.reduced=false;srAir.session.options.reduced=false;});
  await shot('menu');
  await click('help');await shot('help');
  await click('reduce');await click('reduce');await p.locator('.done').click();
  await click('start');
  const step=async(seconds,keys={})=>p.evaluate(([s,k])=>{srAir.step(s,k);},[seconds,keys]);
  await step(2.1);await shot('glide');
  await p.evaluate(()=>srAir.sound.loading);
  assert.deepEqual(await p.evaluate(()=>[!!srAir.sound.air,srAir.sound.ctx.state]),[true,'running']);
  await click('pause');await go(1);await click('start');await step(1.04);await shot('dive');
  await step(4.57);await shot('close');
  await click('pause');await go(2);await click('start');await step(2.13);await shot('river');
  await step(1.91);await shot('under');
  await step(.81);await shot('exit');
  if(process.env.SR_QUICK){assert.deepEqual(errors,[]);return;}
  await click('hide');assert(await p.locator('#metrics').isHidden());
  await click('hide');assert(await p.locator('#metrics').isVisible());
  const rms=()=>p.evaluate(async()=>{
    const s=srAir.sound;
    const a=s.ctx.createAnalyser();a.fftSize=2048;s.limit.connect(a);
    await new Promise(resolve=>setTimeout(resolve,430));
    const data=new Float32Array(a.fftSize);a.getFloatTimeDomainData(data);
    s.limit.disconnect(a);a.disconnect();
    return Math.sqrt(data.reduce((n,v)=>n+v*v,0)/data.length);
  });
  const beforeMute=await rms();
  await click('mute');assert.equal(await p.evaluate(()=>srAir.settings.audio),false);
  const muted=await rms();
  await click('mute');assert.equal(await p.evaluate(()=>srAir.settings.audio),true);
  const afterMute=await rms();
  console.log('RMS',beforeMute,muted,afterMute);
  assert(beforeMute>.0001&&muted<.00001&&afterMute>.0001);
  const before=await p.evaluate(()=>srAir.session.f.distance);
  for(const v of ['third','first']){
    if(mobile)await p.locator('[data-camera-choice="'+v+'"]').tap();else await p.keyboard.press('v');
    assert.equal(await p.locator('.viewBar [aria-pressed=true]').getAttribute('data-camera-choice'),v);
    assert.equal(await p.evaluate(()=>srAir.session.options.view),v);
    await shot(v);
  }
  assert.equal(await p.evaluate(()=>srAir.session.f.distance),before);
  await click('pause');await click('help');
  await p.locator('.views [data-view=head]').click();await p.locator('.done').click();
  await click('start');await step(0);await shot('head');
  assert.equal(await p.evaluate(()=>srAir.session.options.view),'head');
  await p.locator('[data-camera-choice=first]').click();
  assert.equal(await p.evaluate(()=>srAir.session.f.distance),before);
  if(mobile){
    const r=await p.locator('[data-stick]').boundingBox();
    const t=await p.locator('[data-key=boost]').boundingBox();
    const cdp=await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*.74,y:r.y+r.height*.38,id:5},{x:t.x+t.width*.5,y:t.y+t.height*.5,id:6}]});
    const intent=await p.evaluate(()=>srAir.control.read());
    assert(intent.burst&&intent.pitch>.1&&intent.turn>.25,JSON.stringify(intent));
    await p.setViewportSize({width:h,height:w});
    await p.waitForFunction(()=>!srAir.control.read().burst&&Math.abs(srAir.session.camera.aspect-innerWidth/innerHeight)<.001);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await shot('turn');
  }
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>srAir.phase),'paused');
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>srAir.phase),'flying');
  const r=await p.evaluate(()=>({hits:srAir.session.f.hits,err:srAir.session.review.renderer.getContext().getError()}));
  assert.deepEqual(r,{hits:0,err:0});assert.deepEqual(errors,[]);
  console.log(study,'study OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
