// Serve this repository root, then run for old, new, and reduced.
// CHROME_PATH may point to a system Chromium rather than Playwright's installed binary.
// MODE is only a capture selector; the browser loads the real play.html and R touch control.
const { chromium }=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  const old=process.argv[2]==='old', reduced=process.argv[2]==='reduced';
  const dir=path.join(process.env.CAPTURE_OUT || os.tmpdir(),'brave-quake-'+process.argv[2]);fs.mkdirSync(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1600))});
  await page.addInitScript(()=>{
    localStorage.setItem('braveguy.save.v1',JSON.stringify({cleared:['1-0','1-1','1-2','1-3'],seenOpening:true,seenTransform:true}));
    let i=19;
    Math.random=()=>((i=Math.imul(1664525,i)+1013904223|0)>>>0)/4294967296;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>window.holdFrame&&cb===window.__qa?.frame?(window.gameFrame=cb,0):raf(cb);
  });
  await page.route('**/js/main.js*',async route=>{
    const r=await route.fetch();
    const src=await r.text();
    await route.fulfill({response:r,body:src+'\nwindow.__qa={frame,fx,renderer,scene,hero,game,setForm,snapStageCamera,render:()=>{updateCamera(0);renderer.render(scene,camera);},run:()=>frame(last+1000/60)};'});
  });
  const url=new URL('/02_brave_guy/play.html?q=1',process.argv[3]||'http://127.0.0.1:8867');
  if(old)url.searchParams.set('vfx','legacy');
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__booted,null,{timeout:60000});
  const initial=await page.evaluate(()=>{
    const g=__game, i=g.STAGES.findIndex(s=>s.id==='1-2');
    console.log('1-2',i);
    g.startStage(i,'brave');
    return g.save.cleared;
  });console.log('initial',initial);
  await page.waitForFunction(()=>{
    let g=__game;
    if(g.dialog)g.advanceDialog(true);
    return g.game.phase==='playing'&&!g.dialog;
  },null,{timeout:90000});
  const setup=await page.evaluate(()=>{
    const g=__game;const {hero,game,fx}=__qa;
    window.holdFrame=true;
    const initial=g.enemies.length;
    __qa.setForm('brave');hero.courage=70;hero.mode='courage';fx.clear();game.shake=0;game.hitstop=0;hero.state='free';game.walkTest=true;game.ambushT=99;game.time=0;game.waveTimer=1000;game.queue=[];
    for(const e of g.enemies){e.pos.set(hero.pos.x+18,0,hero.pos.z+17);}
    const cells=g.maze.walkCells;
    const pick=cells.filter(c=>Math.abs(c.x)<4&&Math.abs(c.z+30)<5).sort((a,b)=>Math.hypot(a.x,a.z+30)-Math.hypot(b.x,b.z+30))[0];
    if(pick)hero.pos.set(pick.x,0,pick.z);
    hero.visual.root.position.copy(hero.pos);__qa.snapStageCamera();
    const p=hero.pos.clone();const walk=g.maze.walkCells.map(c=>[c.x,c.z]).filter(([x,z])=>Math.hypot(x-p.x,z-p.z)<10);
    const targets=[[-3.4,-2.8],[-.2,-4.3],[3.5,-3.4],[4.9,1.6],[-4.2,1.8],[2.8,5.0],[-2,6.2],[-.7,13]];
    for(let i=0;i<targets.length;i++){
      const [dx,dz]=targets[i];const at=p.clone().add(p.clone().set(dx,0,dz));
      g.spawnEnemy(i===2?'jiasen':'ganqiao',at,0);
      const e=g.enemies.at(-1);e.pos.copy(at);
      e.enterT=0;e.state='idle';e.stun=1.4;e.cool=10;e.hp=e.maxHp=360;e.shown=true;e.visual.root.visible=true;
    }
    Math.random=()=>.43;
    const warning=fx.telegraph(p.clone().add(p.clone().set(3.9,0,-3.7)),3.4,1.35,0xfb4939,'impact'); warning.name='QA warning overlay';
    g.updateHud();__qa.run();
    return {initial,walk:walk.length,stage:g.STAGES[game.stage].id,form:hero.form,enemies:g.enemies.length,hasR:game.abilities.has('skill3'),origin:{x:p.x,z:p.z},hp:g.enemies.map(e=>e.hp)};
  });console.log('setup',setup);
  assert.equal(setup.stage,'1-2');assert.equal(setup.form,'brave');assert.equal(setup.hasR,true);
  const tap=await page.evaluate(()=>{const b=document.querySelector('.act.s3'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,action:document.elementFromPoint(x,y)?.closest('[data-action]')?.dataset.action,overlay:document.elementFromPoint(x,y)?.id,hidden:[b.hidden,document.getElementById('hud').hidden,document.getElementById('overlay').hidden],css:[getComputedStyle(b).display,getComputedStyle(b.parentElement).display],phase:__game.game.phase};}); console.log('tap target',tap); assert.equal(tap.action,'skill3');await page.touchscreen.tap(tap.x,tap.y);
  console.log('tapped');
  const frames=[];
  for(let n=0;n<58;n++){
    const r=await page.evaluate(()=>{
      const {fx,game,hero,renderer}=__qa;
      __qa.run();
      return {t:hero.t,step:hero.data?.step,form:hero.state,fx:fx.items.map(f=>f.obj.name).filter(Boolean),hp:__game.enemies.map(e=>e.hp),draws:renderer.info.render.calls};
    });frames.push(r);
    if(!process.env.QA_NO_SCREENSHOTS && n%2===0 && (!reduced||[16,22,30,42].includes(n)))await page.screenshot({path:dir+'/'+String(n/2).padStart(3,'0')+'.png',timeout:12000});
  }
  console.log('errors',errors.filter(e=>!/404|AudioContext/.test(e)));
  fs.writeFileSync(dir+'/trace.json',JSON.stringify({setup,frames,errors},null,2));
  assert(frames.some(f=>f.step===1)); assert(frames.some(f=>f.step===2));
  const has=(name)=>frames.some(row=>row.fx.includes(name));
  assert.equal(has('Brave Quake | contact and fractures'),!old);
  assert.equal(has('Brave Quake | outer echo'),!old);
  assert(has('QA warning overlay'));
  assert.equal(errors.filter(e=>/Shader Error|VALIDATE_STATUS|not defined|TypeError/.test(e)).length,0);
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
