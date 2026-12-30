// Run with a server rooted at 03_endless_war. Inputs use the same film lighting.
// Pass the URL then an output directory. All proof images are browser renders.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.argv[3]||'/tmp/ew-relief';
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await browser.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await p.route('**/test-foes*',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script><script>window.EW={VERSION:"proof"}</script>'}));
    await p.goto((process.argv[2]||'http://127.0.0.1:8079/03_endless_war')+'/test-foes?look=film');
    await p.exposeFunction('save',(k,url)=>fs.writeFileSync(out+'/'+k+'.png',Buffer.from(url.split(',')[1],'base64')));
    const rows=[];
    for(const key of process.argv[4]==='cast'?['miner','yanlie','jiuwei','wenyao','xuangui']:['mini','pao','kui','di','enemy08','enemy01','enemy02','enemy03','enemy04','enemy05','enemy06','enemy07','enemy09','beast01','beast01-maze','beast02','model08','guard','zhulong']){
      const row=await p.evaluate(async key=>{
        const T=await import('three'),{GLTFLoader}=await import('./vendor/three/loaders/GLTFLoader.js');
        const beasts=await import('./js/world/tripo4.js'),{carveBeast}=await import('./js/world/beast-detail.js');
        const {hunterMech}=await import('./js/world/hunter-mech.js');
        const {finishCast}=await import('./js/world/cinematic.js');
        const {refineSkin}=await import('./js/world/rig4-weights.js');
        const scene=new T.Scene(),renderer=window.renderer??=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
        renderer.setSize(640,640);renderer.setClearColor(0x182237);
        scene.add(new T.HemisphereLight(0xfff6f1,0xbab6e2,1.55));
        const sun=(c,v,x,y,z)=>{const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);scene.add(l)};
        sun(0xffe0c1,2.05,5,10,6);sun(0xa3caff,2,-3,5,-5);sun(0xfce5d4,.5,-3,0,7);
        let camera;const counts=[];
        for(const battle of [false,true]){
          history.replaceState(null,'','?look=film'+(battle?'&battle=1':''));
          let model;
          if(['mini','pao','kui','di'].includes(key)){
            await beasts.prepare(key,false);
            const rig=beasts.make(key,null,true);
            rig.animate({hit:0,move:0,wind:0,hurt:0,down:0,dt:.05,id:'',still:false});
            model=rig.root;
          }else if(key==='enemy08'){
            const mat=color=>new T.MeshStandardMaterial({color});
            model=hunterMech(x=>x,new T.BoxGeometry(),{shell:mat(0x66667f),joints:mat(0xbe8a42),lamps:mat(0x82f6eb)},()=>{})();
          }else{
            const file=(['zhulong','guard','miner','yanlie'].includes(key)?'ar112/':['jiuwei','wenyao','xuangui'].includes(key)?'ar114/':'')+key;
            const gl=await new GLTFLoader().loadAsync('./assets/runtime/models/'+file+'.glb');
            model=gl.scene;refineSkin(model,file);
            const role=({beast02:'xiangliu',model08:'bifang','beast01-maze':'zhuyan'})[key]||key;
            carveBeast(model,role);finishCast(model,role);
            const clip=gl.animations?.find(x=>['idle','fly','guard'].includes(x.name));
            if(clip){const mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();mixer.update(.25);}
          }
          model.rotation.y=.42;model.updateMatrixWorld(true);scene.add(model);
          if(!camera){
            const box=new T.Box3().setFromObject(model,true),ctr=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3());
            const half=Math.max(sz.x,sz.y+.15*sz.z)*.56;
            camera=new T.OrthographicCamera(-half,half,half,-half,.001,half*10);
            camera.position.copy(ctr);camera.position.z+=half*5;camera.position.y+=half*.82;camera.lookAt(ctr);
          }
          renderer.render(scene,camera);
          let maxWeightError=0,projected=false;
          model.traverse(o=>{
            const g=o.geometry;
            if(!g)return;
            projected||=!!g.userData.beastCut?.projected;
            const a=g.attributes.skinWeight;
            if(a)for(let j=0;j<a.count;j++)maxWeightError=Math.max(maxWeightError,Math.abs(1-a.getX(j)-a.getY(j)-a.getZ(j)-a.getW(j)));
            if(!g.attributes.position.array.every(Number.isFinite))throw Error(key+' invalid vertex');
            g.dispose();o.skeleton?.dispose();
          });
          counts.push({tris:renderer.info.render.triangles,calls:renderer.info.render.calls,maxWeightError,projected});
          await save(key+(battle?'-new':'-base'),renderer.domElement.toDataURL());
          scene.remove(model);
        }
        return {key,counts};
      },key);
      console.log(JSON.stringify(row));rows.push(row);
      if(errors.length)throw Error(errors[0]);
    }
    fs.writeFileSync(out+'/beasts.json',JSON.stringify({rows,errors},null,2));
    for(const {key,counts:[a,b]} of rows){
      assert.ok(b.tris>a.tris,key);assert.ok(b.calls===a.calls,key);
      assert.ok(b.maxWeightError<=Math.max(.001,a.maxWeightError+.0001),key);
      if(['mini','pao','kui','di'].includes(key))assert.ok(b.projected,key);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
