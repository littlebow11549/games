// Render the shipping 1-1 scene, with real party controls and real collision.
// The fixed scheduler makes both passes independent of software GPU speed.
const { chromium }=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8069';
const folder=path.join(__dirname,'play');
const focus=process.argv.includes('--candidate')?['weiyan','shenting','baizhi','yueli','hailan','shipo']:process.argv.includes('--soles')?['baizhi','weiyan','hailan','shenting']:process.argv.includes('--focus')?['yueli','shipo']:null;
fs.mkdirSync(folder,{recursive:true});
async function capture(page,candidate){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{let seed=27331;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
  // Only skip the speculative whole-game background download.
  await page.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
  await page.goto(base+'/index.html?dev=all&stage=1-1&lang=zh-Hant&handheld=1&maze=0'+(candidate?'&rig4=1':'&rig4=0'),{waitUntil:'domcontentloaded'});
  const f=await(await page.waitForSelector('#ew-h5')).contentFrame();
  await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:240000});
  await f.evaluate(()=>{const g=__game;g.paused=true;g.phase='capture';g.input.reset();window.startPosition=[g.party.active.x,g.party.active.z]});
  if(candidate)assert.equal(await f.evaluate(()=>new URLSearchParams(location.search).get("rig4")),"1"); const mode=candidate?'candidate':'current',out=[];
  for(const id of focus||['weiyan','shenting','baizhi','yueli','hailan','shipo']){
    const result=await f.evaluate(async id=>{
      const g=__game,p=g.party,stage=g.stage;
      const h=p.heroes.find(o=>o.id===id)||p.join(id,p.active.id);
      await g.dressHero(h,stage);
      p.reset(...window.startPosition);
      p.idx=p.heroes.indexOf(h);
      for(const member of p.heroes)member.mesh.visible=h===member;
      p.syncMesh();
      const a=h.mesh.userData.artHero,renderer=g.renderer;
      g.input.reset();g.camRig.snap(h.x,h.z);
      if(!a||!a.on)throw Error('Missing rig '+id);
      const bones=[],skinned=[];
      a.model.traverse(o=>{if(o.isBone&&!/Thumb|Index|Middle|Ring|Pinky/.test(o.name))bones.push(o);if(o.isSkinnedMesh)skinned.push(o)});
      const pose=bones.map(b=>b.quaternion.clone()),v=h.mesh.position.clone(),trace=[],frames=[];
      const detail=[];
      let lastCue=null,last='',peak=0,depth=0,actions=0;
      for(let i=0;i<156;i++){
        g.input.joy={x:i<20?.75:i>=80&&i<99?-.7:0,y:i<20?-.6:0};
        g.input.mouseAttack=i>=18&&i<75;
        if(i===63)g.input.edge.set('dodge',performance.now());
        if(i===103)g.input.edge.set('skill',performance.now());
        g.step(1/60);g.input.endFrame(true);
        g.camRig.update(1/60,h,{x:h.vx,z:h.vz},0,g.time,0);
        h.mesh.updateMatrixWorld(true);
        let delta=0;
        for(let j=0;j<bones.length;j++){
          const q=bones[j].quaternion;
          delta=Math.max(delta,q.angleTo(pose[j])*180/Math.PI);pose[j].copy(q);
        }
        let minY=Infinity;
        if(i%3===0||a.auditMotion)for(const o of skinned)for(let j=0;j<o.geometry.attributes.position.count;j++)minY=Math.min(minY,o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld).y);
        const clip=a.current.getClip().name;
        if(last!==clip||lastCue!==h.artCue){
          trace.push([i,clip,h.artCue?.name||'',h.artCue?.step??null,+h.x.toFixed(4),+h.z.toFixed(4)]);
          last=clip;lastCue=h.artCue;
        }
        if(!Number.isFinite(delta))throw Error('invalid pose');
        if(a.auditMotion)detail.push([i,clip,+delta.toFixed(3),+minY.toFixed(5)]);
        peak=Math.max(peak,delta);if(i%3===0)depth=Math.max(depth,-minY);actions=Math.max(actions,a.mixer.stats.actions.inUse);
        if(i%5===0){
          renderer.render(g.scene,g.camera);
          frames.push(renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]);
        }
      }
      g.input.reset();
      return {id,stage:stage.id,candidate:a.auditMotion,trace,detail,peak:+peak.toFixed(3),depth:+depth.toFixed(5),actions,frames};
    },id);
    assert.equal(result.candidate,true);
    assert(result.trace.some(row=>row[2]==='attack'));
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ew-play-'));
    try{
      result.frames.forEach((s,i)=>fs.writeFileSync(path.join(tmp,i+'.jpg'),Buffer.from(s,'base64')));
      execFileSync('ffmpeg',['-loglevel','error','-y','-threads','2','-framerate','12','-i',tmp+'/%d.jpg','-vf','scale=390:694','-c:v','libx264','-threads','2','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','-an',path.join(folder,id+'-'+mode+'.mp4')]);
    }finally{fs.rmSync(tmp,{recursive:true,force:true})}
    delete result.frames;result.r31Motion=result.candidate;result.candidate=candidate;
    console.log(mode,id,result.peak,result.depth,result.actions,result.trace.map(r=>r[1]).join(' '));out.push(result);
  }
  assert.deepEqual(errors,[]);
  return out;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const previous=focus?JSON.parse(fs.readFileSync(path.join(folder,'run.json'),'utf8')):null;
    const results=focus?[previous.current,previous.candidate]:[];
    for(const candidate of focus?[true]:[false,true]){
      const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'});
      const records=await capture(p,candidate);
      if(focus)for(const row of records)results[1][results[1].findIndex(h=>h.id===row.id)]=row;
      else results.push(records);
      await p.close();
    }
    for(const [i,r] of results[0].entries())assert.deepEqual(r.trace,results[1][i].trace);
    fs.writeFileSync(path.join(folder,'run.json'),JSON.stringify({hz:60,fps:12,current:results[0],candidate:results[1]},null,1)+'\n');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
