const {start,scene}=require('./browser.cjs'),fs=require('fs');
const mode=process.argv[2];
(async()=>{let b=await start();try{
for(let stage of process.argv.slice(3)){
 let {f,p,errors}=await scene(b,stage,mode);
 try{
 const room={'1-1':'plaza','2-1':'harbor','3-1':'mill','4-1':'conveyor','5-1':'observatory','6-1':'frag1'}[stage]||'start';
 await f.evaluate(r=>{const g=__game;if(g.briefingOn)g.hud.closeOverlay();if(!__dev.goto(r))throw Error(r)},room);
 await f.waitForFunction(()=>__game.party.active.mesh.userData.artHero?.on,null,{timeout:70000});
 const meta=await f.evaluate(async r=>{
 const g=__game;g.frame=()=>{};await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));const room=g.stage.map.byId[r];
 const x=room.x0+Math.min(4.,room.w/3),z=room.z0+3.5;
 g.party.place(x,z);g.camRig.snap(x,z);
 const hero=g.party.active;
 for(let j=0;j<12;j++) {g.stage.update(1/60);g.camRig.update(1/60,hero,{x:0,z:0},0,g.time,0)}
 g.hud.update(0);g.stage.scenery?.updateView?.(g.camera);g.stage.battleView?.(g.camera);
 const info=[];g.scene.traverseVisible(o=>{if(o.isMesh){const prev=o.onBeforeRender;o.onBeforeRender=function(...args){prev.call(this,...args);if(args[1]===g.scene&&args[2]===g.camera)info.push([this.name,this.geometry.type,this.geometry.index?.count??this.geometry.attributes.position.count,this.count||1,this.material?.customProgramCacheKey?.().includes('relief'),!!this.material?.map]);}}});
 g.renderer.render(g.scene,g.camera);
 return {stage:g.stage.id,r,x,z,pos:g.camera.position.toArray(),calls:g.renderer.info.render.calls,tris:g.renderer.info.render.triangles,bad:g.renderer.info.programs.filter(x=>x.diagnostics?.runnable===false).length,info};
 },room);
 const out=mode+'-'+stage;fs.writeFileSync(out+'.json',JSON.stringify({...meta,errors}));await p.screenshot({path:out+'.png'});console.log(out,meta.tris,meta.bad,errors);
 }catch(e){console.log(e)}finally{await p.close()}
}
}finally{await b.close()}})()
