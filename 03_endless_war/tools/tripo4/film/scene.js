import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
const W=1280,H=720,pi=Math.PI;
const names={mini:'小型巨獸',kui:'夔',pao:'狍鴞',di:'帝江'};
const levels={mini:'1-1',kui:'3-2',pao:'4-2',di:'6-1'};
const clips=[['idle','待機',58],['move','移動',48],['attack','攻擊',26],['skill','技能',42],['hit','受擊',18],['death','死亡',49]];
const total=clips.reduce((n,t)=>n+t[2],0);
const pairs=[['mini',32,'kui',-32],['pao',39,'di',-19],['mini',-125,'kui',117],['pao',-110,'di',53]];
const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
const off=document.createElement('canvas');off.width=W;off.height=H;
const base=off.getContext('2d');
const gold='#ffd798',white='#f5f8ff',faint='#9cb0cb';
function txt(str,x,y,size,color=white,align='left'){
 g.fillStyle=color;g.font=size+'px TC';g.textAlign=align;g.fillText(str,x,y)
}
function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function haze(ctx,x,y,w,h,col){
 ctx.save();ctx.translate(x,y);ctx.scale(w,h);
 const a=ctx.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,col);a.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=a;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function backdrop(){
 const grad=base.createLinearGradient(0,0,0,720);
 [[0,'#070f20'],[.25,'#11213e'],[.62,'#182741'],[.8,'#0c162a'],[1,'#070d19']].forEach(pair=>grad.addColorStop(...pair));
 base.fillStyle=grad;base.fillRect(0,0,W,H);
 for(const x of [320,960]){
   haze(base,x,315,460,370,'#416292a8');
   haze(base,x,556,385,80,'#35588a99');
   for(const w of [220,232,275]){
    base.strokeStyle=w<275?'#8ab9fc21':'#8ab9fc10';base.lineWidth=1;base.beginPath();base.ellipse(x,548,w,.182*w,0,0,2*pi);base.stroke();
   }
 }
 const seed=i=>Math.sin(i*133.3747)**2*287.11%1;
 for(let i=1;i<420;i++){
   base.fillStyle='rgba(182,207,239,'+(.1+.28*seed(i+97))+')';
   base.fillRect(seed(i*2)*1280,80+480*seed(i*2+1),1+seed(i),1+seed(i));
 }
}
function labels(frame,j,progress,pair,models,overlay){
 rect(34,21,5,33,gold);txt('無盡之戰',55,49,30);txt('巨獸動作展示',207,48,22,faint);
 txt(['正側視角','正側視角','背側視角','背側與側面'][pair],1239,45,21,gold,'right');
 rect(34,74,1212,1,'#8bb1df44');
 rect(639,102,1,471,'#8bb1df21');
 models.forEach((m,i)=>{
  let x=320+i*640;
  g.font='30px TC';const width=g.measureText(names[m.id]).width;
  rect(x-width/2-68,610,45,2,'#ffd798a6');rect(x+width/2+23,610,45,2,'#ffd798a6');
  txt(names[m.id],x,621,30,white,'center');
 })
 const start=34,s=(W-2*start)/6;
 for(let i=0;i<6;i++){
   let xpos=start+s*i;rect(xpos,652,s-6,3,'#273958');
   if(i<=j)rect(xpos,652,(s-6)*(i===j?progress:1),3,i===j?gold:'#967759');
   txt(clips[i][1],xpos+s*.5,693,24,i===j?gold:faint,'center');
 }
}
const loader=new GLTFLoader();
async function init(id){
 const gltf=await loader.loadAsync('/'+id+'.glb'),node=gltf.scene;
 const mixer=new T.AnimationMixer(node);
 const act=Object.fromEntries(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]));
 const group=new T.Group();group.add(node);
 node.traverse(v=>{if(v.isMesh){v.frustumCulled=false}});
 return {id,node,group,mixer,act,last:null}
}
function pose(m,clip,t){
 let a=m.act[clip];if(!a)throw Error('Missing '+m.id+' '+clip);
 if(a!==m.last){m.last?.stop();a.reset().setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();a.paused=true;m.last=a}
 a.time=t*a.getClip().duration;m.mixer.update(0);
 m.group.updateMatrixWorld(true);
}
function fit(m,side,yaw){
 let g=m.group;g.position.set(0,0,0);g.scale.setScalar(1);g.rotation.set(.155,yaw*pi/180,0,'XYZ');
 const bbox=new T.Box3();
 for(const [clip] of clips)for(let i=0;i<=12;i++){pose(m,clip,i/12);bbox.expandByObject(g,true)}
 const s=bbox.getSize(new T.Vector3()),c=bbox.getCenter(new T.Vector3());
 const scale=Math.min(580/s.x,482/s.y);
 g.scale.setScalar(scale);
 g.position.set(320+640*side-c.x*scale,720-580-bbox.min.y*scale,0);
 console.log(m.id,'scale',scale.toFixed(1),JSON.stringify(g.position),JSON.stringify(s));
 m.scale=scale;m.side=side;m.yaw=yaw;
}
function shadow(m){
 let group=m.group, x=group.position.x,y=H-group.position.y;
 const p=new T.Vector3(),d=new T.Vector3();
 let x0=0,y0=0,num=0;
 m.node.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return;
   for(let i=0;i<mesh.geometry.attributes.position.count;i+=18){
    mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
    let height=(p.y-group.position.y)*Math.cos(.155)+p.z*Math.sin(.155);
    const px=p.x, py=y+Math.sin(.155)*(p.z*Math.cos(.155)-(p.y-group.position.y)*Math.sin(.155));
    if(height<.36*m.scale){x0+=px;y0+=py;num++}
    if(height<.050*m.scale)haze(g,px,py,25,5,'rgba(1,4,12,'+(.12*(1-height/(.056*m.scale)))+')')
   }
 });
 if(num>0){x=x0/num;y=y0/num}
 haze(g,x,y,Math.min(171,m.scale*.36),26,m.id==='di'?'#00041288':'#01020ad9')
}
export async function render(sampled,limit){
 await document.fonts.load('30px TC');backdrop();
 const renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 renderer.setSize(1280,520,false);renderer.setClearColor(0,0);
 const camera=new T.OrthographicCamera(0,1280,640,120,1,4000);camera.position.z=2000;
 const scene=new T.Scene();
 scene.add(new T.HemisphereLight(0xfff4ef,0xb0bff6,1.68));
 function sun(c,v,x,y,z){
  const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);scene.add(l);
 }
 sun(0xffedd5,2.2,-3,6,6);sun(0x8eb6ff,3.3,3,4,-5);sun(0xffdfe3,1,4,0,7);
 const db={};
 for(let i=0;i<limit;i++){
  const [a,yaw,b,yaw2]=pairs[i];
  let models=[db[a]??=await init(a),db[b]??=await init(b)];
  for(let ix=0;ix<models.length;ix++){
   const m=models[ix];scene.add(m.group);fit(m,ix,ix===0?yaw:yaw2)
  }
  let tm=performance.now(),count=0;
  for(let frame=0;frame<total;frame++){
   if(sampled&&![0,72,119,144,153,179,236].includes(frame))continue;
   let j=0,k=frame;
   while(k>=clips[j][2])k-=clips[j++][2]
   const [name,label,frames]=clips[j];
   let t=k/(frames-1);
   if(name==='move')t=(k%24)/24;
   if(name==='death')t=Math.min(1,t*1.28);
   g.drawImage(off,0,0);
   for(const m of models){pose(m,name,t);shadow(m)}
   renderer.render(scene,camera);g.drawImage(renderer.domElement,0,80);
   labels(frame,j,k/(frames-1),i,models);
   await window.save(i+'-'+frame,canvas.toDataURL('image/jpeg',.963));count++;
   if(frame%60===59)console.log('pair',i,'frame',frame,'ms/frame',Math.round((performance.now()-tm)/count))
  }
  console.log('done',i,count,'ms/frame',Math.round((performance.now()-tm)/count));models.forEach(m=>scene.remove(m.group))
 }
 renderer.dispose()
}
