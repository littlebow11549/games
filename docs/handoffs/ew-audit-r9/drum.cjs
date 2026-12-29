const fs=require('node:fs'),assert=require('node:assert/strict');
const {start,scene}=require('./browser.cjs');
(async()=>{const b=await start();
try {
 for(const mode of ['base','new']) {
  const {p,f,errors}=await scene(b,'1-2',mode);
  await f.evaluate(async()=>{
    const g=__game, tick=g.frame.bind(g), r=g.renderer;
    g.frame=()=>{};
    g.stage.jumpToBoss({review:true});
    const boss=g.stage.boss;
    const a=boss.def.attacks.find(a=>a.id==='zhuyan_drum');
    g.party.place(boss.x,boss.z+1.75);
    g.camRig.snap(boss.x,boss.z+1.75);
    boss.begin(a);
    let t=g.last=performance.now();
    const render=r.render.bind(r);
    window.ringSteps=n=>{
      for(let i=1;i<=n;i++){
        r.render=i===n?render:()=>{};
        tick(t+=1000/60);
      }
      const h=g.party.active;
      return {action:boss.atk?.id,mode:boss.state,seconds:boss.t,hp:h.hp,
        dist:Math.hypot(boss.x-h.x,boss.z-h.z),rim:g.fx.tels[0]?.rim?.renderOrder,
        enemies:g.foes.length,draws:r.info.render.calls,tris:r.info.render.triangles};
    };
  });
  await p.waitForTimeout(1300);
  const steps=[];
  for(const n of [75,36,18]){
    const info=await f.evaluate(n=>ringSteps(n),n);steps.push(info);
    await p.screenshot({path:mode+'-drum-'+n+'.png'});
  }
  console.log(mode,steps);
  fs.writeFileSync(mode+'-drum.json',JSON.stringify(steps,null,2));
  assert.equal(steps[0].rim,mode==='new'?7:4);
  assert.equal(steps[0].hp,steps.at(-1).hp);
  assert.equal(steps[0].action,'zhuyan_drum');
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
