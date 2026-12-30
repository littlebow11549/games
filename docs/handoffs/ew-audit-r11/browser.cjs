const { chromium }=require('playwright');
exports.start=async()=>chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
exports.scene=async(b,level,mode)=>{
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[];
 p.on('response',r=>{if(r.status()>=400)console.warn('resource',r.status(),r.url().substring(0,220))});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('net::'))console.error(m.text().slice(0,500))});
 await p.addInitScript(()=>{let n=753357; Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
 // Keep Three.js UUID draws out of the gameplay sequence in the test page.
 await p.route('**/vendor/three/three.module.min.js*',async route=>{
  const response=await route.fetch();
  const source=await response.text();
  const uuid='let drawSeed=759; const ewVisualRandom=()=>((drawSeed=Math.imul(1664525,drawSeed)+1013904223>>>0)/4294967296);\n';
  await route.fulfill({response,body:uuid+source.replaceAll("Math.random()","ewVisualRandom()")});
 });
 await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/index.html?dev=all&stage='+level+'&lang=zh-Hant&handheld=1'+(mode==='base'?'':'&look=film')+(mode==='new'?'&battle=1':''),{waitUntil:'domcontentloaded'});
 const f=await(await p.waitForSelector('#ew-h5')).contentFrame();
 if(level==="6-1") await f.waitForFunction(()=>{if(document.querySelector("#story .st-skip"))window.__dev?.skipStory();return window.__game?.stage?.id==="6-1"},null,{timeout:125000,polling:200});
 await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:170000});
 console.log(await f.evaluate(()=>{const g=__game;return [location.search,g.stage.id,!!g.stage.scenery,g.party.active.id,g.paused,g.phase,g.renderer.info.render.calls]}));
 return {p,f,errors};
}
