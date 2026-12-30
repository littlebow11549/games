// State-machine smoke test. Use walk-route.cjs separately for rendered touch QA.
// Serve the repository root and pass its URL as argv[2].
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

// No warp, quick-clear, time step or movement. Verify both normal reading and
// skipping the opening, including a restart after the first duel has started.
async function verifyFinale(page, retry) {
  await page.waitForFunction(()=>__dev.state().stage==='4-1' && __game.game.phase==='dialog',null,{timeout:90000});
  const start=await page.evaluate(retry=>{
    const {game,hero,dialog,STAGES,maze,enemies,advanceDialog}=__game;
    const p=hero.pos;
    if(dialog.lines!==STAGES[game.stage].intro || game.bossSpawned || enemies.length ||
        game.waves.length || game.queue.length || __dev.gates().length)
      throw Error('4-1 should open with the original dialogue and an empty arena');
    if(!maze.lineClear(p,maze.boss,.5) || Math.hypot(p.x-maze.boss.x,p.z-maze.boss.z)>8)
      throw Error('4-1 should start within sight of the boss');
    const at=p.toArray();
    if(retry) __dev.skipDialog();
    else for(let i=0;i<dialog.lines.length;i++)advanceDialog();
    return at;
  }, retry);
  await page.waitForFunction(()=>__game.cinematics.state?.mode==='boss',null,{timeout:45000});
  const opening=await page.evaluate(()=>[__game.game.bossSpawned,__game.enemies.length,__game.game.wave]);
  assert.deepEqual(opening,[false,0,-1]);
  if(retry)await page.evaluate(()=>document.querySelector('.cinema-skip').click());
  await page.waitForFunction(()=>__game.game.phase==='playing' && __game.game.bossSpawned,null,{timeout:90000});
  const encounter=await page.evaluate(()=>({
    pos:__game.hero.pos.toArray(), enemies:__game.enemies.map(e=>e.kind), queue:__game.game.queue.length,
    wave:__game.game.wave, boss:__game.game.bossKinds, awakened:__game.game.awakened
  }));
  assert.deepEqual(encounter,{pos:start,enemies:['incubus'],queue:0,wave:-1,boss:['incubus'],awakened:false});
  console.log('PASS 4-1',retry?'restart':'direct duel');
}

async function verifyStage(page, id, retry=false) {
  await page.evaluate(id=>__dev.start(id),id);
  if(id==='4-1')return verifyFinale(page,retry);
  await page.waitForFunction(()=>{
    __dev.skipDialog();
    return __dev.state().phase==='playing' && !__dev.state().dialog;
  },null,{timeout:90000});
  const boss=await page.evaluate(id=>{
    const g=__game, d=__dev, state=g.game;
    const gates=()=>d.gates().filter(x=>x.open).length;
    const miniCount=()=>document.querySelector('#quest-mini span').textContent;
    function check(ok,what){
      if(!ok)throw Error(id+' '+what+' '+JSON.stringify([d.state(),state.wave,d.gates(),g.hero.pos]));
    }
    check(!state.bossSpawned && d.state().stage===id,'initial');
    if(id==='1-0'||id==='3-0'){
      check(!d.gates().length && state.waves.length===2 && !g.STAGES[state.stage].boss,'story');
      return null;
    }
    check(state.waves.length===2 && d.gates().length===2 && !gates(),'wave and gate count');
    g.hero.invuln=100;
    for(let k=0;k<2;k++){
      const a=g.routeTarget('wave');
      d.warp(a.x,a.z);
      for(let t=0;state.wave<k&&t<70;t++){d.skipDialog();g.step(1);}
      g.step(4);
      check(state.wave===k && state.queue.length>0 && g.enemies.length>0 && gates()===k,'horde '+k);
      g.updateHud();
      const total = state.queue.length + d.state().enemies;
      check(document.querySelector('#quest-wave').textContent==='Wave '+(k+1)+'/2 · '+total+' left','HUD');
      check(miniCount()===(total<=5?total+' left':'✊ '+state.kills),'compact HUD');
      d.warp(g.maze.boss.x,g.maze.boss.z);
      check(g.hero.pos.z>=d.gates()[k].at+.499,'gate bypass');
      d.warp(a.x,a.z);

      // Independently prove that either side of the spawn queue keeps the gate closed.
      const pending=state.queue;
      state.queue=[];
      g.step(2);
      check(gates()===k,'ignoring enemies');
      d.clearWave();
      // Simulate the tail of the wave between batches, with an empty field.
      for (const left of [6,5,1]) {
        state.queue=Array(left).fill(pending[0]);
        g.updateHud();
        check(miniCount()===(left<=5?left+' left':'✊ '+state.kills),'remaining '+left);
      }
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
      check(miniCount()==='✊ '+state.kills,'restore total');
      check(document.querySelector('#quest-wave').textContent===(k===1?'Face the boss':'Head to wave 2'),'next objective');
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
    const url=new URL('/02_brave_guy/play.html?dev=all&lang=en&q=0',process.argv[2]||'http://127.0.0.1:8867');
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__booted && window.__dev,null,{timeout:90000});
    await page.evaluate(()=>{__game.renderer.render=()=>{};});
    const stages=await page.evaluate(()=>__dev.stages());
    assert.equal(stages.length,16);
    for(const id of stages)await verifyStage(page,id);
    await verifyStage(page,'4-1',true);
    await verifyStage(page,'1-1');
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
