const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function check(origin,selected){
  const url=new URL(origin);url.searchParams.set('dev','all');
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:412,height:732}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&r.url().includes('/cinematics/'))errors.push(r.status()+' '+r.url());});
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    const frame=await (await page.waitForSelector('#game-frame')).contentFrame();
    const wait=(fn,arg)=>frame.waitForFunction(fn,arg,{timeout:100000});
    await wait(()=>window.__dev&&__game.game.phase==='ready');
    const stages=await frame.evaluate(()=>__game.STAGES.map(s=>({id:s.id,boss:s.boss})));
    const mode=type=>wait(type=>__game.cinematics.state?.mode===type,type);
    const seek=async seconds=>frame.evaluate(t=>__game.cinematics.update(Math.max(0,t-__game.cinematics.state.elapsed)),seconds);
    const skip=()=>frame.locator('.cinema-skip').click();
    for(const {id,boss} of stages.filter(s=>!selected.length||selected.includes(s.id))){
      await frame.evaluate(id=>__dev.start(id),id);
      await wait(id=>__dev.state().stage===id&&__game.game.phase==='dialog',id);
      if(id==='3-0'){
        assert.equal(await frame.locator('#chapter-still').isVisible(),false);
      }
      await frame.evaluate(()=>__dev.skipDialog());
      if(!boss){
        await frame.evaluate(()=>__game.endGame(false));
        await mode('defeat');await seek(1);
        assert.equal(await frame.locator('#cinema').getAttribute('data-location'),null);
        assert.equal(await frame.locator('.picture-film').isVisible(),true);
        await seek(8);assert.equal(await frame.locator('#cinema').getAttribute('data-defeat-shot'),'3');
        await skip();console.log(id,'first-edition defeat frames');continue;
      }
      if(id==='1-1'){
        await frame.evaluate(()=>{__game.save.seenTransform=false;__dev.fill();});
        await frame.locator('#scene').press('Space');
        await wait(()=>__game.game.phase==='dialog');
        for(let i=0;i<5;i++)await frame.evaluate(()=>__game.advanceDialog());
        await wait(()=>document.querySelector('#tf-art').dataset.frame==='waiting_1');
        const reaction=frame.locator('#tf-art .tf-picture img');
        await reaction.evaluate(im=>im.decode());
        assert.match(await reaction.getAttribute('src'),/tf_waiting_1/);
        assert.equal(await frame.locator('#tf-art').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
        await frame.evaluate(()=>__dev.skipDialog());
        await wait(()=>__game.game.phase==='playing');
        const from=await frame.evaluate(()=>__game.hero.pos.clone().toArray());
        await page.keyboard.down('ArrowUp');
        try{await wait(from=>__game.hero.pos.distanceToSquared({x:from[0],y:from[1],z:from[2]})>.04,from);}
        finally{await page.keyboard.up('ArrowUp');}
      }
      if(id!=='4-1')await frame.evaluate(()=>{__dev.jumpToBoss();__dev.skipDialog();});
      await mode('boss');
      const keys=boss==='duo'?['xinji','baguashe']:[boss];
      for(const [i,key] of keys.entries()){
        await seek(i*12+.3);
        assert.equal(await frame.locator('#cinema').getAttribute('data-location'),null);
        await seek(i*12+4.2);
        assert.equal(await frame.locator('#cinema').getAttribute('data-storyboard'),key);
        assert.equal(await frame.locator('#cinema').getAttribute('data-beat'),'1');
        await seek(i*12+9);
        assert.equal(await frame.locator('#cinema').getAttribute('data-beat'),'2');
        assert.equal(await frame.locator('#cinema').getAttribute('data-art-ready'),'true');
        if(process.env.SHOT_DIR&&['folaidiKing','xinji','baguashe','incubus'].includes(key))await page.screenshot({path:process.env.SHOT_DIR+'/'+id+'-'+key+'.png'});
      }
      await skip();
      const actual=await frame.evaluate(()=>__game.game.bossActors.map(e=>[e.kind,e.pos.x,e.pos.z,!__game.maze.blocked(e.pos,e.def.radius)]));
      assert.deepEqual(actual.map(a=>a[0]),keys);assert.ok(actual.every(a=>a[3]));if(keys.length===2)assert.ok(actual[0][1]<actual[1][1]);
      if(boss==='incubus'){
        await frame.evaluate(()=>__dev.jumpToBoss());await mode('firststrike');await seek(3.1);await skip();
        await mode('awakening');await seek(12);assert.equal(await frame.locator('#cinema').getAttribute('data-awakening-shot'),'6');await skip();
      }
      await frame.evaluate(()=>__game.clearStage());await mode('victory');await seek(2.5);
      assert.equal(await frame.locator('#cinema').getAttribute('data-victory-bosses'),keys.join(','));
      assert.equal(await frame.locator('#cinema').getAttribute('data-victory-shot'),'impact');
      await seek(6.1);assert.equal(await frame.evaluate(()=>__game.game.phase),'over');
      if(id==='2-2'){
        await frame.locator('#ov-next').click();
        await frame.evaluate(()=>{while(__game.dialog.i<__game.dialog.lines.length-1)__game.advanceDialog();});
        assert.equal(await frame.locator('#chapter-still').isVisible(),false);
      }
      if(id==='4-1'){
        await frame.locator('#ov-next').click();await mode('ending');await seek(2.2);
        await seek(27.2);assert.equal(await frame.locator('#cinema').getAttribute('data-act'),'6');
        await skip();assert.equal(await frame.locator('#cinema').getAttribute('data-act'),'credits');await skip();
      }
      console.log(id,keys.join('/'),'entrance, spawn and victory passed');
    }
    if(!selected.length){
      const first=await browser.newPage({viewport:{width:412,height:732},reducedMotion:'reduce'});
      first.on('pageerror',e=>errors.push(e.message));
      await first.goto(origin,{waitUntil:'domcontentloaded'});
      const normal=await (await first.waitForSelector('#game-frame')).contentFrame();
      await normal.waitForSelector('#opening.reel:not([hidden])',{timeout:120000});
      await normal.locator('.opening-next').click();
      const scenes=['noise','sleep','door','fall','angel','fear','resolve'];
      for(const [i,scene] of scenes.entries()){
        assert.equal(await normal.locator('#opening').getAttribute('data-scene'),scene);
        const source=await normal.locator('.reel-close img').evaluate(async im=>{await im.decode();return im.currentSrc;});
        assert.ok(!source.includes('prologue_dream_route-3'), 'retired enemy illustration');
        if(scene==='fear') await normal.locator('.reel-mobs img').evaluateAll(images=>Promise.all(images.map(im=>im.decode())));
        if(scene==='resolve') assert.match(source,/cinematic58_prologue_resolve/);
        const locale=['zh-Hant','en','ja'][i%3];
        await normal.locator('#opening select').selectOption(locale);
        assert.ok((await normal.locator('#opening article p').innerText()).length>10);
        if(i===4&&process.env.SHOT_DIR)await first.screenshot({path:process.env.SHOT_DIR+'/opening.png'});
        await normal.locator('.opening-next').click();
      }
      await normal.waitForFunction(()=>__game.game.phase==='ready');
      assert.equal(await normal.evaluate(()=>__game.save.seenOpening),true);
      await normal.locator('#ov-opening').click();await normal.locator('.opening-skip').click();
      await normal.waitForFunction(()=>__game.game.phase==='ready');
      console.log('Normal prologue, seven beats, three locales, reduced motion, replay and skip passed');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
check(process.argv[2]||'http://127.0.0.1:19785/',process.argv.slice(3)).catch(e=>{console.error(e);process.exitCode=1;});
