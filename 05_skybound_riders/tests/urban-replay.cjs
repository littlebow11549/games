// SR-19.3. One offline page, the shipping game and its real camera. No
// synthetic city preview. Save JSON and raw scene PNGs under SR_OUT.
// SR_OUT=/tmp/cities node tests/urban-replay.cjs taipei shanghai tokyo hollywood
// SR_BASE=/path/to/old/05_skybound_riders pins everything except js/cities.
// SR_OLD=1 also pins cities. Run old and new into different SR_OUT folders.
// Optional SR_SIZE=844x390 SR_QUALITY=medium SR_CASES="start coast street bank".
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const local=path.resolve(process.env.SR_CITIES||path.join(__dirname,'..'));
const source=path.resolve(process.env.SR_BASE||local);
const {launch,newPage,origin,out}=require(path.join(source,'tests/browser.cjs'));
const quality=process.env.SR_QUALITY||'low';
const [w,h]=(process.env.SR_SIZE||'390x844').split('x').map(Number);
const cases=(process.env.SR_CASES||'start fly street approach roof').split(/ +/);
const maps=process.argv.length>2?process.argv.slice(2):['taipei','shanghai','tokyo','hollywood'];
// x, y, z, yaw of real roads. The second boulevard is held out from
// tuning. All heights are absolute game metres in the surveyed projection.
const sites={
  taipei:[1,'blade',[829.496,19,-493.636,1.591025],[5226.533,19,346.407,-1.51006]],
  shanghai:[0,'angel',[-2567.047,19,-269.8,1.153206],[-3015,20.59,1563,-.243]],
  tokyo:[0,'pilot',[-239,39.36,-530,-2.881],[-1567,23.44,467,1.953]],
  hollywood:[3,'armor',[11083,94.44,227,-.908],[9842.811,91.77,259.108,.64428]]
};
// SR_CASES="inlet offshore inland" checks the survey boundary looking out
// across open water, then back towards the basin from another bearing.
const bays={
  tokyo:{inlet:[1750,880,5030,2.61,-.125],offshore:[5830,2600,6930,1.946,-.276],
    inland:[1450,4070,1320,-.62,-.339]},
  hollywood:{inlet:[-9950,880,3610,-2.18,-.125],offshore:[-11670,2580,4840,-1.92,-.276],
    inland:[-3520,4060,3900,.308,-.339]}
};
(async()=>{
 const browser=await launch();
 try{
   const {page:p,snap,errors}=await newPage(browser,w,h,true);
   p.setDefaultTimeout(420000);
   p.setDefaultNavigationTimeout(420000);
   p.on('pageerror',e=>console.error(e.stack));
   p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1500));});
   if(source!==local&&!process.env.SR_OLD)await p.route('**/js/cities/**',route=>{
     const url=new URL(route.request().url());
     const file=path.resolve(local,url.pathname.replace(/^\/05_skybound_riders\//,''));
     assert.equal(url.origin+'/',origin);
     assert(file.startsWith(local+'/js/cities/')&&file.endsWith('.js'));
     return route.fulfill({path:file});
   });
   await p.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
   await p.locator('.title-stack').waitFor();
   await p.evaluate(()=>{
     srReview.freeze();srReview.state.settings.audio=false;srReview.state.settings.voice=false;
   });
   for(const map of maps){
     const [departure,id,road,extra]=sites[map];
     const info=await p.evaluate(async options=>{
       const qa=srReview,t0=performance.now();
       await qa.fly(options);
       const s=qa.session;
       if(!s?.world.routeCount)throw Error('Failed to launch '+options.map);
       const {review:{renderer:r},world}=s,gl=r.getContext();
       s.review.batch={};
       const issue=r.renderBufferDirect.bind(r);
       r.renderBufferDirect=function(c,scene,g,mat,obj,group){
         const pass=c===s.camera?'main':'other';
         const name=pass+' '+(mat.name||obj.name||obj.type);
         const before=r.info.render.triangles;
         const result=issue(c,scene,g,mat,obj,group);
         const entry=s.review.batch[name]??={draws:0,triangles:0};
         entry.draws++;entry.triangles+=r.info.render.triangles-before;
         return result;
       };
       s.review.restore=()=>{r.renderBufferDirect=issue;};
       const dbg=gl.getExtension('WEBGL_debug_renderer_info');
       return {seed:s.options.seed,map:options.map,quality:options.quality,
         loadMS:performance.now()-t0,gpu:dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),
         boxes:world.count,roads:world.roads,size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
     },{map,departure,id,quality,mode:'free',view:'third',reduced:false});
     assert.equal(info.seed,45291);
     console.log('ready',map,quality,Math.round(info.loadMS),info.gpu);
     for(const name of cases){
       const row=await p.evaluate(async({road,extra,name,bay})=>{
         const q=srReview,s=q.session,f=s.f,{renderer:r}=s.review,gl=r.getContext();
         const {depart}=await import('./js/soar.js?v=r54-world');
         const flow=name==='fly'||name==='start'||name==='coast'||name==='turn';
         if(flow){
           if(name==='coast')depart(s,2);
           q.step(name==='start'?1/6:name==='coast'?1.1:name==='turn'?.4:3.8,
             name==='turn'?{turn:.78,throttle:1,burst:true}:{},false);
         }else if(bay){
           const [x,y,z,yaw,pitch]=bay;
           s.options.view='third';
           Object.assign(f,{time:5,vertical:0,takeoff:1,boost:0,boom:0,hit:0});
           q.seek({x,y,z,yaw,pitch,speed:125,turn:0,roll:0});
           s.chase.bank=0;
         }else{
           const [x,y,z,yaw]=name==='hold'?extra:road;
           const reverse=name==='back',roof=name==='roof',wide=name==='wide';
           const front=name==='approach'||reverse?'first':name==='head'?'head':'third';
           const d=reverse?94:name==='approach'?61:name==='bank'?82:0;
           const lift=roof?73:wide?690:name==='bank'?13:0;
           const turn=name==='bank'?-.64:0;
           s.options.view=front;
           Object.assign(f,{time:5,vertical:0,takeoff:1,boost:0,boom:0,hit:0});
           q.seek({x:x+Math.sin(yaw)*d,y:y+lift,z:z-Math.cos(yaw)*d,
             pitch:roof?-.47:wide?-.44:-.037,yaw:yaw+(reverse?Math.PI:roof?.35:wide?-.83:turn*.45),
             speed:106,turn,roll:-.73*turn});
           s.chase.bank=-.138*turn;
         }
         s.review.batch={};
         const then=performance.now();
         q.draw();
         const submitted=performance.now();
         const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
         const done=performance.now();
         return {case:name,position:[f.x,f.y,f.z,f.pitch,f.yaw,f.speed,f.alt,f.hits],
           clock:f.time,view:s.options.view,camera:s.camera.position.toArray(),rot:s.camera.quaternion.toArray(),
           fov:s.camera.fov,collision:s.world.probe(f.x,f.y,f.z,1.6)?.kind||null,
           calls:r.info.render.calls,triangles:r.info.render.triangles,points:r.info.render.points,
           memory:r.info.memory,issueMS:submitted-then,syncMS:done-then,glError:gl.getError(),
           batches:s.review.batch,frame:r.domElement.toDataURL('image/png').split(',')[1]};
       },{road,extra,name,bay:bays[map]?.[name]});
       const {frame,...result}=row;
       const key=map+'-'+name;
       fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(frame,'base64'));
       fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify({...info,...result},null,2));
       if(name==='fly'&&process.env.SR_HUD)await snap(key+'-hud');
       console.log(map,name,row.calls,row.triangles,'gl',row.glError,'contact',row.collision);
       assert.equal(row.glError,0);assert.deepEqual(errors,[]);
     }
     await p.evaluate(()=>srReview.session.review.restore());
   }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
