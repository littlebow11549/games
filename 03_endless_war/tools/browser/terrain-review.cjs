// Start a local server at repo root on port 8067. Run once per mode with base, art or studio followed by stage ids.
const {chromium}=require('playwright'),fs=require('fs'),out=process.argv[2], ids=process.argv.slice(3);
fs.mkdirSync(out,{recursive:true});
const U=process.env.URL||'http://127.0.0.1:8067/03_endless_war/';
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
try{
for(const entry of ids){
const [id,...spots]=entry.split(':');
const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'});
const errs=[], req=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,650));errs.push(m.text().slice(0,350))}});p.on('response',r=>{if(r.status()>=400)errs.push([r.url(),r.status()]);if(r.url().includes('terrain-v'))req.push(r.url().split('/').at(-1))});
await p.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
await p.route('**/js/main.js*',async r=>{const res=await r.fetch();let s=await res.text();s=s.replace('if (review.bossBanner && directStage)', 'if (game.stage) {game.paused=true;game.phase="capture";} if (review.bossBanner && directStage)');s=s.replace('if (directStage && levels[flags.autostart]) await prepareStageArt','if (directStage && flags.autostart==="6-1") await loadMaze("6-1"); if (directStage && levels[flags.autostart]) await prepareStageArt');await r.fulfill({response:res,body:s})});
p.setDefaultTimeout(180000);
try{
await p.addInitScript(()=>{let seed=483053;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});await p.goto(U+'index.html?dev=all&stage='+id+'&lang=zh-Hant&handheld=1'+(out.includes('base')?'':out.includes('studio')?'&terrain=studio':out.includes('v1')?'&terrain=new':'&terrain=art'),{waitUntil:'domcontentloaded'});
const f=await (await p.waitForSelector('#ew-h5')).contentFrame();
await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready);
await f.evaluate(()=>{document.querySelector('#devbar').style.display='none';__dev.god(true);document.body.style.visibility='hidden';});

if(!spots.length)spots.push(...await f.evaluate(()=>__game.stage.map.rooms.map(r=>r.id)));
if(id==='5-1')spots.push('lightbridge-night','shadowpath-day');
if(id==='5-2')spots.push('midW-night','outerN-night','boss-night');
for(const spot of spots){
const data=await f.evaluate(async ([id,spot])=>{
const g=__game, stage=g.stage, T=stage.tides;
if(stage.id!==id) throw Error(stage.id+' expected '+id);
const k=spot.split('-')[0],r=stage.map.byId[k],boss=r.type==='boss'||k==='boss',night=spot.endsWith('-night')||spot==='shadowpath';
const [x,z]=({'5-1core':[28,14.3],'5-1shadowpath':[32,106.6],'5-2boss':[104,83.2]})[id+k]||[r.cx,r.cz+Math.min(r.h*.28,boss?5:3.3)];
g.paused=true;g.time=0;stage.current=r;
g.party.place(x,z);g.camRig.setBoss(boss);g.camRig.snap(x,(id==='5-2'&&boss)?z-8:z);
const h=g.party.active;
h.mesh.position.set(x,0,z);
if(id.startsWith('5-')){T.day=!night;T.night=night?1:0;T.left=15;}
if(k==='train')stage.keys.add('switch');if(T?.floorOf)T.floor=T.floorOf[k];stage.scenery?.update?.(0);T?.art?.update?.(0);
g.sun.position.set(x-8,16,z+6);g.sun.target.position.set(x,0,z);
g.renderer.render(g.scene,g.camera);
return [g.renderer.domElement.toDataURL('image/png').split(',')[1],{id,spot,x,z,boss,night,camera:g.camera.matrixWorld.elements,room:r.id,name:r.name,draws:g.renderer.info.render.calls,phase:g.phase}];
},[id,spot]);
const stem=out+'/'+id+'-'+spot;fs.writeFileSync(stem+'.png',Buffer.from(data[0],'base64'));fs.writeFileSync(stem+'.json',JSON.stringify(data[1]));console.log(id,spot,data[1].phase,data[1].draws);
}
console.log(id,'req',req,'errors',JSON.stringify(errs.slice(0,4)));
}catch(e){console.log(id,e.message.slice(0,280),errs.slice(0,3));await p.screenshot({path:out+'/fail-'+id+'.jpg'}).catch(()=>{})}
await p.close();
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
