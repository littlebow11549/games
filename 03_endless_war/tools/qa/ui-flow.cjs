const {chromium}=require("playwright"), fs=require('fs'),assert=require('assert/strict');
const [folder,url,version]=process.argv.slice(2);
const dir=folder;
fs.mkdirSync(dir,{recursive:true});
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disk-cache-size=4096']});
const p=await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:1.5,viewport:{width:390,height:664}});
const errs=[],meta=[];
p.setDefaultTimeout(35000);
p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)errs.push([r.status(),r.url()])});
let game;
const visible=s=>game.locator(s).first().waitFor({state:'visible'});
const tap=s=>game.locator(s).first().tap();
const shot=async(label,s,delay=125)=>{
 await visible(s);if(delay)await p.waitForTimeout(delay);
 const st=await game.evaluate(s=>{const el=document.querySelector(s);return {width:innerWidth,height:innerHeight,v:window.EW?.VERSION,text:el?.innerText.slice(0,150),visible:el?.getBoundingClientRect().width>0,css:[...document.styleSheets].map(x=>x.href).filter(Boolean)}},s);
 console.log(label,st.v,st.text?.slice(0,55),st.visible);
 assert.equal(st.v,version);
 assert.equal(st.width*16,st.height*9,label+' portrait H5');
 await p.screenshot({type:'jpeg',quality:93,path:dir+'/'+label+'.jpg',timeout:10000});meta.push({label,...st});
};
try{
 let release;const pause=new Promise(ok=>release=ok);
 await p.route('**/data/combat/heroes.json*',async r=>{await Promise.race([pause,new Promise(ok=>setTimeout(ok,13000))]);await r.continue()});
 await p.route('**/assets/runtime/models/model01.glb*',async r=>{await new Promise(ok=>setTimeout(ok,2300));await r.continue()});
 await p.goto(url,{waitUntil:'commit'});
 const frame = await p.waitForSelector('#ew-h5');
 game = await frame.contentFrame();
 await game.waitForFunction(()=>document.querySelector('#boot')?.style.getPropertyValue('--progress')==='42%'&&document.querySelector('.boot-logo').naturalWidth>0&&document.querySelector('.boot-scene').naturalWidth>0);
 await shot('01-boot','#boot',100);release();

 await shot('02-title','#title-start',375);await tap('#title-start');
 await shot('03-opening','#op-skip',330);await tap('#op-skip');
 await shot('04-world','.wm-node.open',330);await tap('.wm-node.open');
 await shot('05-menu','#menu-start',430);await tap('#menu-start');
 await shot('06-story','.st-skip',520);await tap('.st-skip');
 await shot('07-loading','#loading',120);
 await shot('08-brief','.br-party',650);await tap('#overlay .ov-actions button');
 await shot('09-hud','#btn-help',490);await tap('#btn-help');
 await shot('10-pause','#overlay .settings',230);
 const state=await game.evaluate(()=>({v:EW.VERSION,team:[...document.querySelectorAll('#party .pm')].map(e=>e.offsetTop),keys:[...document.querySelectorAll('#pad button')].filter(e=>e.offsetWidth).map(e=>e.dataset.act),legacy:getComputedStyle(document.querySelector('.ov-card')).borderImageSource}));
 console.log(state);
 if(!version.endsWith('f2')){assert.equal(new Set(state.team).size,1);assert.equal(state.legacy,'none')}
 console.log('errors',errs);assert.equal(errs.length,0)
}catch(e){await p.screenshot({path:dir+'/error.jpg',timeout:5000}).catch(()=>{});console.log('ERR',errs);throw e}
finally{fs.writeFileSync(dir+'/route.json',JSON.stringify({url,meta,errs},null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
