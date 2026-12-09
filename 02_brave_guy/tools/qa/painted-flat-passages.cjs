// Boot the actual scene at phone dimensions and cross each repainted passage.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const cases={
  '1-0':[[28,18,'doorstep-polish']],
  '1-2':[[49,32,'court-passage-polish']],
  '3-4':[[41,32,'message-floor-polish']],
  '3-5':[[38,32,'ramp-upper-polish'],[86,79,'ramp-lower-polish']]
};
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[], assets=new Set(), result=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.ok()&&r.url().includes('-polish.webp'))assets.add(r.url());});
    const url=new URL('/02_brave_guy/play.html?dev=all&polish=1&q=1',process.argv[2]||'http://127.0.0.1:8886');
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__booted,null,{timeout:60000});
    for(const [id,cuts] of Object.entries(cases)){
      await page.evaluate(id=>__dev.start(id),id);
      await page.waitForFunction(id=>{
        if(__game.dialog)__dev.skipDialog();
        return __dev.state().stage===id && __game.game.phase==='playing'&&!__game.dialog;
      },id,{timeout:60000});
      const depth=await page.evaluate(async id=>{
        const group=__game.hero.visual.root.parent.getObjectByName('Illustrated '+id);
        if(!group?.children.some(o=>o.material.map.image instanceof HTMLCanvasElement))throw Error('Patch not on actual game tiles '+id);
        __dev.walkTest();
        return (await (await fetch('assets/runtime/stage-art/routes/'+id+'/scene.json')).json()).depth;
      },id);
      for(const [start,end,token] of cuts){
        assert([...assets].some(a=>a.includes(token)),token+' not loaded');
        const z=y=>(y/100-.5)*depth;
        await page.evaluate(from=>__dev.warp(0,from),z(start));
        await page.keyboard.down('w');
        await page.evaluate(()=>__game.step(240,1/60));
        await page.keyboard.up('w');
        const point=await page.evaluate(()=>({z:__game.hero.pos.z,y:__game.hero.pos.y}));
        assert(point.z<=z(end)+.22,id+' stops before crossing '+token);
        assert.equal(point.y,0);
        result.push({id,token,...point,goal:z(end)});
      }
    }
    assert.deepEqual(errors,[]);console.log(JSON.stringify({result,errors}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
