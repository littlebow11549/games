// Fixed-step motion regression only, not an FPS measurement.
// node tools/tests/battle-team.cjs http://127.0.0.1:8079/03_endless_war
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage();
  await p.goto((process.argv[2]||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/motion/?scan=1');
  const results=await p.evaluate(async()=>{
   const M=await import('./motion.js'),T=await import('three');
   const {Party}=await import('../../../js/combat/party.js');
   const rows=[],stages=['1-1','1-2','2-1','2-2','3-1','3-2','4-1','4-2','5-1','5-2','6-1'];
   // Real clip durations, interrupted combos, a forced 180-degree reverse, and
   // a contact seek across the yaw discontinuity. Keep this route fixed.
   const sequence=[[0,20,0],[1,20,.66],[2,15,0],[3,15,0],[4,15,0],
     [6,12,Math.PI],[8,25,Math.PI],[1,22,-.6],[7,15,-.6],[0,20,-.6],
     [10,66,-1.2],[5,7,-1.2],[2,6,2],[3,7,2],[6,14,0],[1,20,0],[0,22,0]];
   for(const def of M.heroes)for(const profile of ['game','review'])for(const query of ['?scan=1','?battle=1','?look=film','?look=film&battle=1']){
    history.replaceState(null,'',query);
    const enabled=query==='?look=film&battle=1';
    const actor=await M.actor(def,profile,true),{mesh,a,hero,party}=actor;
    party.g.stage={id:'5-2'};hero.x=hero.z=0;
    const routes=M.routes(def),bones=[];
    a.model.traverse(b=>{if(b.isBone&&!/thumb|index|middle|pinky|ring\d|finger/i.test(b.name))bones.push(b)});
    const hip=bones.find(b=>/Hips$/.test(b.name));
    const foot=bones.find(b=>/RightFoot$/.test(b.name));
    const pv=new T.Vector3();
    let prev;
    for(const [id,n,angle] of sequence){
     const event=routes[id];M.cue(actor,event);hero.face={x:Math.sin(angle),z:Math.cos(angle)};
     if(profile==='review'&&event.cue?.name==='attack'){hero.artCue.contact=true;hero.artFacing=angle}
     const row={hero:def.id,profile,query,id,label:event.label,joint:0,hip:0,yaw:0,foot:0,peak:''};
     for(let f=0;f<n;f++){
      Party.prototype.syncMesh.call({active:hero},1/60);
      const facing=hero.artFacing,root=mesh.rotation.y;
      M.tick(actor,1/60);mesh.updateMatrixWorld(true);
      if(!!a.battle!==enabled)throw Error('Preview leak '+query);
      if(enabled&&a.mixer.stats.actions.inUse>2)throw Error('Unbounded actions '+def.id);
      if(facing!==hero.artFacing||mesh.rotation.y!==root||hero.x!==0||hero.z!==0)throw Error('Simulation root changed');
      const pose={local:bones.map(b=>b.quaternion.clone().normalize()),yaw:a.model.getWorldQuaternion(new T.Quaternion()),hip:hip.getWorldQuaternion(new T.Quaternion())};
      if(!f)row.clip=a.current.getClip().name;
      if(prev){
       for(const k of ['hip','yaw'])row[k]=Math.max(row[k],pose[k].angleTo(prev[k])*180/Math.PI);
       for(let i=0;i<bones.length;i++){
        const angle=pose.local[i].angleTo(prev.local[i])*180/Math.PI;
        if(!Number.isFinite(angle))throw Error('Invalid angle');
        if(angle>row.joint){row.joint=angle;row.peak=bones[i].name+'@'+f}
       }
      }
      row.foot=Math.max(row.foot,foot.getWorldPosition(pv).y);prev=pose;
     }
     for(const k of ['joint','hip','yaw','foot'])row[k]=+row[k].toFixed(2);
     rows.push(row);
    }
    if(!enabled)continue;
    // Per-stage eligibility and interrupted-action resource stability.
    let warmCount;
    for(let step=0;step<88;step++){
     party.g.stage.id=stages[step%11];
     M.cue(actor,routes[step%2?2:6]);
     M.tick(actor,1/60);
     if(!a.battle||a.mixer.stats.actions.inUse>2)throw Error('Stage '+party.g.stage.id);
     if(step===21)warmCount=a.mixer.stats.actions.total;
     if(step>21&&warmCount!==a.mixer.stats.actions.total)throw Error('Action growth');
    }
    for(const [id,reduce] of [['5-2',true],['not-a-dungeon',false]]){
     party.g.stage.id=id;party.g.reduceMotion=reduce;
     M.cue(actor,routes[6]);
     M.tick(actor,1/60);
     if(a.battle || a.heading!==null || a.model.quaternion.angleTo(a.baseFacing)>1e-5)throw Error('Motion opt-out');
    }
   }
   return rows;
  });
  const summary=[];
  for(const hero of ['weiyan','shenting','baizhi','yueli','hailan','shipo']){
   for(const profile of ['game','review']){
    const select=q=>results.filter(r=>r.hero===hero&&r.profile===profile&&r.query===q).map(({query,...row})=>row);
    const base=select('?scan=1'), trial=select('?look=film&battle=1');
    assert.deepEqual(base,select('?look=film'));
    assert.deepEqual(base,select('?battle=1'));
    assert.equal(trial.length,17);
    const max=(rows,k)=>Math.max(...rows.map(row=>row[k]));
    const peaks={};
    for(const k of ['joint','hip','yaw']){
     const before=max(base,k),after=max(trial,k);
     assert.ok(after<before,hero+' '+profile+' '+k);
     peaks[k]=[before,after];
    }
    assert.ok(peaks.yaw[1]<20 && peaks.joint[1]<40,hero);
    const dodge=trial.find(row=>row.id===6).clip;
    assert.equal(dodge,hero==='shipo'?'roll':hero==='weiyan'?'flame_step':'side_step');
    if(hero==='hailan')assert.equal(trial.find(row=>row.id===10).clip,'tidal_cry');
    summary.push({hero,profile,dodge,...peaks});
   }
  }
  console.log(JSON.stringify({units:'maximum degrees per 1/60 s step',pair:['base','trial'],summary},null,2));
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
