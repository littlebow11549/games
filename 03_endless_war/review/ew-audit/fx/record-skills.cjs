// 在 1-1 的實際廣場上觸發原生施法與結算，保留角色、敵人及場地材質，不錄製 DOM 疊圖。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{open,encode}=require('./record.cjs');
async function run(){
 const dir=process.argv[2];fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--mute-audio']});
 try{
 const f=await open(browser,'1-1');
 const ids=process.argv.slice(3);
 for(const id of ids.length?ids:['weiyan','shenting','baizhi','shipo','yueli','hailan']){
 try{
 const fps=10;
 const {frames,rig}=await f.evaluate(async({id,fps})=>{
  const {tickHero}=await import('./js/world/stage11-art.js');
  const g=__game,p=g.party,s=g.stage,r=s.map.byId.plaza,x=r.cx,z=r.cz+3;
  p.form?.stop();g.renderer.shadowMap.autoUpdate=false;g.renderer.shadowMap.needsUpdate=true;
  const h=p.pool.get(id)??p.createHero(id);
  p.pool.set(id,h);p.heroes.forEach(o=>o.mesh.visible=false);p.heroes=[h,...p.heroes.filter(o=>o.id!==id).slice(0,2)];p.idx=0;
  g.fx.clear();p.rock?.stop();p.freshen(h,x,z);p.place(x,z);h.mesh.visible=true;
  if(!h.mesh.userData.artHero?.on)await g.dressHero(h,s);
  g.fx.ink?.warmCircles?.([id]);h.face={x:0,z:-1};p.syncMesh();s.current=r;
  g.camRig.snap(x,z);g.sun.position.set(x-8,16,z+6);g.sun.target.position.set(x,0,z);
  window.targets??=[[-2,-2.7],[0,-4.1],[2,-2.7]].map(([a,b])=>s.spawnNow('enemy01',x+a,z+b));
  for(const f of targets){f.hp=10000;f.sync?.(0)}
  g.meter=100;p.tryUlt(false);
  if(!p.cast)throw Error('無法施法 '+id);
  const frames=[],dt=1/fps,steps=Math.ceil((p.cast.t+1.2)*fps);
  for(let i=0;i<steps;i++){
   s.time=g.time=i*dt;
   if(p.cast&&(p.cast.t-=dt)<=0){const c=p.cast;p.cast=null;p.finishUlt(c)}
   p.syncMesh(dt);tickHero(h,p,dt);s.roomArtMixer?.update(dt);s.scenery?.update?.(dt);
   p.form.update(dt);g.fx.ultimates?.update(h,dt);g.fx.update(dt,h);
   g.renderer.render(g.scene,g.camera);
   frames.push(g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  return {frames,rig:!!h.mesh.userData.artHero?.on};
 },{id,fps});
 encode(path.join(dir,'skill-'+id+'.mp4'),frames,fps);
 console.log(id,rig,new Set(frames).size,Date.now());
 }catch(e){console.error(e.message.slice(0,430))}
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
