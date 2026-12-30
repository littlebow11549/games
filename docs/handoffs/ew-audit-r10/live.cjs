// A smoke test in the live render loop. Software graphics do not rate phone performance.
const {start,scene}=require('./browser.cjs'),fs=require('node:fs');
(async()=>{
 const b=await start();
 try{
  for(const level of ['2-1','4-2']){
   const {p,f,errors}=await scene(b,level,'new');
   await f.evaluate(()=>{const g=__game;if(g.stage.id==='2-1')__dev.goto('harbor');else g.stage.jumpToBoss({review:true})});
   await f.waitForFunction(()=>__game.foes.some(o=>!o.dead)&&!__game.paused,null,{timeout:45000});
   await f.addScriptTag({content:fs.readFileSync(__dirname+'/../ew-audit-r8/sample.js','utf8')});
   await p.keyboard.down('j');
   const out=await f.evaluate(()=>sampleBattle({label:'r36-llvmpipe-smoke',seconds:6}));
   await p.keyboard.up('j');
   if(errors.length)throw Error(errors.join(','));
   fs.writeFileSync('live-'+level+'.json',JSON.stringify(out));
   console.log(level,out.version,out.flags,out.intervals,out.rows.at(-1).action);
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
