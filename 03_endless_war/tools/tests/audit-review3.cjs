// node tools/tests/audit-review3.cjs http://127.0.0.1:8069 /tmp/qa [prior-votes.json]
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.argv[3];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try {
 const p=await b.newPage({viewport:{width:1380,height:960},serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('dialog',d=>d.accept());
 p.setDefaultTimeout(18000);
 const base=process.argv[2]+'/review/ew-audit/?v=3';
 await p.goto(base+'#pilot');
 await p.waitForSelector('a.source[href^="blob:"]');
 const source=await p.evaluate(()=>{
   const c=document.querySelector('.player canvas');
   const old=document.querySelector('.player img');
   const ref=document.createElement('canvas');ref.width=c.width;ref.height=c.height;
   ref.getContext('2d').drawImage(old,0,0);
   const data=v=>new Uint32Array(v.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
   const a=data(ref),b=data(c);let changes=0;
   for(let j=0;j<a.length;j++)if(a[j]!==b[j]){
     if(j/c.width<80||j/c.width>730)throw Error('Background mismatch');
     changes++;
   }
   return [c.toDataURL(),changes,c.width,c.height];
 });
 console.log('new pixels',...source.slice(1));assert(source[1]>100000);
 fs.writeFileSync(out+'/Bifang.png',Buffer.from(source[0].split(',')[1],'base64'));
 const snap=async name=>p.screenshot({path:out+'/'+name+'.jpg',quality:92});
 await snap('desktop');
 await p.setViewportSize({width:390,height:844});await snap('mobile');
 await p.locator('.choices button').last().click();assert.equal(await p.locator('.player img:visible').count(),0);
 await p.click('#grid .maximize');await p.waitForSelector('#detail a.source[href^="blob:"]');await p.click('#close');
 await p.click('a[href="#fixes"]');await p.waitForSelector('canvas');
 assert.match(await p.innerText('#done'),/0 \/ 10/);
 const prev=process.argv[4]?JSON.parse(fs.readFileSync(process.argv[4])):{schema:'ew.studio.1',records:{'kaiju-bifang-big':{state:'fix',note:'prior',time:''}}};
 await p.setInputFiles('#upload',{name:'previous.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(prev))});
 await p.waitForFunction(()=>localStorage.getItem('ew.studio.1'));
 assert.match(await p.innerText('#done'),/0 \/ 10/);
 const ids=[];
 for(let page=0;page<2;page++){
   const cards=p.locator('#grid article');
   for(let i=0;i<await cards.count();i++){
     const el=cards.nth(i);await el.evaluate(e=>e.scrollIntoView({block:'center'}));
     await el.locator('canvas').nth(1).waitFor();
     await p.waitForFunction(e=>[...e.querySelectorAll('canvas')].every(c=>{
       const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
       for(let j=0;j<data.length;j+=16)if(data[j]>90||data[j+1]>90||data[j+2]>90)return true;
       return false;
     }),await el.elementHandle());
     const id=await el.getAttribute('data-id');ids.push(id);
     if(process.argv[4])assert.equal(prev.records[id.slice(3)]?.state,'fix');
   }
   if(page===0)await p.click('#next');
 }
 assert.equal(new Set(ids).size,10);console.log('all 10 pairs rendered');
 await p.click('#slow');await p.click('#pause');await p.click('article .maximize');await p.click('#detail .replay');
 await p.click('#detail [data-vote=pass]');await p.fill('#detail textarea','test123');await p.click('#close');
 await p.reload();await p.waitForSelector('article');await p.click('[data-status=pass]');
 assert.equal(await p.locator('#grid article').count(),1);
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);
 const {records}=JSON.parse(fs.readFileSync(await d.path()));
 for(const [id,v] of Object.entries(prev.records))assert.deepEqual(records[id],v);
 assert.equal(Object.keys(records).length,Object.keys(prev.records).length+1);
 console.log('prior records preserved',Object.keys(prev.records).length);
 assert.deepEqual(errors,[]);
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
