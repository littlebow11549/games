// Baseline and opt-in A/B: real 1-2 wave scheduler at the same difficulty,
// camera and quality. The strike portion uses the in-game outgoing damage path.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  try {
    const results=[];
    for(const mode of ['old','new']){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{
        let s=911;
        Math.random=()=>((s=Math.imul(1664525,s)+1013904223|0)>>>0)/4294967296;
      });
      const url=new URL('/02_brave_guy/play.html?dev=all&polish=1&q=1',process.argv[2]||'http://127.0.0.1:8867');
      if(mode==='old')url.searchParams.set('musou','off');
      await page.goto(url.href);
      await page.waitForFunction(()=>window.__booted,null,{timeout:60000});
      await page.evaluate(()=>{__game.setDiff(1);__dev.start('1-2');});
      await page.waitForFunction(()=>__game.game.phase==='dialog'||__game.game.phase==='playing',null,{timeout:60000});
      const result=await page.evaluate(()=>{
        if(__game.dialog)__dev.skipDialog();
        const g=__game, state=g.game;
        if(state.phase!=='playing'||state.wave!==-1)throw new Error('Need first untouched wave');
        __dev.warp(0,-20);
        state.waveTimer=0;
        g.step(1,1/60);
        if(state.wave!==0)throw new Error('Not in the authored first arena');
        const total=state.queue.length;
        g.step(1,1/60);
        const first=g.enemies.length;
        g.step(32,1/60);
        const entries=g.enemies.filter(e=>e.state!=='dead');
        const healthy=entries.every(e=>!g.maze.blocked(e.pos,e.def.radius));
        const closePairs=entries.reduce((n,e,i)=>n+entries.slice(i+1).filter(other=>Math.hypot(other.pos.x-e.pos.x,other.pos.z-e.pos.z)<3).length,0);
        const stats=[];
        function measure(kind,src,dot=null) {
          const what = kind==='boss' ? 'qian':'ganqiao';
          const e=g.spawnEnemy(what,g.hero.pos.clone());
          e.hp=e.maxHp=10000;
          e.state='chase'; e.shown=true;e.enterT=0;e.fly=false;
          if(dot==='shield'){e.shield=true;e.broken=new Set();}
          if(dot==='floor'){e.def={...e.def,incubus:true};e.hp=6050;}
          const before=e.hp, old=Math.random;
          try { Math.random=()=>.5;g.damageEnemy(e,dot==='floor'?8:1,{src});}
          finally {Math.random=old;e.gone=true;}
          return {damage:before-e.hp,remaining:e.hp,shieldSteps:e.broken.size};
        }
        stats.push(measure('mob','combo'),measure('mob','skill2'),measure('boss','combo'),
          measure('boss','combo','shield'),measure('boss','skill2','shield'),measure('boss','combo','floor'));
        return {total,first,afterHalfSecond:entries.length,closePairs,healthy,stats};
      });
      assert.deepEqual(errors,[]);
      assert(result.healthy);
      results.push({mode,...result});
      await page.close();
    }
    const [before,after]=results;
    assert(after.total>before.total&&after.first>before.first&&after.afterHalfSecond>before.afterHalfSecond);
    assert(after.closePairs>before.closePairs);
    for(let i=0;i<3;i++)assert(after.stats[i].damage>before.stats[i].damage);
    assert.deepEqual(after.stats.slice(3),before.stats.slice(3));
    assert.equal(after.stats[5].remaining,6000);
    console.log(JSON.stringify(results,null,2));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
