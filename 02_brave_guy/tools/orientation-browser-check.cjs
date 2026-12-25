// Run from the repository root. Requires Chrome and Node with a built-in WebSocket.

const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ogg':'audio/ogg','.glb':'model/gltf-binary','.woff2':'font/woff2','.mp4':'video/mp4','.mp3':'audio/mpeg','.wav':'audio/wav'};
 const server=http.createServer((q,r)=>{
  const f=decodeURIComponent(new URL(q.url,'http://here').pathname.slice(1)),p=path.resolve('02_brave_guy',f);
  if(!p.startsWith(path.resolve('02_brave_guy')+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){r.writeHead(404);r.end();return;}
  const data=fs.readFileSync(p);
  const send=()=>{r.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');r.setHeader('Content-Length',data.length);r.setHeader('Cache-Control','public,max-age=3600');r.end(data);};
  if(f==='js/main.js')setTimeout(send,50);else send();
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brave-orientation-chrome-'));
 const chrome=spawn(process.env.CHROMIUM_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/chromium'),['--headless=new','--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check','about:blank'],{windowsHide:true,stdio:'ignore'});
 chrome.on('error',e=>console.error(e.message));
 let ws;
 try{
  const file=path.join(dir,'DevToolsActivePort');
  for(let i=0;i<80&&!fs.existsSync(file);i++)await sleep(125);
  const port=fs.readFileSync(file,'utf8').split(/\r?\n/)[0];
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  const pending=new Map();let n=0;
  ws.onmessage=({data})=>{const m=JSON.parse(data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);};
  const cmd=(method,params={})=>new Promise((resolve,reject)=>{let id=++n;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const ev=async(expression)=>{const res=await cmd('Runtime.evaluate',{expression,returnByValue:true});if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);return res.result.value;};






 const F=expr=>ev('document.querySelector("#game-frame").contentWindow.eval('+JSON.stringify(expr)+')');
 const wait=async(fn,top=false,n=240)=>{for(let i=0;i<n;i++){try{const v=await (top?ev:F)(fn);if(v)return v;}catch{}await sleep(100);}throw Error('Wait '+fn+' '+JSON.stringify(await F('[document.readyState,window.__game?.game.phase,document.querySelector("#boot-caption")?.textContent]')));};
 const set=async(w,h,angle=0,mobile=true)=>{await cmd('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1});await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile,screenOrientation:{type:w<h?'portraitPrimary':angle===270?'landscapeSecondary':'landscapePrimary',angle}});await sleep(200);};
 const capture=async(name)=>process.env.CAPTURE_ORIENTATION && fs.writeFileSync(path.join(os.tmpdir(),'brave-portrait-gate-'+name+'.png'),Buffer.from((await cmd('Page.captureScreenshot',{format:'png'})).data,'base64'));
 const gate='document.querySelector("#portrait-gate").open';
 const press=async(code)=>{await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:code,code});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:code,code});};
 const tap=async(selector)=>{const b=await ev('(()=>{const f=document.querySelector("#game-frame"),e=f.contentDocument.querySelector('+JSON.stringify(selector)+'),a=f.getBoundingClientRect(),r=e.getBoundingClientRect();return [a.x+r.x+r.width/2,a.y+r.y+r.height/2]})()');await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b[0],y:b[1]}]});await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 const url='http://127.0.0.1:'+server.address().port+'/index.html';
 await set(568,320,90);await cmd('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('braveguy.save.v1',JSON.stringify({seenOpening:true,seenTransform:true,rounds:4}));"});await cmd('Page.navigate',{url});
 await wait('window.__booted===true');await wait(gate);
 assert.deepEqual(await F('[innerWidth,innerHeight]'),[568,320]);await capture('menu-wait');
 await press('Escape');assert.equal(await F(gate),true);
 await set(390,844);await wait('!'+gate);
 if(await F('!document.querySelector("#opening").hidden'))await tap('.opening-skip');
 await wait('!document.querySelector("#overlay").hidden');
 await F("document.querySelector('#ov-opening').scrollIntoView({block:'center'});true");await tap('#ov-opening');await wait('!document.querySelector("#opening").hidden');await tap('.opening-next');await wait('document.querySelector("#opening").dataset.running==="true"');
 await set(844,390,270);await wait(gate);
 const prog=await F("document.querySelector('.opening-progress').style.getPropertyValue('--progress')");
 await sleep(450); await press('Escape');
 assert.equal(await F("document.querySelector('.opening-progress').style.getPropertyValue('--progress')"),prog);
 await set(390,844);await wait('!'+gate);assert.equal(await F('!document.querySelector("#opening").hidden'),true);await tap('.opening-skip');await wait('document.querySelector("#opening").hidden');
 await F("__game.startStage(0,'brave');true");await wait('!!__game.dialog');
 await set(844,390,90);await wait(gate);await press('Escape');assert.equal(await F('!!__game.dialog'),true);
 await set(390,844);await wait('!'+gate);await tap('#dlg-skip');await wait('__game.game.phase==="playing"');
 for(const angle of [90,270]){await set(844,390,angle);await wait('!'+gate);assert.deepEqual(await F('[innerWidth,innerHeight]'),[844,390]);const t0=await F('__game.game.time');await sleep(270);assert((await F('__game.game.time'))>t0);}
 await capture('battle');await tap('#btn-pause');await wait('__game.game.paused');assert.equal(await F('__game.game.paused'),true);await wait('!'+gate);await set(390,844);await F("document.querySelector('#pm-resume').scrollIntoView({block:'center'});true");await tap('#pm-resume');await wait('!__game.game.paused');
 await set(844,390,90);await wait('!'+gate);await F('__game.endGame(false);true');await wait(gate);await sleep(750);
 assert.equal(await F('__game.cinematics.state'),null);assert.equal(await F('document.querySelector("#cinema").hidden'),true);
 await capture('defeat-wait');await set(390,844);await wait('__game.cinematics.state?.mode==="defeat"');
 const start=await F('__game.cinematics.state.elapsed');assert(start<1,start);
 await set(844,390,270);await wait(gate);const elapsed=await F('__game.cinematics.state.elapsed');await sleep(420);await press('Escape');assert.equal(await F('__game.cinematics.state.elapsed'),elapsed);
 await set(390,844);await wait('!'+gate);await tap('.cinema-skip');await wait('__game.game.phase==="over"');
 await set(844,390,90);await wait(gate);await set(390,844);await wait('!'+gate);
 if(await F('!document.querySelector("#opening").hidden'))await tap('.opening-skip');
 await wait('!document.querySelector("#overlay").hidden');await capture('portrait-result');

 const bossIndex=await F('__game.STAGES.findIndex(s=>!!s.boss)');
 await F('__game.startStage('+bossIndex+',"brave");true');
 await wait('__game.game.stage==='+bossIndex+' && ["dialog","playing"].includes(__game.game.phase)');
 await F('if(__game.dialog)__game.advanceDialog(true);true');await wait('__game.game.phase==="playing"');
 await set(568,320,90);await wait('!'+gate);await F('__game.clearStage();true');await wait(gate);await sleep(750);
 assert.equal(await F('__game.cinematics.state'),null);
 await capture('victory-wait');await set(390,844);await wait('__game.cinematics.state?.mode==="victory"');
 assert((await F('__game.cinematics.state.elapsed'))<1);await tap('.cinema-skip');await wait('__game.game.phase==="over"');
 await set(844,390,270);await wait(gate);await set(390,844);await wait('!'+gate);
 console.log('PASS: actual boss clear waits in landscape, plays victory from first beat in portrait, then shows portrait-only result.');

 await set(1366,768,90,false);await cmd('Page.navigate',{url});await wait('window.__booted===true');assert.equal(await F(gate),false);assert.equal(await ev('document.documentElement.classList.contains("handheld")'),false);
 console.log('PASS: actual iframe entry, handset both rotation directions, in-progress opening frozen, stage dialogue, landscape play clock, pause, landscape defeat waits before first frame, mid-scene resume, result and desktop.');

 }finally{ws?.close();chrome.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});