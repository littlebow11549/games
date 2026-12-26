// AR-075-M1: reversible surface relief. Reuses the authored colour sheets.
import * as T from '../../vendor/three/three.module.min.js';
export const MATERIAL_DETAIL=typeof location!=='undefined'&&new URLSearchParams(location.search).get('materials')==='new';

// Tileable, deterministic height and roughness; data maps must stay in linear space.
export function reliefMaps(image,{rock=false,size=256}={}){
  let pixels=null;
  if(image){
    const cv=document.createElement('canvas');cv.width=cv.height=size;
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,size,size);pixels=ctx.getImageData(0,0,size,size).data;
  }
  const height=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,u=x/size*Math.PI*2,v=y/size*Math.PI*2;
    const grain=Math.sin(u*37+Math.sin(v*13)*1.3)*Math.sin(v*29+Math.sin(u*7));
    const broad=Math.sin(u*3+Math.sin(v*2))*Math.cos(v*4+Math.sin(u*3));
    const value=pixels?(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255:.5;
    const crack=rock?Math.pow(Math.max(0,1-Math.abs(Math.sin(u*5+Math.sin(v*3)*1.4))/.09),2):0;
    const h=T.MathUtils.clamp(value*.58+.21+broad*.08+grain*.045-crack*.28,0,1);
    height.set([h*255,h*255,h*255,255],i);
    const r=T.MathUtils.clamp((rock?.88:.76)+broad*.09+(1-value)*.10,0,1)*255;
    rough.set([r,r,r,255],i);
  }
  const texture=data=>{const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
  return {bump:texture(height),roughness:texture(rough)};
}
export function dressSurface(material,keep,{rock=false}={}){
  if(!MATERIAL_DETAIL||material.userData.surfaceDetail)return;
  const maps=reliefMaps(material.map?.image,{rock});
  material.bumpMap=keep(maps.bump);material.roughnessMap=keep(maps.roughness);
  material.bumpScale=rock?.16:.065;material.roughness=1;
  material.userData.surfaceDetail=true;
  if(rock){
    const before=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=(s,r)=>{
      before?.call(material,s,r);
      s.vertexShader='varying vec3 stoneLocal,stoneUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stoneLocal=position;stoneUp=normal;');
      s.fragmentShader='varying vec3 stoneLocal,stoneUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       float mineral=sin(stoneLocal.x*7.+sin(stoneLocal.z*9.))*sin(stoneLocal.y*5.+stoneLocal.z*3.);
       float moss=smoothstep(.25,.8,normalize(stoneUp).y)*smoothstep(-.2,.55,mineral);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.65,1.13,.66),moss*.55);
       diffuseColor.rgb*=.95+.08*mineral;`);
    };
    material.customProgramCacheKey=()=>key+'|stone-relief-1';
  }
  material.needsUpdate=true;
}

// Encodes distance to the real pond outline; avoids foam across the middle of a pool.
export function shoreTexture(rings,keep){
  const pts=rings.flatMap(r=>r.points),xs=pts.map(p=>p.x),zs=pts.map(p=>p.y);
  const x0=Math.min(...xs)-1,z0=Math.min(...zs)-1,w=Math.max(...xs)-x0+1,d=Math.max(...zs)-z0+1,N=128;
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
