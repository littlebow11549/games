// SceneQA-1, VIS02. Run inside 05_skybound_riders with SR_OUT set to
// the freshly initialized free-camera review folder. No network or score claims.
const {launch,newPage,out,origin}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const geographic=!!process.env.SR_GEO;
const build=process.env.SR_BUILD||(geographic?'SR-06.2':'R4.3'),quality=process.env.SR_QUALITY||'medium';
const write=(file,data)=>fs.writeFileSync(path.join(out,file),data);
(async()=>{
 const b=await launch(),records=[];
 try{
   const {page,errors}=await newPage(b,768,432);
   page.setDefaultTimeout(200000);
   await page.goto(origin+'05_skybound_riders/flight/?dev=all&from=high&lang=zh-Hant&view=first&quality='+quality+(geographic?'&map=streets':''));
   await page.waitForFunction(()=>window.srAir?.phase==='ready');
   await page.evaluate(()=>{srAir.freeze();srAir.settings.audio=false;srAir.session.options.reduced=false;srAir.settings.reduced=false;srAir.start();});
   const shots=['鏡位,位置,相對朝向,XYZ,俯仰角,垂直FOV,繪圖尺寸,光照時間,核定圖,實拍圖,失敗項'];
   for(let z=0;z<3;z++){
     await page.evaluate(z=>{
       const s=srAir.session,{f,chase,world}=s;
       srAir.pause();srAir.select(z===1?1:0,false);srAir.start();
       if(z===1)srAir.step(5.61,null,false);
       if(z===2){
         f.x=world.radius-80;f.z=0;f.y=Math.max(950,world.heightAt(f.x,0)+400);
         f.pitch=-.156;f.alt=f.y-f.ground();
       }
       f.roll=0;f.turn=0;f.yaw=0;f.track=0;
       chase.reset=true;chase.heading=0;chase.bank=0;chase.pitch=f.pitch;
       for(let i=0;i<6;i++)world.update({time:f.time,x:f.x,y:f.y,z:f.z,camera:s.camera,dt:0,reduced:false});
     },z);
     for(let j=0;j<8;j++){
       const k='K'+String(z*8+j+1).padStart(2,'0'),zone=['高空出發','101 近側','東側邊界'][z];
       const [data,obs]=await page.evaluate(j=>{
         const {f,chase,camera,review,world}=srAir.session;
         f.yaw=f.track=chase.heading=j*Math.PI/4;
         chase.reset=true;srAir.paint(0);
         const r=review.renderer,gl=r.getContext(),p=camera.position,dir=camera.getWorldDirection(new review.THREE.Vector3());
         return [r.domElement.toDataURL('image/png').split(',')[1],{position:p.toArray(),direction:dir.toArray(),
           pitch:Math.asin(dir.y)*180/Math.PI,fov:camera.fov,clock:f.time,origin:[f.x,f.y,f.z],alt:f.alt,seed:srAir.session.options.seed,
           size:[gl.drawingBufferWidth,gl.drawingBufferHeight],triangles:r.info.render.triangles,calls:r.info.render.calls,
           contact:world.probe(f.x,f.y,f.z,1.6)?.kind||null,gl:gl.getError(),hud:false}];
       },j);
       assert.equal(obs.gl,0,k);assert.equal(obs.contact,null,k);assert(obs.alt>1.6);
       assert.deepEqual(errors,[]);
       write(k+'.png',Buffer.from(data,'base64'));
       records.push({id:k,zone,yaw:j*45,...obs});
       shots.push([k,zone,j*45,obs.position.map(v=>v.toFixed(2)).join(' '),obs.pitch.toFixed(3),obs.fov.toFixed(3),
         obs.size.join('×'),'固定夕照 '+obs.clock.toFixed(3)+'s','待核定',k+'.png',''].join(','));
       console.log(k,zone,obs.triangles,obs.calls);
     }
   }
   write('shots.csv','\ufeff'+shots.join('\n')+'\n');
   write('frames.json',JSON.stringify({build,quality,renderer:'Chromium WebGL 2 software',physical:false,geographic,records},null,2)+'\n');
   assert.equal(records.length,24);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
