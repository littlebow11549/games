const fs=require('fs'),{start,scene}=require('./browser.cjs');
const mode=process.argv[2]||'base', stride=3;
if(!['base','new'].includes(mode))throw Error('Expected base or new');
async function run(b,level) {
if (!["1-1","1-2"].includes(level)) throw Error("Expected 1-1 or 1-2");
const folder=mode+level;
fs.mkdirSync(folder,{recursive:true});
const {p,f,errors}=await scene(b,level,mode);
const session=await p.context().newCDPSession(p);
await f.waitForFunction(()=>__game.stage.scenery&&__game.party.active.mesh.userData.artHero?.on);
await f.evaluate(async()=>{
 const g=__game,r=g.renderer;
 const original=g.frame.bind(g);
 g.frame=()=>{};
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const raf=window.requestAnimationFrame, render=r.render.bind(r);
 let frame=0, now=g.stage.id==='1-2'?30000:performance.now(), seed=45778;
 const seeded=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const plaza=g.stage.id==='1-1', h=g.party.active;
 Math.random=seeded;
 if(plaza) __dev.goto('plaza'); else g.stage.jumpToBoss({review:true});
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
 for(let i=0;i<(plaza?108:26);i++)step(false);
 g.input.reset(); Math.random=seeded;
 window.captureStep=(count,draw)=>{
   for(let j=0;j<count;j++){
    const i=frame++,input=g.input;
    input.joy=plaza?(i<33?{x:.3,y:.93}:i>=92&&i<=107?{x:-.78,y:-.63}:i>=143&&i<177?{x:.83,y:.5}:{x:0,y:0}):(i<51?{x:-.15,y:.99}:i>=102&&i<121?{x:1,y:0}:i>=147&&i<175?{x:-1,y:.2}:{x:0,y:0});
    input.mouseAttack=i>=(plaza?25:38)&&i<(plaza?91:100);
    if(i===(plaza?92:102))input.edge.set('dodge',now);
    if(i===(plaza?108:118)||i===186)input.edge.set('skill',now);
    step(draw&&j===count-1);
   }
   return {i:frame,draws:r.info.render.calls,tris:r.info.render.triangles,sim:+g.time.toFixed(3),hp:h.hp,x:+h.x.toFixed(3),z:+h.z.toFixed(3),action:h.mesh.userData.artHero?.current?.getClip()?.name,foes:g.foes.map(o=>[o.def.id,+o.x.toFixed(1),+o.z.toFixed(1),o.hp]),boss:g.stage.boss?.state?.kind,tels:g.fx.tels.length,trace:[...trace]};
 };
});
await p.waitForTimeout(1200);
const steps=[],t0=Date.now();
for(let i=0;i<216;i+=stride){
 const shot=true;
 const row=await f.evaluate(([n,show])=>captureStep(n,show),[stride,shot]);steps.push(row);
 if(shot){
 const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true});
 fs.writeFileSync(folder+'/'+String(i/stride).padStart(3,'0')+'.png',Buffer.from(data,'base64'));
 }
 if(i%30===0)console.log(level,i,(Date.now()-t0)/1000,row.action,row.draws,row.tris,row.x,row.z,row.tels,row.trace);
}
fs.writeFileSync(folder+'/steps.json',JSON.stringify(steps));
console.log(level,steps.at(-1),errors);
await p.close();if(errors.length)throw Error(errors.join('\n'))
}
(async()=>{const b=await start();try{for(const level of process.argv.slice(3).length?process.argv.slice(3):['1-1','1-2'])await run(b,level)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
