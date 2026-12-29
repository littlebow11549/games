// Inspect the unmodified production files on both backgrounds and the actual icon.
const {launch,newPage,origin}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await launch();
 try {
   const {page,snap,errors}=await newPage(browser,822,474);
   await page.route('**/mark-test',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
   await page.goto(origin+'mark-test');
   const dimensions=await page.evaluate(async()=>{
     const base='assets/runtime/pic/stage/skybound-riders_flight_';
     document.body.style='margin:0;background:#627285;display:grid;grid-template-columns:322px 322px 174px;gap:2px';
     for(const code of ['zh','en','ja']){
       for(const bg of ['#061629','#f0f3f7','transparent']){
         const panel=document.createElement('div'),stamp=bg==='transparent';
         panel.style='height:156px;display:grid;place-items:center;background:'+(stamp?'#142238':bg);
         const box=document.createElement('div');
         box.style=stamp?'position:relative;width:140px;height:140px;background:center / cover url('+base+'icon.webp)':'display:grid;place-items:center;width:270px;height:156px;overflow:hidden';
         const logo=new Image();logo.src=base+'logo_'+code+'.webp';
         logo.style=stamp?'position:absolute;width:82%;left:9%;top:74%;transform:translateY(-50%)':'width:270px;position:relative;top:-16px';
         box.append(logo);panel.append(box);document.body.append(panel);
       }
     }
     await Promise.all([...document.images].map(i=>i.decode()));
     await fetch(base+'icon.webp').then(r=>r.blob()).then(createImageBitmap);
     return [...document.images].map(i=>[i.naturalWidth,i.naturalHeight]);
   });
   assert.equal(dimensions.length,9);for(const dims of dimensions)assert.deepEqual(dims,[1536,1024]);
   await snap('Logos-270-140');
   assert.deepEqual(errors,[]);
   console.log('3 languages · 270px dark/light · 140px tile');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
