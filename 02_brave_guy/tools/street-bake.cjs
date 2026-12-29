// node tools/street-bake.cjs http://127.0.0.1:PORT [fast] : writes assets/runtime/stage-art/outlook/street.webp
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});try{
 const p=await b.newPage();p.on('console',m=>/error|warn/i.test(m.type())&&console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message.slice(0,300)));
 await p.goto(process.argv[2]+'/tools/street-bake.html');await p.waitForFunction(()=>window.ready,null,{timeout:30000});
 const u=await p.evaluate(o=>window.bake(o),{fast:process.argv[3]==='fast'});fs.writeFileSync(path.join(__dirname,'../assets/runtime/stage-art/outlook/street.webp'),Buffer.from(u.split(',')[1],'base64'));console.log('street',u.length*.75/1024|0,'KB');
}finally{await b.close();}})();
