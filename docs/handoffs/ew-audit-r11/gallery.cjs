const {start}=require('../ew-audit-r10/browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await start();
 try{
 const p=await b.newPage({viewport:{width:390,height:844}}), errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/detail/');
 const cards=p.locator('#grid article');
 await cards.first().waitFor();
 assert.equal(await cards.count(),48);
 await p.locator('#query').fill('碎片');assert.equal(await cards.count(),1);
 await p.locator('summary').click();await p.getByText('需要調整',{exact:true}).click();await p.locator('textarea').fill('test');
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#save').click()]);
 assert.equal(JSON.parse(fs.readFileSync(await download.path())).items['pickup-shard'].note,'test');
 await p.reload();await cards.first().waitFor();assert.match(await p.locator('article').filter({hasText:'世界碎片'}).locator('summary').textContent(),/需要調整/);
 for(const mode of ['models','scenes','clips']){
  await p.locator('[data-mode='+mode+']').click();
  const result=await p.evaluate(async()=>{
   await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}));
   return [document.querySelectorAll('article').length,document.images.length,document.documentElement.scrollWidth];
  });
  assert.equal(result[0],{models:48,scenes:11,clips:2}[mode]);assert.equal(result[2],390);
  console.log(mode,result);
  if(mode==='models')await p.screenshot({path:'gallery.png'});
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
