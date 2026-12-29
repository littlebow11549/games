// VIS02 E2 · photographic record of a deliberate 101 collision using the normal WebGL camera.
const {launch,newPage,out,origin}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await launch(),records=[];
 try{
   const {page,errors}=await newPage(b,640,360);
   page.setDefaultTimeout(140000);
   await page.goto(origin+'05_skybound_riders/flight/?dev=all&from=high&lang=zh-Hant&quality=medium');
   await page.waitForFunction(()=>window.srAir?.phase==='ready');
   await page.evaluate(()=>{
     srAir.freeze();srAir.settings.audio=false;srAir.settings.reduced=false;
     srAir.session.options.reduced=false;srAir.start();
     const {f,chase}=srAir.session;
     Object.assign(f,{x:76,y:221,z:193,yaw:0,track:0,pitch:0,vertical:0});
     f.alt=f.y-f.ground();chase.heading=0;chase.pitch=0;chase.reset=true;
   });
   let time=0;
   for(const sec of [.65,1.06,1.7,2.99]){
     await page.evaluate(t=>srAir.step(t,{},false),sec-time);time=sec;
     for(const view of ['first','third']){
       const rec=await page.evaluate(view=>{
         const {session:s}=srAir,{camera,world,review,f}=s;
         if(s.options.view!==view)srAir.view(view);
         else {s.chase.reset=true;srAir.paint(0);}
         const p=camera.position;
         return {view,sec:f.time,pos:[f.x,f.y,f.z],camera:p.toArray(),hits:f.hits,
           overlap:world.probe(f.x,f.y,f.z,1.599),camHit:world.probe(p.x,p.y,p.z,.12),
           capture:review.renderer.domElement.toDataURL().split(',')[1]};
       },view);
       const {capture,...entry}=rec;
       assert.deepEqual(errors,[]);
       const filename=view+'-'+Math.round(sec*100)+'.png';
       fs.writeFileSync(path.join(out,filename),Buffer.from(capture,'base64'));
       console.log(filename,entry.hits,entry.overlap,entry.camHit);
       records.push({filename,...entry});
     }
   }
   fs.writeFileSync(path.join(out,'impact.json'),JSON.stringify(records,null,2));
   for(const rec of records)assert(!rec.overlap&&!rec.camHit&&rec.hits===(rec.sec<.9?0:1));
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
