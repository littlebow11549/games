const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const [url,out,width='390']=process.argv.slice(2), small=+width<350;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disk-cache-size=4096']});
try {
const p=await browser.newPage({viewport:{width:+width,height:small?568:844},deviceScaleFactor:small?1:2,hasTouch:true,isMobile:true,reducedMotion:small?'reduce':'no-preference'});
const errors=[];p.on('pageerror',e=>{console.log(e);errors.push(e.message)});p.on('response',r=>{if(r.status()>=400)console.log(r.url(),r.status())});
p.setDefaultTimeout(60000);
await p.goto(url+'?lang=zh-Hant&dev=all&stage=1-1'+(small?'&reduce=1':''),{waitUntil:'domcontentloaded'});
const frame=await p.waitForSelector('#ew-h5'),f=await frame.contentFrame();
await f.waitForFunction(()=>window.__game?.stage&&window.__game.phase==='combat'&&!document.querySelector('#boot'));
const snap=async name=>p.screenshot({path:out+'/'+(small?'Small-':'')+name+'.jpg',type:'jpeg',quality:87});
await f.evaluate(()=>{__dev.fill();__dev.god();__game.flags.dev=false;__game.meter=76;});
await f.waitForFunction(()=>document.querySelector('.power span')?.textContent==='76%');
const test=async()=>f.evaluate(()=>{
 const keys=[...document.querySelectorAll('#pad button:not(.interact)')];
 return keys.map(b=>{const r=b.getBoundingClientRect();return [b.dataset.act,r.width,r.x,r.y,document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)?.closest('button')===b,[...b.querySelectorAll('.sigil path')].filter(e=>getComputedStyle(e).display!=='none').length]});
});
const keys=await test();console.log(keys);
await snap('Hex');
await f.locator('.btn.skill').tap();
await f.waitForFunction(()=>document.querySelector('.skill.cooling'));
console.log('cooldown',await f.locator('.btn.skill .cd').textContent());
assert.equal(await f.locator('.btn.skill .cd').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 237, 188)');
await snap('HexCD');
await f.waitForFunction(()=>!__game.party.dash);
await f.evaluate(()=>__dev.fill());
await f.locator('.btn.swap').tap();await f.waitForFunction(()=>__game.party.active.id==='shenting');
console.log('swap',await test());await snap('HexSwap');
assert.equal(keys.length,7);assert.ok(keys.every(k=>k[1]>=44&&k[4]&&k[5]===1));
assert.deepEqual(errors,[]);console.log('PASS')
} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
