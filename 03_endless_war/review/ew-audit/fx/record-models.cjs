// 每組覆蓋起手、攻擊、回復、受擊。使用遊戲本身的全尺寸 GLB 及替代骨架編排。
// 從遊戲目錄執行。與 record.cjs 相同伺服器設定，輸出至參數指定的資料夾。
const {chromium}=require('playwright'),{encode}=require('./record.cjs'),fs=require('node:fs'),path=require('node:path');
async function capture(){
 const out=process.argv[2],base=process.env.URL||'http://127.0.0.1:8959/03_endless_war/';
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{
  const page=await browser.newPage();
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
  await page.route('**/record-models.html',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js"}}</script>'}));
  await page.goto(base+'record-models.html');
  await page.evaluate(()=>{window.EW={VERSION:'fx-review'}});
  for(const variant of ['tripo','four'])for(const [key,slug] of Object.entries({kui:'kui',di:'dijiang',pao:'paoxiao',mini:'mini'})){
   const tag=variant+'-'+key;
   if(process.argv[3]&&!process.argv.slice(3).includes(tag))continue;
   const {frames,bounds}=await page.evaluate(async({key,variant,slug})=>{
    const T=await import('three');
    const api=await import('./js/world/tripo4.js');
    const {release}=await import('./js/world/four.js');
    if(variant==='tripo')await api.prepare(key,false);
    const rig=variant==='tripo'?api.make(key,()=>{throw Error('missing '+key)}):(await import('./js/world/four-'+slug+'.js')).create();
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,160);
    const gl=new T.WebGLRenderer({antialias:true});
    gl.setSize(480,300,false);
    scene.background=new T.Color(0x0e1524);
    const pivot=new T.Group();
    pivot.add(rig.root);
    pivot.rotation.y={kui:-1.02,pao:-.85,di:-.26,mini:-.48}[key];
    scene.add(pivot,new T.HemisphereLight(0xfff5eb,0xb7b5ea,1.55));
    for(const [color,power,x,y,z] of [[0xffe6ce,2.1,-3,6,6],[0x989bff,2.7,3,4,-5],[0xff9361,.6,2,1,3]]){
     const lamp=new T.DirectionalLight(color,power);lamp.position.set(x,y,z);scene.add(lamp);
    }
    const p={wind:0,hit:0,move:0,hurt:0,down:0,still:false,dt:0,t:0,id:'',recover:0};
    rig.animate(p);
    const box=new T.Box3().setFromObject(pivot,true),centre=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    if(rig.frame)centre.set(rig.frame[0],rig.frame[1],0);
    const half=rig.frame?.[2]??Math.max(size.y,size.x/1.6)*.59;
    Object.assign(cam,{left:-1.6*half,right:1.6*half,top:half,bottom:-half});
    cam.position.copy(centre);cam.position.z+=30;cam.updateProjectionMatrix();
    const frames=[];
    for(let j=0;j<36;j++){
     const t=j/15;
     Object.assign(p,{t,dt:1/15,id:key==='mini'?'mini_slam':slug+'-big',wind:t>=.2&&t<.8?Math.min(1,(t-.18)*2.7):0,
      hit:t<.8?0:Math.max(0,1-(t-.8)*2.2),hurt:t<1.8?0:Math.max(0,1-(t-1.8)*3.8)});
     p.recover=4*p.hit*(1-p.hit);
     rig.animate(p);
     gl.render(scene,cam);
     frames.push(gl.domElement.toDataURL('image/jpeg',.96).split(',')[1]);
    }
    release(rig.root);gl.dispose();gl.forceContextLoss();
    return {frames,bounds:[...size.toArray(),half]};
   },{key,variant,slug});
   console.log(tag,bounds,new Set(frames).size);
   encode(path.join(out,tag+'.mp4'),frames,15);
  }
 }finally{await browser.close()}
}
capture().catch(e=>{console.error(e);process.exit(1)});
