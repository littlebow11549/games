import * as T from '../../vendor/three/three.module.min.js';

import {navigation,encounters} from './illustrated-route.js?v=20261225ev';
import {fitForestBridgeNavigation} from './forest-bridge-polish.js?v=20261225ev';

import {loadForestTripo,placeForestTripo} from './forest-tripo.js?v=20261225ev';

const dir=new URL('../../assets/runtime/stage-art/',import.meta.url);
const mats=new URL('forest-volume/',dir), original=new URL('routes/2-1/',dir);
// Collision and the hidden supply cache are shared with the eye-level view.
export const SUPPLIES={x:26.2,z:-23.7,reach:1.1};
export function forestNavigation(m,source,night=true){
 const meta=fitForestBridgeNavigation(navigation(m,source),m);
 if(night){
   const native=meta.boundary;
   const posts=[[-6.96,-43.54],[-3.54,-43.75],[4.30,-44.19],[7.57,-44.52]];
   const hit=(q,r=.2)=>posts.some(([x,z])=>Math.abs(q.x-x)<.38+r&&Math.abs(q.z-z)<.55+r);
   meta.boundary={
     blocked(q,r){return native.blocked(q,r)||hit(q,r);},
     lineClear(a,b,r){
       if(!native.lineClear(a,b,r))return false;
       const k=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.16));
       for(let i=0;i<=k;i++)if(hit({x:a.x+(b.x-a.x)*i/k,z:a.z+(b.z-a.z)*i/k},r))return false;
       return true;
     }
   };
 }
 return meta;
}
export async function prepareForestVolume(night=false){
 const get=async(name)=>{const a=await fetch(new URL(name,original));if(!a.ok)throw Error('Forest '+a.status+' '+name);return a};
 const l=new T.ImageLoader();
 const files=['ground','bark','rock','leaves','canopy','herbs','riverstone','soil','walk-paint'];
 if(night)files.push('moon-slate');
 const [m,b,...images]=await Promise.all([get('scene.json').then(r=>r.json()),get('walk.bin').then(r=>r.arrayBuffer()),...files.map(n=>l.loadAsync(new URL(n+'.webp?v=green1',mats).href))]);
 const models=night?await loadForestTripo(dir):null;
 const source=new Uint8Array(b), meta=forestNavigation(m,source,night);

 return {meta,dress:(scene,sun,camera,hero)=>dress(scene,sun,m,source,meta,Object.fromEntries(files.map((n,i)=>[n,images[i]])),camera,hero,models)};
}
function dress(scene,sun,m,field,meta,images,camera,hero,models){
 const night=!!models;
 const hidden=sun.parent.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target);hidden.forEach(o=>o.visible=false);
 const oldBg=scene.background,oldFog=scene.fog,oldSun=sun.color.clone(),oldPower=sun.intensity;
 const hemi=sun.parent.children.find(o=>o.isHemisphereLight),oldFill=hemi?.intensity;
 const oldSky=hemi?.color.clone(),oldHemiGround=hemi?.groundColor.clone();
 if(hemi){hemi.intensity=night?1.18:1.47;if(night){hemi.color.setHex(0xb6adce);hemi.groundColor.setHex(0x77718c);}}
 sun.color.set(night?0xc4aae9:0xffefd0);sun.intensity=night?.97:1.18;
 scene.background=new T.Color(night?0x161322:0x21342b);scene.fog=night?new T.FogExp2(0x201d30,.011):null;
 const group=new T.Group();group.name='Black Forest / hand-painted terrain and canopy';scene.add(group);
 if(night){
  const moonKey=new T.PointLight(0xc9acfc,40,19,2);
  moonKey.position.set(-4.3,5.4,-43.1);group.add(moonKey);
  const accent=new T.PointLight(0x9e91bf,14,9,2);
  accent.position.set(-24,2.2,11.5);group.add(accent);
 }
 const disposables=new Set(),keep=x=>(disposables.add(x),x);
 const time={value:0}, focus={value:new T.Vector3(500,500,500)}, aspect={value:1},red=matchMedia('(prefers-reduced-motion: reduce)');let r=10206083;
 const rnd=()=>((r=Math.imul(r,1664525)+1013904223|0)>>>0)/4294967296;
 const rr=(a,b)=>a+(b-a)*rnd();
 const W=m.width,D=m.depth,[fw,fh]=m.fieldSize,world=(x,y)=>({x:(x-.5)*W,z:(y-.5)*D});
 function raw(x,z){const a=Math.floor((x/W+.5)*fw),b=Math.floor((z/D+.5)*fh);return a<0||b<0||a>=fw||b>=fh?0:field[b*fw+a]/32}
 const off=(x,z,r=.3)=>meta.boundary.blocked({x,z},.001)&&raw(x,z)<.001&&[[r,0],[-r,0],[0,r],[0,-r],[r*.707,r*.707],[-r*.707,r*.707],[r*.707,-r*.707],[-r*.707,-r*.707]].every(([dx,dz])=>raw(x+dx,z+dz)<.001);
 function tex(k,tiled=false,flip=true){const t=keep(new T.Texture(images[k]));t.colorSpace=T.SRGBColorSpace;t.flipY=flip;t.anisotropy=4;t.wrapS=t.wrapT=tiled?T.MirroredRepeatWrapping:T.ClampToEdgeWrapping;t.needsUpdate=true;return t;}
 const ground=tex('ground',true),bark=tex('bark',true),stone=tex('rock',true),stoneNew=tex('riverstone',true),soil=tex('soil',true),leaves=tex('leaves'),canopy=tex('canopy'),herbs=tex('herbs'),walkPaint=tex('walk-paint',false,false);
 const meadowW=512,meadowH=896,coverage=new Uint8Array(meadowW*meadowH*4);
 const centers=m.arenas.map(a=>[...Object.values(world(a[0]*.01,a[1]*.01)),a[2]*W*.01,a[3]*D*.01]);
 // Field texture: path must agree with native collision. Landscape UVs do not include any painted wall/tree silhouettes.
 for(let j=0;j<meadowH;j++)for(let i=0;i<meadowW;i++){
   const p=world(i/(meadowW-1),j/(meadowH-1)),d=raw(p.x,p.z),k=(j*meadowW+i)*4;
   const patch=.5+.22*Math.sin(p.x*.59+Math.sin(p.z*.23)*2.4)+.20*Math.sin(p.z*.53+p.x*.29);
   const clear=centers.reduce((h,[x,z,rx,rz])=>Math.max(h,1-((p.x-x)/rx)**2-((p.z-z)/rz)**2),0);
   const scatter=d>.2?Math.max(0,Math.min(1,1-clear*.76-(patch-.5)*.5)):0;
   const border=d>0?Math.min(1,d*1.2):0;
   coverage[k]=Math.round(border*scatter*255);coverage[k+1]=Math.round(clear*255);coverage[k+2]=Math.round(Math.max(.0,Math.min(1,patch))*255);coverage[k+3]=Math.round(Math.min(1,d/.82)*255);
 }
 const mask=keep(new T.DataTexture(coverage,meadowW,meadowH,T.RGBAFormat));mask.minFilter=mask.magFilter=T.LinearFilter;mask.needsUpdate=true;
 const floor=keep(new T.MeshStandardMaterial({map:ground,roughness:.94,color:0xffffff}));
 floor.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{fSoil:{value:soil},fWorld:{value:new T.Vector2(W,D)},fMask:{value:mask},fWalkPaint:{value:walkPaint},fSlate:{value:night?tex('moon-slate',true):stoneNew},fNight:{value:Number(night)}});
  s.vertexShader='varying vec2 fPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfPos=(modelMatrix*vec4(transformed,1.0)).xz;');
  s.fragmentShader='varying vec2 fPos;uniform vec2 fWorld;uniform sampler2D fSoil;uniform sampler2D fMask;uniform sampler2D fWalkPaint;uniform sampler2D fSlate;uniform float fNight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 posUv=fPos/fWorld+.5;vec4 m=texture2D(fMask,posUv);vec3 maskv=m.rgb;
   vec2 muv=fPos/vec2(7.9,7.3);
   vec3 moss=texture2D(map,muv).rgb;
   vec3 path=texture2D(fSoil,mat2(.92,-.39,.39,.92)*muv*.71+.37).rgb;
   float lm=.90+.22*sin(fPos.x*.45+sin(fPos.y*.31)*2.)+.10*maskv.b;
   moss=moss*vec3(.82,1.02,.88)*lm;
   vec3 c=mix(moss,path*vec3(.82,.86,.81),smoothstep(.03,.84,maskv.r)*.33);
   c=mix(c,mix(moss*vec3(1.12,1.12,.96),path,.28),maskv.g*.60);
   vec3 art=texture2D(fWalkPaint,posUv).rgb;
   art=mix(art,art*vec3(.94,1.04,1.13),.48);
   art*= .82+.15*smoothstep(-.4,.8,sin(fPos.x*.54+sin(fPos.y*.25)*2.));
   vec3 actual=mix(c,art,smoothstep(.04,.96,m.a)*.98);

   if(fNight>.5){
     float l=dot(actual,vec3(.26,.58,.16));
     actual=mix(actual*.56,vec3(l*.53,l*.53,l*.64),.61);
     actual=mix(actual,vec3(l*.65,l*.62,l*.69),smoothstep(.14,.77,maskv.r)*.74);
     vec2 bossUV=(fPos-vec2(1.46,-41.8))/vec2(15.,9.8);
     float bossBand=1.-smoothstep(.61,1.12,length(bossUV));
     vec3 slab=texture2D(fSlate,fPos/vec2(9.4,7.8)).rgb;
     float sl=dot(slab,vec3(.24,.59,.17));
     actual=mix(actual,slab*vec3(.74,.69,.79),bossBand*smoothstep(.07,.62,m.a)*.94);
     float moonwash=exp(-length((fPos-vec2(-4.0,-44.0))/vec2(8.,13.))*3.);
     actual+=vec3(.036,.016,.063)*moonwash;
   }
   diffuseColor.rgb*=actual;
  `);
 };
 const terrain=keep(new T.PlaneGeometry(W,D,night?105:1,night?171:1).rotateX(-Math.PI/2));
 if(night){
   const p=terrain.attributes.position;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=p.getZ(i);
     const away=[[-1,-1],[-1,1],[1,-1],[1,1],[0,0]].every(([a,b])=>raw(x+a*.73,z+b*.73)===0);
     if(away && x>-.365*W)p.setY(i,-.008+Math.max(0,Math.sin(x*.37)*Math.sin(z*.28))*.14);
   }terrain.computeVertexNormals();
 }const plane=new T.Mesh(terrain,floor);plane.position.y=-.04;plane.receiveShadow=true;group.add(plane);
 const standard=(c,map=null)=>keep(new T.MeshStandardMaterial({color:c,map,roughness:.92}));
 const wood=standard(0xf2d2a1,bark),rock=standard(0xe7e6de,stone),cliff=standard(0xe1e5dc,stoneNew),lichen=standard(0x899455,ground);
 const deckWood=standard(0xf1d1a5,bark),deckShade=standard(0xc9ad8e,bark),darkWood=standard(0x795936,bark),amber=keep(new T.MeshStandardMaterial({color:0xffd79a,emissive:0xffa842,emissiveIntensity:1.45,roughness:.56}));
 deckWood.emissive.setHex(0x856246);deckWood.emissiveMap=bark;deckWood.emissiveIntensity=.24;deckShade.emissive.copy(deckWood.emissive);deckShade.emissiveMap=bark;deckShade.emissiveIntensity=.18;
 const moon=keep(new T.MeshStandardMaterial({color:0x77d9e4,emissive:0x35c7e0,emissiveIntensity:.7,roughness:.33,metalness:.14}));
 const shadeMap=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(10,23,21,.55)');g.addColorStop(.5,'rgba(10,23,21,.25)');g.addColorStop(1,'rgba(10,23,21,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return keep(new T.CanvasTexture(c));})();
 const shadow=keep(new T.MeshBasicMaterial({map:shadeMap,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 const contact=keep(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2));
 const cyl=keep(new T.CylinderGeometry(.64,1,1,9,3)),branch=keep(new T.CylinderGeometry(.53,1,1,7,1));
 const boxG=keep(new T.BoxGeometry(1,1,1)),diamond=keep(new T.CylinderGeometry(0,.58,1,6));
 const spikes=keep(new T.CylinderGeometry(.42,.58,1,6));
 const cap=keep(new T.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI*.57));
 const stoneGeo=keep(new T.IcosahedronGeometry(1,2)), lowRock=keep(new T.IcosahedronGeometry(1,1));
 // Planar world wraps on chunky strata, with authored UVs and soft normals.
 for(const geo of [stoneGeo,lowRock]){
   const p=geo.attributes.position,uv=geo.attributes.uv;
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     const wob=.94+.10*Math.sin(x*6.7+y*2.9+z*4.1);p.setXYZ(i,x*wob,y*(.88+.13*Math.sin(x*4.5+z*5.3)),z*wob);
     uv.setXY(i,.51+x*.44,.50+y*.38+z*.16);
   }geo.computeVertexNormals();
 }
 function card(t,c,cut=.45,wind=.05){const material=keep(new T.MeshStandardMaterial({map:t,color:c,side:T.DoubleSide,alphaTest:cut,roughness:1,depthWrite:true}));
    material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{fTime:time,fHero:focus,fAspect:aspect});
      s.vertexShader='uniform float fTime; uniform vec3 fHero; varying vec4 fClip; varying vec4 fFocusClip; varying vec3 fWorldPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 place=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      transformed.x+=sin(fTime*1.27+place.x*.81+place.z*.27)*pow(uv.y,1.4)*${wind.toFixed(3)};
      transformed.z+=sin(fTime*.99+place.z*.63)*uv.y*${(wind*.70).toFixed(3)};
      `).replace('#include <project_vertex>',`#include <project_vertex>
        fClip=gl_Position; fFocusClip=projectionMatrix*viewMatrix*vec4(fHero,1.); fWorldPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      `);
      s.fragmentShader='uniform vec3 fHero;uniform float fAspect; varying vec4 fClip; varying vec4 fFocusClip; varying vec3 fWorldPos;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
        vec4 focusClip=fFocusClip;
        vec2 diff=fClip.xy/fClip.w-focusClip.xy/focusClip.w;
        float thread=length(diff*vec2(fAspect,1.));
        if (fClip.w<focusClip.w+.38 && fWorldPos.y>1.08 && thread<.17
            && length(fWorldPos.xz-fHero.xz)<7.)
           diffuseColor.a*=smoothstep(.055,.17,thread);
        #include <alphatest_fragment>`);
    };material.customProgramCacheKey=()=>String(wind)+':'+c;return material;}
 const leavesMat=card(canopy,0xfce7a3,.48,.047),deepMat=card(leaves,0xa8c9a1,.52,.053),herb=card(herbs,0xe1e9c4,.45,.073);
 const leafCard=keep(new T.PlaneGeometry(1,1));
 const matsBy=new Map(), shadowBatch=[];
 const ob=new T.Object3D(),vertical=new T.Vector3(0,1,0);
 function item(geo,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0,tint=null,cast=true){
    if(!matsBy.has(geo))matsBy.set(geo,new Map());
    const map=matsBy.get(geo);if(!map.has(mat))map.set(mat,[]);const a=map.get(mat);
    ob.position.set(x,y,z);ob.rotation.set(rx,ry,rz);ob.scale.set(w,h,d);ob.updateMatrix();
    a.push([ob.matrix.clone(),tint,cast]);
 }
 function beam(geo,mat,a,b,rad,cast=true){
   const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),p=A.clone().addScaledVector(v,.5);
   const q=new T.Quaternion().setFromUnitVectors(vertical,v.clone().normalize()),e=new T.Euler().setFromQuaternion(q);
   item(geo,mat,p.x,p.y,p.z,rad,v.length(),rad,e.x,e.y,e.z,null,cast);
 }
 function contactAt(x,z,s=.85){shadowBatch.push([x,z,s]);}
 function tree(x,z,s,pale,dominant=false){
   if(night)return;
   const h=s*rr(3.1,4.5),rot=rr(0,6.28),thick=s*rr(.37,.56),tx=x+rr(-.45,.45)*s,tz=z+rr(-.38,.38)*s;
   beam(cyl,pale?wood:darkWood,[x,.05,z],[tx,h,tz],thick);
   beam(cyl,wood,[x,.02,z],[x+(tx-x)*.42,1.3*s,z+(tz-z)*.42],thick*1.19);
   for(let a=0;a<4;a++){
      const v=rot+a*1.57,u=rr(.70,1.2)*s,xx=x+Math.cos(v)*u,zz=z+Math.sin(v)*u;
      if(!off(xx,zz,.13))continue;
      beam(branch,wood,[x,.66*s,z],[xx,.095,zz],thick*rr(.35,.52));
   }
   for(let i=0;i<4;i++){
      const a=rot+i*1.57,rad=rr(.82,1.25)*s,dx=Math.cos(a)*rad,dz=Math.sin(a)*rad,y=h*rr(.82,1.02);
      beam(branch,wood,[tx,h*.60,tz],[tx+dx,y,tz+dz],thick*.46);
   }
   for(let k=0;k<(dominant?13:8);k++){
      const a=rot+k*2.399963,rad=Math.sqrt((k+.7)/(dominant?13:8))*s*rr(1.08,1.7),xx=tx+Math.cos(a)*rad,zz=tz+Math.sin(a)*rad;
      if(!off(xx,zz,.32)) continue;
      const y=h+s*rr(-.50,.50),scale=s*rr(1.37,2.24);
      const mat=k<3||!pale?deepMat:leavesMat;
      item(leafCard,mat,xx,y,zz,scale,scale*.88,scale,-.91+rr(-.25,.26),rr(-.64,.65),a,0xffffed,false);
      if(k%2===0)item(leafCard,mat,xx,y+.15,zz,scale*.92,scale*.78,scale,-.65+rr(-.24,.26),.71+rr(-.42,.42),-a,0xfff9df,false);
   }
   contactAt(x,z,s*3.65);
 }
 function boulder(x,z,s,mat=rock,variant=0){
   if(night)return;
   item(variant?lowRock:stoneGeo,mat,x,s*.30,z,s*rr(.8,1.24),s*rr(.45,.79),s*rr(.58,.86),rr(-.28,.28),rr(-3,3),rr(-.24,.25),0xf0f1e7);
   if(variant===0)item(lowRock,lichen,x-.13*s,s*.48,z-.12*s,s*.66,s*.23,s*.51,rr(-.14,.14),rr(0,6),.08,0xb4c681);
   contactAt(x,z,s*2.05);
 }
 // Stratified foliage rings. Every trunk and solid rock is placed against the original navigable field, not stamped on top of the path.
 // The west stream follows the old bend. Its water shader is independent from the painted ground.
 // The clearance mask prevents water from being rendered over traversable terrain.
 const river=new T.CatmullRomCurve3([[.14,.93],[.10,.86],[.145,.78],[.115,.71],[.20,.65],[.167,.596],[.135,.548],[.14,.49],[.13,.41],[.15,.36],[.18,.31],[.125,.24],[.15,.18],[.13,.10]].map(([a,b])=>{const p=world(a,b);return new T.Vector3(p.x,.007,p.z)}));
 const riverW=t=>1.48+.62*Math.sin(t*23)+.22*Math.cos(t*39);
 // Keep tree roots and boulders out of the open river and away from both bridge mouths.
 const wetCenter=Array.from({length:92},(_,i)=>{const t=i/91,p=river.getPointAt(t);return [p.x,p.z,riverW(t)];});
 const inRiver=(x,z,extra=0)=>wetCenter.some(([a,b,w])=>(x-a)**2+(z-b)**2<(w+extra)**2);
 const inBridgeFrame=(x,z)=>x>-31.9&&x< -16&&z>7.1&&z<19.4;
 const placed=[],trees=[],rocks=[];const spacing=2.35;
 const count={near:0,back:0,rock:0,herbs:0};
 function space(x,z,d){return placed.every(p=>(p[0]-x)**2+(p[1]-z)**2>d*d);}
 for(let j=0;j<53;j++)for(let i=0;i<33;i++){
   const x=(i-16)*spacing+rr(-.87,.87),z=(j-26)*spacing+rr(-.92,.92);
   if(Math.abs(x)>W*.493||Math.abs(z)>D*.49||!off(x,z,.54)||inRiver(x,z,.56))continue;
   let dist=Infinity;
   for(let k=0;k<8;k++){const a=k*Math.PI*.25;for(const d of [1,2,3.2,4.6,6.1,8]){if(d>=dist)break;if(raw(x+Math.cos(a)*d,z+Math.sin(a)*d)>.13){dist=d;break;}}}
   const near=dist<=3.2, back=dist<=8;
   const kind=rnd();
   if(back&&!inBridgeFrame(x,z)&&kind<.39&&space(x,z,near?2.9:2.4)&&count.near+count.back<149){
      const s=near?rr(.52,.93):rr(.80,1.34);
      if(!off(x,z,s*.54))continue;tree(x,z,s,rnd()<.76,near);placed.push([x,z]);trees.push([x,z,s]);
      near?count.near++:count.back++;
   } else if(back&&kind<.72 && count.rock<165){
      const s=near?rr(.34,.87):rr(.56,1.29);
      if(off(x,z,s*.77)&&!inRiver(x,z,s*.32)&&(!inBridgeFrame(x,z)||s<.58)){boulder(x,z,s,near?rock:cliff,near?0:1);count.rock++;rocks.push([x,z,s]);}
   }
   if((near||back&&rnd()<.27)&&off(x,z,.30)&&count.herbs<380){
       for(let t=0;t<3;t++){
        const a=x+rr(-.56,.56),b=z+rr(-.56,.56);if(!off(a,b,.21)||inRiver(a,b,.25))continue;
        const k=rr(.41,.99),ang=rr(-3.14,3.14);
        item(leafCard,herb,a,k*.30,b,k,k*.79,k,-.96+rr(-.18,.32),ang,.15,0xf2edda,false);
        if(t===0)item(leafCard,herb,a,k*.29,b,k,k*.80,k,-.91,ang+1.65,-.21,0xdde8d9,false);
        count.herbs++;
       }
   }
 }
 // Dense undergrowth clusters break the lawn-like strip at each clearing.
 for(let j=0;j<760;j++){
   const a=centers[j%3],q=j*2.399963,p={x:a[0]+Math.cos(q)*(a[2]+rr(-1.5,5)),z:a[1]+Math.sin(q)*(a[3]+rr(-1.1,4))};
   if(!off(p.x,p.z,.45)||inRiver(p.x,p.z,.25))continue;
   const h=rr(.30,.86), ang=rr(0,6.28);
   item(leafCard,j%5===0?herb:(j%2===0?deepMat:leavesMat),p.x,h*.31,p.z,h*1.75,h,h,-1.02+rr(-.22,.22),ang,rr(-.21,.23),0xe6eec6,false);
   if(j%28===0)boulder(p.x,p.z,rr(.35,.58),cliff,1);
 }
 const streamP=[],streamUV=[],streamI=[],edge=[];
 const streamSeg=144;
 for(let i=0;i<=streamSeg;i++){const t=i/streamSeg,p=river.getPointAt(t),e=river.getTangentAt(t),n=new T.Vector3(-e.z,0,e.x),delta=riverW(t);for(const s of [-1,1]){
   const q=p.clone().addScaledVector(n,s*delta);streamP.push(q.x,q.y,q.z);streamUV.push(s<0?0:1,t);
   if(i%3===0&&off(q.x,q.z,.31))edge.push([q.x,q.z,.37+rr(0,.37)]);
 }if(i<streamSeg){const o=i*2;streamI.push(o,o+2,o+1,o+1,o+2,o+3);}}
 const riverG=keep(new T.BufferGeometry());riverG.setIndex(streamI);riverG.setAttribute('position',new T.Float32BufferAttribute(streamP,3));riverG.setAttribute('uv',new T.Float32BufferAttribute(streamUV,2));riverG.computeVertexNormals();
 const riverMat=keep(new T.ShaderMaterial({
  side:T.DoubleSide,transparent:night,depthWrite:!night,uniforms:{time,fNight:{value:Number(night)},nav:{value:mask},ext:{value:new T.Vector2(W,D)}},
  vertexShader:`varying vec2 uvw;varying vec2 wp;void main(){uvw=uv;wp=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float time;uniform float fNight;uniform sampler2D nav;uniform vec2 ext;varying vec2 uvw;varying vec2 wp;
   float ss(float a){return pow(max(0.,sin(a)),12.);}
   void main(){
    vec3 navigation=texture2D(nav,wp/ext+.5).rgb;
    if(max(navigation.r,navigation.g)>.13)discard;
    float wave=ss(uvw.y*455.+uvw.x*12.+time*4.+sin(uvw.x*9.+uvw.y*39.)*1.7);
    float drift=ss(uvw.y*197.+sin(uvw.x*15.-time*.8)*2.4+time*2.)*.62;
    float streak=ss(uvw.y*335.+uvw.x*4.7+sin(uvw.x*23.+uvw.y*59.)*2.6+time*3.4);
    streak*=smoothstep(.42,.71,sin(uvw.x*21.+uvw.y*17.+time*.31)*.5+.5);
    float shore=smoothstep(.33,.49,abs(uvw.x-.5))*(.55+.45*sin(uvw.y*173.+time*3.5));
    vec3 low=vec3(.016,.102,.108),high=vec3(.024,.245,.265);
    vec3 c=mix(high,low,smoothstep(.08,.48,abs(uvw.x-.48)))+(wave*.145+drift*.145+streak*.105+shore*.10)*vec3(.29,.73,.76);
    vec3 nightWater=vec3(.012,.016,.040)
      +(wave*.027+streak*.032+drift*.026)*vec3(.50,.46,.81)
      +shore*.023*vec3(.60,.57,.82);
    c=mix(c,nightWater,fNight);
    float onBank=smoothstep(.13,.47,abs(uvw.x-.5));
    float flicker=ss(sin(uvw.y*186.+time*2.)*2.4 + uvw.y*477.+time*3.41);
    c+=vec3(.081,.093,.141)*onBank*flicker*fNight;
    gl_FragColor=vec4(c,mix(1.,1.-smoothstep(.437,.5,abs(uvw.x-.5)),fNight));
    #include <colorspace_fragment>
   }`
 }));
 group.add(new T.Mesh(riverG,riverMat));
 for(const [x,z,s] of edge)if(space(x,z,.52)&&!inBridgeFrame(x,z))boulder(x,z,s,cliff,0);
 // Preserve the exact bridge axis/dimensions from the approved navigation fit.
 const src=m.tiles.find(t=>t.file.endsWith('hd-31.webp'));
 const bdx=W*src.w/1044,bdz=D*src.h/979;
 const bridgePoint=(x,y)=>({x:(src.x-.5)*W+(x+94)*bdx,z:(src.y-.5)*D+(y+154)*bdz});
 const north=(x)=>239-.241*(x-219),south=(x)=>293-.244*(x-286);
 const first=bridgePoint(251,(north(251)+south(251))*.5),last=bridgePoint(690,(north(690)+south(690))*.5),width=(south(391)-north(391))*bdz;
 const cx=(first.x+last.x)/2,cz=(first.z+last.z)/2,bd=Math.hypot(last.x-first.x,last.z-first.z),ang=-Math.atan2(last.z-first.z,last.x-first.x);
 function brLocal(u,v){return [cx+Math.cos(ang)*u+Math.sin(ang)*v,cz-Math.sin(ang)*u+Math.cos(ang)*v];}
 const boards=Math.ceil(bd/.37);
 if(!night)for(let i=0;i<boards;i++){const [x,z]=brLocal((i+.5)*bd/boards-bd/2,0);item(boxG,i%5===0?deckShade:deckWood,x,-.032,z,bd/boards-.008,.112,width,0,ang,0,0xece0cc);}
 if(!night)for(let i=0;i<=8;i++)for(const s of [-1,1]){
   const [x,z]=brLocal((i/8-.5)*bd,s*width*.515);
   // Only place half-height posts if their cores land outside the native walking mask.
   if(meta.boundary.blocked({x,z},.02)){item(boxG,darkWood,x,.34,z,.13,.73,.13,0,ang,0,null);}
 }
 function shrooms(x,z,size,glow=false){
   for(let j=0;j<5;j++){const a=j*2.4,d=rr(.16,1.2)*size,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;
      if(!off(X,Z,.14))continue;const s=size*rr(.30,.62);
      item(cyl,wood,X,s*.39,Z,s*.15,s*.72,s*.15,0,0,.08,0xffefbc);
      const skin=glow?amber:standardMushroom;
      item(cap,skin,X,s*.75,Z,s*.52,s*.35,s*.54,0,rr(0,6),0,0xffedac);
      for(let k=0;k<5;k++){const a=k*1.25,b=s*rr(.19,.45);item(lowRock,rock,X+Math.cos(a)*b,s*(1.06-b*.17),Z+Math.sin(a)*b,s*.057,s*.04,s*.056,0,0,0,0xffd6a4,false);}
   }
 }
 const standardMushroom=standard(night?0xb08499:0xbb8d56,bark);
 function crystalPocket(x,z,s){
   if(night)return;
   for(let j=0;j<5;j++){const a=j*2.4,d=rr(.1,1)*s,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;
     if(!off(X,Z,.27))continue;
     const h=rr(.46,1.0)*s,w=h*.26;
     item(spikes,moon,X,h*.40,Z,w,h*.68,w,rr(-.31,.31),rr(0,6),rr(-.23,.23),0xbee9e8);
     item(diamond,moon,X,h*.88,Z,w,h*.56,w,rr(-.11,.11),0,0,0xccfff9);
     boulder(X,Z,h*.4,cliff,1);
   }contactAt(x,z,s*2.2);
 }
 // Route landmarks: lanterns and tree-root passage in A, distinct fungi/crystals at side spurs in B,
 // cooler ancient grove and standing stones around the boss clearing. They're not overlays in the arena.
 function landmark(prefs,fn){for(const [u,v] of prefs){const p=world(u,v);if(off(p.x,p.z,.61)){fn(p.x,p.z);return;}}}
 const gp=[
  [[.473,.84],[.441,.88]],[[.68,.675],[.71,.705]],[[.70,.36],[.75,.39]],[[.755,.53],[.77,.45]],[[.36,.15],[.32,.2]],[[.67,.17],[.73,.20]],[[.48,.08],[.57,.079]]
 ];
 for(let j=0;j<gp.length;j++)landmark(gp[j],(x,z)=>{
   if(j===0||!night&&j===3){
      item(cyl,darkWood,x,.82,z,.115,1.64,.115,.02,rr(0,6),.1);item(boxG,wood,x+.20,1.75,z,.57,.14,.19,0,.18,0);
      item(boxG,amber,x+.39,1.40,z,.30,.38,.31,0,.18,0,0xffd580,false);
      item(boxG,darkWood,x+.39,1.65,z,.39,.11,.38,0,.18,0);
      item(boxG,darkWood,x+.39,1.17,z,.39,.11,.38,0,.18,0);
      shrooms(x-.35,z+.29,1.4,!night);
      const gg=new T.Mesh(contact,keep(new T.MeshBasicMaterial({color:0xeda345,map:shadeMap,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending})));gg.rotation.y=.12;gg.scale.set(4,1,3);gg.position.set(x+.6,.07,z+.48);group.add(gg);
   }else{crystalPocket(x,z,j>3?1.9:1.48);shrooms(x+.37,z+.71,.9,!night&&j<4);}
 });

 // Tall textured roots and split slate mark the north grove from the outer safe margins, not the boss center.
 for(const side of [-1,1]){
  const candidates=side<0?[[.438,.099],[.407,.097],[.398,.10]]:[[.560,.092],[.585,.103],[.607,.101]];
  landmark(candidates,(x,z)=>{
    tree(x,z,1.25,side>0,true);
    for(let i=0;i<7;i++){
      const X=x+side*(.46+i*.22),Z=z+rr(-.7,.27);
      if(off(X,Z,.47))boulder(X,Z,rr(.58,1.33),cliff,i%2);
    }
    crystalPocket(x+side*.58,z+.82,1.17);
  });
 }
 const tripo=night?placeForestTripo(group,models,{keep,raw,off,world,inRiver,contactAt,first,last,width,time,focus,aspect,streamEdge:edge}):null;
 if(shadowBatch.length){
   const inst=new T.InstancedMesh(contact,shadow,shadowBatch.length);shadowBatch.forEach(([x,z,s],i)=>{ob.position.set(x,.012,z);ob.rotation.set(0,0,0);ob.scale.set(s,1,s*.75);ob.updateMatrix();inst.setMatrixAt(i,ob.matrix);});
   inst.renderOrder=2;inst.computeBoundingSphere();group.add(inst);
 }
 let batchN=0, triangles=0;
 for(const [geo,map] of matsBy)for(const [mat,list] of map){
   for(const cast of [true,false]){
    const batches=new Map();
    for(const p of list){if(p[2]!==cast)continue;const e=p[0].elements,k=Math.floor(e[12]/26)+','+Math.floor(e[14]/26);
      if(!batches.has(k))batches.set(k,[]);batches.get(k).push(p);}
    for(const a of batches.values()){
      const ins=new T.InstancedMesh(geo,mat,a.length);ins.castShadow=cast;ins.receiveShadow=true;
      a.forEach(([matrix,col],i)=>{ins.setMatrixAt(i,matrix);if(col!==null)ins.setColorAt(i,new T.Color(col));});
      ins.computeBoundingSphere();group.add(ins);batchN++;triangles+=(geo.index?.count??geo.attributes.position.count)/3*a.length;
    }
   }
 }
 const motes=keep(new T.BufferGeometry()),n=night?24:70,rawM=new Float32Array(n*3),pos=new T.BufferAttribute(rawM,3),
 seed=Array.from({length:n},()=>[rnd(),rnd(),rnd(),rnd()]);
 motes.setAttribute('position',pos);
 const motemat=keep(new T.PointsMaterial({color:night?0xa899d1:0xffd98b,size:.095,transparent:true,opacity:night?.36:.75,depthWrite:false,
 blending:T.AdditiveBlending,alphaTest:.07,map:(()=>{const cv=document.createElement('canvas');cv.width=cv.height=24;const c=cv.getContext('2d'),g=c.createRadialGradient(12,12,1,12,12,12);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,24,24);return keep(new T.CanvasTexture(cv));})()}));
 const sparks=new T.Points(motes,motemat);sparks.frustumCulled=false;group.add(sparks);
 const shrinePos=SUPPLIES;
 const shrineGeo=night?keep(new T.OctahedronGeometry(.22,0)):null;
 const shrine=night?new T.Mesh(shrineGeo,keep(new T.MeshStandardMaterial({color:0xd9b7cc,emissive:0x975778,emissiveIntensity:.62,roughness:.55}))):null;
 let shrineTaken=false;
 if(shrine){
   shrine.position.set(shrinePos.x,.42,shrinePos.z);
   group.add(shrine);
 }
 function collectForestSupplies(position){
   if(!shrine||shrineTaken||Math.hypot(position.x-shrinePos.x,position.z-shrinePos.z)>SUPPLIES.reach)return false;
   shrineTaken=true;shrine.visible=false;return true;
 }

 function update(dt){if(hero?.pos){focus.value.copy(hero.pos);focus.value.y+=1.1;}if(camera)aspect.value=camera.aspect;if(!red.matches)time.value+=dt;const t=time.value;sparks.visible=!red.matches;if(shrine&&!red.matches){shrine.position.y=.43+Math.sin(t*2.4)*.09;shrine.rotation.y=t*.75;}
  seed.forEach(([a,b,c,d],i)=>{const p=world(.23+a*.52,.08+b*.80);
    pos.setXYZ(i,p.x+Math.sin(t*.7+d*6.28)*.52,.4+c*1.6+Math.sin(t*1.2+a*20)*.32,p.z+Math.cos(t*.45+c*20)*.48);
  });pos.needsUpdate=true;
 }
 update(0);
 return {...encounters(m),group,framing:night?{...m,span:21}:m,update,collectForestSupplies,forestStats:{...count,batchN,triangles,riverSegments:streamSeg,tripo,textures:Object.keys(images)},dispose(){
    group.removeFromParent();for(const entry of disposables)entry.dispose();
    hidden.forEach(o=>o.visible=true);scene.background=oldBg;scene.fog=oldFog;sun.color.copy(oldSun);sun.intensity=oldPower;if(hemi){hemi.intensity=oldFill;hemi.color.copy(oldSky);hemi.groundColor.copy(oldHemiGround);}
 }};
}
