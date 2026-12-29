// Capture r31 bind pose and the linear skin matrices at the same instants as
// tools/tests/hero-rig4.cjs. Run in a scratch directory, not the game tree.
const { chromium } = require('playwright');
const fs = require('node:fs');

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME || '/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader']
  });
  try {
    const page=await browser.newPage();
    await page.goto(process.argv[2]+'/review/ew-audit/motion/?scan=1&rig4=0');
    await page.exposeFunction('save',(id,data)=>fs.writeFileSync(id+'.json',JSON.stringify(data)));
    await page.evaluate(async dense=>{
      const M=await import('./motion.js'), T=await import('three');
      for(const def of M.heroes){
        const actor=await M.actor(def,'game',true);
        const mesh=actor.a.model.getObjectByProperty('isSkinnedMesh',true);
        const data={
          name:mesh.skeleton.bones.map(b=>b.name.replace(/^mixamorig/,'')),
          attrs:{},index:Array.from(mesh.geometry.index.array),poses:[]
        };
        for(const key of ['position','skinIndex','skinWeight']){
          data.attrs[key]=Array.from(mesh.geometry.attributes[key].array);
        }
        for(const route of M.routes(def)){
          M.cue(actor,route);
          for(let f=0;f<20;f++){
            M.tick(actor,.035);
            if(!dense&&f%3)continue;
            actor.mesh.updateMatrixWorld(true);
            const m=new T.Matrix4().copy(mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
            data.poses.push({
              name:route.label,time:(f+1)*.035,clip:actor.a.current.getClip().name,
              scale:mesh.matrixWorld.getMaxScaleOnAxis(),
              m:mesh.skeleton.bones.map((bone,k)=>m.clone().multiply(bone.matrixWorld)
                .multiply(mesh.skeleton.boneInverses[k]).multiply(mesh.bindMatrix).elements)
            });
          }
        }
        await save(def.id,data);
      }
    },!!process.env.DENSE);
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e);process.exitCode=1; });
