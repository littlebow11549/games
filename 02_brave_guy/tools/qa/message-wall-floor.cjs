// Serve the repository root; run with Playwright and CHROME_PATH. Optional OUT stores the H5 screenshot.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  for(const polish of [false,true]){
   const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const errors=[],art=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.url().includes('3-4_message-floor-polish.webp'))art.push(r.status());});
   const url=new URL('/02_brave_guy/play.html?dev=all&q=1',process.argv[2]||'http://127.0.0.1:8894');
   if(!polish)url.searchParams.set('polish','0');
   await p.goto(url.href); await p.waitForFunction(()=>window.__booted,null,{timeout:60000});
   await p.evaluate(()=>__dev.start('3-4'));
   await p.waitForFunction(()=>{if(__game.dialog)__dev.skipDialog();return __game.game.phase==='playing'&&!__game.dialog;},null,{timeout:60000});
   const result=await p.evaluate(async()=>{
    __dev.walkTest();
    const m=await(await fetch('assets/runtime/stage-art/routes/3-4/scene.json')).json();
    const point=(x,y)=>({x:(x/100-.5)*m.width,z:(y/100-.5)*m.depth});
    const from=point(50,41),to=point(50,32),hiddenWall=point(12,35);
    __dev.warp(from.x,from.z);
    const root=__game.hero.visual.root.parent;
    const floor=root.getObjectByName('Illustrated 3-4');
    return {from,to,tileKinds:floor.children.map(mesh=>mesh.material.map.image.constructor.name),
      through:__game.maze.lineClear(from,to,.5),cabinet:__game.maze.blocked(hiddenWall,.5)};
   });
   if(polish){
    assert.deepEqual(art,[200]);
    assert.deepEqual(result.tileKinds,['HTMLCanvasElement','HTMLCanvasElement','HTMLImageElement','HTMLImageElement']);
   }else{
    assert.deepEqual(art,[]);
    assert.equal(result.tileKinds.every(s=>s==='HTMLImageElement'),true);
   }
   assert(result.through&&result.cabinet);
   // Real keyboard movement across the flat inlay, in both builds.
   await p.keyboard.down('w');
   await p.evaluate(()=>__game.step(64,1/120));
   await p.keyboard.up('w');
   const foot=await p.evaluate(()=>({x:__game.hero.pos.x,y:__game.hero.pos.y,z:__game.hero.pos.z}));
   assert(foot.z<result.from.z-2.5 && foot.y===0);
   if(process.env.OUT){
    await p.evaluate(({from,to})=>__dev.warp(0,(from.z+to.z)/2),result);
    await p.waitForTimeout(275);
    await p.screenshot({path:polish?process.env.OUT:process.env.OUT.replace(/\.png$/,"-before.png")});
   }
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({polish,art,result,foot,errors}));
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
