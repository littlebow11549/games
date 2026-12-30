// Start at the public bookmark. A wide computer window never selects the
// landscape layout or steals controller space outside the visible game.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,snap,errors}=await newPage(b,1440,900);
  p.setDefaultTimeout(160000);
  const go=v=>p.locator('[data-do="'+v+'"]').first().click();
  const verify=async(label,rendered=false)=>{
   const state=await p.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const game=document.querySelector('#game').getBoundingClientRect(),v=document.querySelector('#view');
    const overflow=[...document.querySelectorAll('#menu button, #menu select, #flight button')].filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width&&r.height&&(r.top<game.top-.51||r.left<game.left-.51||r.right>game.right+.51||r.bottom>game.bottom+.51);
    }).map(el=>el.className);
    return {w:game.width,h:game.height,center:game.left+game.width/2,ww:innerWidth,wh:innerHeight,
      surface:v.width/v.height,aspect:window.srReview?.session?.camera.aspect,
      picture:document.querySelector('.backdrop img').currentSrc,overflow};
   });
   const {w,h,center,ww,wh,surface,aspect,picture,overflow}=state;
   assert(w<h && Math.abs(h-wh)<.5 && Math.abs(ww/2-center)<.5,label+' frame '+JSON.stringify(state));
   if(ww>wh)assert(Math.abs(w/h-9/16)<.002,label+' wide window');
   assert.match(picture,/flight_mobile\.webp/);
   assert.deepEqual(overflow,[],label);
   if(rendered)assert(Math.abs(w/h-surface)<.005,label+' buffer '+JSON.stringify(state));
   if(aspect)assert(Math.abs(w/h-aspect)<.001,label+' projection');
   console.log(label,w,h,surface,aspect);
   await snap('primary-'+label);
  };
  await p.goto(origin+'05_skybound_riders/flight/?lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  assert.equal(new URL(p.url()).pathname,'/05_skybound_riders/');
  await verify('legacy');
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();Object.assign(srReview.state.settings,{quality:'low',audio:false})});
  await p.setViewportSize({width:960,height:540});
  await go('settings');await verify('short');await go('back');
  await go('modes');await p.click('[data-id=free]');await p.click('.card[data-id=angel]');await verify('roles');
  await go('studio');await p.locator('.studio[data-loaded=yes]').waitFor();await verify('studio',true);
  await p.setViewportSize({width:1280,height:800});
  await p.waitForFunction(()=>document.querySelector('#view').height===800);
  await go('inspect');await verify('inspect',true);
  await go('back');await go('maps');await verify('maps');
  await go('launch');await p.locator('#game[data-page=flight]').waitFor();
  await p.evaluate(()=>srReview.step(.35,{turn:.3}));
  await verify('flight',true);
  const values=()=>p.evaluate(()=>{
    const {f,chase}=srReview.session;
    return [f.x,f.y,f.z,f.yaw,f.id,f.time,f.distance,chase.view];
  });
  const initial=await values();
  for(const [width,height,label] of [[960,540,'compact'],[390,844,'upright'],[1366,768,'desktop']]){
    await p.setViewportSize({width,height});
    await p.waitForFunction(h=>document.querySelector('#view').height===h,height);
    await verify(label,true);assert.deepEqual(await values(),initial);
  }
  await p.keyboard.press('v');
  assert.notEqual((await values()).at(-1),initial.at(-1));
  await p.keyboard.press('Escape');await verify('pause',true);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
