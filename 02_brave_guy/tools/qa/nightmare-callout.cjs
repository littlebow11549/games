// Run against the game root with an optional player ID (brave, angel or nightmare). Exercise the real preview link, casts, localized
// layout and cleanup. Pin animations only while measuring the panels.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--disable-gpu-compositing', '--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('response', r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    const url = new URL(process.argv[2] || 'http://127.0.0.1:3110/02_brave_guy/');
    const player=process.argv[3] || 'nightmare';
    assert(['brave','angel','nightmare'].includes(player));
    url.search = '?dev=all&previewStage=1-4&previewCharacter='+player+'&lang=zh-Hant&q=0';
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
    });
    assert.deepEqual(await f.evaluate(()=>[__game.hero.character,__game.hero.form]),[player,'brave']);
    const pin = await f.addStyleTag({content:'.skill-callout{animation-play-state:paused!important;animation-delay:-.4s!important}'});
    for (const [width,height] of [[390,844],[320,568],[475,844],[844,390],[1366,768]]) {
      await page.setViewportSize({width,height});
      const checks=await f.evaluate(async()=>{
        const g=__game, boss=g.enemies.find(e=>e.kind==='nightmare');
        const layer=document.querySelector('#skill-announcements');
        const moves=['nDash','nDrones','nShout','nKing'];
        const actions=['skill1','skill2','skill3','ult'];
        const failures=[];
        let total=0;
        const rect=sel=>document.querySelector(sel).getBoundingClientRect();
        const overlap=(a,b)=>a.right>b.left && b.right>a.left && a.bottom>b.top && b.bottom>a.top;
        function check(role, action, locale) {
          const panels=layer.querySelectorAll('.skill-callout[data-caster="'+role+'"]');
          const el=panels[0];
          if(panels.length!==1 || el.dataset.action!==action || el.lang!==locale)throw Error([role,action,locale,el?.outerHTML]);
          const item=el.querySelector('.cast-line'), box=el.getBoundingClientRect();
          const text=item.textContent;
          const report=issue=>failures.push([issue,role,action,locale,text,Math.round(box.top),Math.round(box.bottom)]);
          const id=role==='boss'?'nightmare':g.hero.character;
          const portrait=getComputedStyle(el.querySelector('.cast-eyes'),'::before').backgroundImage;
          if(el.dataset.character!==id||!portrait.includes('hero_portrait_'+id+'.webp'))report('portrait');
          if(!text || (locale==='en' ? /[一-龥]/.test(text) : !/[一-龥ぁ-ん]/.test(text)))report('translation');
          const banner=document.getElementById('banner');
          if(getComputedStyle(banner).visibility==='visible' && Number(getComputedStyle(banner).opacity)>.05 && overlap(box,rect('#banner')))report('overlap banner');
          if(item.scrollWidth>item.clientWidth+1 || item.scrollHeight>item.clientHeight+1)report('overflow');
          if(box.left<0 || box.top<0 || box.right>innerWidth || box.bottom>innerHeight)report('bounds');
          for(const node of document.querySelectorAll('#boss-bar, #coach, #minimap, .act:not([hidden]), .skill-callout')){
            if(node!==el && overlap(box,node.getBoundingClientRect())) report('overlap '+(node.id||node.className));
          }
          total++;
        }
        for(const locale of ['en','ja','zh-Hant']){
          document.querySelector('[data-lang-toggle] [data-lang="'+locale+'"]').click();
          await document.fonts.ready;
          if(overlap(rect('#coach'),rect('#boss-bar')))failures.push(['coach overlaps boss',locale]);
          const shout=layer.querySelector('.popup-announcement .word-art');
          const sheet=locale==='zh-Hant'?'zh':locale;
          if(shout?.style.backgroundImage.includes('system_') && !shout.style.backgroundImage.includes('_'+sheet+'.webp'))failures.push(['shout language',locale]);
          if(overlap(rect('.quest'),rect('#boss-bar')))failures.push(['quest overlaps boss',locale]);
          if(overlap(rect('.quest'),rect('.bars')))failures.push(['quest overlaps meters',locale]);
          if(layer.querySelector('.skill-callout')){
            check('boss','shout',locale);
            check('player','ult',locale);
          }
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
          if(quest.classList.contains('mini') || overlap(quest.getBoundingClientRect(),document.querySelector('#boss-bar').getBoundingClientRect()))failures.push(['expanded quest',quest.className,rect('.quest').bottom,rect('#boss-bar').top]);
          check('boss','shout','zh-Hant');check('player','ult','zh-Hant');
          quest.dispatchEvent(new PointerEvent('pointerdown'));
        }
        return {total,failures,dimensions:[innerWidth,innerHeight]};
      });
      console.log(player,width,height,checks.dimensions,checks.total,checks.failures.length,JSON.stringify(checks.failures.slice(0,4)));
      if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/pair-'+player+'-'+width+'.png'});
      if(checks.failures.length)errors.push(...checks.failures);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await pin.evaluate(el=>el.remove());
    await f.waitForFunction(()=>!document.querySelector('.skill-callout'),null,{timeout:6000});
    assert.deepEqual(errors.slice(0,4),[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
