const fs=require('fs'),{start,scene}=require('./browser.cjs');
const mode=process.argv[2]||'base', stride=3;
if(!['base','new'].includes(mode))throw Error('Expected base or new');
const routes={'1-1':['boss','weiyan'],'1-2':['boss','hailan'],'2-1':['harbor','yueli'],'2-2':['boss','hailan'],'3-1':['mill','shenting'],'3-2':['drumhall','shenting'],'4-1':['conveyor','baizhi'],'4-2':['boss','shipo'],'5-1':['observatory','yueli'],'5-2':['boss','yueli'],'6-1':['boss','baizhi']};
async function run(b,level) {
const route=routes[level];if(!route)throw Error(level);
const folder=mode+level;
fs.mkdirSync(folder,{recursive:true});
const {p,f,errors}=await scene(b,level,mode);
const session=await p.context().newCDPSession(p);
await f.evaluate(async ([room,id])=>{
  const g=__game;
  if(g.briefingOn)g.hud.closeOverlay();
  if(!g.party.heroes.some(o=>o.id===id)){
    g.save.data.team=[id,'weiyan','baizhi'];
    g.startStage(g.stage.id,{briefing:false});
  }
  const seat=g.party.heroes.findIndex(h=>h.id===id);
  if(seat<0)throw Error('training lineup '+id);
  g.party.switchTo(seat,true);
  window.shotRoom=room;
},route);
await f.waitForFunction(()=>__game.party.active.mesh.userData.artHero?.on,null,{timeout:125000});
console.log('room',route,await f.evaluate(()=>[__game.stage.id,__game.party.active.id,__game.renderer.getContext().getParameter(__game.renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]));
await f.evaluate(async()=>{
 const g=__game,r=g.renderer;
 const original=g.frame.bind(g);
 g.frame=()=>{};
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const raf=window.requestAnimationFrame, render=r.render.bind(r);
 let frame=0, now=30000, seed=45778;
 const seeded=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const plaza=window.shotRoom!=='boss', h=g.party.active;
 Math.random=seeded;
 for(const cue of ["lookout","summit","boss_fight","ambush","drums","boss_intro"]) (g.storySeen??=new Set()).add(g.stage.id+":"+cue);
 if(plaza) {if(!__dev.goto(window.shotRoom))throw Error('teleport')} else g.stage.jumpToBoss({review:true});
 g.last=now;g.time=0;
 // Isolate gameplay RNG from material/animation UUID creation during this QA replay.
 for (const [target,method,initial] of [[g.stage,'spawnPoint',97687],[g.stage,'spawnNow',54839],[g.party,'dealDamage',45822]]) {
   let rng=initial;
   const fn=target[method].bind(target);
   target[method]=(...args)=>{
     const old=Math.random;
     Math.random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
     try {return fn(...args)} finally {Math.random=old}
   };
 }
 const oldNow=performance.now.bind(performance);
 const trace=[];
 const oldSkill=g.party.runSkill.bind(g.party);
 g.party.runSkill=(s,...a)=>{trace.push([frame,s.id]);return oldSkill(s,...a)};
 const step=(draw)=>{
   if(frame)seed=80083+997*frame;
   // Stop automatic scheduling for the game frame only, preserving all game update stages.
   let first=true; window.requestAnimationFrame=cb=>{if(first){first=false;return 0}return raf.call(window,cb)};
   r.render=draw?render:()=>{};
   let prevRandom=Math.random;
   Math.random=seeded;
   performance.now=()=>now;
   try {original(now+=1000/60)}
   finally{r.render=render;window.requestAnimationFrame=raf;performance.now=oldNow;Math.random=prevRandom}
 };
 for(let i=0;i<(plaza?98:26);i++)step(false);
 g.input.reset(); Math.random=seeded;
 window.captureStep=(count,draw)=>{
   for(let j=0;j<count;j++){
    const i=frame++,input=g.input;
    input.joy=plaza?(i<33?{x:.3,y:.93}:i>=92&&i<=107?{x:-.78,y:-.63}:i===143?{x:.83,y:.5}:{x:0,y:0}):(i<51?{x:-.15,y:.99}:i>=102&&i<121?{x:1,y:0}:{x:0,y:0});
    input.mouseAttack=i>=(plaza?25:38)&&i<(plaza?91:100);
    if(i===(plaza?92:102))input.edge.set('dodge',now);
    if(i===(plaza?108:118))input.edge.set('skill',now);
    step(draw&&j===count-1);
   }
   return {stage:g.stage.id,room:g.stage.current?.id,hero:h.id,i:frame,draws:r.info.render.calls,tris:r.info.render.triangles,sim:+g.time.toFixed(3),hp:h.hp,x:+h.x.toFixed(3),z:+h.z.toFixed(3),action:h.mesh.userData.artHero?.current?.getClip()?.name,foes:g.foes.map(o=>[o.def.id,+o.x.toFixed(1),+o.z.toFixed(1),o.hp]),boss:g.stage.boss?.state?.kind,tels:g.fx.tels.length,trace:[...trace]};
 };
});
await p.waitForTimeout(1200);
const steps=[],t0=Date.now();
for(let i=0;i<144;i+=stride){
 const shot=true;
 const row=await f.evaluate(([n,show])=>captureStep(n,show),[stride,shot]);steps.push(row);
 if(shot){
 const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true});
 fs.writeFileSync(folder+'/'+String(i/stride).padStart(3,'0')+'.png',Buffer.from(data,'base64'));
 }
 if(i%30===0)console.log(level,i,(Date.now()-t0)/1000,row.action,row.draws,row.tris,row.x,row.z,row.tels,row.trace);
}
const evidence=await f.evaluate(()=>{
 const g=__game,seen=new Set();
 g.scene.traverseVisible(m=>{if(m.isMesh && m.material?.customProgramCacheKey?.().includes(g.stage.id==='1-2'?'city-deck-1-battle':'|court-')
   && g.renderer.properties.get(m.material).currentProgram)seen.add(m.material)});
 return {lod:performance.getEntriesByType("resource").filter(e=>e.name.includes("-far.glb")).map(e=>e.name.split("/").pop()),version:EW.VERSION,stage:g.stage.id,courts:seen.size,badShaders:g.renderer.info.programs.filter(x=>x.diagnostics?.runnable===false).length,story:!!g.storyOn};
});
console.log(evidence);
if(evidence.story||evidence.badShaders||steps.at(-1).sim===steps[0].sim)throw Error('Inactive combat or broken shader');
fs.writeFileSync(folder+'/program.json',JSON.stringify(evidence));
fs.writeFileSync(folder+'/steps.json',JSON.stringify(steps));
console.log(level,steps.at(-1),errors);
await p.close();if(errors.length)throw Error(errors.join('\n'))
}
(async()=>{const b=await start();try{for(const level of process.argv.slice(3).length?process.argv.slice(3):Object.keys(routes))await run(b,level)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
