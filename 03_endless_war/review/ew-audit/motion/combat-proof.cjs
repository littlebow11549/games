const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1140,height:864}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140));});
  const base=(process.argv[2]||'http://127.0.0.1:8965')+'/03_endless_war/review/ew-audit/motion/combat.html';
  for(const mode of ['live','rig']){
    await p.goto(base+'?mode='+mode);
    for(const id of mode==='live'?['weiyan','baizhi','hailan','shipo']:['bird','ape','guard','snake','pao','shipo','enemy07']){
      await p.locator('[data-id="'+id+'"]').click();
      await p.waitForFunction(()=>!document.querySelector('#pending').textContent);
      await p.evaluate(value=>{const s=document.querySelector('#scrub');s.value=value;s.dispatchEvent(new Event('input'))},mode==='rig'?206:240);
      await p.waitForTimeout(400);
      if(mode==='live'){
        const frames=await p.evaluate(()=>Array.from(document.querySelectorAll('video'),v=>[v.videoWidth,v.currentTime]));
        assert(frames.every(([w,t])=>w>=388&&t>.5));assert(Math.abs(frames[0][1]-frames[1][1])<.12);
      }
      assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
      if(id==='baizhi'||id==='ape')await p.screenshot({path:path.join(__dirname,id+'-proof.jpg'),quality:81});
      await p.click('#switch');console.log(mode,id,'PASS');
      if(id==='hailan')await p.setViewportSize({width:390,height:844});
      if(id==='shipo')await p.setViewportSize({width:1140,height:864});
    }
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
