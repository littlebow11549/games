// 巨靈戰合成演出。以正式 buildView、paintArena、supportBanner、clashMedia 和原 CSS 組成 DOM。
// 只隱藏空白操作欄，在檢視環境打開支援印記。沿用 stage.js 的 185 ms 離場與進場。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{encode}=require('./record.cjs');
const roster={baizhi:'heal',shenting:'interrupt',yueli:'energy',hailan:'delay',shipo:'ironwall'};
async function run(){
 const dir=process.argv[2],url=process.env.URL||'http://127.0.0.1:8959/03_endless_war/';
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:576,height:324}});
 p.on('pageerror',e=>console.log(e.message));
 p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,165)));
 await p.route('**/record-arena.html',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html lang="zh-Hant" data-art-review="1"><meta charset="utf-8"><link rel="stylesheet" href="css/game.css"><link rel="stylesheet" href="css/arena.css"><style>#kj :is(.hud,.sup,.ctl,.hint,.rot,.banner,.cd,.tell),.kj-pause-ui{visibility:hidden!important}body{margin:0}</style><body></body></html>'}));
 await p.goto(url+'record-arena.html');
 await p.evaluate(async()=>{
  window.EW={VERSION:'fx-review'};
  const {setDict,t}=await import('./js/core/i18n.js');
  setDict(await(await fetch('i18n/zh-Hant.json')).json());
  window.label=t;
  const {buildView}=await import('./js/kaiju/view.js'),{paintArena}=await import('./js/kaiju/arena-art.js');
  const v=window.v=buildView(document.body,false,'kui');
  await paintArena(v,'kui');
  await document.fonts.ready;
 });
 const want=process.argv.slice(3);
 for(const key of Object.keys(roster).concat(['clash','charge','impact','break'])){
  if(want.length&&!want.includes(key))continue;
  const fps=15,n=roster[key]?25:key==='clash'?33:22;
  await p.evaluate(async({key,support})=>{
   window.clean?.();window.clean=null;
   window.panel=null;
   if(support){
    await v.prepareSupport(key);
    window.panel=v.supportBanner(key,label('dev.kaiju.sup_'+support));
    window.clean=()=>window.panel.remove();
    if(!panel.querySelector('.hero-art')||!panel.querySelector('.support-seal'))throw Error('缺支援圖像 '+key);
   }else if(key==='clash'){
    v.el.classList.add('clashing');v.clashMedia.start();
    window.clean=()=>{v.el.classList.remove('clashing');v.clashMedia.end()};
   }else if(key==='charge'){
    v.fp.classList.add('charging');v.clashMedia.charge(true);
    window.clean=()=>{v.fp.classList.remove('charging');v.clashMedia.charge(false)};
   }else if(key==='impact'){
    window.clean=v.impact('c','big',false);
   }else{
    v.clashMedia.surge();
   }
   await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));
   await new Promise(ok=>setTimeout(ok,125));
   window.started=new WeakMap();
   window.mediaTime=new WeakMap();
  },{key,support:roster[key]});
  const frames=[];
  for(let j=0;j<n;j++){
   await p.evaluate(async ({key,t})=>{
    if(panel){
     const enter=Math.max(0,1-t/185),exit=Math.max(0,(t-1650+185)/185);
     panel.style.opacity=1-enter-exit;panel.style.transform='translateX('+(-14*enter**3+5*exit**2)+'%)';
    }
    if(key==='clash')v.clashMedia.lightning(t);
    if(key==='charge'&&t>900){v.clashMedia.charge(false);v.fp.classList.remove('charging')}
    if(key==='impact'&&t>=193&&!window.spark){window.spark=v.giantHitStar('p');v.world.classList.add('duel-hit-big')}
    if(key==='impact'&&t>550&&window.spark){window.spark();v.world.classList.remove('duel-hit-big')}
    for(const anim of document.getAnimations()){
     if(!started.has(anim)){started.set(anim,t);anim.pause()}
     anim.currentTime=t-started.get(anim);
    }
    await Promise.all([...document.querySelectorAll('video')].map(async m=>{
     m.muted=true;m.pause();
     if(!m.duration||getComputedStyle(m).display==='none')return;
     if(!mediaTime.has(m))mediaTime.set(m,t);
     const time=((t-mediaTime.get(m))/1000)%m.duration;
     if(Math.abs(m.currentTime-time)>.025)await new Promise(ok=>{
      const done=()=>{m.removeEventListener('seeked',done);ok()};
      m.addEventListener('seeked',done);setTimeout(done,300);m.currentTime=time;
     });
    }));
   },{key,t:j*1000/fps});
   frames.push((await p.screenshot({type:'jpeg',quality:94})).toString('base64'));
  }
  encode(path.join(dir,'arena-'+key+'.mp4'),frames,fps);
  console.log(key,new Set(frames).size);
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
