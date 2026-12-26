/* Deterministic local render of the shipped rigged GLBs. No live site and no network. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve(process.env.EW_MODEL_DIR||path.join(__dirname,'..')), outside={vendor:process.env.EW_THREE||path.resolve(__dirname,'../../../vendor/three'),font:process.env.EW_FONT||'TC.otf'};
const sampled=process.argv[2]!=='final', limit=sampled?+process.argv[3]||1:4;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EW_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 let video=null;
 try {
 const p=await b.newPage({viewport:{width:1280,height:720}}); p.on('pageerror',err=>console.error(err));p.on('console',e=>{if(e.type()!=='warning') console.log(e.text())});
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),key=u.pathname.slice(1);
  if(u.hostname!=='localhost'||key.includes('..'))return r.abort();
  if(key==='film.html')return r.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><style>@font-face{font-family:TC;src:url(/tc.otf)}</style><script type="importmap">{"imports":{"three":"/vendor/three.module.min.js"}}</script>'});
  if(key==='tc.otf')return r.fulfill({path:outside.font,contentType:'font/otf'});
  if(key.startsWith('vendor/'))return r.fulfill({path:path.join(outside.vendor,key.slice(7)),contentType:'application/javascript'});
  if(key==='scene.js')return r.fulfill({path:path.join(__dirname,key),contentType:'application/javascript'});
  if(/^(mini|kui|pao|di)\.glb$/.test(key))return r.fulfill({path:path.join(root,key),contentType:'model/gltf-binary'});
  return r.abort();
 });
 if(!sampled)video=cp.spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','24','-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','2','-preset','fast','-crf','16','-movflags','+faststart',path.join(__dirname,'demo.mp4')],{stdio:['pipe','inherit','inherit']});
 await p.exposeFunction('save',async(k,s)=>{
   const bytes=Buffer.from(s.slice(s.indexOf(',')+1),'base64');
   if(video&&!video.stdin.write(bytes))await new Promise(r=>video.stdin.once('drain',r));
   if(sampled||k.endsWith('-0')||k.endsWith('-134'))fs.writeFileSync(path.join(__dirname,'still-'+k+'.jpg'),bytes);
 });
 await p.goto('http://localhost/film.html');
 await p.evaluate(async([sampled,limit])=>{let m=await import('/scene.js');await m.render(sampled,limit)},[sampled,limit]);
 } finally {
  await b.close();
  if(video){video.stdin.end();await new Promise((r,e)=>video.on('exit',c=>c?e(new Error('ffmpeg failed '+c)):r()))}
 }
})().catch(e=>{console.error(e);process.exitCode=1})
