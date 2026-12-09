import * as T from '../../vendor/three/three.module.min.js';
import { GLTFLoader } from '../../vendor/three/addons/loaders/GLTFLoader.js';
export async function loadForestTripo(dir){
 const loader=new GLTFLoader();
 return Object.fromEntries(await Promise.all(['arch','tree','bridge','rock'].map(async id=>{
  const {scene:root}=await loader.loadAsync(new URL('night-tripo/'+id+'.glb',dir).href);
  root.updateMatrixWorld(true);
  let tris=0,hasMaps=false;
  root.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;hasMaps ||= !!o.material.map;}});
  if(!tris||!hasMaps)throw Error(id+': missing textured geometry');
  const box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  return [id,{root,box,center,size,tris}];
 })));
}
export function placeForestTripo(group,sources,{keep,raw,off,world,inRiver,contactAt,first,last,width,focus,aspect,time,streamEdge}){
 const batches={},counts={},pivot=new T.Object3D(),m=new T.Matrix4();
 function place(id,x,y,z,l,w,h,angle,floor=0){
  const {size,center,box}=sources[id];
  const turn=size.z>size.x && id==='bridge';
  pivot.position.set(x,y,z);pivot.rotation.set(0,angle+(turn?Math.PI/2:0),0);
  pivot.scale.set((turn?w:l)/size.x,h/size.y,(turn?l:w)/size.z);pivot.updateMatrix();
  (batches[id]??=[]).push(new T.Matrix4().multiplyMatrices(pivot.matrix,m.makeTranslation(-center.x,-box.min.y-floor*size.y,-center.z)));
  counts[id]=(counts[id]||0)+1;
 }
 const hash=(x,z)=>{const v=Math.sin(x*24.235+z*38.174)*13832.4422;return v-Math.floor(v);};
 const planted=[];
 for(let v=.048;v<.97;v+=.035)for(let u=.032;u<.984;u+=.059){
  const j=hash(u,v), {x,z}=world(u+(j-.5)*.047,v+(hash(v,u)-.5)*.026);
  if(inRiver(x,z,1)||(x>-31.5&&x<-16&&z>7&&z<20))continue;
  const near=Array.from({length:8},(_,i)=>Math.PI*.25*i).some(a=>raw(x+6.6*Math.cos(a),z+6.6*Math.sin(a))>.28);
  if(!near&&j<.78)continue;
  const wide=4.2+j*2.5;
  if(j>.22&&off(x,z,wide*.49)&&!planted.some(p=>Math.hypot(p.x-x,p.z-z)<4.4)){
    place('tree',x,-.035,z,wide,wide*.88,4.7+j*2.4,j*6.28);planted.push({x,z});contactAt(x,z,wide*.83);
  }else if(j>.24&&off(x,z,1.35)){
    place('rock',x,-.041,z,1.9+j*1.5,1.24+j*.58,.54+j*.86,j*6.28);contactAt(x,z,1.9);
  }
 }
 const bridgeTheta=-Math.atan2(last.z-first.z,last.x-first.x);
 const bridgeLength=Math.hypot(last.x-first.x,last.z-first.z);
 const mx=(first.x+last.x)/2,mz=(first.z+last.z)/2;
 place('bridge',mx,.018,mz,bridgeLength+.125,width*1.11,1.49,bridgeTheta,.63);
 for(let i=0;i<streamEdge.length;i++){
   const [x,z,k]=streamEdge[i],j=hash(x,z);
   const lateral=Math.abs((x-mx)*Math.sin(bridgeTheta)+(z-mz)*Math.cos(bridgeTheta));
   if(i%2===0 && off(x,z,.87) && !(Math.abs(x-mx)<bridgeLength*.54 && lateral<width*.66)){
     place('rock',x,-.04,z,1.54+k*j,1.12+k*.2,.53+j*.86,j*6.28);
     contactAt(x,z,1.8);
   }
 }
 // These two arches have exactly the visible post pairs registered in forest-volume.
 place('arch',-5.2,-.035,-43.65,4.21,1.22,4.40,-.06);contactAt(-5.2,-43.65,3.8);
 place('arch',5.9,-.035,-44.35,4.19,1.25,4.45,.10);contactAt(5.9,-44.35,3.8);
 for(const [u,v,rot,height] of [[.25,.15,-.36,4.8],[.79,.136,.28,4.8],[.36,.098,-.19,4.8],[.67,.098,.18,4.8],[.48,.065,.11,5.3],[.259,.791,-.41,3.6],[.76,.723,.41,3.6],[.305,.476,-.22,3.6],[.70,.295,.22,3.6]]){
  const {x,z}=world(u,v);
  if(off(x,z,2.45)){place('arch',x,-.095,z,height*.96,height*.30,height,rot);contactAt(x,z,4);}
 }
 for(const [id,transforms] of Object.entries(batches)){
  sources[id].root.traverse(o=>{
   if(!o.isMesh)return;
   const chunks=new Map();
   for(const t of transforms){
    const {x,z}=new T.Vector3().setFromMatrixPosition(t),k=Math.floor(x/17)+','+Math.floor(z/18);
    if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(t);
   }
   const mat=keep(o.material.clone());if(id==='arch'){mat.color.setRGB(1.10,1.07,1.17);mat.emissive.setHex(0x241a32);mat.emissiveMap=mat.map;mat.emissiveIntensity=.28;}if(id==='rock'){mat.color.setRGB(.87,.89,.97);}mat.roughness=Math.max(.83,mat.roughness??.83);mat.metalness=0;if(mat.map){mat.map.anisotropy=4;mat.bumpMap=mat.map;mat.bumpScale=id==='arch'?.042:id==='tree'?.020:id==='bridge'?0:.026;}
   if(id==='tree'){
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uForestTime:time,uForestHero:focus,uForestAspect:aspect});
     s.vertexShader='uniform float uForestTime;uniform vec3 uForestHero;varying vec4 tripoClip;varying vec4 tripoHero;varying vec3 tripoWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvec3 origin=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;\nfloat tip=smoothstep(1.8,5.,(instanceMatrix*vec4(transformed,1.)).y);\ntransformed.x+=sin(uForestTime*1.2+origin.x*.42+origin.z*.28)*tip*.022;'
     ).replace('#include <project_vertex>','#include <project_vertex>\ntripoClip=gl_Position; tripoHero=projectionMatrix*viewMatrix*vec4(uForestHero,1.); tripoWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
     s.fragmentShader='uniform vec3 uForestHero;uniform float uForestAspect;varying vec4 tripoClip;varying vec4 tripoHero;varying vec3 tripoWorld;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',
     'float r=length((tripoClip.xy/tripoClip.w-tripoHero.xy/tripoHero.w)*vec2(uForestAspect,1.));\nif(r<.145 && tripoClip.w<tripoHero.w+.21 && length(tripoWorld.xz-uForestHero.xz)<8.){ if(smoothstep(.055,.145,r)<fract(dot(mod(gl_FragCoord.xy,vec2(4.)),vec2(.7548,.5698)))) discard; }\n#include <alphatest_fragment>');
    };
    mat.customProgramCacheKey=()=>'forest-nightsway';
   }
   for(const a of chunks.values()){
    const batch=new T.InstancedMesh(o.geometry,mat,a.length);batch.name='Tripo / '+id;
    batch.receiveShadow=true;batch.castShadow=id==='arch';
    a.forEach((mm,i)=>batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(mm,o.matrixWorld)));
    batch.computeBoundingSphere();group.add(batch);
   }
  });
 }
 return counts;
}
