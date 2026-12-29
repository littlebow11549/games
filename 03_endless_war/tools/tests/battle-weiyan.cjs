// Fixed-step motion regression only, not an FPS measurement.
// node tools/tests/battle-weiyan.cjs http://127.0.0.1:8069
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage();
  await p.goto((process.argv[2]||'http://127.0.0.1:8069')+'/review/ew-audit/motion/?scan=1');
  const results=await p.evaluate(async()=>{
   const M=await import('./motion.js'),T=await import('three');
   const {Party}=await import('../../../js/combat/party.js');
   const rows=[];
   for(const profile of ['game','review'])for(const query of ['?scan=1','?battle=1','?look=film','?look=film&battle=1']){
    history.replaceState(null,'',query);
    // Use both normal play and the evaluation-only contact seek.
    const def=M.heroes.find(d=>d.id==='weiyan');
    const actor=await M.actor(def,profile,true),{mesh,a,hero,party}=actor;
    party.g.stage={id:'1-1'};hero.x=hero.z=0;
    const routes=M.routes(def),bones=[];
    a.model.traverse(b=>{if(b.isBone&&!/thumb|index|middle|pinky|ring\d|finger/i.test(b.name))bones.push(b)});
    const hip=bones.find(b=>/Hips$/.test(b.name));
    const foot=bones.find(b=>/RightFoot$/.test(b.name));
    const pv=new T.Vector3();
    let prev;
    for(const [id,n,angle] of [[0,20,0],[1,20,.66],[2,15,0],[3,15,0],[4,15,0],[6,12,Math.PI],[8,25,Math.PI],[1,22,-.6],[7,15,-.6],[0,20,-.6]]){
     const event=routes[id];M.cue(actor,event);hero.face={x:Math.sin(angle),z:Math.cos(angle)};
     if(profile==='review'&&event.cue?.name==='attack'){hero.artCue.contact=true;hero.artFacing=angle}
     const row={profile,query,id,label:event.label,joint:0,hip:0,yaw:0,foot:0,peak:''};
     for(let f=0;f<n;f++){
      Party.prototype.syncMesh.call({active:hero},1/60);
      const facing=hero.artFacing,root=mesh.rotation.y;
      M.tick(actor,1/60);mesh.updateMatrixWorld(true);
      if(facing!==hero.artFacing||mesh.rotation.y!==root||hero.x!==0||hero.z!==0)throw Error('Simulation root changed');
      const pose={local:bones.map(b=>b.quaternion.clone().normalize()),yaw:a.model.getWorldQuaternion(new T.Quaternion()),hip:hip.getWorldQuaternion(new T.Quaternion())};
      if(!f)row.clip=a.current.getClip().name;
      if(prev){
       for(const k of ['hip','yaw'])row[k]=Math.max(row[k],pose[k].angleTo(prev[k])*180/Math.PI);
       for(let i=0;i<bones.length;i++){
        const angle=pose.local[i].angleTo(prev.local[i])*180/Math.PI;
        if(angle>row.joint){row.joint=angle;row.peak=bones[i].name+'@'+f}
       }
      }
      row.foot=Math.max(row.foot,foot.getWorldPosition(pv).y);prev=pose;
     }
     for(const k of ['joint','hip','yaw','foot'])row[k]=+row[k].toFixed(2);
     rows.push(row);
    }
   }
   return rows;
  });
  for(const profile of ['game','review']){
   const select=q=>results.filter(r=>r.profile===profile&&r.query===q).map(({query,...row})=>row);
   const baseline=select('?look=film'),battle=select('?look=film&battle=1');
   assert.deepEqual(select('?scan=1'),baseline);
   assert.deepEqual(select('?battle=1'),baseline);
   assert.equal(battle.length,10);
   for(const [i,old] of baseline.entries()){
    const now=battle[i];
    if([2,3,4,6,7,8].includes(old.id))assert.ok(now.joint<old.joint,old.label);
    if(old.id===6)assert.ok(now.yaw<20 && now.hip<25 && now.clip==='flame_step');
    if(old.id===8)assert.ok(now.foot>.9 && now.clip==='flame_roundhouse');
    if(old.id===7)assert.equal(now.clip,'run');
   }
  }
  console.log(JSON.stringify(results.filter(r=>r.query.startsWith('?look=film')),null,2));
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
