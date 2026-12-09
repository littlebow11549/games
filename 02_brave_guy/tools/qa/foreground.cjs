/* Run against the game URL with Playwright and CHROME_PATH. Optional OUT saves real-character comparisons. */
const { chromium }=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const cases={
 '1-0':[[14,39],[50,55]],'1-1':[[50,3.8],[50,8.7]],'1-2':[[22,14],[49,23]],'1-3':[[63,34],[64.8,35]],
 '1-4':[[58,47],[77,56]],'2-1':[[41,5.5],[54,8]],'2-2':[[33,54],[48,59]],'3-0':[[49,17],[50,50]],
 '3-1':[[20,79],[49,47]],'3-2':[[24,52],[50,71]],'3-3':[[33,31],[53,46]],'3-4':[[12,35],[50,49]],
 '3-5':[[49,55],[50,70]],'3-6':[[50,74],[50,79]],'3-7':[[29,79],[51,54]],'4-1':[[50,70],[50,57]]
};
// Independent clear pixels on the painted floor or through a railing. These were
// previously filled by broad polygons trusted by the positive foreground probes.
const clearPixels={
 '1-2':[[29,31.5],[69,31.45]], '1-3':[[48.1,66.3],[48.1,66.6]], '2-1':[[20,58.6],[22,58],[58,58]]
};
async function check({id,points,groups,clear,save}){
 const T=await import(new URL('vendor/three/three.module.min.js',location.href));
 const root=__game.hero.visual.root,scene=root.parent;
 const floor=scene.children.find(g=>g.name==='Illustrated '+id||g.name==='1-1 | Illustrated teaching campus');
 const renderer=await new Promise(resolve=>{const old=scene.onAfterRender;scene.onAfterRender=function(r,...args){scene.onAfterRender=old;old.call(this,r,...args);resolve(r);};});
 const bounds=new T.Box3().setFromObject(floor);
 const width=bounds.max.x-bounds.min.x,depth=bounds.max.z-bounds.min.z;
 const get=(x,y)=>new T.Vector3(bounds.min.x+width*x/100,bounds.min.y,bounds.min.z+depth*y/100);
 const stageScene=new T.Scene();
 // Clone the meshes but share the real game's textures, buffers and complete material hooks.
 for(const child of floor.children)stageScene.add(child.clone());
 stageScene.background=new T.Color(0x161820);
 scene.traverseVisible(o=>{
   if(!o.isLight)return;
   const light=o.clone();o.getWorldPosition(light.position);stageScene.add(light);
   if(light.target){o.target.getWorldPosition(light.target.position);stageScene.add(light.target);}
 });
 const cam=__game.camera.clone(),rt=new T.WebGLRenderTarget(8,8);
 const oldTarget=renderer.getRenderTarget();
 const radius=.018,probe=new T.Mesh(new T.SphereGeometry(radius,12,8),new T.MeshBasicMaterial({color:0xff00ff,toneMapped:false}));
 const img=new Image();img.src='assets/runtime/stage-art/routes/'+id+'/foreground.png';await img.decode();
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
 const map=ctx.getImageData(0,0,c.width,c.height).data;
 function value(x,y){return map[4*(Math.min(c.height-1,Math.max(0,Math.floor(y*c.height))) * c.width+Math.min(c.width-1,Math.max(0,Math.floor(x*c.width))))]/255*.2*depth;}
 function aim(p,span){cam.aspect=1;cam.zoom=1;cam.position.copy(p).add(new T.Vector3(0,39,37.5));cam.fov=2*Math.atan(span/(2*cam.position.distanceTo(p)))*180/Math.PI;cam.lookAt(p);cam.updateProjectionMatrix();cam.updateMatrixWorld();}
 function draw(){renderer.setRenderTarget(rt);renderer.render(stageScene,cam);}
 function sample(){draw();const buf=new Uint8Array(4);renderer.readRenderTargetPixels(rt,rt.width/2,rt.height/2,1,1,buf);return buf[0]>240&&buf[2]>240&&buf[1]<15;}
 let results;
 stageScene.add(probe);
 try{
   results=points.map(([x,y],i)=>{
     const p=get(x,y),offset=value(x/100,y/100);aim(p,.12);
     const at=d=>probe.position.copy(p).lerp(cam.position,d/(cam.position.z-p.z));
     at(i===0?offset*.35:.32);const behind=sample();
     at(offset+.42);const front=sample();
     return {offset,behind,front};
   });
   for(const [x,y] of clear){
     const p=get(x,y);
     if(value(x/100,y/100)!==0)throw Error(id+' false foreground '+[x,y]);
     aim(p,.12);probe.position.copy(p).lerp(cam.position,.20/(cam.position.z-p.z));
     if(!sample())throw Error(id+' road or railing opening obscures actor '+[x,y]);
   }
   let tested=0;
   for(const [name,centres] of Object.entries(groups))for(const [x,y] of centres){
     const p=get(x,y),offset=value(x/100,y/100);
     aim(p,Math.min(.12,offset*.5));
     // Make the probe smaller than both the depth separation and the painted feature.
     probe.scale.setScalar(Math.min(1,offset/(8*radius)));
     probe.position.copy(p).lerp(cam.position,offset*.25/(cam.position.z-p.z));
     if(sample())throw Error(id+' '+name+' behind '+[x,y]);
     probe.position.copy(p).lerp(cam.position,(offset+.12)/(cam.position.z-p.z));
     if(!sample())throw Error(id+' '+name+' front '+[x,y]);
     tested++;
   }
   if(!save)return {results,tested};
   rt.setSize(320,320);
   // Scan reachable centres for a head/body silhouette near a foreground edge.
   const height=new T.Box3().setFromObject(root).getSize(new T.Vector3()).y;
   const opts=[];
   for(const foot of __game.maze.walkCells){
     if(__game.maze.blocked(foot,.4))continue;
     let hit=0;
     for(const dx of [-.3,0,.3])for(const frac of [.2,.45,.7,.9]){
       const z=foot.z-height*frac*.96;
       if(z+value((foot.x+dx-bounds.min.x)/width,(z-bounds.min.z)/depth)>foot.z+.06)hit++;
     }
     if(hit>0)opts.push({foot,score:Math.abs(hit-6)});
   }
   opts.sort((a,b)=>a.score-b.score);
   const preferred=opts[0]?.foot||__game.maze.nearestWalkable(get(...points[0]),.4);
   const place=new T.Vector3(preferred.x,0,preferred.z);
   probe.removeFromParent();
   const oldPos=root.position.clone(),visible=root.visible;
   const mats=stageScene.children.filter(o=>o.isMesh).map(o=>[o,o.material]);
   const alternatives=[];
   function shot(){draw();const buf=new Uint8Array(320*320*4);renderer.readRenderTargetPixels(rt,0,0,320,320,buf);
     const a=document.createElement('canvas');a.width=a.height=320;const context=a.getContext('2d'),im=context.createImageData(320,320);
     for(let row=0;row<320;row++)im.data.set(buf.subarray((319-row)*1280,(320-row)*1280),row*1280);context.putImageData(im,0,0);return a.toDataURL('image/png').split(',')[1];}
   try{
     stageScene.add(root);root.visible=true;root.position.copy(place);aim(place.clone().add(new T.Vector3(0,height*.42,0)),Math.max(4.5,height*2.6));
     const masked=shot();
     for(const [mesh,mat] of mats){const flat=mat.clone();flat.onBeforeCompile=(s,r)=>{mat.onBeforeCompile(s,r);s.fragmentShader=s.fragmentShader.replace('gl_FragDepth=gl_FragCoord.z+.5*foregroundPoint.z*gl_FragCoord.w*t/(1.-t);','gl_FragDepth=gl_FragCoord.z;');};flat.customProgramCacheKey=()=>mat.customProgramCacheKey()+'-reference';mesh.material=flat;alternatives.push(flat);}
     return {results,tested,reachableSamples:opts.length,position:place.toArray(),masked,flat:shot()};
   }finally{scene.add(root);root.position.copy(oldPos);root.visible=visible;for(const [mesh,mat] of mats)mesh.material=mat;for(const m of alternatives)m.dispose();}
 }finally{renderer.setRenderTarget(oldTarget);probe.geometry.dispose();probe.material.dispose();rt.dispose();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:412,height:732}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/shader|webgl|foreground/i.test(m.text()))errors.push(m.text());});
  const url=new URL(process.argv[2]);url.searchParams.set('dev','all');await p.goto(url.href,{waitUntil:'domcontentloaded'});
  const iframe=await p.waitForSelector('#game-frame');const frame=await iframe.contentFrame();
  await frame.waitForFunction(()=>window.__dev&&__game.game.phase==='ready',null,{timeout:120000});
  for(const id of process.argv.slice(3).length?process.argv.slice(3):Object.keys(cases)){
   await frame.evaluate(id=>__dev.start(id),id);await frame.waitForFunction(()=>__game.game.phase==='dialog',null,{timeout:120000});await frame.evaluate(()=>__dev.skipDialog());
   const groups=require('../../assets/records/brave_guy_foreground_masks.json')[id].groups;
   const {results,tested,masked,flat,reachableSamples,position}=await frame.evaluate(check,{id,points:cases[id],groups,clear:clearPixels[id]||[],save:Boolean(process.env.OUT)});
   console.log(id,JSON.stringify({results,tested,reachableSamples,position}));
   assert.ok(results[0].offset>.14&&!results[0].behind&&results[0].front,id+' occluder');
   assert.ok(results[1].offset===0&&results[1].behind&&results[1].front,id+' open floor or opening');
   if(process.env.OUT){for(const [key,data] of Object.entries({masked,flat}))fs.writeFileSync(path.join(process.env.OUT,id+'-'+key+'.png'),Buffer.from(data,'base64'));}
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
