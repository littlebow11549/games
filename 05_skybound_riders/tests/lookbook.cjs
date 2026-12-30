// The actual skinned flight mesh in a small neutral studio. No portrait sprites.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,616,720);
  await p.goto(origin+'05_skybound_riders/?dev=all');
  await p.locator('.title-stack').waitFor();
  const ids=process.argv.length>2?process.argv.slice(2):['blade','angel','pilot','psy','armor'];
  const views=(process.env.SR_VIEWS||'angle rear face').split(' ');
  await p.evaluate(async ()=>{
    const T=await import('./vendor/three/three.module.js');
    const riders=await import('./js/riders/index.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(innerWidth,innerHeight);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,innerWidth/innerHeight,.012,45);
    scene.background=new T.Color(0x243445);
    const top=new T.HemisphereLight(0xe1ecff,0xffc2a0,1.54);
    const key=new T.DirectionalLight(0xffe2bc,2.25);
    key.position.set(-3,4,-4.4);
    const rim=new T.DirectionalLight(0xb6d9ff,2.45);
    rim.position.set(4.2,3.1,4.5);
    scene.add(top,key,rim);
    let actor;
    window.studio=async(id,quality,views)=>{
      if(actor)actor.dispose();
      actor=riders.createRider(id,quality);
      if(actor.ready)await actor.ready;
      scene.add(actor.root);
      const wide=id==='angel'||id==='pilot';
      const results=[];
      for(const view of views){
        const idle=['face','front','side','hair'].includes(view);
        const skill=view==='skill';
        const props={time:2.27,dt:1/30,speed:idle?0:skill?360:145,turn:skill?.82:0,pitch:skill?-.32:0,boost:+skill,skill:+skill,hit:0,idle,takeoff:idle?0:1,reduced:false};
        actor.update(props);actor.root.updateMatrixWorld(true);
        let target=new T.Vector3();
        const distance=wide?10.2:id==='blade'?5.46:4.5;
        let offset=new T.Vector3(.57,.31,-1).normalize().multiplyScalar(distance);
        if(view==='rear')offset.set(0,.237*distance,distance);
        if(view==='skill')offset.set(-.37*distance,.3*distance,distance);
        if(view==='side')offset.set(wide?7.5:5,.24,0);
        if(view==='front')offset.set(0,.32,-distance);
        if(view==='detail')offset.set(-.46,.58,2.04);
        if(view==='face'||view==='hair'){
          actor.root.getObjectByName('Head').getWorldPosition(target);
          if(view==='face')offset.set(-.16,.053,-.669);
          else offset.set(.268,.151,.82);
        }
        cam.position.copy(target).add(offset);cam.lookAt(target);
        renderer.render(scene,cam);
        results.push({id,quality,view,png:renderer.domElement.toDataURL(),...renderer.info.render,error:renderer.getContext().getError()});
      }
      return results;
    };
  });
  for(const id of ids){
    const pictures=await p.evaluate(args=>window.studio(...args),[id,process.env.SR_QUALITY||'medium',views]);
    for(const {png,view,quality,triangles,calls,error} of pictures){
      fs.writeFileSync(out+'/'+id+'-'+quality+'-'+view+'.png',Buffer.from(png.split(',')[1],'base64'));
      assert.equal(error,0);assert(triangles>0&&calls<=2);
      if(view===views[0])console.log(id,quality,triangles,calls);
    }
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
