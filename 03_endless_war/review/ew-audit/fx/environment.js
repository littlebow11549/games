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
 switch(key){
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
