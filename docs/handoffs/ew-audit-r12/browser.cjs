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
 if(mode==="base")await p.route("**/03_endless_war/data/asset-list.js*",r=>r.fulfill({path:"old/list.js",contentType:"application/javascript"}));
 if(mode==='base')await p.route('**/03_endless_war/js/**',async route=>{
  const path=require('node:path'),name=new URL(route.request().url()).pathname.split('/js/')[1];
  const file=path.resolve('old/js',name);
  if(file.startsWith(path.resolve('old/js')+'/') && require('fs').existsSync(file))return route.fulfill({path:file,contentType:'application/javascript'});
  return route.continue();
 });
 // Use the development inspector for controlled input while selecting the same far models as quickpass.
 await p.route('**/03_endless_war/js/main.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace("const quickPass = q.get('quickpass') === '1';","const quickPass = false;")})});
 await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/index.html?dev=all&stage='+level+'&lang=zh-Hant&handheld=1'+ '&look=film&battle=1&ar112=far&beasts=tripo-far&quickpass=1',{waitUntil:'domcontentloaded'});
 const f=await(await p.waitForSelector('#ew-h5')).contentFrame();
 if(level==="6-1") await f.waitForFunction(()=>{if(document.querySelector("#story .st-skip"))window.__dev?.skipStory();return window.__game?.stage?.id==="6-1"},null,{timeout:125000,polling:200});
 await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:170000});
 console.log(await f.evaluate(()=>{const g=__game;return [location.search,g.stage.id,!!g.stage.scenery,g.party.active.id,g.paused,g.phase,g.renderer.info.render.calls]}));
 return {p,f,errors};
}
