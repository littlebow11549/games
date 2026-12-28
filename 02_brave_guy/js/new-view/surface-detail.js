// AR-075-M1: reversible surface relief. Reuses the authored colour sheets.
import * as T from '../../vendor/three/three.module.min.js';
import {useNewMaterials} from './material-mode.js';
import {MATERIAL_PROFILES} from './material-profiles.js';
export const MATERIAL_DETAIL=typeof location!=='undefined'&&useNewMaterials(location.search);

// New source images are stored separately; these names are stable material slots.
const asset=new URL('../../assets/runtime/stage-art/surface-v2/',import.meta.url);
export const MATERIAL_ASSET_FILES={floor:'brave_guy_material01_forest_slate_v2.png',rock:'brave_guy_material02_moss_rock_v2.png',water:'brave_guy_material03_clear_water_v2.png',wood:'brave_guy_material04_oak_v2.png',carpet:'brave_guy_material05_carpet_v2.png',marble:'brave_guy_material06_marble_v2.png',pavers:'brave_guy_material07_pavers_v2.png',court:'brave_guy_material08_court_v2.png',jade:'brave_guy_material09_jade_v2.png',obsidian:'brave_guy_material10_obsidian_v2.png',plaster:'brave_guy_material11_plaster_v2.png',brass:'brave_guy_material12_brass_v2.png',nightCobble:'../atmo/cobble_night.webp',vaultStone:'../eye-textures/brave_guy_eyetex_floor_3-6_v2.webp'};
export async function loadSurfaceArt(renderer,kinds){
 const out={},loader=new T.TextureLoader();
 const loads=await Promise.allSettled(kinds.map(async kind=>{
  const t=await loader.loadAsync(new URL(MATERIAL_ASSET_FILES[kind],asset).href);
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());out[kind]=t;
 }));
 const bad=loads.find(x=>x.status==='rejected');
 if(bad){Object.values(out).forEach(t=>t.dispose());throw bad.reason;}
 return out;
}

export async function loadStageSurfaces(renderer,id,over){
 const base=MATERIAL_PROFILES[id];if(!base)throw Error('Missing material profile '+id);const p={...base,...over};
 const kinds=[p.floor,p.wall,p.trim,p.rock?'rock':null,p.water?'water':null,p.metal?'brass':null].filter(Boolean);
 const maps=await loadSurfaceArt(renderer,[...new Set(kinds)]);
 return {floor:maps[p.floor],wall:maps[p.wall],trim:maps[p.trim],rock:maps.rock,water:maps.water,metal:maps.brass,profile:p};
}

// Height follows authored material structure, without the V1 synthetic sine grain.
export function reliefMaps(image,{rock=false,size=512}={}){
 let pixels=null;
 if(image){const cv=document.createElement('canvas');cv.width=cv.height=size;
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,size,size);pixels=ctx.getImageData(0,0,size,size).data;}
 const height=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,u=x/size*Math.PI*2,v=y/size*Math.PI*2;
  const value=pixels?(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255:.5+.16*Math.sin(u*3)*Math.cos(v*4);
  const h=T.MathUtils.smoothstep(value,.07,.80)*255;
  height.set([h,h,h,255],i);
  const r=T.MathUtils.clamp((rock?.78:.64)+(1-value)*.24,0,1)*255;
  rough.set([r,r,r,255],i);
 }
 const texture=data=>{const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 return {bump:texture(height),roughness:texture(rough)};
}
export function dressSurface(material,keep,{rock=false,albedo,size=512}={}){
 if(!MATERIAL_DETAIL||material.userData.surfaceDetail)return;
 const maps=reliefMaps((albedo||material.map)?.image,{rock,size});
 material.bumpMap=keep(maps.bump);material.roughnessMap=keep(maps.roughness);
 material.bumpScale=rock?.12:.035;material.roughness=Math.min(1,(material.roughness??.7)*1.15);material.userData.surfaceDetail=true;
 if(rock&&albedo){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=(s,r)=>{
   before?.call(material,s,r);s.uniforms.rockSurface={value:albedo};
   s.vertexShader='varying vec3 stoneLocal,stoneUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stoneLocal=position;stoneUp=normal;');
   s.fragmentShader='varying vec3 stoneLocal,stoneUp;uniform sampler2D rockSurface;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 weights=pow(abs(normalize(stoneUp)),vec3(4.));weights/=max(dot(weights,vec3(1.)),.0001);
    vec3 p=stoneLocal*1.25;
    vec3 stone=texture2D(rockSurface,p.yz).rgb*weights.x+texture2D(rockSurface,p.xz).rgb*weights.y+texture2D(rockSurface,p.xy).rgb*weights.z;
    diffuseColor.rgb*=stone;
   `);
  };
  material.customProgramCacheKey=()=>key+'|stone-triplanar-v2';
 }
 material.needsUpdate=true;
}

// Encodes distance to the real pond outline; avoids foam across the middle of a pool.
export function shoreTexture(rings,keep){
  const pts=rings.flatMap(r=>r.points),xs=pts.map(p=>p.x),zs=pts.map(p=>p.y);
  const x0=Math.min(...xs)-1,z0=Math.min(...zs)-1,w=Math.max(...xs)-x0+1,d=Math.max(...zs)-z0+1,N=512;
  const data=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const px=x0+(x+.5)/N*w,pz=z0+(y+.5)/N*d;let dist=1e6;
    for(const ring of rings)for(let j=0;j<ring.points.length;j++){
      const a=ring.points[j],b=ring.points[(j+1)%ring.points.length],dx=b.x-a.x,dz=b.y-a.y;
      const t=T.MathUtils.clamp(((px-a.x)*dx+(pz-a.y)*dz)/(dx*dx+dz*dz||1),0,1);
      dist=Math.min(dist,Math.hypot(px-a.x-dx*t,pz-a.y-dz*t));
    }
    const v=Math.min(1,dist/2)*255;data.set([v,v,v,255],(y*N+x)*4);
  }
  const map=keep(new T.DataTexture(data,N,N,T.RGBAFormat));map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  return {map,area:new T.Vector4(x0,z0,1/w,1/d)};
}
