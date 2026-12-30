// Run after meteor-play.cjs. SR_OUT=... node tests/meteor-mask.cjs [camera.json]
// Isolate both real meshes on the exact same camera samples. Alpha coverage
// ignores cockpit, HUD and world occlusion. Controlled colour plates are
// optional and are labelled separately from in-game screenshots.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {launch,newPage,origin,out}=require('./browser.cjs');
const file=process.argv[2]||path.join(out,'camera.json');
const {rows,size,options}=JSON.parse(fs.readFileSync(file));
const plates=process.env.SR_METEOR_PLATES==='1';
async function run(){
  const browser=await launch();
  try{
    const {page,errors}=await newPage(browser,...size,true);
    page.setDefaultTimeout(240000);
    await page.goto(origin+'05_skybound_riders/?dev=all&map=streets&art=celestial&lang=zh-Hant');
    await page.locator('.title-stack').waitFor();
    const result=await page.evaluate(async({rows,size,options,plates})=>{
      srReview.freeze();
      const T=await import('./vendor/three/three.module.js');
      const {makeEventFx}=await import('./js/sky-event-fx.js?v=r56-art');
      const [w,h]=size;
      const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(w,h);
      renderer.setClearColor(0,0);
      const gl=renderer.getContext(),pixels=new Uint8Array(w*h*4);
      const camera=new T.PerspectiveCamera(),samples=[],images={};
      for(const on of [false,true]){
        const scene=new T.Scene(),state={};
        const fx=makeEventFx(scene,state,options.quality,on);
        await renderer.compileAsync(scene,camera);
        const programs=renderer.info.programs.length;
        for(const frame of rows){
          const c=frame.camera;
          camera.position.fromArray(c.position);camera.quaternion.fromArray(c.quaternion);
          camera.near=c.near;camera.far=c.far;camera.aspect=c.aspect;camera.fov=c.fov;
          camera.updateProjectionMatrix();camera.updateMatrixWorld();
          state.active=frame.e;
          state.cometHit=Number.isFinite(frame.receipt?.time)?frame.receipt:null;
          fx.update({time:frame.time,edgeWarning:frame.edge,hit:frame.hit},camera,options.reduced,frame.warning);
          if(!fx.root.visible)continue;
          renderer.render(scene,camera);
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          let opacity=0,half=0,opaque=0,white=0,hot=0,visible=0;
          for(let k=3;k<pixels.length;k+=4){
            const a=pixels[k];
            opacity+=a;
            if(a>=26)visible++;
            if(a>=128)half++;
            if(a>=250)opaque++;
            if(a>=250){
              if(Math.min(pixels[k-3],pixels[k-2],pixels[k-1])>245)white++;
              if(54*pixels[k-3]+183*pixels[k-2]+19*pixels[k-1]>=230*256)hot++;
            }
          }
          const {triangles,calls}=renderer.info.render;
          samples.push({on,i:frame.i,phase:frame.e?'flight':'impact',triangles,calls,
            newPrograms:renderer.info.programs.length-programs,gl:gl.getError(),
            weightedPixels:Math.round(opacity/255),above10:visible,above50:half,opaque,white,hot});
          if(on&&plates&&(frame.i===54||frame.i===frame.won||frame.i===96)){
            for(const [key,color] of [['light',0xf5f3e8],['night',0x081632]]){
              scene.background=new T.Color(color);
              renderer.render(scene,camera);
              images[key+'-'+frame.i]=renderer.domElement.toDataURL();
            }
            scene.background=null;
          }
        }
        fx.dispose();
      }
      renderer.dispose();
      return {samples,images};
    },{rows,size,options,plates});
    assert.deepEqual(errors,[]);
    const {images,samples}=result;
    const dir=path.join(out,'plates');
    if(plates)fs.mkdirSync(dir,{recursive:true});
    for(const [name,data] of Object.entries(images)){
      fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
    }
    const peaks={};
    for(const [k,on,phase] of [['original',false,'flight'],['candidate',true,'flight'],['impact',true,'impact']]){
      const subset=samples.filter(s=>s.on===on&&s.phase===phase);
      assert(subset.length);
      for(const s of subset){
        assert.equal(s.gl,0);assert(s.calls<=1);assert.equal(s.newPrograms,0);
      }
      const peak=subset.reduce((r,s)=>r.above50>s.above50?r:s);
      const max=k=>Math.max(...subset.map(s=>s[k]));
      peaks[k]={frames:subset.length,maxCalls:max('calls'),maxTriangles:max('triangles'),
        maxWhite:max('white'),maxHot:max('hot'),maxOpaque:max('opaque'),maxWeighted:max('weightedPixels'),
        maxAbove50:peak.above50,peakAt:peak.i,percent:+(100*peak.above50/size[0]/size[1]).toFixed(3)};
    }
    assert(peaks.candidate.percent<5&&peaks.impact.percent<3);
    fs.writeFileSync(path.join(out,'coverage.json'),JSON.stringify({size,options,peaks,samples})+'\n');
    console.log(JSON.stringify(peaks));
  }finally{await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
