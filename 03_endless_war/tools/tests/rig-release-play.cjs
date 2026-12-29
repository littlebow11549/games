// Run from the game root. Replay r31 controls in the release iframe without
// a rig switch. Only the roster, stage and seed are supplied for repeatability.
const { chromium }=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8069';
const reference=require('../../../docs/handoffs/ew-audit-r4/gameplay.json').current;
async function capture(page){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{let seed=27331;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
  // Only skip the speculative whole-game background download.
  await page.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
  await page.goto(base+'/index.html?dev=all&stage=1-1&lang=zh-Hant&handheld=1&maze=0'+(process.env.LOOK==='film'?'&look=film':''),{waitUntil:'domcontentloaded'});
  const f=await(await page.waitForSelector('#ew-h5')).contentFrame();
  await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:100000});
  await f.evaluate(()=>{const g=__game;g.paused=true;g.phase='capture';g.input.reset();window.startPosition=[g.party.active.x,g.party.active.z]});
  const out=[];
  const flags=await f.evaluate(async()=>{
    const {rig4}=await import('./js/world/rig4-weights.js');
    if(!rig4||!__game.party.form.candidate||new URLSearchParams(location.search).has('rig4'))throw Error('Not default rig');
    return {build:EW.VERSION,stage:__game.stage.id};
  });
  for(const id of ['weiyan','shenting','baizhi','yueli','hailan','shipo']){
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
      const pose=bones.map(b=>b.quaternion.clone()),v=h.mesh.position.clone(),trace=[];
      const body=a.model.getObjectByProperty('isSkinnedMesh',true);
      const {bind4}=await import('./js/world/hero-bind4.js');
      const [count,,encoded]=bind4[id],data=new DataView(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer);
      const {position,skinWeight:w,skinIndex:j}=body.geometry.attributes;
      if(position.count!==count)throw Error('wrong geometry '+id);
      for(let q=0;q<data.byteLength;q+=14){
        const v=data.getUint16(q,true);
        let sum=0;
        for(let k=0;k<4;k++)sum+=data.getUint16(q+6+2*k,true);
        for(let k=0;k<4;k++){
          if(j.getComponent(v,k)!==data.getUint8(q+2+k)||Math.abs(w.getComponent(v,k)-data.getUint16(q+6+2*k,true)/sum)>1e-5)
            throw Error('release weights missing '+id+' '+v);
        }
      }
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
        if(!Number.isFinite(minY))throw Error('Invalid ground');
        peak=Math.max(peak,delta);depth=Math.max(depth,-minY);actions=Math.max(actions,a.mixer.stats.actions.inUse);
        if(i===33){
          renderer.render(g.scene,g.camera);
        }
      }
      g.input.reset();
      return {id,stage:stage.id,candidate:a.auditMotion,trace,patched:data.byteLength/14,peak:+peak.toFixed(3),depth:+depth.toFixed(5),actions};
    },id);
    assert.ok(result.candidate);
    assert.ok(result.depth<.005);
    assert.deepEqual(result.trace,reference.find(h=>h.id===id).trace);
    out.push(result);
  }
  const guardian=await f.evaluate(async()=>{
    const form=__game.party.form;
    const {GLTFLoader}=await import('./vendor/three/loaders/GLTFLoader.js');
    const {MODELS}=await import('./js/combat/beast-form.js');
    const result={};
    for(const id of ['shenting','shipo','hailan','baizhi','weiyan','yueli']){
      form.warm(id);
      const body=form.bodies.get(id);
      for(let t=0;t<200&&!body.ready;t++)await new Promise(r=>setTimeout(r,50));
      if(!body.ready||!body.model||Object.values(body.actions).some(a=>!a))throw Error(id+' missing');
      const mesh=body.model.getObjectByProperty('isSkinnedMesh',true);
      const {scene}=await new GLTFLoader().loadAsync('assets/runtime/models/'+MODELS[id].file+'?v='+EW.VERSION);
      const src=scene.getObjectByProperty('isSkinnedMesh',true);
      const original=src.geometry.attributes.skinWeight.array;
      const w=mesh.geometry.attributes.skinWeight.array;
      const changed=w.reduce((n,v,i)=>n+(Math.abs(v-original[i])>1e-5),0);
      if(!changed)throw Error(id+' missing guardian weights');
      result[id]={changed,actions:Object.keys(body.actions)};
    }
    return result;
  });
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({...flags,actors:out,guardian},null,1));
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{await capture(await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'}))}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
