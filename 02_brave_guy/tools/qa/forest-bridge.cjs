// Serve the repository root. Exercise the real candidate route on a clean mobile profile.
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[],responses=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().includes('west-bridge-polish.webp'))responses.push(r.status())});
 await p.goto(new URL('/02_brave_guy/play.html?dev=all&polish=1&q=1',process.argv[2]||'http://127.0.0.1:8882').href);
 await p.waitForFunction(()=>window.__booted);
 await p.evaluate(()=>__dev.start('2-1'));
 await p.waitForFunction(()=>{if(__game.dialog)__dev.skipDialog(); return __game.game.phase==='playing'&&!__game.dialog},{timeout:60000});
 const r=await p.evaluate(async()=>{
  __dev.walkTest();
  const m=await (await fetch('assets/runtime/stage-art/routes/2-1/scene.json')).json(),t=m.tiles.find(t=>t.file.endsWith('31.webp'));
  const w=([x,y])=>({x:(t.x+(x+110-16)/1044*t.w-.5)*m.width,z:(t.y+(y+170-16)/979*t.h-.5)*m.depth});
  const pts=[[240,306],[270,275],[285,263],[291,258],[310,255],[350,243],[410,227],[470,212],[530,199],[590,185],[650,170],[690,158],[730,147]].map(w);
  const maze=__game.maze;
  const unit=pts.slice(1).map((v,i)=>maze.lineClear(pts[i],v,.5));
  const edgeSpecs=[{start:w([338,247]),target:w([338,281])},{start:w([505,204]),target:w([505,169])}];
  const edges=edgeSpecs.map(({target})=>maze.blocked(target,.5));
  __dev.warp(pts[0].x,pts[0].z);
  return {pts,unit,edges,edgeSpecs, initial:{x:__game.hero.pos.x,z:__game.hero.pos.z}};
 });
 assert(r.unit.every(Boolean));assert(r.edges.every(Boolean));assert(responses.includes(200));
 const cdp=await p.context().newCDPSession(p),box=await p.locator('#stick-base').boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2;
 const send=(type,dx=0,dy=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:cx+dx,y:cy+dy,id:1}]});
 const foot=()=>p.evaluate(()=>({x:__game.hero.pos.x,z:__game.hero.pos.z}));
 const samples=[];
 for(const [i,goal] of [...r.pts.slice(1),...r.pts.slice(0,-1).reverse()].entries()){
  for(let iter=0;iter<7;iter++){
   const cur=await foot(), dx=goal.x-cur.x,dz=goal.z-cur.z,d=Math.hypot(dx,dz);
   if(d<.18)break;
   const hz=1/120, amount=Math.min(40,10+d*29);
   await send('touchStart',dx/d*amount,dz/d*amount);
   await p.evaluate(ticks=>__game.step(ticks,1/120),Math.max(1,Math.floor(Math.min(d/9,.16)/hz)));
   await send('touchEnd');
  }
  const cur=await foot(),deviation=Math.hypot(cur.x-goal.x,cur.z-goal.z);
  assert(deviation<.27,'actual touch waypoint '+i+' dev '+deviation);
  samples.push(deviation);
  if(i===6&&process.env.OUT){await p.waitForTimeout(130);await p.screenshot({path:path.resolve(process.env.OUT)});}
 }
 const stops=[];
 for(const {start,target} of r.edgeSpecs){
  await p.evaluate(({x,z})=>__dev.warp(x,z),start);
  const before=await foot(), sign=Math.sign(target.z-before.z);
  await send('touchStart',0,sign*40);
  await p.evaluate(()=>__game.step(75,1/120));
  await send('touchEnd');
  const after=await foot();
  assert((after.z-before.z)*sign>.05,'player moved toward edge');
  assert((target.z-after.z)*sign>.28,'player stopped before the painted edge');
  assert.equal(await p.evaluate(({x,z})=>__game.maze.blocked({x,z},.5),after),false);
  stops.push({before,after,target});
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({bridge:responses,edges:r.edges,samples,stops,errors}));
} finally {await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
