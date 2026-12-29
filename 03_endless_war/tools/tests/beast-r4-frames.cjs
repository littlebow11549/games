// Capture the r31 deformations from the game and six GLB clips for local weight fitting.
// node tools/tests/beast-r4-frames.cjs http://127.0.0.1:8069 /tmp/beasts
const {chromium}=require('playwright'), fs=require('node:fs');
const [, ,base,out]=process.argv;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage();
  await page.route('**/extract',route=>route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script><script>window.EW={VERSION:"r31"}</script>'}));
  await page.goto(base+'/extract');
  await page.evaluate(()=>history.replaceState(null,'','?rig4=0'));
  for(const key of ['mini','pao','kui','di'])for(const far of [false,true]){
   const data=await page.evaluate(async({key,far})=>{
    const T=await import('three'),beasts=await import('./js/world/tripo4.js');
    const {GLTFLoader}=await import('./vendor/three/loaders/GLTFLoader.js');
    const file=key+(far?'-far':'');
    await beasts.prepare(key,far);
    const rig=beasts.make(key,null,true);
    let mesh;rig.root.traverse(o=>{if(o.isSkinnedMesh)mesh=o});
    const g=mesh.geometry, {position:p,skinIndex:j,skinWeight:w}=g.attributes;
    const list=a=>Array.from({length:a.count},(_,i)=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k)));
    const poses=[],labels=[];
    function sample(m,label){
      const x=m.skeleton.bones.map((b,i)=>new T.Matrix4().copy(m.bindMatrixInverse).multiply(b.matrixWorld)
          .multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix).transpose().toArray().slice(0,12));
      poses.push(x);labels.push(label);
    }
    const v={hit:0,move:0,wind:0,hurt:0,down:0,dt:1/60,id:'skill'};
    function tick(){rig.animate(v);sample(mesh,'game'+poses.length)}
    tick();for(let i=1;i<=24;i++){v.move=1;v.dt=1/24;tick()}
    v.move=0;for(let i=1;i<=12;i++){v.wind=i/12;tick()}
    v.wind=0;v.hit=1;tick();v.hit=0;
    for(let i=1;i<=20;i++)tick();
    for(let i=1;i<=24;i++){v.down=i/24;tick()}
    const {scene,animations}=await new GLTFLoader().loadAsync('./assets/runtime/models/tripo4/'+file+'.glb');
    const mixer=new T.AnimationMixer(scene);
    let other;scene.traverse(o=>{if(o.isSkinnedMesh)other=o});
    for(const clip of animations){
      const act=mixer.clipAction(clip).reset().setLoop(T.LoopOnce,1).play();
      act.clampWhenFinished=true;
      for(let i=0;i<=30;i++){
        act.time=i/30*clip.duration;mixer.update(0);scene.updateMatrixWorld(true);
        sample(other,clip.name+i);
      }
      mixer.stopAllAction();
    }
    return {file,p:list(p),j:list(j),w:list(w),idx:Array.from(g.index.array),bones:mesh.skeleton.bones.map(b=>b.name),poses,labels};
   },{key,far});
   fs.writeFileSync(out+'/'+data.file+'.json',JSON.stringify(data));
   console.log(data.file,data.p.length,data.poses.length);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
