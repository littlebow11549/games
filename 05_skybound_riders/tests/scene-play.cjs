// Test the real portrait menus, seal storage and multi-map restarts.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,snap,errors}=await newPage(b,390,844,true);
  p.setDefaultTimeout(160000);
  p.on('pageerror',e=>console.error(e.stack));
  const act=k=>p.locator('[data-do='+k+']').first().tap();
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false;});
  await act('modes');await p.locator('[data-id=free]').tap();
  await act('maps');
  for(const [value,goal] of [['2','掠水'],['0','500 m'],['1','俯衝']]){
    await p.selectOption('#departure',value);
    assert((await p.locator('.zone-brief').innerText()).includes(goal));
  }
  await act('launch');
  await p.locator('#game[data-page=flight]').waitFor();
  await p.evaluate(()=>srReview.step(2.1,{pitch:-.66}));
  assert(await p.evaluate(()=>srReview.session.goals.feat.won));
  await snap('seal-earned');
  await act('pause');await act('finish');
  assert((await p.locator('.outcome').innerText()).includes('徽章'));
  await act('changeScene');
  assert((await p.locator('.zone-brief').innerText()).includes('✓'));
  await p.locator('button[data-id=wild]').tap();
  await p.selectOption('#zone','shore');
  assert((await p.locator('.zone-brief').innerText()).includes('140 m'));
  console.log('PASS seal');
  for(const [map,mode,id,zone] of [['tokyo','race','angel'],['shanghai','mission','psy'],['hollywood','survive','armor'],['wild','race','pilot','canyon']]){
    const state=await p.evaluate(async opt=>{
      await srReview.fly(opt);
      srReview.step(3.35,{throttle:1},false);srReview.step(.16,{turn:.07});
      const {f,goals:g,encounters:e,review}=srReview.session;
      return [f.id,g.mode,g.gates.length,e.cargo.length,e.traffic.length,review.renderer.getContext().getError()];
    },{map,mode,id,zone,view:'third',reduced:false,quality:'low'});
    console.log(map,state);
    assert.equal(state[0],id);assert.equal(state[1],mode);assert.equal(state[5],0);
    if(mode==='race')assert.equal(state[2],8);
    if(mode==='mission')assert(state[3]>0);
    if(mode==='survive')assert(state[4]>0);
    await snap('scene-'+map);
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
