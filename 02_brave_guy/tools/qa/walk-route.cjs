// Serve the repository root. Browser QA uses the actual touch joystick and campaign gate.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(90000); // Software WebGL may need to rebuild a map on restart.
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const url=new URL('/02_brave_guy/play.html?dev=all&q=1',process.argv[2]||'http://127.0.0.1:8867');
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__booted,null,{timeout:60000});
    await page.evaluate(()=>__dev.start('1-1'));
    await page.waitForFunction(()=>{
      if(__game.dialog)__dev.skipDialog();
      return __game.game.phase==='playing'&&!__game.dialog;
    });
    const go=async y=>page.evaluate(y=>__dev.warp(0,(y-770)*.063/.72),y);
    const el=page.locator('#route-guide');
    await go(1045);
    await page.waitForFunction(()=>__game.game.wave===0&&__dev.state().enemies>0);
    assert.equal(await el.isHidden(),true,'no guide during a live wave');
    await page.evaluate(()=>{__dev.clearWave();__game.step(65);});
    await el.waitFor({state:'visible'});
    const signal=await el.evaluate(e=>({text:e.textContent.trim(),angle:e.firstElementChild.style.rotate}));
    assert.equal(signal.text,'前往第 2 段'); // route bends around the campus garden
    assert.ok(Math.abs(parseFloat(signal.angle))>25,'garden requires a turn, not an arrow through it');
    const marks=await page.evaluate(()=>{
      const r=__game.hero.visual.root.parent.getObjectByName('Guide | floor chevrons');
      return {visible:r?.visible,count:r?.children.filter(o=>o.visible).length,blocked:r?.children.some(o=>o.visible&&__game.maze.blocked(o.position,.57))};
    });
    assert(marks.visible && marks.count>0 && marks.count<=3 && !marks.blocked);
    await page.locator('#btn-pause').tap();
    await el.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>__game.hero.visual.root.parent.getObjectByName('Guide | floor chevrons').visible),false);
    await page.locator('#pm-resume').tap();
    await el.waitFor({state:'visible'});
    if(process.env.QA_SHOT)await page.screenshot({path:process.env.QA_SHOT});
    await page.evaluate(()=>{const p=__game.routeTarget('wave');__dev.warp(p.x,p.z);});
    await page.waitForFunction(()=>__game.game.wave===1&&__dev.state().enemies>0);
    await el.waitFor({state:'hidden'});
    await page.evaluate(()=>{__dev.clearWave();__game.step(65);});
    await el.waitFor({state:'visible'});
    assert.equal((await el.textContent()).trim(),'前往第 3 段');
    assert.equal(await page.evaluate(()=>__game.game.wave),1,'must leave the second combat area');
    await go(648);
    await page.waitForFunction(()=>__game.game.wave===2&&__dev.state().enemies>0);
    assert.equal(await el.isHidden(),true,'the third horde hides the route prompt');
    await page.evaluate(()=>{__dev.clearWave();__game.step(65);});
    await el.waitFor({state:'visible'});
    assert.equal((await el.textContent()).trim(),'往前挑戰守關者');
    await go(470);
    await page.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('#route-guide svg').style.rotate)) < 22);
    await go(235);
    await page.waitForFunction(()=>__game.game.bossSpawned||__game.game.phase==='dialog');
    await el.waitFor({state:'hidden'});

    await page.evaluate(()=>__dev.start('1-1'));
    await page.waitForFunction(()=>{
      if(__game.dialog)__dev.skipDialog();
      return __game.game.phase==='playing'&&!__game.dialog;
    });
    await page.evaluate(()=>__dev.walkTest());
    await go(1070);
    const stick=await page.locator('#stick-base').boundingBox();
    const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
    const cdp=await page.context().newCDPSession(page);
    const send=(type,dx,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y:y+dy,id:1}]});
    const get=()=>page.evaluate(()=>({x:__game.hero.pos.x,z:__game.hero.pos.z,yaw:__game.hero.yaw,clip:__game.hero.visual.current?.getClip().name}));
    await send('touchStart',0,20);
    const start=await get();
    await page.waitForFunction(z=>__game.hero.pos.z>z+.09,start.z);
    const south=await get();
    assert(Math.abs(south.yaw)<.12);
    assert.match(south.clip,/run/i);
    await send('touchMove',0,-46);
    const reversed=await get();
    await page.waitForFunction(z=>__game.hero.pos.z<z-.09,reversed.z);
    const north=await get();
    assert(Math.abs(Math.abs(north.yaw)-Math.PI)<.12);
    await send('touchEnd',0,0);
    const stop=await get();
    // Account for a slow GPU between touchEnd and the next animation tick.
    await page.evaluate(()=>__game.step(21,1/60));
    const after=await get();
    assert(Math.abs(stop.z-after.z)<.03,'touch release does not coast');
    assert.match(after.clip,/idle/i);
    const court = [];
    { // 1-2: the east side court is open from inside and closed at its outer edge.
      const entry=new URL(url);
      await page.goto(entry.href);
      await page.waitForFunction(()=>window.__booted,null,{timeout:60000});
      await page.evaluate(()=>__dev.start('1-2'));
      await page.waitForFunction(()=>{
        if(__game.dialog)__dev.skipDialog();
        return __game.game.phase==='playing'&&!__game.dialog;
      });
      const meta=await (await page.request.get(new URL('assets/runtime/stage-art/routes/1-2/scene.json',entry).href)).json();
      const result=await page.evaluate(({width,depth})=>{
        const world=(x,y)=>({x:(x/100-.5)*width,z:(y/100-.5)*depth});
        const a=world(87,54),b=world(87,60),outside=world(95,60);
        const maze=__game.maze;
        const clear = maze.lineClear(a,b,.5);
        __dev.walkTest();__dev.warp(a.x,a.z);
        return {clear,outside:maze.blocked(outside,.5),target:b.z};
      },meta);
      await page.keyboard.down('s');
      await page.evaluate(()=>__game.step(110,1/60));
      await page.keyboard.up('s');
      result.finalZ=await page.evaluate(()=>__game.hero.pos.z);
      assert.equal(result.clear,true);
      assert.equal(result.outside,true);
      assert.ok(result.finalZ>=result.target-.15,'the player walks through the side court entrance');
      court.push(result);
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({signal,marks,touch:{south,north,stop,after},court,errors}));
  }finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
