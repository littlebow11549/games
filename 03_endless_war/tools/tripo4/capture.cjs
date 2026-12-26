const {chromium}=require('playwright'),fs=require('fs');
const [ver,...ids]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-accelerated-2d-canvas','--disable-gpu-rasterization','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
try{
for (const id of ids){
 const arena=id.includes('arena'),stage=id.slice(0,3),preview=ver==='old'?'':'&beasts='+ver;
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:arena?{width:846,height:390}:{width:390,height:844},deviceScaleFactor:1.25,serviceWorkers:'block'});
 p.on('pageerror',e=>console.log('error',e.message));p.on('console',m=>{if(m.type()==='error'||m.text().includes('EW-')) console.error(m.text().slice(0,280))});
 if(ver==='old'&&!arena)await p.route(/\/js\/main.js/,async r=>{let resp=await r.fetch();await r.fulfill({response:resp,body:(await resp.text()).replace("stage.id==='5-2' && scene==='boss'","scene==='boss'")})});
 if(!arena)await p.route(/\/js\/combat\/stage.js/,async r=>{let resp=await r.fetch();await r.fulfill({response:resp,body:(await resp.text()).replace('this.boss = b;', 'this.boss = b; globalThis.TEST=this;')})});
 p.setDefaultTimeout(300000);
 try{
 await p.goto('http://127.0.0.1:8067/03_endless_war/?lang=zh-Hant&quickpass=1&terrain=atelier'+preview+(arena?'&show=arena&chapter='+stage:'&show=skills&vista=boss&stage='+stage),{waitUntil:'domcontentloaded'});
 const f=await (await p.waitForSelector('#ew-h5')).contentFrame();await f.waitForFunction(()=>document.documentElement.dataset.ready);
 if(arena&&ver==='3d') await f.waitForSelector('#kj.painted canvas');else if(arena) await f.waitForSelector('#kj.painted canvas[data-model]',{timeout:36000});
 if(id==='4-2') await f.waitForFunction(()=>window.TEST?.tides?.morphed && !window.TEST.tides.morph);
 if(!arena&&ver!=='3d') await f.waitForFunction(()=>window.TEST?.boss?.mesh?.children?.some(o=>o.children.some(c=>c.name.startsWith('Tripo4_'))),{},{timeout:35000});
 console.log('model',await f.evaluate(()=>document.querySelector('canvas[data-model]')?.dataset.model||window.TEST?.boss?.mesh?.children?.map(o=>o.children.map(c=>c.name))));
 await p.waitForTimeout(arena?320:300);
 console.log(id,await f.evaluate(()=>[window.EW.VERSION,document.querySelector('#kj')?.className,document.querySelector('.kaiju')?.innerHTML.slice(0,250),document.body.innerText.slice(-130)]));
 }catch(e){console.error(id,e.message);process.exitCode=1;await p.close();continue}
 await p.screenshot({path:ver+'-'+id+'.png',timeout:50000});await p.close()
}
}finally{await b.close()}})()
