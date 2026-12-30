// Compare the actual flight canvas at identical metre coordinates.
// SR_TREE points to an untouched second checkout for a baseline.
// The optional SR_HUD also includes one full game screenshot per angle.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const tree=path.resolve(process.env.SR_TREE||path.join(__dirname,'..'));
const {launch,newPage,origin,out}=require(path.join(tree,'tests/browser.cjs'));
const [width,height]=(process.env.SR_SIZE||'390x844').split('x').map(Number);
const quality=process.env.SR_QUALITY||'low',id=process.env.SR_ID||'blade';
const shots={
  bloom:[439,13999,43.21,-.3,-.102],
  blade:[431,13973,42.08,-.31,-.039,'third'],
  sunset:[381,13806,41.44,-.34,-.057],
  start:[485.731,14150,48.1,-.3,-.217],
  hill:[464,14072,74,-.3,-.31,'third'],
  valley:[513,14118,139,-.35,-.36],
  falls:[1383.124,15180,108,Math.PI,-.044],
  beach:[-1535,3100,13.1,-1.14,-.061],
  upper:[1419,15868,122.4,2.68,-.116],
  quiet:[431,13973,42.08,-.31,-.039,'third',0],
  reduced:[431,13973,42.08,-.31,-.039,'third',96,true]
};
const names=process.argv.length>2?process.argv.slice(2):Object.keys(shots);
// Offline check for two runs of this file against otherwise identical
// checkouts. Compare the actual camera, not only the requested flight pose.
function compare(before,after){
  const load=dir=>JSON.parse(fs.readFileSync(path.join(dir,'bloom.json'),'utf8'));
  const png=(dir,name)=>fs.readFileSync(path.join(dir,name+'.png'));
  const others=new Set(['falls','upper','beach']);
  const rows=new Map(load(after).map(row=>[row.name,row]));
  let total=0,oldFaces=0,faces=0;
  for(const a of load(before)){
    const b=rows.get(a.name);
    assert(b,'missing '+a.name);
    for(const key of ['x','y','z','yaw','pitch','speed','time','view','reduced','id','quality',
      'seed','position','rotation','alt','fov','buffer','width','height'])
      assert.deepEqual(b[key],a[key],a.name+' '+key);
    assert.equal(a.gl,0);assert.equal(b.gl,0);
    assert(b.calls<=a.calls+1,a.name+' draw call budget');
    const same=png(before,a.name).equals(png(after,a.name));
    if(others.has(a.name)){
      assert(same,a.name+' changed outside the flower field');
      assert.equal(b.tri,a.tri);
    }else if(!['quiet','reduced'].includes(a.name)){
      assert(!same,a.name+' is unchanged');
      if(a.quality==='low')assert(b.tri<=a.tri*1.05,a.name+' triangle budget');
      total++;oldFaces+=a.tri;faces+=b.tri;
    }
    console.log(a.name,same?'same bytes':'updated',a.calls,b.calls,a.tri,b.tri);
  }
  if(rows.has('reduced'))assert(!rows.get('reduced').counts['wind-petals']);
  if(rows.has('blade'))assert(rows.get('blade').counts['wind-petals']>0);
  if(total)console.log('grove',total,'views',oldFaces,faces,(100*(faces/oldFaces-1)).toFixed(2)+'%');
}
if(names[0]==='--compare')compare(names[1],names[2]);
else (async()=>{
  const browser=await launch();
  try{
    const {page,errors,snap}=await newPage(browser,width,height,true);
    page.setDefaultTimeout(300000);
    page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    page.on('pageerror',e=>console.error(e.stack));
    await page.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
    await page.locator('.title-stack').waitFor();
    await page.evaluate(async options=>{
      const qa=srReview;qa.freeze();qa.state.settings.audio=false;
      await qa.fly(options);
      const s=qa.session;
      if(!s)throw Error(document.querySelector('#menu').innerText);
      const e=s.encounters;
      e.cargo.length=e.traffic.length=0;e.nextItem=e.nextTraffic=1e8;
      s.scene.getObjectByName('velocity-lines')?.layers.disableAll();
      qa.step(2.53,{throttle:0},false);
    },{quality,id,map:'wild',zone:'grove',mode:'free',view:'first',reduced:false});
    const rows=[];
    for(const name of names){
      assert(shots[name],name);
      const [x,z,y,yaw,pitch,view='first',speed=96,reduced=false]=shots[name];
      const time=Number(process.env.SR_TIME||5);
      const pose={x,y,z,yaw,pitch,speed,time,reduced,view};
      const result=await page.evaluate(pose=>{
        const qa=srReview,s=qa.session,f=s.f,r=s.review.renderer,gl=r.getContext();
        s.options.view=pose.view;s.options.reduced=pose.reduced;
        f.time=pose.time;f.takeoff=1;f.vertical=f.boost=f.hit=f.boom=f.roll=f.turn=0;
        qa.seek(pose);
        // Provide the same two world samples used by flight. No picking
        // a new camera or overriding individual shader uniforms.
        const dt=1/30,x=f.x-dt*f.speed*Math.sin(f.yaw),z=f.z+dt*f.speed*Math.cos(f.yaw);
        s.world.update({x,y:f.y,z,time:f.time-dt,reduced:pose.reduced,camera:s.camera,dt});
        qa.draw();
        const counts={},batch=['meadow-grasses','lupine','field-poppies','Poppy banks','wind-petals'];
        s.scene.traverseVisible(m=>{
          if(!batch.includes(m.name))return;
          counts[m.name]=m.geometry.instanceCount??m.count??m.geometry.drawRange.count;
        });
        return {alt:f.alt,position:s.camera.position.toArray(),rotation:s.camera.quaternion.toArray(),
          seed:s.options.seed,counts,fov:s.camera.fov,calls:r.info.render.calls,tri:r.info.render.triangles,
          buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],gl:gl.getError(),
          frame:r.domElement.toDataURL('image/png').split(',')[1]};
      },pose);
      const {frame,...metrics}=result;
      assert.equal(metrics.gl,0);assert(metrics.tri>1e4&&metrics.alt>2.49,name);
      assert(Math.abs(metrics.buffer[0]/metrics.buffer[1]-width/height)<.01,name+' viewport');
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(frame,'base64'));
      if(process.env.SR_HUD)await snap(name+'-hud');
      rows.push({name,quality,id,width,height,...pose,...metrics});
      fs.writeFileSync(path.join(out,'bloom.json'),JSON.stringify(rows,null,2)+'\n');
      console.log(name,metrics.alt.toFixed(2),metrics.tri,metrics.calls,JSON.stringify(metrics.counts));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
