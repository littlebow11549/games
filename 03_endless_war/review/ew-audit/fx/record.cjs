// 在 03_endless_war 目錄執行。用 URL 指向本機伺服器的遊戲目錄，參數為輸出路徑與關卡編號。
// 只在 Playwright 請求內凍結時鐘，離線推進遊戲的材質／模型跟隨及戰場特效，逐格無聲編碼。
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const url=process.env.URL||'http://127.0.0.1:8959/03_endless_war/',out=process.argv[2];
const scenes={
 '1-1':['plaza','tower'],
 '1-2':['westplant','boss'],
 '2-1':['harbor','canal'],
 '2-2':['atrium','tidehall'],
 '3-1':['mill','track'],
 '3-2':['drumhall','summit'],
 '4-1':['pit','conveyor','shaft'],
 '4-2':['forge','boss'],
 '5-1':['lightbridge','shadowpath','core'],
 '5-2':['midW','boss'],
 '6-1':['belltower']
};
async function open(browser,id){
 const p=await browser.newPage({viewport:{width:390,height:693},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 p.on('pageerror',e=>console.error(id,e.message.slice(0,148)));
 p.on('console',m=>{if(m.type()==='error')console.error(id,m.text().slice(0,100))});
 await p.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
 await p.route('**/js/main.js*',async r=>{
  const res=await r.fetch();
  const src=(await res.text())
   .replace('if (review.bossBanner && directStage)', 'if (game.stage) {game.paused=true;game.phase="capture";} if (review.bossBanner && directStage)')
   .replace('if (directStage && levels[flags.autostart]) await prepareArt','if (directStage && flags.autostart==="6-1") await loadMaze("6-1"); if (directStage && levels[flags.autostart]) await prepareArt');
  await r.fulfill({response:res,body:src});
 });
 await p.addInitScript(()=>{let seed=483053;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
 await p.goto(url+'index.html?dev=all&stage='+id+'&lang=zh-Hant&handheld=1',{waitUntil:'domcontentloaded'});
 const f=await (await p.waitForSelector('#ew-h5')).contentFrame();
 await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:75000});
 const state=await f.evaluate(id=>{
  const g=__game,s=g.stage;
  if(s.id!==id)throw Error(s.id+' instead of '+id);
  g.paused=true;g.phase='capture';g.frame=()=>{};
  g.renderer.setPixelRatio(1);g.renderer.setSize(416,260,false);
  g.camera.aspect=1.6;g.camera.updateProjectionMatrix();
  return [s.map.rooms.map(r=>[r.id,r.cx,r.cz]),Object.keys(s.tides?.art??{}),Object.keys(s.tides??{}).slice(0,50)];
 },id);
 console.log(id,JSON.stringify(state));
 return f;
}
function encode(file,frames,fps){
 const proc=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r',String(fps),'-i','-','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',file],{input:Buffer.concat(frames.map(x=>Buffer.from(x,'base64')))});
 if(proc.status)throw Error(proc.stderr);
}
async function clip(f,id,k){
 const fps=12,n=24;
 const result=await f.evaluate(async ({k,fps,n})=>{
  const g=__game,s=g.stage,T=s.tides,r=s.map.byId[k],boss=k==='boss'||r.type==='boss',h=g.party.active;
  const [x,z]=({'5-1core':[28,14.3],'5-1shadowpath':[32,106.6],'5-2boss':[104,83.2]})[s.id+k]||[r.cx,r.cz+Math.min(r.h*.28,boss?5:3.3)];
  s.time=g.time=0;s.current=r;g.party.place(x,z);g.camRig.setBoss(boss);
  g.camRig.snap(x,(s.id==='5-2'&&boss)?z-8:z);
  g.sun.position.set(x-8,16,z+6);g.sun.target.position.set(x,0,z);
  if(T?.floorOf)T.floor=T.floorOf[k];
  if(s.id.startsWith('5-')){T.day=true;T.left=15;T.night=0}
  if(k==='shaft')T.following=true;
  if(T?.train)T.train.t=0;
  if(s.id==='6-1'){
   const target=g.scene.getObjectByName('MirrorBell');
   if(!target)throw Error('未找到鏡鐘');
   const b=target.position;
   g.camera.position.set(b.x-1.8,b.y+6,b.z+12);
   g.camera.lookAt(b.x,b.y+3,b.z);
   g.renderer.shadowMap.autoUpdate=false;g.renderer.shadowMap.needsUpdate=true;
  }
  const frames=[],dt=1/fps;
  for(let j=0;j<n;j++){
   const u=j/(n-1),t=j*dt;
   g.time=s.time=t;
   if(s.id.startsWith('5-')){T.night=.5-.5*Math.cos(u*Math.PI*2);T.day=T.night<.5}
   if(T?.train)T.train.t=t;
   if(s.id.startsWith('3-')&&(j===4||j===16))T.art?.strike?.(x+(j===4?-2:2),z-3.5);
   if(s.id.startsWith('2-')||s.id.startsWith('1-')){
    h.x=x+3.3*(u-.5);h.artSpeed=1.7;h.face={x:1,z:0};
   }
   g.party.syncMesh(dt);
   s.roomArtMixer?.update(dt);s.scenery?.update?.(dt);T?.art?.update?.(dt);
   g.fx.update(dt,h);
   g.renderer.render(g.scene,g.camera);
   frames.push(g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  return {frames,draws:g.renderer.info.render.calls,x,z};
 },{k,fps,n});
 const file=path.join(out,id+'-'+k+'.mp4');
 encode(file,result.frames,fps);
 console.log(file,result.draws,result.x,result.z,new Set(result.frames).size,Date.now());
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--mute-audio']});
 try{
  for(const id of process.argv.slice(3)){
   try{
    const f=await open(browser,id);
    for(const k of scenes[id])try{await clip(f,id,k)}catch(e){console.error(id,k,e.message.slice(0,280))}
   }catch(e){console.error(id,e)}
   finally{for(const c of browser.contexts())await c.close()}
  }
 }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)});
module.exports={open,encode};
