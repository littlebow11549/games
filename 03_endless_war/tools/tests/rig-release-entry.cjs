// Open the unmodified public entry URL with no preview, roster or level query.
// Skip the speculative download across all stages, keep the entry scene intact.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
    await p.goto((process.argv[2]||'http://127.0.0.1:8069')+'/',{waitUntil:'domcontentloaded',timeout:90000});
    const f=await(await p.waitForSelector('#ew-h5',{timeout:90000})).contentFrame();
    await f.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:120000});
    const result=await f.evaluate(async()=>{
      const {rig4}=await import('./js/world/rig4-weights.js');
      const {useFittedRig}=await import('./js/world/rig-policy.js');
      const {releasedMotion}=await import('./js/world/hero-pose.js');
      const paths=performance.getEntriesByType('resource').filter(e=>/\/(rig-policy|tripo4-weights|hero-bind4|rig4-weights)\.js\?/.test(e.name));
      return {ready:document.documentElement.dataset.ready,version:EW.VERSION,rig4,releasedMotion,
        defaultEnabled:useFittedRig(),off:useFittedRig('?rig4=0'),dev:!!window.__game,
        modules:paths.map(e=>new URL(e.name).pathname.split('/').pop()).sort(),
        stale:paths.filter(e=>new URL(e.name).searchParams.get('v')!==EW.VERSION).length};
    });
    console.log(JSON.stringify(result,null,2));
    assert.equal(result.version,process.argv[3]||'20261229r35b');
    assert(result.rig4&&result.releasedMotion&&result.defaultEnabled&&!result.off&&!result.dev);
    assert.equal(result.stale,0);
    assert(result.modules.includes('hero-bind4.js')&&result.modules.includes('rig4-weights.js'));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
