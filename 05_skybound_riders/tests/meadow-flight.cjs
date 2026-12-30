// Use the shipped session and the normal chase/eye cameras. SR_TREE may
// also be an unmodified checkout. SR_OUT receives unedited WebGL frames,
// poses and timings. Run each browser alone on a shared machine.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const tree=path.resolve(process.env.SR_TREE||path.join(__dirname,'..'));
const {launch,newPage,origin,out}=require(path.join(tree,'tests/browser.cjs'));
const quality=process.env.SR_QUALITY||'low';
const [width,height]=(process.env.SR_SIZE||'390x844').split('x').map(Number);
const packs=process.argv.slice(2);if(!packs.length)packs.push('flight','angles');
const root={x:442,z:14004,y:42.29,yaw:-.305,pitch:-.04,speed:78,throttle:78};
const headingStops=[
  [485.731,14150,6.25,'third',-.12],
  [389.4,13828,3.1,'first',-.13],
  [446.8,13920,26,'head',-.32]
];
// 30 Hz input, 90 Hz flight solver. Record actual continuity, not repeated
// teleportation. The fixed steering is shared with the earlier release reel.
function stick(t){
  return {pitch:t<2.2?-.019:t<3.07?-.065:t<3.87?-.021:.35,throttle:t>3.2?1:0,
    turn:t<.44?.064:t<.94?-.072:t<1.49?0:t<1.81?-.056:t<2.21?.067:0};
}
(async()=>{
 const browser=await launch();
 try{
  const {page,errors,snap}=await newPage(browser,width,height,true);
  page.setDefaultTimeout(420000);
  page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
  await page.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
  await page.locator('.title-stack').waitFor();
  const info=await page.evaluate(async quality=>{
    const qa=srReview;qa.freeze();qa.state.settings.audio=false;
    await qa.fly({quality,zone:'grove',map:'wild',id:'blade',view:'third',mode:'free',reduced:false});
    const s=qa.session;
    if(!s)throw Error('No flight, '+document.querySelector('#menu').innerText);
    const r=s.review.renderer,gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    const pixel=new Uint8Array(4);
    qa.step(2.44,{},false);
    window.pose=([x,z,y,view,pitch,yaw])=>{
      const f=s.f;
      s.options.view=view;f.time=5;f.takeoff=1;
      f.vertical=f.boost=f.hit=f.boom=f.turn=f.roll=0;
      qa.seek({x,z,y:y+s.world.heightAt(x,z),yaw,pitch,speed:89,throttle:89});
      const dt=1/30;
      s.world.update({x:x-dt*89*Math.sin(yaw),z:z+dt*89*Math.cos(yaw),y:f.y,
        time:f.time-dt,camera:s.camera,dt,reduced:false});
    };
    window.capture=({name,control,save})=>{
      const begin=performance.now();
      if(control)qa.step(1/30,control);else qa.draw();
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      const ms=performance.now()-begin;
      const f=s.f,c=s.camera;
      const size=[gl.drawingBufferWidth,gl.drawingBufferHeight];
      return {name,ms,view:s.options.view,x:f.x,y:f.y,z:f.z,alt:f.alt,yaw:f.yaw,
        pitch:f.pitch,speed:f.speed,hits:f.hits,roll:f.roll,time:f.time,size,
        camera:[...c.position.toArray(),...c.quaternion.toArray(),c.fov],
        tri:r.info.render.triangles,calls:r.info.render.calls,...r.info.memory,
        gl:gl.getError(),png:save?r.domElement.toDataURL().split(',')[1]:null};
    };
    return {seed:s.options.seed,actor:s.rider.body.name,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',
      quality,ratio:devicePixelRatio,area:'grove'};
  },quality);
  assert.equal(info.seed,45291);
  const shots=[];
  const take=async(name,save=true,control=null)=>{
    const {png,...row}=await page.evaluate(o=>window.capture(o),{name,save,control});
    assert.equal(row.gl,0);assert(row.camera.every(Number.isFinite));
    if(save){
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png,'base64'));
      console.log(name,row.view,row.alt.toFixed(2),row.calls,row.tri,row.size.join('x'));
    }
    shots.push(row);
    fs.writeFileSync(path.join(out,'renders.json'),JSON.stringify({info,shots})+'\n');
  };
  if(packs.includes('flight')){
    await page.evaluate(root=>srReview.seek(root),root);
    await take('launch');
    const frames=Number(process.env.SR_MEADOW_FLIGHT||145);
    for(let i=0;i<frames;i++){
      if(i===73)await page.keyboard.press('v');
      await take('flight-'+i,[9,38,71,79,96,119,143].includes(i),stick(i/30));
    }
    assert(shots.every(a=>a.hits===0&&a.alt>=2.49),'unexpected contact');
    if(frames>=80)assert.equal(shots.at(-1).view,'first');
  }
  // Remove temporary pickups and velocity overlays only for isolated
  // material inspection. The preceding flight includes the actual effects.
  await page.evaluate(()=>{
    const s=srReview.session,e=s.encounters;
    e.cargo.length=e.traffic.length=0;e.nextItem=e.nextTraffic=1e8;
    s.scene.getObjectByName('velocity-lines')?.layers.disableAll();
  });
  if(packs.includes('angles')||packs.includes('compass')){
    const compass=packs.includes('compass');
    for(const [i,p] of headingStops.entries()){
      const headings=compass?[0,1,2,3,4,5,6,7]:[[0,3],[0,4],[0,6]][i];
      for(const h of headings){
        await page.evaluate(p=>window.pose(p),[...p,-.3+h*Math.PI/4]);
        await take('site-'+i+'-'+h);
      }
    }
  }
  if(packs.includes('turn')){
    for(const [w,h] of [[320,568],[844,390],[390,844]]){
      await page.setViewportSize({width:w,height:h});await page.waitForTimeout(180);
      await page.evaluate(()=>window.pose([402.53,13858,3.18,'third',-.12,-.23]));
      await take('turn-'+w);
      assert(Math.abs(shots.at(-1).size[0]/shots.at(-1).size[1]-w/h)<.02);
      if(process.env.SR_HUD)await snap('hud-'+w);
    }
  }
  if(packs.includes('study')){
    await page.evaluate(()=>{
      window.pose([431,13973,2.77,'third',-.12,-.31]);
      const s=srReview.session;
      window.specimens=[...new Set(['meadow-grasses','wild-grasses','Poppy banks','lupine','field-poppies',
        'branches-0','branches-1','stands-0','stands-1','bark'].map(name=>s.scene.getObjectByName(name)?.material).filter(Boolean))];
    });
    await take('study');
    await page.evaluate(()=>{
      for(const [i,m] of window.specimens.entries()){
        const original=m.onBeforeCompile.bind(m);
        m.customProgramCacheKey=()=> 'study-'+i;
        m.onBeforeCompile=(shader,r)=>{
          original(shader,r);
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
            'outgoingLight=vec3(.046+dot(outgoingLight,vec3(.2126,.7152,.0722)));\n#include <opaque_fragment>');
        };
        m.needsUpdate=true;
      }
    });
    await take('grey');
    await page.evaluate(()=>{for(const m of window.specimens)m.wireframe=true;});
    await take('wire');
  }
  assert.deepEqual(errors,[]);
  console.log('ok',shots.length,info.gpu);
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
