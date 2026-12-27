const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base = process.env.GAME_TEST_URL || 'http://127.0.0.1:8000/02_brave_guy/play.html';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox','--disable-gpu-compositing', '--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('braveguy.save.v1',JSON.stringify({seenOpening:true,rounds:4})));
  async function load(lang) {
    await p.goto(base+'?lang='+lang);
    await p.waitForFunction(()=>window.__booted && __game.game.phase==='ready');
    await p.addStyleTag({content:'.skill-callout{animation-play-state:paused!important;animation-delay:-.4s!important}'});
  }
  async function startNightmare() {
    await p.evaluate(()=>__game.startStage(0,'nightmare'));
    await p.waitForFunction(()=>__game.hero.character==='nightmare' && __game.dialog && !__game.dialog.pendingLine);
    await p.evaluate(()=>{__game.advanceDialog(true);__game.game.paused=true;});
  }
  await load('zh-Hant');
const result=await p.evaluate(async()=>{const T=await import('./vendor/three/three.module.min.js');const {createRoyalArsenal}=await import('./js/royal-arsenal.js?v=20261120assets');const scene=new T.Scene(),owner={pos:new T.Vector3(),yaw:0};let pool=Array.from({length:10},(_,i)=>({pos:new T.Vector3((i-5)*3,0,40),def:{radius:.7}}));let hits=0;const a=createRoyalArsenal({scene,owner,targets:()=>pool,impact:()=>hits++,fx:{telegraph(){},burst(){}}});for(let i=0;i<47;i++)a.update(.02);const initial=a.state;const paused=JSON.stringify(a.state);a.update(0);if(paused!==JSON.stringify(a.state))throw Error('pause changed arsenal');pool=pool.slice(5);a.update(.02);const retarget=a.state;owner.yaw=Math.PI/2;a.update(.02);const rotated=a.state;for(let i=0;i<180;i++)a.update(.02);for(let i=0;i<200;i++)a.update(.02);const recall=a.state;for(let i=0;i<64;i++)a.update(.02);const gathered=a.state;a.clear();return{initial,retarget,rotated,recall,gathered,hits,remaining:scene.children.length};});assert.equal(result.initial.portals,10);assert(result.initial.texts.every(t=>typeof t==='string'&&t.length>0),'each projectile carries dialogue');assert(result.initial.positions.every(x=>x.z<0));assert(result.initial.projectiles>=3);assert(new Set(result.initial.targets.map(x=>x.x)).size>=3,'independent targets');assert(result.retarget.targets.every(x=>x.x>=0),'dead targets reassigned');assert(result.rotated.positions.every(x=>x.x<0),'formation stays behind yaw');assert(result.hits>0);assert.equal(result.recall.phase,'recall');assert.equal(result.recall.recallCount,10);assert(result.gathered.recallPositions.every(p=>Math.hypot(p.x,p.z)<3),'all ten return to caster before blast');assert.equal(result.remaining,0);
const damage=await p.evaluate(async()=>{const T=await import('./vendor/three/three.module.min.js');const {createGuestCombat}=await import('./js/guest-combat.js?v=20261120assets');const scene=new T.Scene(),hero={pos:new T.Vector3(),yaw:0};const enemies=[0,1,30].map(x=>({pos:new T.Vector3(x,0,20),hp:100000,shown:true,state:'chase',def:{radius:.5}}));const hits=[];const fx={ring(){},burst(){},dome(){},pillar(){}};const c=createGuestCombat({scene,hero,enemies:()=>enemies,fx,hit:(e,m,o)=>{hits.push({m,kb:o.kb});return{damaged:true}},line(){},move(){},audio:{sfx(){}},arena:50});c.begin('nightmare','ult');for(let i=0;i<501;i++)c.update(.02);const active=c.ultActive;c.clear();return{hits,active,left:scene.children.length}});assert(damage.hits.some(h=>h.m===1.8));assert(damage.hits.some(h=>h.m===.9));assert.equal(damage.hits.filter(h=>h.m===4.5&&h.kb===18).length,3);assert(!damage.active);assert.equal(damage.left,0);

  await startNightmare();
  await p.evaluate(()=>{const g=__game;g.hero.pos.set(0,0,0);g.hero.yaw=0;g.game.queue=[];g.game.waveTimer=999;g.enemies.splice(0);for(let i=0;i<10;i++){const e=g.spawnEnemy('folaidi',g.hero.pos.clone());e.pos.set((i-5)*2,0,20);e.state='chase';e.shown=true;e.visual.root.visible=true;e.visual.root.position.copy(e.pos);e.stun=999;e.hp=e.maxHp=100000;}g.step(1,.01);g.guestCombat.begin('nightmare','ult');for(let i=0;i<47;i++)g.guestCombat.update(.02);});await p.screenshot({path:'/tmp/royal-arsenal-mobile.png'});assert.equal(await p.evaluate(()=>__game.guestCombat.state.casts[0].kind),'arsenal');await p.evaluate(()=>__game.showMenu());assert.equal(await p.evaluate(()=>__game.guestCombat.state.casts.length),0);
  for(const [lang,label] of [['en','Royal Barrage!'],['ja','王の口撃！']]){
    await load(lang);
    await startNightmare();
    await p.evaluate(()=>{
      const g=__game;
      g.hero.qi=g.GAUGE.qiMax;
      g.startSkill('ult',{x:0,y:0,len:0});
    });
    const words=await p.evaluate(async()=>{const {puaLine}=await import('./js/pua-projectile.js?v=20261120assets');return puaLine(0)});
    assert.equal(words,lang==='en'?'It’s for your own good.':'全部君のためだよ');
    const title=p.locator('#skill-announcements .skill-cast-name.skill-callout[data-character=nightmare][data-caster=player][data-action=ult]');
    assert.equal(await title.count(),1);
    assert.equal(await title.getAttribute('lang'),lang);
    assert.equal(await title.locator('.cast-line').textContent(),label);
    const portrait=await title.locator('.cast-eyes').evaluate(e=>getComputedStyle(e,'::before').backgroundImage);
    assert(portrait.includes('/gui-v2/brave_guy_gui_hero_portrait_nightmare.webp'),portrait);
    await p.screenshot({path:'/tmp/royal-arsenal-'+lang+'.png'});
  }
assert.deepEqual(errors,[]);await b.close();console.log('PASS ten portals behind facing, independently targeted flying weapons, retargeting, hits, pause, disposal and gameplay/menu cleanup');})().catch(e=>{console.error(e);process.exit(1)});
