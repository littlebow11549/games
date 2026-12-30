// AR-122 inspection under identical light, at identical framing. The flight
// films use the full game. This reel isolates the production skeletal solver
// using precisely the motion.mjs input stream, sampled at 60 Hz.
// SR_WORK=... SR_PRE=/absolute/old/05_skybound_riders node tests/reel-actors.cjs
const {spawn}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const work=path.resolve(process.env.SR_WORK||'film');
const root=path.resolve(__dirname,'..'),old=path.resolve(process.env.SR_PRE||root);
assert.notEqual(old,root,'Supply SR_PRE (R5.2 baseline)');
const {launch,newPage,origin}=require('./browser.cjs');
const width=480,height=528,fps=60,skip=150,n=390;
const quality=process.env.SR_ACTORS||'medium',trial=process.env.SR_TRIAL==='1';
const ids=process.argv.length>2?process.argv.slice(2):['blade','angel','pilot','psy','armor'];
function encoder(file){
 const p=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-threads','1','-f','image2pipe','-framerate',String(fps),
   '-vcodec','mjpeg','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264',
   '-threads','1','-preset','veryfast','-crf','12','-color_range','tv','-colorspace','bt709','-color_primaries','bt709',
   '-color_trc','bt709','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']});
 const end=new Promise((resolve,reject)=>p.on('close',code=>code?reject(Error('encoder '+code)):resolve()));
 return {write:b=>new Promise((resolve,reject)=>p.stdin.write(b,e=>e?reject(e):resolve())),finish(){p.stdin.end();return end}};
}
async function run(){
 const {input}=await import('./motion-sequence.mjs');
 const rows=Array.from({length:skip+n},(_,i)=>({intent:input(i/fps,fps)}));
 const b=await launch();
 try{
  const {page:p,errors}=await newPage(b,width,height);
  p.setDefaultTimeout(240000);
  // Only the old JS comes from the previous tree. All shipped GLBs, lookups
  // and props common to both revisions are checked against the asset manifest.
  await p.route('**/05_skybound_riders/old/js/**',route=>{
    const file=new URL(route.request().url()).pathname.split('/old/')[1];
    return route.fulfill({contentType:'text/javascript',path:path.join(old,file)});
  });
  await p.route('**/05_skybound_riders/old/vendor/three/three.module.js',route=>
    route.fulfill({contentType:'text/javascript',body:"export * from '../../../vendor/three/three.module.js'"}));
  await p.route('**/05_skybound_riders/old/assets/**',route=>{
    const file=new URL(route.request().url()).pathname.split('/old/')[1];
    return route.fulfill({path:path.join(old,file)});
  });
  await p.goto(origin+'05_skybound_riders/?dev=all');
  await p.locator('.title-stack').waitFor();
  await p.evaluate(async({width,height,rows,quality})=>{
    const T=await import('./vendor/three/three.module.js');
    const previous=await import('./old/js/riders/index.js'),current=await import('./js/riders/index.js');
    const configs=[await import('./old/js/config.js'),await import('./js/config.js')];
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,width/height,.05,50);
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(width,height);renderer.toneMapping=T.ACESFilmicToneMapping;
    const key=new T.DirectionalLight(0xffe6ca,2.23),rim=new T.DirectionalLight(0xa6d3ff,3.18);
    const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 st;
      void main(){
        vec2 d=st-vec2(.47,.59);
        vec3 base=mix(vec3(.058,.105,.18),vec3(.154,.308,.410),st.y);
        base+=vec3(.155,.207,.23)*exp(-4.9*dot(d,d));
        base+=vec3(.18,.085,.034)*exp(-11.*distance(st,vec2(.08,.58)));
        float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor=vec4(base+(dust-.5)/130.,1.);
      }`}));
    bg.frustumCulled=false;bg.renderOrder=-100;
    scene.add(bg,new T.HemisphereLight(0xd3e4ff,0xffd3ab,1.49),key,rim);
    const target=new T.Vector3(),v=new T.Vector3(),proj=new T.Vector3();
    const bounds=new T.Box3(),dir=new T.Vector3(),across=new T.Vector3(),vert=new T.Vector3();
    const tangent=Math.tan(camera.fov*Math.PI/360);
    let actors,eye,span=0,poses=[],framing;
    function pose(actor,i){
      const x=rows[i].intent;
      actor.update(x);
      // Inspect in the pilot's local coordinate frame for exact joint comparison.
      actor.root.updateMatrixWorld(true);
    }
    function samples(actor,callback,stride=1600){
      for(const mesh of [actor.root.children[0],actor.body]){
        const index=mesh.geometry.index, total=index?index.count:mesh.geometry.attributes.position.count;
        const k=Math.max(1,Math.floor(total/stride));
        for(let j=0;j<total;j+=k){
          mesh.getVertexPosition(index?index.getX(j):j,v).applyMatrix4(mesh.matrixWorld);
          callback(v);
        }
      }
    }
    window.prepare=async id=>{
      const yaw=({blade:.69,angel:-.47,pilot:.67,psy:.53,armor:.55})[id];
      const pitch=id==='pilot'?.389:id==='armor'?.225:.128;
      const j=Math.sin(yaw),k=Math.cos(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
      dir.set(j*a,b,-k*a);across.set(-k,0,-j);vert.crossVectors(dir,across);
      key.position.set(4*j-3*k,3.86,-4*k-3*j);rim.position.set(-4*j+3*k,3.14,4*k+3*j);
      actors=[previous,current].map(m=>m.createRider(id,quality,true));
      await Promise.all(actors.map(actor=>actor.ready));
      bounds.makeEmpty();poses=[];
      const tooClose=[];
      for(const actor of actors){
        if(actor.body.name!==id+' • AR-122')throw Error('Failed to bind '+id);
        for(let i=0;i<rows.length;i++){
          pose(actor,i);
          if(i<150||i%10!==0&&i!==rows.length-1)continue;
          samples(actor,p=>{
            proj.set(p.dot(across),p.dot(vert),p.dot(dir));
            bounds.expandByPoint(proj);poses.push(proj.clone());
          });
        }
      }
      bounds.getCenter(v);
      target.copy(across).multiplyScalar(v.x).addScaledVector(vert,v.y).addScaledVector(dir,v.z);
      span=0;
      for(const point of poses){
        point.sub(v);
        span=Math.max(span,point.z+Math.max(Math.abs(point.x)/camera.aspect,Math.abs(point.y))/(tangent*.898));
      }
      eye=camera.position.copy(target).addScaledVector(dir,span);
      camera.lookAt(target);camera.updateMatrixWorld(true);
      framing={camera:eye.toArray(),target:target.toArray(),fov:camera.fov};
      poses.length=0;
      return {framing,versions:configs.map(o=>o.VERSION),actor:actors[1].body.name};
    };
    window.batch=(side,begin,end,trial)=>{
      const actor=actors[side];
      if(begin===0)scene.add(actor.root);
      const frames=[];let limit=0;
      for(let i=begin;i<end;i++){
        pose(actor,i);
        if(i<150)continue;
        const sample=i%30===0||[359,363,374,419,425,434,484,490,539].includes(i);
        if(sample){
          samples(actor,p=>{
            p.project(camera);
            limit=Math.max(limit,Math.abs(p.x),Math.abs(p.y));
          },4250);
        }
        if(trial&&!sample)continue;
        renderer.render(scene,camera);
        const data=renderer.domElement.toDataURL('image/jpeg',.986).split(',')[1];
        frames.push({sample,i,data});
      }
      const status=renderer.getContext().getError();
      if(status)throw Error('WebGL '+status);
      if(end===rows.length){scene.remove(actor.root);actor.dispose();renderer.renderLists.dispose();}
      return {frames,limit};
    };
  },{width,height,rows,quality});
  for(const id of ids){
    const {framing,versions,actor}=await p.evaluate(id=>prepare(id),id);
    assert.deepEqual(versions,['0.5.2','0.5.4']);
    const start=Date.now();
    for(let side=0;side<2;side++){
      const label=side?'after':'before',folder=work+'/actors/'+label+'/'+id;
      fs.mkdirSync(folder,{recursive:true});
      const enc=trial?null:encoder(folder+'/capture.mp4');
      let limit=0,total=0;
      try{
        for(let i=0;i<rows.length;i+=15){
          const {frames,limit:max}=await p.evaluate(({side,i,trial,end})=>batch(side,i,end,trial),
            {side,i,trial,end:Math.min(rows.length,i+15)});
          limit=Math.max(limit,max);
          for(const {i,sample,data} of frames){
            const img=Buffer.from(data,'base64');
            if(sample)fs.writeFileSync(folder+'/'+i+'.jpg',img);
            if(enc)await enc.write(img);
            total++;
          }
        }
      }finally{await enc?.finish()}
      console.log(id,label,quality,total,'extent',limit.toFixed(3),'ms',Date.now()-start);
      assert(limit<.99);if(!trial)assert.equal(total,n);
      assert.deepEqual(errors,[]);
      if(!trial)fs.writeFileSync(folder+'/flight.json',JSON.stringify({version:versions[side],key:id,width,height,n,fps,
          options:{id,quality},actor,initial:framing,rows:rows.slice(skip)},null,2)+'\n');
    }
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1});
