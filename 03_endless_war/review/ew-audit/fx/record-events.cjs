// 鏡門、編鐘、深水回退、涉水轉場及潮鐘連鎖。只在測試頁定位角色、略過等待，呼叫原版關卡與戰鬥函式。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{open,encode}=require('./record.cjs');
const plans={'6-1':['frag1','boss'],'2-2':['wakes','bell'],'2-1':['bank','sluice']};
async function clip(frame,key,out){
 const fps=10;
 const {frames,evidence}=await frame.evaluate(async({key,fps})=>{
  const {tickHero}=await import('./js/world/stage11-art.js');
  const g=__game,s=g.stage,p=g.party,h=p.active,T=s.tides;
  g.renderer.setSize(352,220,false);g.renderer.shadowMap.autoUpdate=false;g.renderer.shadowMap.needsUpdate=true;
  const which={wakes:'atrium',bell:'tidehall',bank:'harbor'}[key]??key;
  const r=s.current=s.map.byId[which],gate=s.map.links.find(l=>l.oneWay&&l.a==='study');
  const frames=[],evidence=[],dt=1/fps,boss=key==='boss',portal=key==='frag1';
  const point=portal?gate.pb:({wakes:{x:40,z:19.8},bell:{x:40,z:56},bank:{x:54,z:132},sluice:{x:24,z:71}})[key]??{x:r.cx,z:r.cz};
  const x=point.x,z=point.z;
  g.fx.clear();s.sealed=null;
  p.place(x,z+(boss?4:1));h.face={x:0,z:-1};
  if(portal)s.grant('lens');
  if(key==='bell'||key==='sluice')g.input.held=k=>k==='interact';
  s.time=g.time=0;
  const foe=boss?s.spawnNow('beast06',x,z-1):null;
  if(foe){foe.sync(0);foe.begin(foe.def.attacks.find(a=>a.id==='dijiang_bell'));evidence.push(foe.atk.id)}
  g.sun.position.set(x-8,16,z+6);g.sun.target.position.set(x,0,z);
  const look=(a,b,d)=>{g.camera.position.set(a,d,b+d*.8);g.camera.lookAt(a,0,b)};
  for(let j=0;j<(key==='wakes'?34:24);j++){
   const t=j*dt;s.time=g.time=t;
   if(portal){
    if(j===0)p.place(gate.pa.x,gate.pa.z+3.1);
    if(j<6){h.z=gate.pa.z+3.1-.35*j;h.artSpeed=2}
    if(j===6){h.z=gate.pa.z+.95;h.artSpeed=0}
   }else if(key==='wakes'){
    if(j===0){T.enter(r);p.place(40,17.4)}
    if(j===17){s.current=s.map.byId.tidehall;T.enter(s.current);p.place(40,48.5);g.renderer.shadowMap.needsUpdate=true}
    h.z+=.42;h.artSpeed=4;h.face={x:0,z:1};
    if(j===0||j===15||j===17||j===33)evidence.push([s.current.id,h.z,T.speed(h)]);
   }else if(key==='bank'){
    if(j===0){T.enter(r);p.place(50.8,132)}
    if(j<=12){h.x+=.29;h.artSpeed=2.9;h.face={x:1,z:0}}else h.artSpeed=0;
    T.water(h);if(j===0||j===10||j===16)evidence.push([h.x,h.z]);
   }else if(key==='sluice'){
    if(j===0||j===8)evidence.push([T.wet(0),T.wet(3)]);
    if(j===6)T.operate(T.data.controls.sluice.sec,r,T.data.controls.sluice);
    if(j===14){s.current=s.map.byId.canal;T.enter(s.current);p.place(24,104);g.renderer.shadowMap.needsUpdate=true}
   }else if(key==='bell'&&[3,10,17].includes(j)){
    const c=T.data.controls.tidehall;
    T.operate(c.sec,r,c);evidence.push([T.steps.tidehall,T.waterSpan(1)]);
   }
   foe?.update(dt);p.syncMesh(dt);tickHero(h,p,dt);
   s.scenery?.update?.(dt);T?.art?.update?.(dt);g.fx.update(dt,h);
   if(portal){if(j===0||j===9)evidence.push([h.x,h.z]);look(h.x,h.z-1.3,8.6)}
   else if(key==='wakes')look(h.x,h.z,5.4);
   else if(key==='sluice')look(h.x,h.z-.5,9.8);
   else if(key==='bank')look(53.7,z,6.4);
   else look(x,z,boss?15.4:16);
   g.renderer.render(g.scene,g.camera);
   frames.push(g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  return {frames,evidence};
 },{key,fps});
 encode(path.join(out,'event-'+key+'.mp4'),frames,fps);
 console.log(key,JSON.stringify(evidence),new Set(frames).size,Date.now());
}
async function run(){
 const dir=process.argv[2];fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--mute-audio']});
 try{
  for(const id of process.argv.slice(3)){
   try{
    const f=await open(browser,id);
    for(const key of plans[id].filter(k=>!process.env.EVENT||process.env.EVENT===k))try{await clip(f,key,dir)}catch(e){console.log(key,e.message.slice(0,300))}
   }finally{for(const c of browser.contexts())await c.close()}
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
