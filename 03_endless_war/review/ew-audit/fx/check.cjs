// 可指定 URL=http://localhost:8959/03_endless_war/ ，在有 Playwright 及 Chromium 的環境執行。
const {chromium}=require('playwright');
async function run(){
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:1100,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
  await p.route('**/test.html',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"../../../vendor/three/three.module.min.js"}}</script><style>div{position:relative;width:320px;aspect-ratio:1.6;}body{display:grid;grid-template-columns:repeat(3,1fr)}</style>'}));
  await p.goto((process.env.URL||'http://127.0.0.1:8959/03_endless_war/')+'review/ew-audit/fx/test.html');
  const ran=await p.evaluate(async()=>{
   const rows=(await(await fetch('catalog.json')).json()).filter(r=>r.fresh);
   const {mount}=await import('./player.js'),results=[];
   const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
   for(let i=0;i<rows.length;i+=3)await Promise.all(rows.slice(i,i+3).map(async row=>{
    const d=document.createElement('div');document.body.append(d);
    const ctl=mount(d,row);
    try{
     ctl.speed(.5);ctl.pause(false);
     if(row.type==='video'){
      const v=d.querySelector('video');
      for(let j=0;j<100&&v.currentTime<.05;j++)await wait(100);
      if(!v.muted||!v.loop||!v.videoWidth||v.currentTime<.05)results.push([row.id,'影片載入',v.currentTime]);
      ctl.pause();if(!v.paused)results.push([row.id,'暫停']);
      ctl.replay();if(v.paused||v.currentTime>.2)results.push([row.id,'重播']);
     }else{
      const c=d.querySelector('canvas');
      const pixels=()=>c.toDataURL('image/jpeg',.8);
      let ok=false;
      for(let trial=0;trial<20&&!ok;trial++){
       const a=pixels();await wait(380);
       ok=a.length>6000&&a!==pixels();
      }
      if(!ok)results.push([row.id,'畫面未變動']);
      ctl.pause();await wait(125);const stopped=pixels();await wait(160);
      if(stopped!==pixels())results.push([row.id,'暫停']);
      ctl.replay();
     }
    }finally{ctl();d.remove()}
   }));
   return {total:rows.length,results};
  });
  console.log(JSON.stringify({ran,errors}));
  if(ran.results.length||errors.length)process.exitCode=1;
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
