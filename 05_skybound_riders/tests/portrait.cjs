// Keep a live skill, heading and camera across orientation changes.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,snap,errors}=await newPage(b,390,844,true);
  p.setDefaultTimeout(150000);
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async()=>{
    srReview.freeze();
    await srReview.fly({id:'blade',map:'taipei',mode:'free',view:'third',quality:'low',reduced:false});
    srReview.step(.35,{turn:.1});
  });
  await p.locator('[data-do=skill]').tap();
  await p.evaluate(()=>srReview.step(.28,{pitch:-.22,turn:.24}));
  let first;
  for(const [width,height,name] of [[390,844,'start'],[844,390,'wide'],[390,844,'return']]){
    await p.setViewportSize({width,height});
    await p.waitForFunction(r=>Math.abs(srReview.session.camera.aspect-r)<.001,width/height);
    const state=await p.evaluate(()=>{
      const {f,chase,review}=srReview.session;
      const gl=review.renderer.getContext(),key=document.querySelector('.skill-key').getBoundingClientRect();
      const dial=document.querySelector('.dial').getBoundingClientRect();
      return {aspect:gl.drawingBufferWidth/gl.drawingBufferHeight,err:gl.getError(),
        clear:key.right<=dial.left||key.left>=dial.right||key.bottom<dial.top,
        values:[f.skillTime,f.skillCooldown,f.time,f.distance,f.x,f.y,f.z,f.yaw,f.id,chase.view]};
    });
    assert(Math.abs(state.aspect-width/height)<.01&&state.clear&&state.err===0);
    assert(state.values[0]>0);
    first??=state.values;
    assert.deepEqual(state.values,first);
    await snap('turn-'+name);
    console.log(name,state);
  }
  await p.evaluate(()=>srReview.step(.15));
  assert(await p.evaluate(()=>srReview.session.f.skillTime<2.2));
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
