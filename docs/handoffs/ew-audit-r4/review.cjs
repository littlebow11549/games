const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try {
const p=await b.newPage({viewport:{width:390,height:750},isMobile:true,hasTouch:true});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto((process.argv[2]||'http://127.0.0.1:8069')+'/review/ew-audit/motion/rig4/index.html');
for(let i=0;i<2;i++){
 if(i)await p.locator('nav button').nth(1).click();
 await p.waitForFunction(()=>document.querySelector('video').readyState>=1);
 const cuts=p.locator('#cuts button');
 assert.equal(await cuts.count(),i?6:7);
 await cuts.last().click();
 await p.waitForFunction(t=>document.querySelector('video').currentTime>t,i?13:23);
 await p.locator('#next').click();
 const one=await p.locator('video').evaluate(v=>[v.currentTime,v.duration,v.videoWidth,v.videoHeight,v.paused]);
 await p.locator('#prev').click();
 const two=await p.locator('video').evaluate(v=>v.currentTime);
 console.log(one,two,await p.locator("video").evaluate(v=>[v.seekable.length,v.seekable.length&&v.seekable.end(0)]))
 assert(one[4]&&one[0]>two);
 await cuts.first().click();
 await p.waitForFunction(()=>{const v=document.querySelector("video");return !v.paused&&!v.seeking&&v.currentTime>.1&&v.currentTime<2});
 assert(Math.abs(one[1]-(i?16:28.2))<.1);
 assert(await p.evaluate(()=>document.body.scrollWidth<=window.innerWidth));
 console.log(i,one,two);
}
assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
