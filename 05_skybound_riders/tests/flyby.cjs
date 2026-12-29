// Matched WebGL frames and flight telemetry before/after a scene change.
// Uses the same launch menu, simulation tick and drawing surface as a player.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const w=+(process.env.SR_W||768),h=+(process.env.SR_H||Math.round(w*9/16));
const steps={
  leftBank:[0,.69,{turn:-1}],rightBank:[0,.69,{turn:1}],rise:[2,.44,{pitch:1}],pull:[1,3.18],
  small:[0,.52,{turn:.45}],late:[1,3.67],full:[0,.99,{turn:1}],
  skyline:[0,0], basin:[0,2.1], bank:[0,3.8,{turn:-.31,pitch:-.19,throttle:1}],
  dive:[1,1.04],mid:[1,3.6],close:[1,5.61],pass:[1,6.77],
  river:[2,2.13],span:[2,3.51],deck:[2,3.85],under:[2,4.04],exit:[2,4.85],left:[2,7.24]
};
(async()=>{
 const browser=await launch();
 try{
   const {page:p,errors}=await newPage(browser,w,h,!!process.env.SR_MOBILE);
   const quality=process.env.SR_QUALITY||'medium',view=process.env.SR_VIEW||'first';
   p.setDefaultTimeout(160000);
   p.on('pageerror',e=>console.error(e.message));
   p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text());});
   await p.goto(origin+'05_skybound_riders/flight/?dev=all&lang=zh-Hant'+(process.env.SR_GEO?'&map=streets':'')+'&quality='+quality+'&view='+view);
   await p.waitForFunction(()=>document.body.dataset.phase==='ready');
   await p.evaluate(()=>{srAir.freeze();srAir.settings.audio=false;srAir.session.options.reduced=false;});
   for(const name of (process.argv.length>2?process.argv.slice(2):Object.keys(steps))){
     const start=Date.now();
     const [data,meta]=await p.evaluate(([id,time,input={}])=>{
       const s=srAir.session;
       srAir.pause();srAir.select(id,false);srAir.start();srAir.step(time,input);
       const r=s.review.renderer;
       const data=r.domElement.toDataURL('image/png').split(',')[1];
       const {triangles,calls}=r.info.render;
       const {x,y,z,speed,hits,flow}=s.f;
       return [data,{triangles,calls,position:[x,y,z],speed,hits,flow,error:r.getContext().getError()}];
     },steps[name]);
     fs.writeFileSync(out+'/'+name+'.png',Buffer.from(data,'base64'));
     fs.writeFileSync(out+'/'+name+'.json',JSON.stringify({name,view,w,h,quality,...meta},null,2)+'\n');
     console.log(name,Date.now()-start,meta.hits,meta.triangles,meta.calls);
     assert.equal(meta.error,0);assert.deepEqual(errors,[]);
   }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
