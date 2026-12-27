// Run against the game root. Exercise the real preview link, casts, localized
// layout and cleanup. Pin animations only while measuring the panels.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('response', r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    const url = new URL(process.argv[2] || 'http://127.0.0.1:3110/02_brave_guy/');
    url.search = '?dev=all&previewStage=1-4&previewCharacter=nightmare&lang=zh-Hant&q=0';
    await page.goto(url.href);
    const f = await (await page.waitForSelector('#game-frame')).contentFrame();
    await f.waitForFunction(()=>window.__dev && __game.dialog && __dev.state().stage==='1-4',null,{timeout:90000});
    await f.evaluate(()=>{
      __game.renderer.render=()=>{};
      __dev.skipDialog();
      __dev.jumpToBoss();
    });
    await f.waitForFunction(()=>{
      __dev.skipDialog();
      if (__game.cinematics.active) document.querySelector('.cinema-skip').click();
      return __game.game.bossSpawned;
    },null,{timeout:45000,polling:150});
    await f.evaluate(()=>{
      const g=__game;
      g.game.paused=true;
      __dev.fill();g.hero.invuln=90;
      g.step(8);
      g.updateHud();
      if(g.hero.character!=='nightmare')throw Error('preview did not select Nightmare');
    });
    const pin = await f.addStyleTag({content:'.nightmare-callout{animation-play-state:paused!important;animation-delay:-.4s!important}'});
    for (const [width,height] of [[390,844],[320,568],[475,844],[844,390],[1366,768]]) {
      await page.setViewportSize({width,height});
      const checks=await f.evaluate(async()=>{
        const g=__game, boss=g.enemies.find(e=>e.kind==='nightmare');
        const layer=document.querySelector('#skill-announcements');
        const moves=['nDash','nDrones','nShout','nKing'];
        const actions=['skill1','skill2','skill3','ult'];
        const failures=[];
        let total=0;
        const overlap=(a,b)=>a.right>b.left && b.right>a.left && a.bottom>b.top && b.bottom>a.top;
        function check(role, action, locale) {
          const panels=layer.querySelectorAll('.nightmare-callout[data-caster="'+role+'"]');
          const el=panels[0];
          if(panels.length!==1 || el.dataset.action!==action || el.lang!==locale)throw Error([role,action,locale,el?.outerHTML]);
          const item=el.querySelector('.nightmare-line'), box=el.getBoundingClientRect();
          const text=item.textContent;
          const report=issue=>failures.push([issue,role,action,locale,text,Math.round(box.top),Math.round(box.bottom)]);
          if(!text || (locale==='en' ? /[一-龥]/.test(text) : !/[一-龥ぁ-ん]/.test(text)))report('translation');
          if(item.scrollWidth>item.clientWidth+1 || item.scrollHeight>item.clientHeight+1)report('overflow');
          if(box.left<0 || box.top<0 || box.right>innerWidth || box.bottom>innerHeight)report('bounds');
          for(const node of document.querySelectorAll('#boss-bar, #minimap, .act:not([hidden]), .nightmare-callout')){
            if(node!==el && overlap(box,node.getBoundingClientRect())) report('overlap '+(node.id||node.className));
          }
          total++;
        }
        for(const locale of ['en','ja','zh-Hant']){
          document.querySelector('[data-lang-toggle] [data-lang="'+locale+'"]').click();
          await document.fonts.ready;
          const rect=sel=>document.querySelector(sel).getBoundingClientRect();
          if(overlap(rect('.quest'),rect('#boss-bar')))failures.push(['quest overlaps boss',locale]);
          if(layer.children.length)check('boss','shout',locale);
          for(const [i,move] of moves.entries()){
            const action=actions[i];
            boss.cast={t:0};
            g.MOVES[move].start(boss,0,1,4);
            g.guestCombat.clear();g.hero.state='idle'; g.hero.cds[action]=0; g.hero.qi=g.GAUGE.qiMax;
            g.startSkill(action,{x:0,y:0,len:0});
            check('player',action,locale);check('boss',action,locale);
          }
          for(const line of [null, ...boss.def.lines]){
            const original=boss.def.lines;
            if(line)boss.def.lines=[line];
            try{g.MOVES[line?'guiltTalk':'nPunch'].start(boss);}
            finally{boss.def.lines=original;}
            check('boss','shout',locale);
          }
        }
        if (innerWidth===390 || innerWidth===475) {
          const quest=document.querySelector('.quest');
          quest.dispatchEvent(new PointerEvent('pointerdown'));
          if(quest.classList.contains('mini') || overlap(quest.getBoundingClientRect(),document.querySelector('#boss-bar').getBoundingClientRect()))failures.push(['expanded quest']);
          check('boss','shout','zh-Hant');check('player','ult','zh-Hant');
          quest.dispatchEvent(new PointerEvent('pointerdown'));
        }
        return {total,failures,dimensions:[innerWidth,innerHeight]};
      });
      console.log(width,height,checks.dimensions,checks.total,checks.failures.length,JSON.stringify(checks.failures.slice(0,4)));
      if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/pair-'+width+'.png'});
      if(checks.failures.length)errors.push(...checks.failures);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await pin.evaluate(el=>el.remove());
    await f.waitForFunction(()=>!document.querySelector('.nightmare-callout'),null,{timeout:6000});
    assert.deepEqual(errors.slice(0,4),[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
