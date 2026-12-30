// Exercise the real throttle, brake, burst and skill inputs with the frame
// clock pinned. The single overlay must not enter the reflection pass.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors,snap}=await newPage(b,390,844,true);
  p.setDefaultTimeout(200000);
  p.on('pageerror',err=>console.error(err));
  p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&from=high&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async()=>{
    srReview.freeze();
    await srReview.fly({id:'blade',map:'taipei',mode:'free',view:'third',quality:'low',reduced:false});
    const layer=srReview.session.scene.getObjectByName('velocity-lines');
    const r=srReview.session.review.renderer,copy=r.copyFramebufferToTexture.bind(r);
    window.dashes=0;window.copies=0;
    layer.onBeforeRender=()=>dashes++;
    r.copyFramebufferToTexture=(texture,...args)=>{
      if(texture.name==='flight-lens-color'){
        if(r.getRenderTarget())throw new Error('Lens copied a secondary pass');
        window.copies++;
      }
      return copy(texture,...args);
    };
    srReview.step(.2);
  });
  async function check(name,time,state,visible){
    const diagnostics=await p.evaluate(({time,state})=>{
      const s=srReview.session,layer=s.scene.getObjectByName('velocity-lines');
      window.dashes=window.copies=0;
      srReview.step(time,state);
      const gain=layer.material.uniforms.gain.value;
      const gl=s.review.renderer.getContext(),image=layer.material.uniforms.underlay.value?.image;
      return {gain,visible:layer.visible,speed:s.f.speed,draws:window.dashes,copies:window.copies,
        actual:[image?.width,image?.height],expected:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        pixel:layer.material.uniforms.pixel.value.toArray(),errors:s.review.renderer.getContext().getError()};
    },{time,state});
    console.log(name,diagnostics);
    assert.equal(diagnostics.visible,visible,name);
    assert.equal(diagnostics.draws,visible?1:0,name);
    assert.equal(diagnostics.copies,visible?1:0,name);
    if(visible)assert.deepEqual(diagnostics.actual,diagnostics.expected,name);
    assert.equal(diagnostics.errors,0);
    await snap('speed-'+name);
    return diagnostics.gain;
  }
  const touch=async key=>{
    const a=await p.locator('[data-key='+key+']').boundingBox();
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
  };
  await check('glide',.03,{},false);
  await touch('accelerate');
  const tap=await check('press',.05,null,true);
  const hold=await check('hold',.36,null,true);assert(hold>tap&&tap>.24);
  await p.mouse.up();
  await check('release',.45,null,false);
  await touch('boost');
  const full=await check('burst',.58,null,true);assert(full>hold);
  await p.mouse.up();await p.locator('[data-do=view]').tap();
  await check('first',.28,{burst:true,turn:.26},true);
  await p.setViewportSize({width:844,height:390});
  await p.waitForFunction(()=>srReview.session.camera.aspect>2);
  await check('wide',.19,{burst:true},true);
  await check('brake',.23,{brake:true},false);
  await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>srReview.session.camera.aspect<1);
  await p.evaluate(()=>srReview.session.options.reduced=true);
  await check('reduced',.25,{burst:true},false);
  await p.evaluate(()=>{const s=srReview.session;s.options.reduced=false;s.f.castSkill()});
  await check('blade',.23,{},true);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
