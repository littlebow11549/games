// State-machine smoke test. Use walk-route.cjs separately for rendered touch QA.
// Serve the repository root and pass its URL as argv[2].
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function verifyStage(page, id) {
  await page.evaluate(id=>__dev.start(id),id);
  await page.waitForFunction(()=>{
    __dev.skipDialog();
    return __dev.state().phase==='playing' && !__dev.state().dialog;
  },null,{timeout:90000});
  const boss=await page.evaluate(id=>{
    const g=__game, d=__dev, state=g.game;
    const gates=()=>d.gates().filter(x=>x.open).length;
    function check(ok,what){
      if(!ok)throw Error(id+' '+what+' '+JSON.stringify([d.state(),state.wave,d.gates(),g.hero.pos]));
    }
    check(!state.bossSpawned && d.state().stage===id,'initial');
    if(id==='1-0'||id==='3-0'){
      check(!d.gates().length && state.waves.length===(id==='1-0'?2:1),'story');
      return null;
    }
    check(state.waves.length===3 && !gates(),'horde count');
    g.hero.invuln=100;
    for(let k=0;k<3;k++){
      const a=g.routeTarget('wave');
      d.warp(a.x,a.z);
      for(let t=0;state.wave<k&&t<70;t++){d.skipDialog();g.step(1);}
      g.step(4);
      check(state.wave===k && state.queue.length>0 && g.enemies.length>0 && gates()===k,'horde '+k);
      g.updateHud();
      check(document.querySelector('#quest-wave').textContent.startsWith('Horde '+(k+1)+'/3'),'HUD');
      d.warp(g.maze.boss.x,g.maze.boss.z);
      check(g.hero.pos.z>=d.gates()[k].at+.499,'gate bypass');
      d.warp(a.x,a.z);

      // Independently prove that either side of the spawn queue keeps the gate closed.
      const pending=state.queue;
      state.queue=[];
      g.step(2);
      check(gates()===k,'ignoring enemies');
      d.clearWave();
      state.queue=pending;
      g.step(1);
      check(gates()===k,'ignoring queue');
      d.clearWave();
      g.hero.hp=10; state.rescues=0; state.despT=0;
      g.step(2); d.skipDialog(); g.step(62);
      check(gates()===k+1 && state.wave===k && !state.bossSpawned && !g.enemies.length && !g.dialog,'stationary transition');
      if(id==='3-1')check(state.midDone && state.abilities.has('skill1'),'mid-stage grant');
      g.hero.hp=g.hero.maxHp;
      g.updateHud();
      check(document.querySelector('#quest-wave').textContent===(k===2?'Face the boss':'Reach area '+(k+2)),'next objective');
    }
    const dest=g.routeTarget('boss');
    d.warp(dest.x,dest.z);
    g.step(13);
    check(state.phase==='dialog'||state.phase==='cinematic','boss intro');
    d.skipDialog();
    return g.STAGES[state.stage].boss;
  },id);
  if(boss){
    await page.waitForFunction(()=>{
      if(__game.cinematics.active)document.querySelector('.cinema-skip').click();
      return __game.game.bossSpawned;
    },null,{timeout:45000,polling:120});
    assert.deepEqual(await page.evaluate(()=>__game.game.bossKinds),boss==='duo'?['xinji','baguashe']:[boss]);
  }
  console.log('PASS',id,boss||'story');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    const url=new URL('/02_brave_guy/play.html?dev=all&rush=3&lang=en&q=0',process.argv[2]||'http://127.0.0.1:8867');
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__booted && window.__dev,null,{timeout:90000});
    await page.evaluate(()=>{__game.renderer.render=()=>{};});
    const stages=await page.evaluate(()=>__dev.stages());
    assert.equal(stages.length,16);
    for(const id of [...stages,'1-1'])await verifyStage(page,id);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
