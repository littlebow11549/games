// Production launch, same observer and weather on each side. Includes a
// near-bank passage and crossing the authored grid in both directions.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {launch,newPage,origin,out}=require(path.resolve(process.env.SR_TREE||path.join(__dirname,'..'),'tests/browser.cjs'));
const width=+(process.env.SR_W||390),height=+(process.env.SR_H||844);
const maps=process.argv.slice(2);if(!maps.length)maps.push('taipei','tokyo','shanghai','wild');
const scan=process.env.SR_HOLD==='1',trial=process.env.SR_ALTITUDES?.split(',').map(Number)||[604,865,1080,1410,1710,2170,2560,3260,4700,5700];
(async()=>{
 const browser=await launch(),total=[];
 try{
   for(const map of maps){
    const {page,errors}=await newPage(browser,width,height,true);
    page.setDefaultTimeout(280000);
    page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(-580))});
    await page.goto(origin+'05_skybound_riders/?map=streets&dev=all&lang=zh-Hant');
    await page.locator('.title-stack').waitFor();
    const key=map==='wild'?process.env.SR_ZONE||'isles':map;
    const opt={map,id:process.env.SR_ID||'blade',zone:key,mode:'free',departure:0,view:process.env.SR_VIEW||'third',quality:process.env.SR_QUALITY||'low',reduced:false};
    const info=await page.evaluate(async opt=>{
      const api=srReview;
      api.freeze();api.state.settings.audio=false;
      await api.fly(opt);
      const s=api.session;
      if(!s)throw Error('Launch failed');
      const {scene,renderer:r}=s.review,gl=r.getContext();
      const pix=new Uint8Array(4),fence=()=>gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
      api.step(2.52,{},false);
      const air=scene.getObjectByName('drifting-cumulus');
      let links=0;
      const link=gl.linkProgram.bind(gl);
      gl.linkProgram=(...a)=>{links++;return link(...a)};
      const entry={x:s.f.x,z:s.f.z,yaw:s.f.yaw};
      window.shot=({y,scan,k,off})=>{
        const pose={...entry,y,pitch:y>1900?-.275:y>820?-.149:-.09,speed:125,throttle:125};
        if(scan){
          Object.assign(pose,{x:1389.99+(.02*(k%2)),z:1390.01-(.02*(k%2)),yaw:-.95});
        }
        api.seek(pose);
        api.draw();fence();
        const glErr=gl.getError(),seen=air?.visible,nums=[r.info.render.calls,r.info.render.triangles];
        const base64=()=>r.domElement.toDataURL().split(',')[1];
        const on=base64();
        let bare;
        if(off&&seen){air.visible=false;r.render(scene,s.camera);fence();bare=base64();air.visible=true;}
        return {row:{k,y,pose,glErr,nums,seen:!!seen,links,camera:s.camera.position.toArray(),angle:s.camera.quaternion.toArray()},on,bare};
      };
      return {hasVolume:!!air,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],spawn:entry};
    },opt);
    assert.deepEqual(errors,[]);
    const records=[];
    for(const [k,y] of trial.entries()){
      const {row,on,bare}=await page.evaluate(x=>shot(x),{y,k,scan,off:!!process.env.SR_OFF});
      assert.equal(row.glErr,0);assert.deepEqual(errors,[]);
      assert(row.nums[1]>3000);
      const name=path.join(out,key+'-'+(scan?k:y));
      fs.writeFileSync(name+'.png',Buffer.from(on,'base64'));
      if(bare)fs.writeFileSync(name+'-off.png',Buffer.from(bare,'base64'));
      records.push(row);
    }
    total.push({key,opt,info,records});
    console.log(key,info.size,records.length,'links',records.at(-1).links,'clouds',records.filter(e=>e.seen).length);
    fs.writeFileSync(path.join(out,'altitude.json'),JSON.stringify(total,null,2));
    await page.context().close();
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
