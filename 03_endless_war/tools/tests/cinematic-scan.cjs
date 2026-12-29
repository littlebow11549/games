// All rigged files in the motion inventory. Separate from scene screenshots.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
   const p=await b.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
   await p.goto((process.env.BASE||'http://127.0.0.1:8069')+'/review/ew-audit/motion/?scan=1&look=film');
   const checks=await p.evaluate(async()=>{
     const T=await import('three'), {GLTFLoader}=await import('../../../vendor/three/loaders/GLTFLoader.js');
     const {finishCast}=await import('../../../js/world/cinematic.js');
     const {lightHero,spiritInk}=await import('../../../js/combat/spirit-effects.js');
     const {rows}=await (await fetch('rig.json')).json();
     const loader=new GLTFLoader(),r=new T.WebGLRenderer(),gl=r.getContext();
     const cam=new T.PerspectiveCamera(36,1,.001,500);
     r.setSize(128,128);const results=[];
     const pixel=new Uint8Array(128*128*4);
     for(const {file} of rows.filter(a=>a.bones)){
       const {scene:model,animations}=await loader.loadAsync('../../../assets/runtime/models/'+file);
       const k=/^model0([1-6])/.exec(file)?.[1];
       const role=['','weiyan','shenting','baizhi','yueli','hailan','shipo'][k];
       const rig={model,mazeStyle:k==='4'?'moon':''};
       const coat=()=>role?lightHero(rig,spiritInk[role]):finishCast(model,file);
       coat();coat();
       const scene=new T.Scene();scene.add(model,new T.HemisphereLight(0xffeedd,0x9080bb,1));
       const mixer=new T.AnimationMixer(model);
       if(animations.length)mixer.clipAction(animations[0]).play();
       mixer.update(.27);scene.updateMatrixWorld(true);
       const box=new T.Box3().setFromObject(model,true),mid=box.getCenter(new T.Vector3());
       cam.position.set(.1,.25,1).multiplyScalar(box.getSize(new T.Vector3()).length()*1.65).add(mid);cam.lookAt(mid);
       r.render(scene,cam);
       const mats=new Set(),geos=new Set(),skins=new Set();let ink=0,painted=0,bad=0,modified=0;
       model.traverse(o=>{
         if(!o.isMesh)return;
         geos.add(o.geometry);if(o.skeleton)skins.add(o.skeleton);
         if(o.name==='EW_Ink')ink++;
         for(const m of [].concat(o.material)){
           mats.add(m);
           if(!m.isMeshStandardMaterial||!m.map)continue;
           if(m.customProgramCacheKey().includes('ew-film-')){
             painted++;
             if(!o.geometry.attributes.ewNormal?.array.every(Number.isFinite))bad++;
           }else modified++;
         }
       });
       gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
       const visible=pixel.some((c,i)=>i%4!==3&&c>5);
       // Exercise the real emissive channel used by damage flashes.
       for(const m of mats)if(m.emissive){m.emissive.setHex(0xff9a78);m.emissiveIntensity=1.8}
       mixer.update(.12);r.render(scene,cam);
       results.push({file,painted,uncoated:modified,ink,bad,visible,error:gl.getError()});
       for(const m of mats){for(const t of Object.values(m))if(t?.isTexture)t.dispose();m.dispose()}
       for(const geo of geos)geo.dispose();for(const sk of skins)sk.dispose();
     }
     r.dispose();return results;
   });
   console.log(JSON.stringify(checks,null,1));
   assert.equal(checks.length,34);assert.deepEqual(errors,[]);
   assert.deepEqual(checks.filter(x=>!x.painted||x.uncoated||x.error||x.bad||!x.visible||x.ink>1),[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
