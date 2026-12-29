// Render the same live meshes at fixed simulation steps. The camera is moved
// for inspection; the second image uses the real stage camera.
const { chromium }=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:8069';
const out=process.argv[2], mode=process.argv[3]||'original';
const roster=['weiyan','shenting','baizhi','yueli','hailan','shipo','enemy03','miniboss01','bifang','xuangui','enemy09','beast01','beast04'];
const ids=roster.filter(id=>!process.env.ONLY||new RegExp(process.env.ONLY).test(id));
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const report=[];
 for(const stage of ['1-1','1-2','4-2']){
 const cases=ids.filter(id=>(id==='beast04'?'4-2':['enemy09','beast01'].includes(id)?'1-2':'1-1')===stage);
 if(!cases.length)continue;
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|WebGL|program/i.test(m.text())){console.error(m.text().slice(0,1200));errors.push(m.text())}});
 await p.addInitScript(()=>{let n=27331;Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)});
 await p.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
 await p.goto(base+'/index.html?dev=all&stage='+stage+'&lang=zh-Hant&handheld=1&maze=0'+(mode==='film'?'&look=film':''),{waitUntil:'domcontentloaded'});
 const f=await(await p.waitForSelector('#ew-h5')).contentFrame();
 await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:120000});
 await f.evaluate(()=>{const g=__game;g.paused=true;g.phase='capture';g.input.reset();window.requestAnimationFrame=()=>0;window.originXZ=[g.party.active.x,g.party.active.z]});
 for(const id of cases){
 const data=await f.evaluate(async({id,fast})=>{
 const g=__game,p=g.party,s=g.stage,r=g.renderer,T=await import('three'),[x,z]=originXZ;
 const wait=async test=>{for(let i=0;i<300;i++){if(test())return;await new Promise(ok=>setTimeout(ok,50))}throw Error(id)};
 const dt=1/60;let root,hide,hero=false;
 for(const m of p.heroes)m.mesh.visible=false;
 if(/^(enemy|miniboss|beast)/.test(id)){
   const foe=s.spawnNow(id,x,z);foe.face={x:0,z:1};foe.bar.visible=false;
   await wait(()=>foe.sculpt||foe.mesh.userData.enemyArt3D);
   root=foe.sculpt?.root||foe.mesh.userData.enemyArt3D.model;
   for(let i=0;i<18;i++)foe.sync(dt);
   hide=()=>foe.mesh.visible=false;
 }else if(['bifang','xuangui'].includes(id)){
   const key=id==='bifang'?'weiyan':'shipo',form=p.form;
   form.warm(key);await wait(()=>form.bodies.get(key)?.ready);
   const body=form.bodies.get(key);root=body.root;root.position.set(x,0,z);root.visible=true;
   form.hero={vx:0,vz:0};for(let i=0;i<18;i++)form.animate(body,dt);
   hide=()=>{form.hero=null;root.visible=false};
 }else{
   hero=true;
   const h=p.heroes.find(o=>o.id===id)||p.join(id,p.active.id);
   await g.dressHero(h,s);p.reset(x,z);p.idx=p.heroes.indexOf(h);p.syncMesh();
   for(const m of p.heroes)m.mesh.visible=m===h;h.mesh.rotation.y=0;
   const {tickHero}=await import('./js/world/stage11-art.js');
   h.artSpeed=0;h.artCue=null;for(let i=0;i<18;i++)tickHero(h,p,dt);
   root=h.mesh.userData.artHero.model;hide=()=>h.mesh.visible=false;
 }
 g.camRig.snap(x,z);g.scene.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root,true),size=box.getSize(new T.Vector3());
 const height=size.y,center=box.getCenter(new T.Vector3()),cam=new T.PerspectiveCamera(28,1,.03,130);
 const focus=hero?new T.Vector3(x,box.min.y+height*.724,z):center;
 const span=hero?.64*height:Math.max(height,size.x*.93,size.z*.69)*1.13;
 const dist=span*.5/Math.tan(Math.PI*14/180);
 cam.position.set(hero?-.27:(id==='xuangui'?-.58:.35),hero?.12:(id==='xuangui'?.89:.46),1).normalize().multiplyScalar(dist).add(focus);cam.lookAt(focus);
 if(!hero){
   // Fit the actual deformed silhouette, including tails and outstretched hands.
   cam.updateMatrixWorld();
   const rect=new T.Box3(),pt=new T.Vector3();
   root.traverse(o=>{
     if(!o.isMesh||!o.visible)return;
     for(let i=0;i<o.geometry.attributes.position.count;i++){
       rect.expandByPoint(o.getVertexPosition(i,pt).applyMatrix4(o.matrixWorld).project(cam));
     }
   });
   const c=rect.getCenter(pt),d=rect.getSize(new T.Vector3()),span=Math.max(d.x,d.y)*.55;
   cam.setViewOffset(1000,1000,500*(1+c.x-span),500*(1-c.y-span),1000*span,1000*span);
 }
 const captures={},stats={},mats=[];
 const draw=(key,w,h,camera)=>{
   r.setPixelRatio(1);r.setSize(w,h,false);r.render(g.scene,camera);
   stats[key]=[r.info.render.calls,r.info.render.triangles];
   captures[key]=r.domElement.toDataURL('image/webp',.965).split(',')[1];
 };
 draw('face',fast?400:640,fast?400:640,cam);
 if(!fast)draw('play',390,693,g.camera);
 root.traverse(o=>{if(o.isSkinnedMesh)for(const m of [].concat(o.material)){
   mats.push([m.type,m.name,m.map?.image.width,m.normalMap?.image.width,m.color?.getHexString(),m.emissive?.getHexString(),m.roughness,m.flatShading,m.customProgramCacheKey().includes('ew-film-')]);
 }});
 hide();return {captures,stats,id,stage:s.id,mats,extent:size.toArray()};
 },{id,fast:!!process.env.FAST});
 for(const [key,val] of Object.entries(data.captures))fs.writeFileSync(path.join(out,id+'-'+key+'.webp'),Buffer.from(val,'base64'));
 delete data.captures;console.log(id,data.stats,data.mats[0]?.slice(1,8));report.push(data);
 assert(data.mats.length>0,id);assert.equal(data.mats.some(m=>m.at(-1)),mode==='film',id);assert.deepEqual(errors,[]);
 }
 await p.close();
 }
 fs.writeFileSync(path.join(out,'run.json'),JSON.stringify(report,null,1)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
