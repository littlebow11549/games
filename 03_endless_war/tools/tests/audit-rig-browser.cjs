const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const base=process.argv[2]+'/review/ew-audit/motion/',out=process.argv[3];
 fs.mkdirSync(out,{recursive:true});
 const p=await browser.newPage({viewport:{width:1200,height:935}});
 const errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(16000);
 await p.goto(base+'skin.html');await p.waitForSelector('main img');
 await p.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())));
 assert.equal(await p.locator('main img').count(),6);
 await p.pdf({path:out+'/EW-Rig.pdf',printBackground:true,format:'A4',margin:{top:'12mm',bottom:'12mm',right:'10mm',left:'10mm'}});
 for(const [i,target] of ['hero=weiyan','file=tripo4/mini.glb&clip=death','file=tripo4/pao.glb&clip=attack','file=model06.glb&clip=quake','file=ar114/xuangui.glb&clip=run','file=ar112/zhulong.glb'].entries()){
   if(i===2)await p.setViewportSize({width:390,height:844});
   await p.goto(base+'?bones=1&'+target);
   await p.waitForFunction(()=>document.querySelector('#time').textContent.includes(' / '));
   await p.waitForSelector('#rigList a');
   assert.equal(await p.locator('#rigList a').count(),34);
   if(i!==5)assert.equal(await p.locator('#stage.dual').count(),1);
   await p.click('#play');await p.click('#closer');
   await p.locator('#stage').screenshot({path:out+'/mesh'+i+'.jpg',quality:90});
   await p.click('#overlay');await p.click('#wider');
   assert.equal(await p.getAttribute('#overlay','aria-pressed'),'false');
   console.log(await p.innerText('#rigHead'),await p.innerText('#title'));
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
