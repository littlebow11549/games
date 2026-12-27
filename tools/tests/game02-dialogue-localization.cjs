const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
const art = require('../../02_brave_guy/assets/records/brave_guy_character-art.json');
const base = process.env.GAME_TEST_URL || 'http://127.0.0.1:8000/02_brave_guy/play.html';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox','--disable-gpu-compositing', '--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:390,height:844}});
  p.setDefaultTimeout(90000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('braveguy.save.v1',JSON.stringify({seenOpening:true,rounds:4})));
const main=fs.readFileSync('02_brave_guy/js/main.js','utf8');const regions=[['function rescueSpeech','function applyCharacterHud'],['const TAUNTS =','const taunt ='],['const HERO_BACK_BRAVE','const taunt =']];const keys=regions.flatMap(([a,z])=>[...main.slice(main.indexOf(a),main.indexOf(z,main.indexOf(a))).matchAll(/'([^'\n]*[\u4e00-\u9fff][^'\n]*)'/g)].map(m=>m[1]));
for(const lang of ['en','ja']){
  await p.goto(base+'?lang='+lang);
  await p.waitForFunction(()=>window.__booted && __game.game.phase==='ready');
  await p.addStyleTag({content:'.skill-callout{animation-play-state:paused!important;animation-delay:-.4s!important}'});
  const missing=await p.evaluate(async({keys,lang})=>{
    const {t}=await import('./js/i18n.js?v=20261120assets');
    const {default:dict}=await import('./js/lang_'+lang+'.js');
    const {ROSTER}=await import('./js/playable-roster.js?v=20261120assets');
    const story=await import('./js/story.js?v=20261120assets');
    const all=[...keys];
    for(const c of Object.values(ROSTER))all.push(c.name,c.role,c.quote,c.intro,c.win,...c.skills);
    function collect(value,key){
      // The game translates each ability in a multi-reward stage separately.
      if(typeof value==='string'&&/[\u4e00-\u9fff]/.test(value))all.push(...(key==='grantName'?value.split('、'):[value]));
      else if(value&&typeof value==='object')for(const [name,item] of Object.entries(value))collect(item,name);
    }
    collect(story);
    // Some Japanese names (e.g. 小天使) are intentionally identical to the source.
    return [...new Set(all.filter(x=>!Object.hasOwn(dict,x)||!dict[x]||t(x)!==dict[x]||
      (lang==='en' && /[\u4e00-\u9fff]/.test(t(x)))))];
  },{keys,lang});
  assert.deepEqual(missing,[],lang+' missing translations');
  for(const id of ['angel','nightmare']){
    await p.evaluate(id=>__game.startStage(0,id),id);
    await p.waitForFunction(id=>__game.hero.character===id && __game.dialog && !__game.dialog.pendingLine,id);
    const intro=await p.locator('#dlg-text').textContent();
    assert(intro && (lang==='ja'||!/[\u4e00-\u9fff]/.test(intro)),intro);
    await p.evaluate(()=>{
      const g=__game;
      g.advanceDialog(true);
      g.game.paused=true;
      g.hero.qi=g.GAUGE.qiMax;
      g.startSkill('ult',{x:0,y:0,len:0});
    });
    assert.equal(await p.locator('.taunt.hero').count(),0);
    const title=p.locator('#skill-announcements .skill-cast-name.skill-callout[data-caster=player][data-action=ult]');
    assert.equal(await title.count(),1);
    assert.equal(await title.getAttribute('data-character'),id);
    assert.equal(await title.getAttribute('lang'),lang);
    const grid=art.title_grid;
    const label=art.characters[id].titles.labels[grid.rowsByAction.indexOf('ult')][grid.columnsByLanguage.indexOf(lang)];
    assert.equal(await title.locator('.cast-line').textContent(),label);
    const portrait=await title.locator('.cast-eyes').evaluate(e=>getComputedStyle(e,'::before').backgroundImage);
    assert(portrait.includes('/gui-v2/brave_guy_gui_hero_portrait_'+id+'.webp'),portrait);
    await p.evaluate(()=>__game.showMenu());
  }
await p.evaluate(()=>{__game.rosterPicker.choose('angel',4);});assert.equal(await p.locator('#roster-title').textContent(),lang==='en'?'Choose your dream hero':'夢のキャラクター選択');await p.screenshot({path:'/tmp/dialogue-roster-'+lang+'.png'});await p.locator('.roster-cancel').click();
await p.evaluate(async()=>{const {createUnlockNotice}=await import('./js/playable-roster.js?v=20261120assets');document.querySelector('#unlock-dialog')?.remove();window.notice=createUnlockNotice();notice.show('nightmare');});const unlock=await p.locator('#unlock-message').textContent();assert(lang==='en'?unlock.includes('Hmph.'):unlock.includes('ふん'));await p.screenshot({path:'/tmp/dialogue-unlock-'+lang+'.png'});
}assert.deepEqual(errors,[]);await b.close();console.log('PASS story/roster/rescue/taunt dictionary coverage, localized intros/unlocks/picker and one ultimate explosion in EN/JA');})().catch(e=>{console.error(e);process.exit(1)});
