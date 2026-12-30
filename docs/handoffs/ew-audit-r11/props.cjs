const fs=require('node:fs');
const {start}=require('../ew-audit-r10/browser.cjs');
(async()=>{
 const browser=await start();
 try{
 const p=await browser.newPage();
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text().slice(0,300))});
 await p.goto((process.env.BASE||'http://127.0.0.1:8079/03_endless_war')+'/review/ew-audit/motion/?scan=1');
 await p.evaluate(async()=>{
 const T=await import('three'),{GLTFLoader}=await import('../../../vendor/three/loaders/GLTFLoader.js');
 const {refineProp,prepareReflection}=await import('../../../js/world/prop-detail.js');
 const {pickupFinish}=await import('../../../js/world/pickup-art.js');
 const loader=new GLTFLoader(), gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 gl.setSize(540,480);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=530;
 const ctx=canvas.getContext('2d');
 window.compare=async ([id,label,front])=>{
  const {scene:art}=await loader.loadAsync('../../../assets/runtime/models/'+id+'.glb');
  const box=new T.Box3().setFromObject(art),sz=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3());
  const dim=Math.max(sz.x,sz.y,sz.z)*.71;
  const world=new T.Scene();world.background=new T.Color(0x121c2c);
  const cam=new T.OrthographicCamera(-dim*1.125,dim*1.125,dim,-dim,.01,dim*20+10);
  cam.position.set(...(front?[0,0,5]:[3.5,2.65,4.3])).multiplyScalar(dim).add(mid);cam.lookAt(mid);
  const key=new T.DirectionalLight(0xffefd8,2.2),rim=new T.DirectionalLight(0x8bdaff,2.7);
  key.position.set(1,2,1);rim.position.set(-2,1,-3);
  world.add(key,rim,new T.HemisphereLight(0xe8f6ff,0x7682ad,1.1),art);
  const result=[];
  for(const side of [0,1]){
   history.replaceState(null,'',side?'?look=film&battle=1':'?scan=1');
   let detail=0,bent=0,texels=0;
   const reflection=id==='pickup-shard'?await prepareReflection():null;
   if(id==='pickup-shard' && side && !reflection)throw Error('missing reflected plate');
   art.traverse(o=>{
    if(!o.isMesh)return;
    const kind=id.startsWith('pickup-')?id.slice(7):id.startsWith('boat')?'boat':id==='prop_nestcore'?'core':id;
    if(id.startsWith('pickup-'))o.material=pickupFinish(o.material.map,kind,!!side);
    if(id.startsWith('prop_')&&kind!=='core'){o.material.metalness=.3;o.material.color.setScalar(1.45);o.material.emissiveIntensity=1.25;}
    const old=o.geometry;
    refineProp(o,kind,reflection);
    if(o.geometry!==old&&o.geometry.index){
     const idx=o.geometry.index;
     for(let i=0;i<idx.count;i+=12){
      const xyz=o.geometry.attributes.position;
      const point=k=>new T.Vector3().fromBufferAttribute(xyz,idx.getX(i+k));
      if(point(0).lerp(point(4),.5).distanceTo(point(1))>dim*.000001)bent++;
     }
    }
    if(o.material.userData.ewProp){detail++;const {width,height}=(o.material.roughnessMap||o.material.map).image;texels+=width*height}
   });
   gl.render(world,cam);
   result.push({tri:gl.info.render.triangles,draws:gl.info.render.calls,detail,bent,texels});
   ctx.drawImage(gl.domElement,side*540,50);
   ctx.fillStyle='#09121e';ctx.fillRect(side*540,0,540,50);ctx.font='bold 20px "Noto Sans CJK TC"';
   ctx.fillStyle=side?'#72efe1':'#c1d2ed';ctx.fillText(label+'   /   '+(side?'細節試玩版':'原版'),side*540+18,33);
  }
  gl.renderLists.dispose();
  return {result,data:canvas.toDataURL('image/webp',.94).split(',')[1]};
 };
 });
 const report={};
 for(const pair of Object.entries({'pickup-loot':'戰利品','pickup-supply':'補給','pickup-shard':'碎片',prop_echostele:'回聲碑',prop_stormguardian:'守護像',prop_stormtrain_head:'列車車頭',prop_stormtrain_car:'列車車廂','boathouse-fishing-boat-tripo-v2':'船屋漁船',prop_nestcore:'巢核'})){
 const {result,data}=await p.evaluate(a=>window.compare(a),pair);
 report[pair[0]]=result;
 console.log(pair[0],JSON.stringify(result));
 fs.writeFileSync(pair[0]+'.webp',Buffer.from(data,'base64'));
 }
 const face=await p.evaluate(()=>window.compare(['pickup-shard','世界碎片・正面',true]));
 fs.writeFileSync('shard-front.webp',Buffer.from(face.data,'base64'));
 if(errors.length)throw Error(errors.join('\n'));
 fs.writeFileSync('props.json',JSON.stringify(report,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
