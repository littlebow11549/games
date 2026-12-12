const {chromium}=require('playwright'),fs=require('fs'),{once}=require('events');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{let p=await b.newPage();await p.goto('http://127.0.0.1:3988/frame.html');await p.addScriptTag({path:'draw.js'});await p.evaluate(async()=>window.draw=await init().then(f=>{window.renderOne=f;return true}))
const frame=async t=>Buffer.from(await p.evaluate(t=>renderOne(t),t),'base64')
const frames=[1.3,5.86,12.23,17,23.84,26.96]
if(!process.argv[2]){
for(let i=0;i<6;i++)fs.writeFileSync('EW-DOT-True/shots/0'+(i+1)+'.png',await frame(frames[i]))
for(let i of [3.44,6.5,7.4,9.2,21.6,24.8,28,29.18])fs.writeFileSync('ed'+i+'.png',await frame(i))
}else for(let n=0;n<750;n++){if(!process.stdout.write(await frame(n/25)))await once(process.stdout,'drain');if(!(n%50))console.error(n)}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
