const {start,scene}=require('../ew-audit-r10/browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await start();
 try{
 const {p,f,errors}=await scene(b,'1-1','new');
 await f.evaluate(()=>{
   const g=__game;if(g.briefingOn)g.hud.closeOverlay();
   const shard=g.stage.pickups.find(s=>s.kind==='shard');
   const room=Object.values(g.stage.map.byId).find(r=>r.shard);
   if(!room) throw Error('No assigned shard');
   __dev.goto(room.id);
   g.party.place(shard.x,shard.z+3);g.camRig.snap(shard.x,shard.z+3);
 });
 await f.waitForFunction(()=>__game.stage.pickups.find(s=>s.kind==='shard').m.userData.pickupArt==='ready',null,{timeout:60000});
 const info=await f.evaluate(async()=>{
   const g=__game;g.frame=()=>{};await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const item=g.stage.pickups.find(s=>s.kind==='shard');
   let result=null;
   item.m.traverse(o=>{if(o.material?.userData.ewProp==='shard'){
    o.onBeforeRender=()=>{result={name:o.parent.name,triangles:(o.geometry.index?.count||o.geometry.attributes.position.count)/3,reflection:o.material.customProgramCacheKey()}}
   }});
   g.renderer.render(g.scene,g.camera);
   return {version:EW.VERSION,result,room:g.stage.current?.id,bad:g.renderer.info.programs.filter(x=>x.diagnostics?.runnable===false).length};
 });
 console.log(info,errors);
 await p.screenshot({path:'mirror-game.png'});
 assert.equal(info.result?.reflection,'ew-reflected-platform');assert.equal(info.bad,0);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
