const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
  const page=await b.newPage();
  page.on('pageerror',e=>console.error(e));
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160));});
  await page.goto((process.argv[2]||'http://127.0.0.1:8965')+'/03_endless_war/review/ew-audit/motion/?scan=1');
  const list=await page.evaluate(async()=>{window.D=await import('./drills.js');return Object.keys(D.drills)});
  const data={};
  for(const id of list){
    data[id]=await page.evaluate(async id=>{
      const a=await D.record(id,false),b=await D.record(id,true);
      return {name:D.drills[id],current:a.report,candidate:b.report};
    },id);
    const {current:a,candidate:c}=data[id];console.log(id,a.peak,c.peak,a.travel,c.travel);
  }
  fs.writeFileSync(path.join(__dirname,'drills.json'),JSON.stringify(data,null,1)+'\n');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
