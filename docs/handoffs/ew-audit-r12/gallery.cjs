const {start}=require('./browser.cjs'),fs=require('node:fs');
(async()=>{
 const b=await start();
 try{
  const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/r38/');
  await page.getByText('需要調整',{exact:true}).click();
  await page.locator('#note').fill('test');
  await page.reload();
  if(await page.locator('#note').inputValue()!=='test')throw Error('note');
  await page.locator('#image').evaluate(el=>el.decode());
  await page.screenshot({path:'mobile.png',fullPage:true});
  const refs=await page.evaluate(async()=>{
   let out=[];
   for(let i=0;i<entries.length;i++){
    show(i);await $('image').decode();
    if(document.documentElement.scrollWidth>innerWidth||$('image').naturalWidth<780)throw Error(entries[i].key);
    if(!out.includes(entries[i].ref))out.push(entries[i].ref);
   }
   return out;
  });
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
  const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  if(data.items.length!==32||data.items[0].vote!=='需要調整'||data.items[0].note!=='test')throw Error('json');
  await page.setViewportSize({width:1280,height:920});await page.getByRole('button',{name:'影片',exact:true}).click();
  const durations=await page.evaluate(async()=>Promise.all(Array.from(document.querySelectorAll('video'),v=>new Promise((done,fail)=>{v.onloadedmetadata=()=>done(v.duration);v.onerror=()=>fail(Error(v.src));v.load()}))));
  if(errors.length||durations.length!==2||refs.length!==14)throw Error(JSON.stringify({errors,durations,refs}));
  fs.writeFileSync('refs.txt',refs.map(s=>'03_endless_war/assets/source/'+s).join('\n')+'\n');
  console.log('390 × 844 and 1280 × 920 / 32 comparisons / 14 references / save + reload + export / durations',durations);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
