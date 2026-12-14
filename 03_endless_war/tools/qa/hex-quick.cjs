const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const [url,out,width='390']=process.argv.slice(2), small=+width<350;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disk-cache-size=4096']});
try {
const p=await browser.newPage({viewport:{width:+width,height:small?568:844},deviceScaleFactor:small?1:2,hasTouch:true,isMobile:true,reducedMotion:small?'reduce':'no-preference'});
const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)});p.on('response',r=>{if(r.status()>=400)console.log(r.url(),r.status())});
p.setDefaultTimeout(60000);
await p.goto(url+'?lang=zh-Hant&quickpass=1&show=skills&stage=1-1'+(small?'&reduce=1':''),{waitUntil:'domcontentloaded'});
const frame=await p.waitForSelector('#ew-h5'),f=await frame.contentFrame();
await f.waitForFunction(()=>document.querySelector('.btn.ult.ready .sigil')&&!document.querySelector('#boot'));
await f.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
assert.equal(await f.locator('.power span').textContent(),'100%');
await p.waitForTimeout(2400);console.log(await f.evaluate(()=>[...document.elementsFromPoint(275,477)].map(n=>[n.id,n.className,getComputedStyle(n).zIndex])));
await p.screenshot({type:'jpeg',quality:85,path:out+'/StartHex.jpg'});
await f.locator('.btn.swap').tap();await p.waitForTimeout(1500);
await p.screenshot({type:'jpeg',quality:90,path:out+'/SwapReady.jpg'});assert.deepEqual(errors,[]);console.log('PASS');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
