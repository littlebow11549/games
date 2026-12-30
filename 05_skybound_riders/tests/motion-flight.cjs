// Real AR-122 game frames. SR_MOTION_BASE=1 compares the 9df67c9 rider files
// on the same production stage. The visual run stays off the network.
const {launch,newPage,origin,out,root}=require('./browser.cjs');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.SR_MOTION_BASE==='1',folder=out+'/'+(base?'before':'after');
const ids=process.argv.length>2?process.argv.slice(2):['blade','angel','pilot','psy','armor'];
const quality=process.env.SR_QUALITY||'low';
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,360,640,true);
  if(base)await p.route(/\/05_skybound_riders\/js\/riders\/[\w-]+\.js(\?.*)?$/,route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    return route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','9df67c9:'+file],{cwd:root})});
  });
  p.setDefaultTimeout(240000);
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false;});
  const cdp=process.env.SR_WEBKIT?null:await p.context().newCDPSession(p);
  for(const id of ids){
    const frames=await p.evaluate(async({id,quality})=>{
      const qa=srReview;
      qa.state.pick.departure=1;
      await qa.fly({id,map:'taipei',mode:'free',quality,reduced:false,view:'third'});
      const s=qa.session,{f,rider,review:{renderer,THREE:T}}=s;
      if(rider.body.name!==id+' • AR-122')throw Error('Missing AR-122');
      const take=(name)=>{
        const gl=renderer.getContext(),point=new T.Vector3();
        let near=Infinity;
        if(rider.root.visible)for(const mesh of [rider.body,rider.root.children[0]]){
          const n=mesh.geometry.attributes.position.count;
          const v=new T.Vector3();
          for(let i=0;i<n;i++){
            mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
            near=Math.min(near,v.distanceTo(s.camera.position));
          }
        }
        const eye=rider.root.getObjectByName('Eye center').getWorldPosition(point);
        return {name,view:s.chase.view,time:f.time,roll:f.roll,speed:f.speed,boost:f.boost,
          skill:f.skillTime,hits:f.hits,visible:rider.root.visible,arms:s.arms.root.visible,
          near,eye:eye.distanceTo(s.camera.position),gl:gl.getError(),
          pixels:renderer.domElement.toDataURL().split(',')[1]};
      };
      // Progress the simulation and skeleton at 30 Hz between actual game
      // renders, avoiding rendering hundreds of identical background frames.
      const move=(count,intent)=>{
        for(let i=0;i<count-1;i++){
          qa.step(1/30,intent,false);
          rider.update({time:f.time,dt:1/30,speed:f.speed,turn:f.turn,pitch:f.pitch,boost:f.boost,hit:f.hit,
            skill:+(f.skillTime>0),takeoff:f.takeoff,idle:false,reduced:false});
        }
        qa.step(1/30,intent,true);
      };
      move(39,{throttle:1});
      const shots=[take('cruise')];
      move(11,{turn:-.64,pitch:.3,throttle:1});
      document.querySelector('[data-do=skill]').click();
      move(9,{turn:-.88,pitch:.33,throttle:1,burst:true});
      shots.push(take('skill'));
      for(const view of ['first','head']){
        qa.state.settings.view=s.options.view=view;s.chase.reset=true;qa.draw();
        shots.push(take(view));
      }
      qa.state.settings.view=s.options.view='third';s.chase.reset=true;
      move(16,{turn:1,pitch:-.26,throttle:.5});
      shots.push(take('reverse'));
      return shots;
    },{id,quality});
    for(const shot of frames){
      fs.writeFileSync(folder+'/'+id+'-'+shot.name+'.png',Buffer.from(shot.pixels,'base64'));
      delete shot.pixels;
    }
    fs.writeFileSync(folder+'/'+id+'.json',JSON.stringify(frames,null,2)+'\n');
    for(const shot of frames){
      assert.equal(shot.gl,0);assert.equal(shot.hits,0);
      assert.equal(shot.visible,shot.view!=='first');
      if(shot.view==='first')assert(shot.arms&&shot.eye<.39);
      else assert(shot.near>.154);
    }
    assert(frames[1].skill>0&&frames[1].roll*frames[4].roll<0);
    // Exercise the shipping pointer handlers as well as deterministic
    // flight inputs. Reverse a bank, then release the thumb and recenter.
    if(cdp){
      const r=await p.locator('[data-stick]').boundingBox();
      const touch=async(type,side)=>{
        const touchPoints=side?[{id:1,x:r.x+r.width*(.5+side*.33),y:r.y+r.height*.5}]:[];
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
        return p.evaluate(held=>{
          const {controller,session:s}=srReview;
          const {f,rider}=s;
          // The twin-turbine pilot carries momentum longer than the angel.
          // Test the first second of recovery as well as the initial tilt.
          let settling;
          for(let i=0;i<(held?22:32);i++){
            if(i===22)settling=f.roll;
            srReview.step(1/30,null,false);
            rider.update({time:f.time,dt:1/30,speed:f.speed,turn:f.turn,pitch:f.pitch,boost:f.boost,hit:f.hit,
              skill:+(f.skillTime>0),takeoff:f.takeoff,idle:false,reduced:false});
          }
          return {input:controller.read().turn,roll:f.roll,turn:f.turn,hits:f.hits,settling};
        },!!side);
      };
      const left=await touch('touchStart',-1),right=await touch('touchMove',1),level=await touch('touchEnd',0);
      fs.writeFileSync(folder+'/'+id+'-touch.json',JSON.stringify({left,right,level},null,2)+'\n');
      assert(left.input<-.5&&right.input>.5&&level.input===0);
      assert(left.roll>.1&&right.roll<-.1&&Math.abs(level.roll)<.06&&Math.abs(level.turn)<.02);
      assert(Math.abs(level.settling)<.16&&Math.abs(level.roll)<Math.abs(level.settling));
      assert.equal(level.hits,0);
    }
    assert.deepEqual(errors,[]);
    console.log(id,quality,'verified',frames.length,'frames');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
