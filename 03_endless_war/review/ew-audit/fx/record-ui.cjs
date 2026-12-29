// 在隔離頁載入正式介面動畫。只在回顧舊火星的這次請求中打開 EMBERS_ON。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{encode}=require('./record.cjs');
async function run(){
 const dir=process.argv[2],url=process.env.URL||'http://127.0.0.1:8959/03_endless_war/';
 fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 try{
 const p=await browser.newPage({viewport:{width:512,height:320}});
 p.on('pageerror',e=>console.log(e.message));
 p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,115)));
 await p.route('**/js/ui/embers.js',async r=>{
  const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace('EMBERS_ON = false','EMBERS_ON = true')});
 });
 await p.route('**/record-ui.html',r=>r.fulfill({status:200,contentType:'text/html',body:`<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
 <link rel="stylesheet" href="css/game.css"><link rel="stylesheet" href="css/expedition.css">
 <style>body{margin:0}#view{background:linear-gradient(#10203133,#10203188),url("assets/runtime/pic/bg/duel/worlds_3.webp") center/cover;width:100%;height:100%}
 #menu{position:absolute;inset:0;width:100vw!important;height:100vh!important;max-width:none!important;margin:0!important;transform:none!important;background:none!important}#menu .embers{width:100vw!important;height:100vh!important}#menu .embers{position:absolute;inset:0;width:100%;height:100%}
 #review-confirm{position:fixed!important;inset:0!important;display:grid!important;place-items:center!important;width:100vw!important;height:100vh!important;transform:none!important;padding:0!important;margin:0!important}#review-confirm form{width:456px!important;min-width:0!important;padding:18px!important;transform:none!important}#review-confirm form>div{display:flex;width:416px}
 #review-confirm button{flex:1;height:58px;font-size:22px;min-width:156px}
 </style><body><canvas id="view"></canvas><span id="hud"></span><div id="impact"></div><div id="spark-layer"></div><div id="ono-layer"></div></body></html>`}));
 const want=process.argv.slice(3);
 for(const key of ['invert','zh-Hant','ja','en','reduce','button','legacy']){
  if(want.length&&!want.includes(key))continue;
  await p.goto(url+'record-ui.html');
  await p.evaluate(async key=>{
   const {setDict}=await import('./js/core/i18n.js');
   const lang=['ja','en'].includes(key)?key:'zh-Hant';document.documentElement.lang=lang;
   setDict(await(await fetch('i18n/'+lang+'.json')).json());
   const {Presentation}=await import('./js/ui/presentation.js');
   const cfg=await(await fetch('data/combat/presentation.json')).json();
   window.v=new Presentation(cfg,document.body,()=>key==='reduce');
   window.started=new WeakMap();
   if(key==='button'){
    document.body.insertAdjacentHTML('beforeend','<div id="review-confirm"><form><div><button type="button">取消</button><button type="button">開啟</button></div></form></div>');
   }else if(key==='legacy'){
    const {startEmbers}=await import('./js/ui/embers.js');
    const menu=document.createElement('div');menu.id='menu';document.body.append(menu);
    window.requestAnimationFrame=cb=>{window.fire=cb;return 1};
    startEmbers(menu);
   }
   await document.fonts.ready;
   window.tt=[];window.setTimeout=(fn,ms)=>tt.push({at:ms+v.clock*1000,fn});
  },key);
  const frames=[],fps=16;
  for(let j=0;j<26;j++){
   if(key==='button'){
    if(j===3||j===14)await p.keyboard.press('Tab');
    if(j===6||j===18)await p.keyboard.down('Space');
    if(j===11||j===23)await p.keyboard.up('Space');
   }
   await p.evaluate(({key,j,fps})=>{
    const t=j*1000/fps;v.update(1/fps);
    for(const x of tt)if(x.at<=t){x.fn();x.at=Infinity}
    if(key==='legacy'){fire(100+t);return}
    if(key==='invert'){
     if(j===5){v.impact({invert:true,intensity:.95});v.hitSpark(.53,.49,'normal',{id:'weiyan',face:{x:1,z:-.5},combo:1})}
     if(j===14)v.hitSpark(.59,.51,'normal',{id:'shenting',face:{x:1,z:-.5},combo:1});
    }else if(key!=='button'&&j>=2&&j<=17&&(j-2)%3===0){
     const i=(j-2)/3;
     v.impact({intensity:.6});v.hitSpark(.47,.56,'normal',{id:'baizhi',face:{x:1,z:-.5},combo:1});
     v.onomatopoeia(['ono_hong','ono_qiang','ono_peng','ono_pa','ono_ka','ono_hong'][i],.5,.51,'normal',{hero:['weiyan','shenting','baizhi'][i%3],avoid:[{left:226,right:299,top:128,bottom:225}]});
    }
    for(const a of document.getAnimations()){
     if(!started.has(a)){started.set(a,t);a.pause()}
     a.currentTime=t-started.get(a);
    }
   },{key,j,fps});
   frames.push((await p.screenshot({type:'jpeg',quality:94})).toString('base64'));
  }
  encode(path.join(dir,'ui-'+key+'.mp4'),frames,fps);
  console.log(key,new Set(frames).size,await p.evaluate(()=>[v.stats.onoShown,v.stats.sparks]));
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
