// Isolate support changes, with the same approximation of art speed in both passes.
// gameplay.cjs separately checks the complete game simulation and rendered meshes.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8965';
async function sample(browser,gridOnly){
  const page=await browser.newPage();
  if(gridOnly)await page.route('**/world/pose-transition.js*',async route=>{
    const source=await route.fetch(),text=await source.text();
    assert(text.includes("if(id!=='yueli')")&&text.includes("min-(id==='baizhi' ? .002 : 0)"));
    await route.fulfill({response:source,body:text.replace("if(id!=='yueli')","if(rock)").replace("min-(id==='baizhi' ? .002 : 0)","min")});
  });
  await page.goto(base+'/03_endless_war/review/ew-audit/motion/?scan=1');
  const data=await page.evaluate(async()=>{
    const M=await import('./motion.js'),T=await import('three');
    const clips=await fetch('./play/run.json').then(r=>r.json()),output={};
    for(const id of ['weiyan','shenting','baizhi','hailan']){
      const {trace}=clips.candidate.find(h=>h.id===id),def=M.heroes.find(h=>h.id===id);
      const ar=await M.actor(def,'game',true),v=new T.Vector3(),y=[];
      let hip;
      ar.a.model.traverse(o=>{if(o.isBone&&/Hips/.test(o.name))hip=o});
      for(let i=0;i<156;i++){
        const evt=trace.find(r=>r[0]===i);
        if(evt&&['attack','skill','dodge'].includes(evt[2])&&evt[1]!=='run'){
          M.cue(ar,M.routes(def)[evt[2]==='attack'?2+evt[3]:evt[2]==='dodge'?6:7]);
        }
        ar.hero.artSpeed=i<18?def.stats.speed*.96:i<20?def.stats.speed*.96*.35:i>=63&&i<74?20:i>=80&&i<99?def.stats.speed*.7*.35:0;
        M.tick(ar,1/60);
        y.push(+hip.getWorldPosition(v).y.toFixed(5)*1000);
      }
      const d=y.slice(1).map((a,i)=>a-y[i]),dd=d.slice(1).map((a,i)=>a-d[i]);
      const peak=a=>+Math.max(...a.map(Math.abs)).toFixed(2);
      output[id]={peak:peak(d),secondDifference:peak(dd)};
    }
    return output;
  });
  await page.close();
  return data;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
  try{
    const before=await sample(browser,true),after=await sample(browser,false);
    for(const id in before){
      console.log(id,before[id],after[id]);
      for(const key in before[id])assert(after[id][key]<before[id][key]+1,'hip motion regression > 1 mm per sample');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
