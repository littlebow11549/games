// Use the default roster and real city. Script only the clock, recurring
// controls, preselected slot and display size. All screenshots are live WebGL.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const webkit=!!process.env.SR_WEBKIT;
const [W,H]=webkit?[390,844]:[405,720];
const ids=process.argv.length>2?process.argv.slice(2):['blade','angel','pilot','psy','armor'];
const qa=[];
(async()=>{
 const b=await launch();
 try{
  const {page:p,snap,errors}=await newPage(b,W,H,true);
  const loaded=[];
  p.on('request',req=>{if(/\.glb|cast01_faces/.test(req.url()))loaded.push(req.url().split('/').at(-1));});
  p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text());});
  p.setDefaultTimeout(175000);
  await p.goto(origin+'05_skybound_riders/?dev=all&map=streets&lang=zh-Hant');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(()=>{srReview.freeze();srReview.state.settings.audio=false;});
  const step=async id=>p.evaluate(async id=>{
    const qa=srReview;
    qa.state.pick.departure=1;
    await qa.fly({id,map:'taipei',mode:'free',quality:'low',reduced:false,view:'third'});
    const s=qa.session;
    if(!s||!s.rider.body)throw Error('No AR-122 mesh '+id+' '+document.body.innerText);
    qa.step(1.42,{throttle:1},false);
    qa.step(.32,{turn:-.56,pitch:.2,throttle:1},true);
    document.querySelector('[data-do=skill]').click();
    qa.step(.21,{turn:-.85,pitch:.23,throttle:1});
    return [s.f.time,s.f.yaw,s.f.x,s.f.y,s.f.z,s.f.skillTime,s.f.distance];
  },id);
  for(const id of ids){
    const start=await step(id);
    assert(start[5]>0);
    const row={id,start,views:[]};qa.push(row);
    for(const [orientation,width,height] of [['portrait',W,H],['landscape',H,W],['return',W,H]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(a=>Math.abs(srReview.session.camera.aspect-a)<.001,width/height);
      const views=orientation==='return'?['third']:['third','first','head'];
      for(const view of views){
        const d=await p.evaluate(view=>{
          const qa=srReview,s=qa.session,f=s.f;
          if(view==='first'){
            if(s.options.view!=='third')throw Error('wrong toggle');
            document.querySelector('.camera-key').click();
          }else{
            qa.state.settings.view=s.options.view=view;
            s.chase.reset=true;
            qa.draw();
          }
          const renderer=s.review.renderer,gl=renderer.getContext(),T=s.review.THREE;
          const eye=s.rider.root.getObjectByName('Eye center');
          const actual=eye.getWorldPosition(new T.Vector3()),safety=[actual.distanceTo(s.chase.eyes),actual.distanceTo(s.camera.position)];
          const gear=s.rider.root.children[0];
          const projected=new T.Vector3(),rect=new T.Box3();
          for(const mesh of [s.rider.body,gear]){
            for(let v=0;v<mesh.geometry.attributes.position.count;v+=3){
              mesh.getVertexPosition(v,projected);
              projected.applyMatrix4(mesh.matrixWorld).project(s.camera);
              rect.expandByPoint(projected);
            }
          }
          const boxes=['.camera-key','.skill-key','.dial'].map(sel=>document.querySelector(sel).getBoundingClientRect());
          const clear=boxes.every((a,n)=>a.left>=-.25&&a.top>=-.25&&a.bottom<=innerHeight+.25&&a.right<=innerWidth+.25&&boxes.every((b,m)=>
            n===m||b.left>=a.right||a.left>=b.right||b.top>=a.bottom||a.top>=b.bottom));
          return {values:[f.time,f.yaw,f.x,f.y,f.z,f.skillTime,f.distance],view:s.chase.view,
            body:s.rider.body.name,gear:gear.name,skin:s.rider.root.visible,arms:s.arms.root.visible,clear,
            hits:f.hits,sockets:s.rider.sockets.length,gl:gl.getError(),draw:renderer.info.render.calls,
            aspect:gl.drawingBufferWidth/gl.drawingBufferHeight,safety,box:[rect.min.toArray(),rect.max.toArray()]};
        },view);
        row.views.push({orientation,...d});
        console.log(id,orientation,view,d.safety.map(x=>x.toFixed(3)),d.clear,d.box.map(a=>a.slice(0,2).map(x=>+x.toFixed(2))));
        if(orientation!=='return')await snap(id+'-'+orientation+'-'+view);
        fs.writeFileSync(out+'/review.json',JSON.stringify({webkit,loaded,qa,errors},null,2));
        assert.equal(d.gl,0);assert.equal(d.hits,0);
        assert.deepEqual(d.values,start);assert.equal(d.view,view);assert.equal(d.clear,true);
        assert.equal(d.skin,view!=='first');assert.equal(d.arms,view==='first');
        assert.equal(d.sockets,{blade:3,angel:2,pilot:2,psy:2,armor:6}[id]);
        assert(d.body===id+' • AR-122'&&d.gear===id+' • equipment');
        assert(Math.abs(d.aspect-width/height)<.01);
        if(view==='first')assert(d.safety[0]<.0001&&d.safety[1]<.39);
        if(view==='third')assert(d.box.flatMap(x=>x.slice(0,2)).every(x=>Math.abs(x)<1),'outside '+JSON.stringify(d.box));
        assert.deepEqual(errors,[]);
      }
    }
    await p.evaluate(()=>{
      const qa=srReview;
      qa.step(.4,{turn:1,pitch:-.25,throttle:1});
      if(qa.session.f.turn<=0)throw Error('did not reverse');
    });
    console.log('PASS',id);
  }
  assert.equal(loaded.length,ids.length);
  ids.forEach((id,i)=>assert(loaded[i].includes('_'+id+'_ar122_low.glb')));
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
