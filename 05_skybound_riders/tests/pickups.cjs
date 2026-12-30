// Same frozen session, projection and pilot as shipping. Scope the injected
// cargo to this process. No production debug entry or persistent settings.
const {launch,newPage,origin,out}=require('./browser.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const keys=['turbo','slow','energy','shield','magnet'];
const cases=[['near',38],['lane',245],['far',860],['still',84,true]];
const quality=process.env.SR_QUALITY||'low';
(async()=>{
  const browser=await launch();
  try{
    const {page:p,errors,snap}=await newPage(browser,390,844,true);
    p.setDefaultTimeout(150000);
    p.on('pageerror',e=>console.error(e.stack));
    p.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    await p.goto(origin+'05_skybound_riders/?dev=all&lang=zh-Hant');
    await p.locator('.title-stack').waitFor();
    const initial=await p.evaluate(async quality=>{
      const qa=srReview;qa.freeze();qa.state.settings.audio=false;
      await qa.fly({map:'wild',zone:'isles',view:'first',mode:'mission',id:'blade',quality,reduced:false});
      const s=qa.session;
      if(!s)throw Error(document.querySelector('#menu').innerText);
      qa.step(2.46,{throttle:1});
      qa.draw();
      return {time:s.f.time,count:s.encounters.cargo.length,calls:s.review.renderer.info.render.calls};
    },quality);
    assert(initial.count>0);
    console.log('natural',initial);
    await snap('natural');
    const rows=[];
    for(const [label,range,reduced=false] of cases){
      const row=await p.evaluate(({keys,label,range,reduced})=>{
        const qa=srReview,s=qa.session,{THREE:T,renderer:r,camera}=s.review;
        const e=s.encounters,seen={main:0,mirror:0};
        const meshes=[...keys,'halo'].map(k=>s.scene.getObjectByName('pickup-'+k));
        for(const mesh of meshes)mesh.onBeforeRender=(_r,_s,eye)=>{seen[eye===camera?'main':'mirror']++;};
        e.cargo.length=e.traffic.length=0;
        e.nextItem=e.nextTraffic=1e8;
        s.options.reduced=reduced;
        qa.seek({x:-600,y:670,z:2640,pitch:-.23,yaw:0,speed:90,roll:0,turn:0});
        qa.draw();
        const empty={...r.info.render};
        const span=2*range*Math.tan(camera.fov*Math.PI/360);
        for(const [i,key] of keys.entries()){
          const x=[-.58,0,.58,-.31,.31][i],y=i<3?.25:-.075;
          const q=new T.Vector3(x*camera.aspect*span*.5,y*span*.5,-range).applyMatrix4(camera.matrixWorld);
          e.cargo.push({key,x:q.x,y:q.y,z:q.z,phase:i*1.24,id:100+i,until:100});
        }
        qa.draw();
        const loaded={...r.info.render};
        const gl=r.getContext();
        const errorPx=keys.map((k,i)=>{
          const mesh=meshes[i],matrix=new T.Matrix4();
          mesh.getMatrixAt(0,matrix);
          const center=new T.Vector3().setFromMatrixPosition(matrix).project(camera);
          const exact=new T.Vector3().copy(e.cargo[i]).project(camera);
          return .5*Math.hypot((center.x-exact.x)*gl.drawingBufferWidth,(center.y-exact.y)*gl.drawingBufferHeight);
        });
        return {label,range,reduced,quality:s.options.quality,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
          calls:loaded.calls-empty.calls,seen,errorPx:Math.max(...errorPx),tris:loaded.triangles-empty.triangles,error:gl.getError()};
      },{keys,label,range,reduced});
      rows.push(row);console.log(row);
      assert.equal(row.error,0);
      assert.equal(row.seen.main,6);
      assert.equal(row.seen.mirror,quality==='low'?0:6);
      assert(row.errorPx<(row.reduced?.08:3));
      await snap(label);
      if(label==='near'&&quality==='low'){
        for(const pass of ['grey','wire','body']){
          await p.evaluate(({keys,pass})=>{
            const s=srReview.session,{THREE:T}=s.review;
            const bodies=keys.map(k=>s.scene.getObjectByName('pickup-'+k));
            const sparkle=s.scene.getObjectByName('pickup-halo');
            const original=bodies[0].material;
            const mat=pass==='grey'?new T.MeshNormalMaterial():new T.MeshBasicMaterial({color:0xffe8b1,wireframe:true});
            if(pass!=='body')bodies.forEach(o=>{o.material=mat;});
            sparkle.material.visible=false;
            srReview.draw();
            bodies.forEach(o=>{o.material=original;});
            sparkle.material.visible=true;
            mat.dispose();
          },{keys,pass});
          await snap(pass);
        }
      }
    }
    if(quality==='low'){
      // Keep the last five fixed objects and the real pilot at rest throughout
      // the portrait → landscape → portrait turn. No item is repositioned.
      const fixed=await p.evaluate(()=>{
        srReview.seek({speed:0});
        srReview.draw();
        return srReview.session.f.time;
      });
      for(const width of [390,844,390]){
        const height=width===390?844:390;
        await p.setViewportSize({width,height});
        await p.waitForFunction(a=>Math.abs(srReview.session.camera.aspect-a)<.001,width/height);
        const pose=await p.evaluate(keys=>{
          const qa=srReview,s=qa.session,{camera,THREE:T,renderer:r}=s.review;
          const read=()=>keys.flatMap(k=>Array.from(s.scene.getObjectByName('pickup-'+k).instanceMatrix.array));
          qa.draw();
          const a=read();qa.draw();
          const gl=r.getContext(),matrix=new T.Matrix4();
          const offset=keys.map((k,i)=>{
            const mesh=s.scene.getObjectByName('pickup-'+k);
            if(mesh.count!==1)throw Error('Object missing after rotation '+k);
            mesh.getMatrixAt(0,matrix);
            const screen=new T.Vector3().setFromMatrixPosition(matrix).project(camera);
            const exact=new T.Vector3().copy(s.encounters.cargo[i]).project(camera);
            return .5*Math.hypot((screen.x-exact.x)*gl.drawingBufferWidth,(screen.y-exact.y)*gl.drawingBufferHeight);
          });
          return {width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,time:s.f.time,speed:s.f.speed,
            errorPx:Math.max(...offset),steady:read().every((v,i)=>v===a[i]),error:gl.getError()};
        },keys);
        assert.equal(pose.time,fixed);assert.equal(pose.speed,0);
        assert(pose.steady&&pose.errorPx<.08);assert.equal(pose.error,0);
        const label=width===844?'horizontal':rows.some(r=>r.label==='hover')?'restored':'hover';
        await snap(label);
        rows.push({label,...pose});
      }
    }
    if(quality!=='low'){
      const mirror=await p.evaluate(keys=>{
        const qa=srReview,s=qa.session,e=s.encounters;
        e.cargo.length=0;
        s.options.view='third';
        qa.seek({x:-600,y:18,z:2650,pitch:-.045,yaw:0,speed:74,turn:0,roll:0});
        keys.forEach((key,i)=>e.cargo.push({key,x:-600+(i-2)*17,y:10+i*1.25,z:2530,id:24+i,until:80,phase:i*.62}));
        qa.draw();
        return s.scene.getObjectByName('water').material.uniforms.reflective.value;
      },keys);
      assert.equal(mirror,1);
      await snap('reflection');
    }
    const hits=[];
    for(const key of keys){
      const before=await p.evaluate(key=>{
        const qa=srReview,s=qa.session,{encounters:e,f}=s;
        e.cargo.length=0;
        s.options.view='first';s.options.reduced=false;
        qa.seek({x:-600,y:410,z:2560,yaw:0,pitch:0,speed:127,turn:0,roll:0});
        e.cargo.push({key,x:f.x,y:f.y,z:f.z-61,id:182,phase:.53,until:150});
        qa.draw();
        return {collected:f.collected,count:s.scene.getObjectByName('pickup-'+key).count};
      },key);
      assert.equal(before.count,1);
      if(key==='energy')await snap('approach');
      const after=await p.evaluate(key=>{
        const qa=srReview,s=qa.session,{encounters:e,f}=s;
        for(let i=0;i<100&&e.cargo.length;i++)qa.step(1/90,{throttle:1},false);
        qa.draw();
        return {key,collected:f.collected,remaining:e.cargo.length,duration:f.effects[key],
          count:s.scene.getObjectByName('pickup-'+key).count,error:s.review.renderer.getContext().getError()};
      },key);
      assert.equal(after.collected,before.collected+1);
      assert(after.duration>0);
      assert.equal(after.remaining,0);assert.equal(after.count,0);assert.equal(after.error,0);
      hits.push(after);
      if(key==='energy')await snap('collected');
    }
    console.log('through flight',hits);
    fs.writeFileSync(out+'/pickups.json',JSON.stringify({initial,rows,hits},null,2)+'\n');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
