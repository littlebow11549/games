// Local production entry, real DOM and real 5 s recognition. Simulated mouse
// and PointerEvents on a mobile viewport. No phone hardware assumptions.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {launch,newPage,origin,out}=require('./browser.cjs');
const stats={},languages=process.env.SR_LANGS?.split(',')||['zh-Hant','en','ja'];
const base=origin+'05_skybound_riders/';
(async()=>{
 const browser=await launch();
 try{
  for(const lang of languages){
   const {page:p,errors,snap}=await newPage(browser,390,844,true);
   p.setDefaultTimeout(210000);
   await p.goto(base+'?map=streets&dev=all&from=high&lang='+lang);
   await p.locator('.title-stack').waitFor();
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-260))});
   const hold=async(selector)=>{
     const r=await p.locator(selector).boundingBox();assert(r);
     await p.mouse.move(r.x+r.width*.5,r.y+r.height*.43);
     await p.mouse.down();
     await p.waitForFunction(()=>document.querySelector('.boost-pass').open,null,{timeout:15000});
     await p.mouse.up();
   };
   const active=()=>p.evaluate(()=>srReview.state.unlimited);
   await p.evaluate(()=>{
     window.started=performance.now();
     new MutationObserver(()=>{if(!window.revealed&&document.querySelector('.boost-pass').open)window.revealed=performance.now()})
       .observe(document.querySelector('.boost-pass'),{attributes:true});
   });
   await hold('.title-stack .logo');
   const elapsed=await p.evaluate(()=>revealed-started);
   assert(elapsed>4940,'premature activation');assert(!await active());
   console.log(lang,Math.round(elapsed),'ms to dialog');
   stats[lang]={elapsed,layouts:[]};
   for(const [width,height] of [[390,844],[320,568],[568,320],[844,390]]){
     await p.setViewportSize({width,height});
     await p.evaluate(()=>document.fonts.ready);
     const check=await p.locator('.boost-pass').evaluate(e=>({
       name:e.querySelector('h2').textContent,overflow:e.scrollWidth-e.clientWidth,
       buttons:[...e.querySelectorAll('button')].map(el=>[el.offsetWidth,el.offsetHeight,el.scrollWidth-el.clientWidth]),
       tall:e.scrollHeight-e.clientHeight
     }));
     assert(check.name.length>4&&check.overflow<=1&&check.buttons.every(([w,h,x])=>w>=44&&h>=44&&x<=1),JSON.stringify(check));
     stats[lang].layouts.push({width,height,...check});
     await snap('hold-'+lang+'-'+width);
   }
   await p.setViewportSize({width:390,height:844});
   if(lang!=='zh-Hant'){
     if(lang==='en')await p.locator('#boost-no').tap();else await p.keyboard.press('Escape');
     await p.waitForFunction(()=>!document.querySelector('.boost-pass').open);
     assert(!await active());
   }else{
     await p.locator('#boost-yes').tap();
     assert(await active());
     assert.match(await p.locator('.version').innerText(),/∞/);
     if(process.env.SR_MENU!=='1'){
       await p.evaluate(async()=>{
         srReview.freeze();srReview.state.settings.audio=false;
         await srReview.fly({id:'blade',map:'taipei',mode:'free',departure:0,view:'third',quality:'low',reduced:false});
         if(!srReview.session)throw Error('flight failed');
         srReview.seek({x:0,y:1385,z:4620,yaw:0,track:0,pitch:0,speed:178});
         srReview.session.encounters.nextTraffic=Infinity;
         srReview.session.encounters.nextItem=Infinity;
         srReview.step(2.5);
       });
       const r=await p.locator('[data-key=boost]').boundingBox();
       await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
       const long=await p.evaluate(()=>{
         const {f}=srReview.session;
         for(let i=0;i<330;i++)srReview.step(1/30,null,false);
         srReview.draw();
         return {energy:f.energy,burn:f.burn,hits:f.hits,speed:f.speed,held:srReview.controller.read().burst,
           hud:document.querySelector('.fuel-state').textContent,gl:srReview.session.review.renderer.getContext().getError()};
       });
       await p.mouse.up();
       console.log(lang,long);
       assert(long.held&&long.burn&&long.speed>285&&long.energy===100&&/∞/.test(long.hud)&&long.gl===0);
       stats[lang].hold=long;await snap('infinite-flying');
       const clean=await p.evaluate(()=>{
         srReview.step(.11,null,false);
         return !srReview.session.f.burn&&!srReview.controller.read().burst;
       });
       assert(clean);
       await p.mouse.move(188,360);await p.mouse.down();
       await p.waitForFunction(()=>!srReview.state.unlimited,null,{timeout:15000});
       await p.mouse.up();
       assert.equal(await p.locator('.fuel-state b').innerText(),'100%');
       const normal=await p.evaluate(()=>{
         srReview.step(2,{burst:true});
         return srReview.session.f.energy;
       });
       assert(normal<76&&normal>68);stats[lang].normal=normal;
       await hold('.winds');
       assert.equal(await p.evaluate(()=>srReview.state.page),'pause');
       await p.locator('#boost-yes').tap();
       assert.equal(await p.evaluate(()=>srReview.state.page),'flight');
       assert(await active());
       await p.evaluate(()=>{dispatchEvent(new Event('pagehide'));});
       assert.equal(await p.evaluate(()=>srReview.state.page),'pause');
       await p.locator('[data-do=finish]').tap();
       assert(await p.evaluate(()=>srReview.state.result.assisted&&!srReview.state.best));
       await snap('infinite-result');
     }
     await p.reload();await p.locator('.title-stack').waitFor();
     assert(!await active());
     const cancelled=await p.evaluate(()=>{
       const el=document.querySelector('.title-stack .logo'),cue=document.querySelector('.boost-hold');
       const send=(type,opts={})=>el.dispatchEvent(new PointerEvent(type,{pointerId:12,pointerType:'touch',button:0,isPrimary:true,clientX:170,clientY:217,bubbles:true,...opts}));
       const cases=[];
       for(const end of ['pointerup','pointermove','pointercancel','lostpointercapture','orientationchange','pagehide','blur','visibilitychange','second']){
         send('pointerdown');
         if(cue.hidden)throw Error('not armed '+end);
         if(end==='pointermove')send(end,{clientX:187});
         else if(end==='second')send('pointerdown',{isPrimary:false,pointerId:13});
         else if(end==='visibilitychange')document.dispatchEvent(new Event(end));
         else if(end.startsWith('pointer')||end==='lostpointercapture')send(end);
         else dispatchEvent(new Event(end));
         if(!cue.hidden)throw Error('not cancelled '+end);
         cases.push(end);
       }
       for(const b of document.querySelectorAll('.intro-page button,.intro-page a')){
         b.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,button:0,bubbles:true}));
         if(!cue.hidden)throw Error('interactive area armed secret');
       }
       return cases;
     });
     stats[lang].cancelled=cancelled;
   }
   assert.deepEqual(errors,[]);await p.context().close();
   fs.writeFileSync(out+'/hold.json',JSON.stringify(stats,null,2)+'\n');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack);process.exitCode=1});
