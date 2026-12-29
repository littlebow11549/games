// 直接呼叫遊戲內建的天空、風雨、水面與熔池材質，單獨展示，不替換遊戲場景。
import * as THREE from 'three';
import {noiseMap} from '../../../js/world/storm-surfaces.js';
import {cloudSea,scud,stormFront,rain,gustField,bolts,rushing} from '../../../js/world/storm-sky.js';
import {towerSky,vortex} from '../../../js/world/tower-surfaces.js';
import {makeCurrent,water} from '../../../js/world/tide-surface.js';
import {ar107Crucible} from '../../../js/world/ar107-atmosphere.js';

let ocean;
async function seaMap(){
 const images=await Promise.all([0,1].map(async i=>{
  const img=new Image();
  img.src=new URL('../../../assets/runtime/pic/bg/endless_war_terrain_sea_'+i+'.webp',import.meta.url).href;
  await img.decode();return img;
 }));
 const canvas=document.createElement('canvas');
 canvas.width=images[0].width;
 canvas.height=images[0].height+images[1].height;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(images[0],0,0);ctx.drawImage(images[1],0,images[0].height);
 const tex=new THREE.CanvasTexture(canvas);
 tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;tex.anisotropy=4;
 return tex;
}
export async function environment({key}){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1.6,.1,450);
 scene.background=new THREE.Color(0x0e1a31);
 const used=new Set(),keep=x=>{used.add(x);return x};
 const noise=keep(noiseMap()),focus=new THREE.Vector3();
 const clock={time:{value:0},flash:{value:0},drift:{value:0},gust:{value:new THREE.Vector2(.8,0)}};
 let run=()=>{},age=0;
 function view(x,y,z,span,pitch=.76){
  const d=span/3.2/Math.tan(Math.PI/10);
  focus.set(x,y,z);camera.position.set(x,y+Math.sin(pitch)*d,z+Math.cos(pitch)*d);camera.lookAt(focus);
 }
 if(key.startsWith('frag')||key==='bell'){
  const light=new THREE.DirectionalLight(0xffe2bf,2.4);light.position.set(-3,4,5);
  scene.add(light,new THREE.HemisphereLight(0xf9fbff,0x927bcb,1.65));
 }
 switch(key){
 case 'frag2':case 'frag3':case 'frag4':case 'frag5':{
  const {installFragments}=await import('../../../js/world/mirror-fragments.js');
  const byId=Object.fromEntries([1,2,3,4,5].map(i=>['frag'+i,{id:'frag'+i,cx:0,cz:4}]));
  const active={x:0,z:9},g={foes:[],party:{active},reduceMotion:false};
  const group=new THREE.Group();scene.add(group);
  const update=installFragments({map:{byId},g},group,keep);
  for(const piece of group.children)piece.visible=piece.name==='Memory_'+key;
  view(0,key==='frag5'?0:.9,0,13,key==='frag5'?1.54:.79);
  run=t=>{active.z=5.2+3.9*Math.cos(t*1.7);update(t)};
  break;
 }
 case 'bell':{
  const {bellCasting}=await import('../../../js/world/mirror-bell.js');
  const texture=keep(await new THREE.TextureLoader().loadAsync(new URL('../../../assets/runtime/pic/mirror/bell-taotie.png',import.meta.url).href));
  texture.colorSpace=THREE.SRGBColorSpace;
  const b=bellCasting(keep,texture),bell=new THREE.Group();
  bell.add(new THREE.Mesh(b.shell,b.face),new THREE.Mesh(b.crown,b.face));
  const bail=new THREE.Mesh(b.bail,b.gilt);bail.position.y=2.93;bell.add(bail);
  for(const [y,r] of [[.32,1.44],[.43,1.46],[.935,1.185],[2.06,.962],[2.38,.897],[2.44,.846],[2.66,.4]]){
   const rim=new THREE.Mesh(keep(new THREE.TorusGeometry(r,.022,7,72)),b.gilt);
   rim.position.y=y;rim.rotation.x=Math.PI/2;bell.add(rim);
  }
  scene.add(bell);view(0,1.65,0,6.7,.12);
  run=t=>{bell.rotation.z=Math.sin(t*1.5)*.07};break;
 }
 case 'clouds':{
  const sky=cloudSea(keep,clock,noise);
  view(60,-13,76,92);scene.add(sky.sea);run=(t,dt)=>sky.update(dt,focus,false);break;
 }
 case 'scud':view(60,-7,76,97);scene.add(scud(keep,clock,noise));break;
 case 'front':{
  const storm=stormFront(keep,clock,noise);
  view(0,0,5,38);scene.add(storm.mesh);run=t=>storm.update(t%5*4-8,0);break;
 }
 case 'rain':{
  const drops=rain(keep,clock);
  view(0,0,0,16,.4);scene.add(drops.lines);drops.update(focus);break;
 }
 case 'gust':{
  const gust=gustField(keep,clock,noise);
  view(0,0,0,18,1);scene.add(gust.mesh);
  const room={x0:-9,z0:-8,x1:9,z1:8,cx:0,cz:0,w:18,h:16};
  run=t=>gust.show(room,[1,0],t%3<1?1:0,t%3>=1?1:0,[]);break;
 }
 case 'bolts':{
  const flash=bolts(keep);
  view(0,5,0,19,.15);scene.add(...flash.pool);
  run=(t,dt)=>{if(t%.64<dt)flash.strike(0,0);flash.update(dt)};break;
 }
 case 'rushing':{
  const rush=rushing(keep,clock,noise);
  view(58,1,32,85,1);scene.add(rush.group);rush.set(1);break;
 }
 case 'tower':{
  const sky=towerSky(keep,clock,noise);view(45,-17,40,140);scene.add(sky.sea);
  run=t=>sky.update(focus,(1-Math.cos(t*.85))*.5);break;
 }
 case 'eye':{
  const swirl=vortex(keep,clock,noise);scene.add(swirl);
  swirl.scale.set(34,1,30);view(0,0,0,39,.95);break;
 }
 case 'molten':{
  const lava=ar107Crucible(keep,clock,noise,{cx:0,z0:9});scene.add(lava);
  view(0,2.5,0,17,.88);break;
 }
 default:{
  const waves=await(ocean??=seaMap());
  const [tint,depth]={port:[0x092749,1],shrine:[0x073334,1],shallow:[0x098489,.43],deep:[0x031427,.94]}[key];
  const mat=keep(water(clock.time,keep(makeCurrent()),waves,tint,depth));
  const plane=new THREE.Mesh(keep(new THREE.PlaneGeometry(120,120).rotateX(-Math.PI/2)),mat);
  scene.add(plane);view(0,0,0,20,.76);
  if(key==='shallow')run=(t,dt)=>{
   const wakes=mat.uniforms.wakes.value;
   if(t-wakes[0].z>.18)wakes.unshift(wakes.pop().set(3*Math.sin(t*1.5),2*Math.cos(t*1.5),t));
  };
 }
 }
 return {
  frame(dt,gl){
   clock.time.value=age+=dt;
   clock.drift.value=age;
   clock.flash.value=Math.max(0,1-(age%4)*3);
   run(age,dt);
   gl.render(scene,camera);
  },
  reset(){age=0},
  close(){for(const x of used)x.dispose?.()}
 };
}
