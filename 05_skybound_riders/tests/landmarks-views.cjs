// Real street scenes in Chromium with a fixed review camera. These captures
// document geometry and lighting, not player flight performance or touch input.
// From 05_skybound_riders with Playwright available:
// SR_OUT=/tmp/riders-landmarks node tests/landmarks-views.cjs
// Optional key filter, e.g. node tests/landmarks-views.cjs swfc tokyoTower coast
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {launch,newPage,origin,out}=require('./browser.cjs');
const quality=process.env.SR_QUALITY||'medium';
const filter=process.argv.slice(2);
const cameras={
  shanghai:[
    ['pearl',90,258,-568,0,227,0],['swfc',111,432,162,0,441,0],
    ['bund',112,70,200,20,33,-14],['nanpu',108,104,364,0,61,0],
    ['waibaidu',12,19,83,0,9,0]
  ],
  tokyo:[
    ['tokyoTower',64,167,348,0,153,0],['skytree',269,410,644,0,335,0],
    ['rainbow',112,118,488,0,47,0],['sensoji',23,24,59,0,13,0],
    ['station',-24,113,166,-11,17,0],['shinjuku',134,151,256,0,127,0]
  ],
  hollywood:[
    ['sign',12,17,108,0,4,0],['coast',54,58,235,-34,10,0],
    ['observatory',31,34,-78,0,11,0],['bowl',2,77,94,0,1,0],
    ['cinema',6,11,50,0,9,19]
  ]
};

(async()=>{
  const browser=await launch(),records=[];
  try{
    const {page,errors}=await newPage(browser,724,420);
    page.setDefaultTimeout(240000);
    await page.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant&view=first');
    await page.locator('.title-stack').waitFor();
    await page.evaluate(()=>{
      srReview.freeze();
      srReview.state.settings.audio=false;
      srReview.state.settings.voice=false;
    });
    for(const [map,list] of Object.entries(cameras)){
      const shots=list.filter(([key])=>!filter.length||filter.includes(key));
      if(!shots.length)continue;
      await page.evaluate(async ({map,quality})=>{
        await srReview.fly({map,id:'blade',mode:'free',departure:0,view:'first',quality,reduced:true});
        if(!srReview.session?.options.mapped)throw Error('Missing mapped '+map);
        srReview.session.resize(724,420);
      },{map,quality});
      for(const pose of shots){
        const result=await page.evaluate(([key,u,h,v,a,b,c])=>{
          const s=srReview.session,{camera,world,review:{THREE,renderer},rider,arms,f}=s;
          const mesh=world.root.children.find(o=>o.userData.landmark===key);
          if(!mesh)throw Error('Landmark missing '+key);
          const point=(x,y,z)=>mesh.localToWorld(new THREE.Vector3(x,y,z));
          const eye=point(u,h,v),target=point(a,b,c),dir=target.clone().sub(eye).normalize();
          const yaw=Math.atan2(dir.x,-dir.z),pitch=Math.asin(dir.y);
          srReview.seek({x:eye.x,y:eye.y,z:eye.z,yaw,pitch,roll:0,turn:0,speed:75});
          f.time=4.5;
          // Leave the production world, water pass, sky and materials in place.
          const previous=s.chase.update,view=s.chase.view;
          s.chase.update=()=>{
            s.chase.view='review';
            rider.root.visible=false;arms.root.visible=false;
            camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(target);
            camera.fov=52;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
          };
          try{
            s.chase.update();
            for(let i=0;i<4;i++){
              world.update({time:f.time,x:eye.x,y:eye.y,z:eye.z,camera,reduced:true,dt:0});
            }
            s.draw(0);
            return {key,eye:eye.toArray(),target:target.toArray(),fov:camera.fov,
              gl:renderer.getContext().getError(),contact:world.probe(eye.x,eye.y,eye.z,1.5),
              triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
              png:renderer.domElement.toDataURL('image/png').split(',')[1]};
          }finally{
            s.chase.update=previous;s.chase.view=view;
          }
        },pose);
        const {png,...record}=result;
        const file='landmark-'+quality+'-'+map+'-'+record.key+'.png';
        fs.writeFileSync(path.join(out,file),Buffer.from(png,'base64'));
        assert.equal(record.gl,0,file+' WebGL');assert.equal(record.contact,null,file+' camera collision');
        assert.deepEqual(errors,[],file);
        records.push({...record,map,file});
        console.log(file,record.triangles,record.calls);
      }
    }
    assert(records.length>0,'No matching camera key');
    fs.writeFileSync(path.join(out,'landmarks-'+quality+'.json'),
      JSON.stringify({quality,credit:'© OpenStreetMap contributors · ODbL 1.0',records},null,2)+'\n');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
