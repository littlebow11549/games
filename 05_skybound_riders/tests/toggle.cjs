// First and third person at the same instant. UI switching may not touch flight state.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict');
const spec=process.argv[2]||'pc';
const [w,h]=({pc:[1280,720],mobile:[390,844],phone:[844,390],small:[320,568],pad:[768,1024]})[spec];
const mobile=spec!=='pc';
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors,snap}=await newPage(b,w,h,mobile);
  p.setDefaultTimeout(180000);
  p.on('pageerror',e=>console.error(e.message));
  p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  const prefix=(process.env.SR_PREFIX||'angles-')+spec+'-';
  const get=()=>p.evaluate(()=>{
    const s=srAir.session;
    const {time,x,y,z,alt,speed,pitch,yaw,roll,distance,energy,hits}=s.f;
    const bar=document.querySelector('.viewBar');
    const b=bar.getBoundingClientRect(),c=document.querySelector('.icons').getBoundingClientRect();
    const selected=bar.querySelector('button[aria-pressed=true]')?.dataset.cameraChoice;
    return {pose:[time,x,y,z,alt,speed,pitch,yaw,roll,distance,energy,hits],selected,
      view:s.chase.view,body:s.rider.root.visible,arms:s.arms.root.visible,origin:s.camera.position.toArray(),
      inside:b.left>=0&&c.right<=innerWidth&&b.right<=c.left+.1,gl:s.review.renderer.getContext().getError()};
  });
  const choose=async(view,hotkey=false)=>{
    const prev=await get();
    if(hotkey)await p.keyboard.press('v');
    else {
      const k=p.locator('[data-camera-choice="'+view+'"]');
      if(mobile)await k.tap();else await k.click();
    }
    const next=await get();
    assert.equal(next.selected,view);assert.equal(next.view,view);
    assert.equal(next.body,view==='third');assert(next.inside);
    assert.deepEqual(next.pose,prev.pose);assert.notDeepEqual(next.origin,prev.origin);
    if(view==='third')assert(!next.arms);
    assert.equal(next.gl,0);
    return next;
  };
  await p.goto(origin+'05_skybound_riders/flight/?dev=all&from=dive&lang='+(process.env.SR_LANG||'zh-Hant'));
  await p.waitForFunction(()=>window.srAir?.phase==='ready');
  await p.evaluate(()=>{srAir.freeze();srAir.settings.reduced=false;srAir.session.options.reduced=false;});
  assert((await get()).inside);
  await snap(prefix+'start');
  if(!process.env.SR_QUICK){await choose('third');await choose('first');}
  await p.locator('[data-action=start]').click();
  await p.evaluate(()=>srAir.step(3.18,{}));
  const first=await get();
  assert(first.arms&&!first.body&&first.inside);
  await snap(prefix+'first');
  console.log('first',first.pose.slice(0,6),first.arms);
  const third=await choose('third',!mobile);
  await snap(prefix+'third');console.log('third',third.pose.slice(0,6),third.body);
  const back=await choose('first',!mobile);
  assert(back.arms);assert.deepEqual(first.pose,back.pose);
  if(!process.env.SR_QUICK){
    await p.evaluate(()=>srAir.step(2.58,{}));
    assert.equal((await get()).arms,false);
    await snap(prefix+'level');
    await p.evaluate(()=>srAir.step(.68,{turn:-1}));
    assert.equal((await get()).arms,true);
    await snap(prefix+'lean');
    await choose('third');await choose('first');
  }
  assert.deepEqual(errors,[]);
  console.log(spec,'First and third person · exact pose retained');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
