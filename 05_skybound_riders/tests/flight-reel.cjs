// Browser captures of actual game inputs. Fixed steps include flight,
// pose, sky, collisions and FX. No interpolation and no camera paths.
const {launch,newPage,origin,out}=require('./browser.cjs');
const {wind}=require('./capture.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const id=process.argv[2]||'blade';
const cases={
 blade:{map:'taipei',from:1,seconds:6,skill:2.37},
 angel:{map:'wild',zone:'grove',seconds:5,skill:3.87},
 pilot:{map:'wild',zone:'dunes',seconds:5,skill:3.1},
 psy:{map:'shanghai',seconds:4.5,skill:3.25},
 armor:{map:'wild',zone:'isles',seconds:4.5,skill:3.1}
};
const fps=24,quality=process.env.SR_QUALITY||'low',width=540,height=960;
const dry=!!process.env.SR_CHECK_ONLY,rows=[],course=cases[id];
const hud=id==='blade'||!!process.env.SR_HUD;
const frames=Math.round(fps*course.seconds);
const name=n=>'frame-'+String(n).padStart(4,'0')+'.jpg';
function steer(t){
  if(id==='blade')return {throttle:1,pitch:t>4.2?.22:0,turn:t>3.38&&t<4.04?.075:0};
  const powered=t>2.37;
  const swing=powered?Math.sin((t-2.37)*2.22):0;
  return {throttle:1,turn:swing*(id==='angel'?-.31:id==='pilot'?.39:id==='armor'?-.38:.21),
    pitch:powered?(id==='pilot'?.21:id==='armor'?.08:id==='angel'?.17:.26):0};
}
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,width,height,true);
  p.setDefaultTimeout(210000);
  p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  const init=await p.evaluate(async({id,course,quality})=>{
   srReview.freeze();
   srReview.state.settings.audio=false;
   srReview.state.pick.departure=course.from??1;
   window.readAirMix=(await import('./js/soar.js?v=r54-world')).airMix;
   await srReview.fly({id,map:course.map,zone:course.zone||'dunes',mode:'free',view:'third',reduced:false,quality});
   const s=srReview.session;
   const gl=s.review.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   await document.fonts.ready;
   return {body:s.rider.body.name,gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
     width:gl.drawingBufferWidth,height:gl.drawingBufferHeight};
  },{id,course,quality});
  assert.equal(init.body,id+' • AR-122');
  assert.equal(init.width,width);assert.equal(init.height,height);
  for(let i=0;i<frames;i++){
   const intent=steer(i/fps);
   const toggle=id==='blade'&&(i===51||i===115);
   const cast=i===Math.round(course.skill*fps);
   const [row,img]=await p.evaluate(({fps,intent,cast,toggle,dry,hud})=>{
    const s=srReview.session;
    if(cast)s.f.castSkill();
    if(toggle)document.querySelector('.camera-key').click();
    srReview.step(1/fps,intent,!dry);
    const renderer=s.review.renderer;
    const frame=dry||hud?null:renderer.domElement.toDataURL('image/jpeg',.968).split(',')[1];
    const {time,x,y,z,alt,hits,speed,roll,vertical,skillTime}=s.f;
    return [{view:s.options.view,arms:s.arms.root.visible,time,x,y,z,alt,speed,roll,vertical,hits,
      skillTime,gl:renderer.getContext().getError(),mix:readAirMix(s.f)},frame];
   },{fps,intent,cast,toggle,dry,hud});
   if(!dry){
    const file=path.join(out,name(i));
    if(img)fs.writeFileSync(file,Buffer.from(img,'base64'));
    else await p.screenshot({path:file,type:'jpeg',quality:96});
   }
   assert.equal(row.gl,0);assert.deepEqual(errors,[]);
   rows.push({...row,intent});
   if(i%fps===0||row.hits)console.log(id,i,Math.round(row.alt)+'m',Math.round(row.speed*3.6)+'km/h',row.view,row.hits);
   assert(!row.hits,'contact '+id+' '+i);
  }
  const audio=dry?null:await wind(p,rows,fps);
  assert(rows.some(r=>r.skillTime>0),id+' skill');
  assert(rows.some(r=>r.view==='third'));
  if(!dry&&id==='blade')assert(rows.some(r=>r.view==='first'&&r.arms));
  fs.writeFileSync(path.join(out,'flight.json'),JSON.stringify({id,...init,quality,fps,frames,hud,course,audio,rows},null,2));
  console.log('PASS',id,rows.length);
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
