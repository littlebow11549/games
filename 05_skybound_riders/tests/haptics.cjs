// Browser API spy, never a claim about the motor in a physical phone.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pattern=[240,45,155,55,80],record={},base=origin+'05_skybound_riders/';
const tap=(p,a)=>p.locator(`[data-do="${a}"]`).first().tap();
const spy=async p=>p.addInitScript(()=>{
  window.pulses=[];
  Object.defineProperty(navigator,'vibrate',{configurable:true,value:n=>{pulses.push(n);return !window.rejectPulse;}});
});
async function menu(b,lang){
  const {page:p,snap,errors}=await newPage(b,390,844,true);
  await spy(p);
  const open=async()=>{
    await p.goto(base+'?lang='+lang);
    await p.locator('.title-stack').waitFor();await tap(p,'settings');
  };
  await open();
  const sw=p.locator('[data-do=vibration]'),test=p.locator('[data-do=test-impact]');
  assert.equal(await sw.getAttribute('aria-checked'),'true');
  assert.equal(await sw.getAttribute('aria-label'),{'zh-Hant':'撞擊震動',en:'Impact vibration',ja:'衝突時の振動'}[lang]);
  for(const [width,height] of [[390,844],[844,390],[320,568],[568,320]]){
    await p.setViewportSize({width,height});
    await test.scrollIntoViewIfNeeded();
    await p.evaluate(()=>document.fonts.ready);
    await snap(`pref-${lang}-${width}`);
    const bounds=await p.locator('.impact-pref').evaluate(el=>{
      const panel=el.closest('.panel');
      return [el.scrollWidth-el.clientWidth,panel.scrollWidth-panel.clientWidth,
        ...[...el.querySelectorAll('button')].flatMap(b=>[b.offsetWidth,b.offsetHeight])];
    });
    assert(bounds.slice(0,2).every(n=>n<=1)&&bounds.slice(2).every(n=>n>=44),lang+' '+width+' '+bounds);
    record[lang+width]=bounds;
  }
  await p.setViewportSize({width:390,height:844});
  await test.tap();
  await sw.tap();
  assert.equal(await sw.getAttribute('aria-checked'),'false');
  assert(await test.isDisabled());
  const sent=await p.evaluate(()=>pulses);
  assert.deepEqual(sent[0],pattern);
  assert(sent.length===1||sent.length===2&&sent[1]===0);
  await open();
  assert.equal(await sw.getAttribute('aria-checked'),'false');
  await sw.tap();
  assert.deepEqual(await p.evaluate(()=>pulses),[]);
  await p.evaluate(()=>window.rejectPulse=true);
  await test.tap();
  assert(await p.locator('.impact-note').isVisible());
  await snap(`refused-${lang}`);
  assert.deepEqual(errors,[]);
  await p.close();
}
async function collision(b,legacy=false){
  const {page:p,snap,errors}=await newPage(b,390,844,true);
  p.setDefaultTimeout(120000);
  await spy(p);
  p.on('pageerror',e=>console.error(e));
  if(legacy){
    await p.goto(base+'flight/?dev=all&quick&map=streets&from=high&lang=zh-Hant&quality=low');
    await p.waitForFunction(()=>window.srAir?.phase==='ready');
    await p.locator('[data-action=help]').first().tap();
    await p.locator('.helpEnd [data-action=vibration]').waitFor();
    await snap('air-help');
    await p.locator('.helpEnd .done').tap();
    await p.evaluate(()=>{srAir.freeze();srAir.settings.audio=false;srAir.start();});
  }else{
    await p.goto(base+'?dev=all&map=streets&lang=zh-Hant');
    await p.locator('.title-stack').waitFor();
    await p.evaluate(async()=>{
      srReview.freeze();srReview.state.settings.audio=false;
      await srReview.fly({map:'taipei',id:'blade',mode:'free',quality:'low',view:'third'});
    });
  }
  const contact=await p.evaluate(legacy=>{
    const r=legacy?srAir:srReview,{f,chase,world}=r.session;
    const path=[];
    Object.assign(f,{x:4017,y:231,z:1261,yaw:0,track:0,pitch:0,vertical:0,speed:135,time:3,takeoff:1});
    f.alt=f.y-f.ground();chase.heading=0;chase.pitch=0;chase.reset=true;
    // Trace the actual street map probe without replacing any collision data.
    const probe=world.probe.bind(world);
    world.probe=(...args)=>{const wall=probe(...args);if(wall)path.push(wall.kind);return wall;};
    for(let i=0;i<198&&!f.hits;i++)r.step(1/90,{},false);
    const hit={hits:f.hits,x:f.x,y:f.y,z:f.z,wall:path[0],speed:f.speed,warning:r.session.encounters.warning,pulses:pulses.slice()};
    r.step(.08,{},false);
    if(legacy)srAir.pause();else document.querySelector('[data-do=pause]').click();
    return {hit,cancel:pulses.slice()};
  },legacy);
  console.log(legacy?'quick':'game',contact);
  assert.equal(contact.hit.hits,1);
  assert.equal(contact.hit.wall,'building');
  assert.equal(contact.hit.warning,null);
  assert.deepEqual(contact.hit.pulses,[pattern]);
  assert.deepEqual(contact.cancel,[pattern,0]);
  record[legacy?'quick':'center']=contact;
  if(!legacy){
    await p.setViewportSize({width:844,height:390});
    await tap(p,'settings');await tap(p,'vibration');
    await snap('pause-disabled');
    await tap(p,'back');await tap(p,'resume');
    const off=await p.evaluate(()=>{
      const f=srReview.session.f;
      f.invincible=0;f.collide('bridge');
      return {hits:f.hits,pulses};
    });
    assert.deepEqual(off,{hits:2,pulses:[pattern,0]});
    await tap(p,'pause');await tap(p,'settings');await tap(p,'vibration');
    await tap(p,'back');await tap(p,'resume');
    const guard=await p.evaluate(()=>{
      const f=srReview.session.f;
      f.invincible=0;f.collect('shield');f.collide('tree');
      const blocked=pulses.slice();
      f.invincible=0;f.collide('tree');
      document.querySelector('[data-do=chart]').click();
      return {blocked,pulses,page:srReview.state.page};
    });
    assert.deepEqual(guard,{blocked:[pattern,0],pulses:[pattern,0,pattern,0],page:'chart'});
    const last=await p.evaluate(async()=>{
      await srReview.fly({map:'taipei',id:'angel',mode:'survive',quality:'low',view:'first'});
      const f=srReview.session.f;
      Object.assign(f,{hits:2,time:3,takeoff:1});
      f.collide('tree');srReview.step(1/90,{},false);
      return {page:srReview.state.page,pulses};
    });
    assert.deepEqual(last,{page:'result',pulses:[pattern,0,pattern,0,pattern]});
    record.guards=guard;record.last=last;
  }
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
 const b=await launch();
 try{
   if(!process.argv.includes("--collision"))for(const [phone,width,height] of [[true,390,844],[true,844,390],[false,1440,900]]){
     const {page:p,snap,errors}=await newPage(b,width,height,phone);
     if(phone)await p.addInitScript(()=>Object.defineProperty(navigator,'vibrate',{value:undefined}));
     else await spy(p);
     await p.goto(base+'?lang=zh-Hant');
     await p.locator('.title-stack').waitFor();await p.locator('[data-do=settings]').first().click();
     await p.locator('.settings').waitFor();
     assert.equal(await p.locator('.impact-pref').count(),0);
     await snap('unsupported-'+width);
     assert.deepEqual(errors,[]);
     await p.close();
   }
   record.hiddenOnUnsupported=true;
   if(!process.env.SR_WEBKIT){
     if(!process.argv.includes("--collision"))for(const lang of ['zh-Hant','en','ja'])await menu(b,lang);
     for(const legacy of [false,true])await collision(b,legacy);
   }
   fs.writeFileSync(path.join(out,'haptics.json'),JSON.stringify(record,null,2));
   console.log('PASS',Object.keys(record));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
