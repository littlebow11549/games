// Record the shipping page with its HUD. Only the clock and input are scripted.
// No camera teleports, interpolated frames, or replacement scenery.
const {launch,newPage,origin,out}=require('./browser.cjs');
const {wind}=require('./capture.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const fps=+(process.env.SR_FPS||15),width=+(process.env.SR_W||768),height=+(process.env.SR_H||432);
const from=Number(process.argv[2]);
const id=['angel','blade','pilot'][from],rows=[];
const view=from===1?'first':'third';
const quality=process.env.SR_QUALITY||'low';
const frames=+(process.env.SR_FRAMES||[5,6,5][from]*fps);
const input=(t)=>from===0?{throttle:1,turn:t<1.9?.12:t>3.4?-.18:0,pitch:t<2.8?-.32:-.12,burst:t>.65&&t<1.55}:
 from===1?{throttle:1,turn:t>3.15&&t<4.1?.02:0,burst:t>2.2&&t<2.93,pitch:t>4.2?.19:0}:
 {throttle:1,burst:t>1.5&&t<2.1,pitch:t>3.16?.3:0};
(async()=>{
 const browser=await launch();
 try{
  const {page:p,errors}=await newPage(browser,width,height);
  if(process.env.SR_REMIX){
   const file=path.join(out,'flight.json');
   const recorded=JSON.parse(fs.readFileSync(file,'utf8'));
   await p.goto(origin+'05_skybound_riders/');
   const audio=await wind(p,recorded.rows,recorded.fps);
   fs.writeFileSync(file,JSON.stringify({...recorded,audio},null,2));
   console.log('Synced wind',recorded.id,recorded.rows.length/recorded.fps);
   return;
  }
  p.setDefaultTimeout(150000);
  p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  p.on('pageerror',e=>console.error(e.stack));
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant&view='+view);
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async({quality,from,id})=>{
   window.readAirMix=(await import('./js/soar.js?v=r5')).airMix;
   srReview.freeze();
   srReview.state.settings.audio=false;
   srReview.state.pick.departure=from;
   await srReview.fly({map:'taipei',id,quality,reduced:false});
  },{quality,from,id});
  assert.equal(await p.locator('#game').getAttribute('data-page'),'flight');
  assert(await p.locator('#map-credit').isVisible());
  await p.evaluate(()=>document.fonts.ready);
  const gpu=await p.evaluate(()=>{
   const gl=srReview.session.review.renderer.getContext();
   return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  console.log(gpu);
  const start=Date.now();
  for(let i=0;i<frames;i++){
   const intent=input(i/fps);
   const row=await p.evaluate(({intent,fps,draw})=>{
    srReview.step(1/fps,intent,draw);
    const s=srReview.session;
    const {time,x,y,z,alt,hits,speed,roll,vertical}=s.f;
    return {view:s.options.view,time,x,y,z,alt,hits,speed,roll,vertical,mix:readAirMix(s.f)};
   },{intent,fps,draw:!process.env.SR_AUDIO_ONLY});
   if(i%fps===0||i===3||row.hits)console.log(id,i,'ms',Date.now()-start,'y',Math.round(row.alt),'v',Math.round(row.speed),'hits',row.hits);
   rows.push({...row,intent});
   assert.equal(row.hits,0);
   if(!process.env.SR_AUDIO_ONLY)await p.screenshot({path:path.join(out,'frame-'+String(i).padStart(5,'0')+'.jpg'),type:'jpeg',quality:96});
   assert.deepEqual(errors,[]);
  }
  const audio=await wind(p,rows,fps);
  fs.writeFileSync(path.join(out,'flight.json'),JSON.stringify({id,gpu,from,view,quality,fps,width,height,audio,rows},null,2));
  console.log('PASS',id,rows.length,Date.now()-start);
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
