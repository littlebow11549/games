// VIS02: actual player camera. Compare unfiltered geometry with the live
// index ranges for each Taipei departure, orientation and 45-degree heading.
const {launch,newPage,origin,out}=require('./browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const quality=process.env.SR_QUALITY||'low',view=process.env.SR_VIEW||'third';
(async()=>{
 const browser=await launch();
 try{
  const {page:p,errors,snap}=await newPage(browser,390,844,true);
  p.setDefaultTimeout(150000);
  await p.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant&map=streets');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async({quality,view})=>{
    const qa=srReview;qa.freeze();qa.state.settings.audio=false;
    await qa.fly({id:'blade',map:'taipei',mode:'free',quality,view,reduced:false});
    const s=qa.session,{world,scene,camera,f,chase,review:{renderer}}=s;
    const {depart}=await import('./js/soar.js');
    const gl=renderer.getContext();
    const floor=scene.getObjectByName('Taipei basin · continuous terrain').geometry;
    world.update({x:f.x,z:f.z});
    const total=floor.index.array.slice();
    const render=()=>{
      renderer.info.reset();
      renderer.render(scene,camera);
      const {drawingBufferWidth:w,drawingBufferHeight:h}=gl;
      const pixels=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return {pixels,tris:renderer.info.render.triangles,calls:renderer.info.render.calls};
    };
    function replace(data,len){
      floor.index.array.set(data);floor.index.clearUpdateRanges();
      floor.index.needsUpdate=true;
      floor.setDrawRange(0,len);
    }
    window.take=(location,bearing)=>{
      depart(s,location);
      const heading=f.yaw+bearing*Math.PI/180;
      qa.seek({yaw:heading});
      chase.bank=0;
      qa.draw();
      const before=render();
      const partial=floor.index.array.slice(),n=floor.drawRange.count;
      world.update({time:f.time,x:f.x,z:f.z,reduced:false});
      replace(total,total.length);
      const uncut=render();
      world.update({time:f.time,x:f.x,z:f.z,camera,reduced:false});
      replace(partial,n);
      let changed=0,max=0;
      for(let i=0;i<uncut.pixels.length;i+=4){
        const diff=Math.max(...[0,1,2].map(j=>Math.abs(uncut.pixels[i+j]-before.pixels[i+j])));
        if(diff>0){changed++;max=Math.max(diff,max);}
      }
      renderer.render(scene,camera);
      return {location,bearing,width:innerWidth,height:innerHeight,position:camera.position.toArray(),pitch:f.pitch,fov:camera.fov,time:f.time,
        changed,max,original:total.length/3,visible:n/3,originalTriangles:uncut.tris,triangles:before.tris,calls:before.calls,error:gl.getError()};
    };
  },{quality,view});
  const rows=[];
  for(const w of (process.env.SR_WIDTHS||'390 844').split(' ').map(Number)){
   const h=w===390?844:390;
   await p.setViewportSize({width:w,height:h});await p.waitForFunction(a=>Math.abs(srReview.session.camera.aspect-a)<.00001,w/h);
   for(let i=0;i<3;i++)for(let yaw=0;yaw<360;yaw+=45){
    const r=await p.evaluate(([i,deg])=>take(i,deg),[i,yaw]);
    r.capture=`taipei-${quality}-${view}-${w}-${i}-${yaw}`;
    if(!process.env.SR_FAST||r.changed)await snap(r.capture);
    rows.push(r);
    fs.writeFileSync(`${out}/sightlines-${quality}-${view}.json`,JSON.stringify(rows,null,2));
    console.log(w,i,yaw,r.original,r.visible,'pixels',r.changed,'error',r.error);
    assert.equal(r.error,0);assert.equal(r.changed,0);
   }
  }
  assert.deepEqual(errors,[]);console.log(rows.length,'views matched');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
