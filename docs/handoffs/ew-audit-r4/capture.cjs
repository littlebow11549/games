const {chromium}=require('playwright'),fs=require('fs');
const probe=process.argv.includes('probe'),base=process.env.BASE||'http://127.0.0.1:8069';
const list=[
 ['weiyan','ult',-50,.635,.68,30],['shipo','attack',-132,.705,.64,26],
 ['miniboss01','move',126,.56,1.1,48],['shipo','run',137,.15,1.24,46],
 ['enemy03','pounce',-50,.51,1.44,63],['enemy09','slash',-35,.51,.87,46,'1-2'],
 ['beast04','attack',25,.62,.91,58,'4-2']
];
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 for(const flag of (probe?[0]:(process.env.SIDE?[+process.env.SIDE]:[0,1]))){
 let prev='',page,f;
 for(const [id,name,angle,y,zoom,n,stage='1-1'] of list){
 const label=id+'-'+name;
 if(process.env.FILTER&&!new RegExp(process.env.FILTER).test(label))continue;
 if(prev!==stage){
 if(page)await page.close();
 page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:693},deviceScaleFactor:1,serviceWorkers:'block'});
 page.on('pageerror',e=>console.error(e.message));
 await page.addInitScript(()=>{let seed=27331;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
 await page.route('**/data/asset-list.js*',r=>r.fulfill({contentType:'application/javascript',body:'globalThis.EW_ASSETS={};'}));
 await page.goto(base+'/index.html?dev=all&stage='+stage+'&lang=zh-Hant&handheld=1&maze=0&rig4='+flag,{waitUntil:'domcontentloaded'});
 f=await(await page.waitForSelector('#ew-h5')).contentFrame();
 await f.waitForFunction(()=>window.__game?.stage?.id&&document.documentElement.dataset.ready,null,{timeout:240000});
 console.log('stage',await f.evaluate(()=>{const g=__game;g.paused=true;g.phase='capture';g.input.reset();window.requestAnimationFrame=()=>0;window.startPosition=[g.party.active.x,g.party.active.z];return [g.stage.id,location.search]}));
 prev=stage;
 }
 const dir=__dirname+'/'+(probe?'test':'clips')+'/'+label+'/'+flag;fs.mkdirSync(dir,{recursive:true});
 try{
 const info=await f.evaluate(async({id,name,angle,y,zoom,n,probe})=>{
 const g=__game,p=g.party,s=g.stage,r=g.renderer,dt=1/60,T=await import('three'),[x,z]=startPosition;
 r.setPixelRatio(1);r.setSize(probe?240:500,probe?240:500,false);
 let target,step,clean,track,fixture;
 const wait=async test=>{for(let i=0;i<150;i++){if(test())return;await new Promise(resolve=>setTimeout(resolve,50))}throw Error('loading '+id)};
 if(/^(enemy|miniboss|beast)/.test(id)){
 for(const h of p.heroes)h.mesh.visible=false;
 const foe=s.spawnNow(id,x,z);foe.face={x:0,z:1};foe.bar.visible=false;
 await wait(()=>foe.sculpt||foe.mesh.userData.enemyArt3D);
 const a=foe.mesh.userData.enemyArt3D;
 target=foe.sculpt?.root||a.model;
 foe.sync(0);foe.atk=foe.def.attacks?.find(o=>!o.projectile)||{id:name};
 step=i=>{if(name==='move')foe.z+=dt*2.2;
 else{foe.state='windup';foe.w=.72;foe.t=Math.max(0,foe.w-i*dt);if(i>=43){foe.state='recover';foe.t=(foe.atk.recover||.5)-(i-43)*dt}}
 foe.sync(dt)};
 track=()=>[foe.x,foe.z];fixture=()=>[a?.name,target.name,foe.atk?.id];clean=()=>foe.mesh.visible=false;
 }else if(name==='run'){
 const form=p.form;form.warm(id);await wait(()=>form.bodies.get(id)?.ready);
 const body=form.bodies.get(id);
 for(const h of p.heroes)h.mesh.visible=false;
 form.hero={vx:0,vz:3};target=body.root;target.position.set(x,0,z);target.visible=true;
 step=()=>form.animate(body,dt);fixture=()=>[body.now];clean=()=>{target.visible=false;form.hero=null};
 }else{
 const {routes,cue,tick}=await import('./review/ew-audit/motion/motion.js');
 const h=p.heroes.find(o=>o.id===id)||p.join(id,p.active.id);await g.dressHero(h,s);
 p.reset(x,z);p.idx=p.heroes.indexOf(h);for(const m of p.heroes)m.mesh.visible=m===h;p.syncMesh();h.mesh.rotation.y=0;
 const actor={hero:h,party:p},a=h.mesh.userData.artHero;target=a.model;
 cue(actor,{});for(let i=0;i<20;i++)tick(actor,dt);
 const e=routes(h.def).find(o=>o.cue?.name===name);cue(actor,e);tick(actor,0);
 step=i=>{if(i===Math.round(e.cue.sec*60))cue(actor,{});tick(actor,dt)};fixture=()=>[a.current.getClip().name,e.label];clean=()=>{cue(actor,{});h.mesh.visible=false};
 }
 g.scene.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(target,true),height=box.max.y-box.min.y,cam=new T.PerspectiveCamera(30,1,.04,150);
 const frames=[],dist=height*zoom/2/Math.tan(Math.PI/12),ang=angle*Math.PI/180;
 for(let i=0;i<n;i++){
 step(i);if(!probe&&i%2)continue;if(probe&&![0,9,15,25,37].includes(i))continue;
 const [px,pz]=track?.()||[x,z],at=new T.Vector3(px,box.min.y+height*y,pz+(id==='beast04'?.23*height:0));
 cam.position.set(Math.sin(ang),.18,Math.cos(ang)).normalize().multiplyScalar(dist).add(at);cam.lookAt(at);
 r.render(g.scene,cam);frames.push([probe?i:i/2,r.domElement.toDataURL('image/jpeg',.96).split(',')[1]]);
 }
 const meta={height,x,z,center:box.getCenter(new T.Vector3()).toArray(),fixture:fixture()};clean();return {frames,meta};
 },{id,name,angle,y,zoom,n,probe});
 console.log(label,flag,JSON.stringify(info.meta));
 for(const [j,val] of info.frames)fs.writeFileSync(dir+'/'+String(j).padStart(4,'0')+'.jpg',Buffer.from(val,'base64'));
 }catch(e){console.error(label,e.message);if(!probe)throw e}
 }
 if(page)await page.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
