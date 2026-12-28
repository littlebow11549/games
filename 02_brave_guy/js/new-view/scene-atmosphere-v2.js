// AR-075 world-space decoration only. Collision, route, encounters, actor heights and layouts stay untouched.
import * as T from '../../vendor/three/three.module.min.js';
const PI=Math.PI,TAU=2*PI;
const style={
 '1-0':{tone:'#ffe4ad',gain:.16,spread:5,angle:.25,marks:[0,1,2,3,5,6,9,11],markGain:.56},
 '1-1':{tone:'#ffe8bd',gain:.065,spread:7,angle:.12,marks:[1,2,4,5,7,10],markGain:.44},
 '1-2':{tone:'#ffdcb2',gain:.12,spread:9,angle:.48,marks:[0,1,2,3,5,7,12],markGain:.48},
 '1-3':{tone:'#fff1ba',gain:.09,spread:8,angle:.32,marks:[0,1,2,3,6,8],markGain:.48},
 '1-4':{tone:'#c8d7ff',gain:.10,spread:9,angle:.17,marks:[2,4,7,8,10,13],markGain:.58},
 '2-1':{tone:'#b4d5ff',gain:.11,spread:8,angle:.27,marks:[0,1,2,4,5,6,8,9,10,13],markGain:.53,beamGain:.09},
 '3-0':{tone:'#cddcfd',gain:.08,spread:5,angle:.22,marks:[0,1,3,5,6,8,9,10],markGain:.45},
 '3-1':{tone:'#fff1cd',gain:.17,spread:7,angle:.33,marks:[0,2,3,5,7,8,9],markGain:.47,beamGain:.11},
 '3-2':{tone:'#ffd7b5',gain:.13,spread:6,angle:.30,marks:[0,1,3,5,6,8,9,11],markGain:.45},
 '3-3':{tone:'#d6e6fc',gain:.095,spread:5,angle:.08,marks:[0,3,5,7,9,10],markGain:.43},
 '3-4':{tone:'#b7f2e9',gain:.08,spread:5,angle:.10,marks:[0,2,3,5,6,8,9,12],markGain:.44},
 '3-5':{tone:'#ffe4a4',gain:.17,spread:8,angle:.27,marks:[0,1,3,5,6,8,9,10],markGain:.42,beamGain:.13},
 '3-6':{tone:'#ffe4a0',gain:.07,spread:5,angle:.16,marks:[1,2,3,5,6,8,9],markGain:.43,beamGain:0},
 '3-7':{tone:'#c9e8ff',gain:.12,spread:6,angle:.30,marks:[0,1,2,4,5,7,9,10],markGain:.43},
 '4-1':{tone:'#67dba8',gain:.085,spread:8,angle:.08,marks:[0,1,2,3,5,6,8,9,10,11],markGain:.49}
};
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const sample=(list,r)=>list[Math.min(list.length-1,Math.floor(r()*list.length))];
const inside=(x,z,r,solid,angle=0)=>{
 for(const a of [-1,0,1])for(const b of [-1,0,1]){
  const u=a*r,v=b*r,cs=Math.cos(angle),sn=Math.sin(angle);
  if(solid(x+u*cs+v*sn,z-u*sn+v*cs))return false;
 }return true;
};
const nearArena=(x,z,arenas,f=1)=>arenas.some(a=>a&&Math.hypot((x-a.x)/Math.max(.1,a.rx||1),(z-a.z)/Math.max(.1,a.rz||1))<f);
// Every placement is constrained to the actual walk outline (including holes), no arbitrary center clutter.
function edgeCandidates(rings,solid,r,step=3.5,inset=.9){
 const out=[];
 for(const ring of rings||[]){
  const points=ring?.points||ring;if(points.length<3)continue;
  let next=step*(.2+.4*r()),run=0;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);
   if(len<.001)continue;
   for(;next<run+len;next+=step*(.8+.4*r())){
    const t=(next-run)/len,x=a.x+dx*t,z=a.y+dz*t;
    for(const side of [1,-1]){
     const px=x-dz/len*inset*side,pz=z+dx/len*inset*side,yaw=Math.atan2(dx,dz);
     if(inside(px,pz,.52,solid,yaw)){out.push([px,pz,yaw]);break;}
    }
   }run+=len;
  }
 }return out;
}
// Atlas cell UVs: top-down source rows, half-pixel guard + padding against mip bleed.
function cellUV(cell,map,cols=4){
 const w=map.image?.width||2048,h=map.image?.height||2048;
 const padX=Math.max(2/w,.0016),padY=Math.max(2/h,.0016);
 return [(cell%cols)/cols+padX,1-(Math.floor(cell/cols)+1)/cols+padY,(cell%cols+1)/cols-padX,1-Math.floor(cell/cols)/cols-padY];
}
function atlasFloorGeometry(entries,map,y=.009){
 const p=[],uv=[],nor=[],idx=[];
 for(const {x,z,angle,size,cell} of entries){
  const at=p.length/3,cs=Math.cos(angle),sn=Math.sin(angle),r=size*.5,[u0,v0,u1,v1]=cellUV(cell,map);
  for(const [a,b,u,v] of [[-1,-1,u0,v1],[1,-1,u1,v1],[1,1,u1,v0],[-1,1,u0,v0]]){
   p.push(x+a*r*cs+b*r*sn,y,z-a*r*sn+b*r*cs);uv.push(u,v);nor.push(0,1,0);
  }idx.push(at,at+2,at+1,at,at+3,at+2);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g;
}
function alphaMaterial(map,opacity=.65){
 return new T.MeshStandardMaterial({map,color:0xffffff,opacity,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
}
function glowing(map,opacity=.14){
 return new T.MeshBasicMaterial({map,color:0xffffff,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}
function add(ctx,geo,mat,name,parent=ctx.root,order=-2){
 const m=new T.Mesh(ctx.keep(geo),ctx.keep(mat));m.name=name;m.renderOrder=order;m.receiveShadow=true;parent.add(m);return m;
}
function atlasQuad(map,cell,w,h,cols=4){
 const g=new T.PlaneGeometry(w,h),u=g.attributes.uv,[a,b,c,d]=cellUV(cell,map,cols);
 for(let i=0;i<u.count;i++)u.setXY(i,a+(c-a)*u.getX(i),b+(d-b)*u.getY(i));u.needsUpdate=true;return g;
}
function floorMarks(maps,ctx,st,r){
 if(!maps.decal)return [];
 const candidates=edgeCandidates(ctx.rings,ctx.solid,r,ctx.low?5.8:3.8,1.0),entries=[],cap=ctx.low?20:40;
 for(const [x,z,yaw] of candidates){
  if(entries.length>=cap)break;
  if(nearArena(x,z,ctx.arenas,1.10)||r()<.27)continue;
  const size=.58+r()*.68,angle=yaw+(r()-.5)*1.2;
  if(!inside(x,z,size*.5+.09,ctx.solid,angle))continue;
  entries.push({x,z,angle,size,cell:sample(st.marks,r)});
 }
 if(!entries.length)return [];
 add(ctx,atlasFloorGeometry(entries,maps.decal),alphaMaterial(maps.decal,st.markGain),'AR075 floor wear (edge only)');
 if(maps.decalGlow)add(ctx,atlasFloorGeometry(entries,maps.decalGlow,.012),glowing(maps.decalGlow,.15),'AR075 quiet fissure accents');
 return entries;
}
// New decorative medallions are translucent inlays; the existing gameplay marker remains intact.
// Do not add when a circle would intersect blocked ground or when a stage has an approved night ring.
function medallions(maps,ctx){
 if(!maps.medallion)return;
 const seen=[];
 for(const a of ctx.arenas||[]){
  if(!a||seen.some(s=>Math.hypot(s.x-a.x,s.z-a.z)<.4))continue;seen.push(a);
  let R=Math.min(a.rx||0,a.rz||0)*.56;
  if(R<.9)continue;
  R=Math.min(R,4.1);
  // Circle bounds sampled densely; transparent image corners still stay inside the walk surface.
  if(!inside(a.x,a.z,R,ctx.solid,0))continue;
  const geo=()=>new T.PlaneGeometry(2*R,2*R).rotateX(-PI/2).translate(a.x,.005,a.z);
  add(ctx,geo(),alphaMaterial(maps.medallion,.32),'AR075 floor medallion');
  if(maps.medallionGlow)add(ctx,geo(),glowing(maps.medallionGlow,.12),'AR075 medallion glow');
 }
}
// Roughness map is aligned to the actual floor's UVs. Gloss is white=smooth, so reverse it in shader,
// not the bitmap orientation. No color-space transform or UV re-layout.
export function applyFloorGloss(material,gloss,keep){
 if(!material?.isMeshStandardMaterial||!gloss||material.userData?.ar075Gloss)return;
 const ref=material.map;
 if(!ref)return;
 const aligned=gloss.clone();
 aligned.colorSpace=T.NoColorSpace;aligned.flipY=ref.flipY;aligned.wrapS=ref.wrapS;aligned.wrapT=ref.wrapT;
 aligned.offset.copy(ref.offset);aligned.repeat.copy(ref.repeat);aligned.center.copy(ref.center);aligned.rotation=ref.rotation;
 aligned.channel=ref.channel;aligned.matrixAutoUpdate=ref.matrixAutoUpdate;aligned.matrix.copy(ref.matrix);
 aligned.needsUpdate=true;material.roughnessMap=keep?keep(aligned):aligned;
 material.userData.ar075Gloss=true;
 const before=material.onBeforeCompile,key=material.customProgramCacheKey?.();
 material.onBeforeCompile=function(s,r){
  before?.call(this,s,r);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`float roughnessFactor = roughness;
   #ifdef USE_ROUGHNESSMAP
    float ar075Gloss=texture2D(roughnessMap,vRoughnessMapUv).g;
    roughnessFactor=clamp(mix(roughness*.64+.16,roughness*.34+.055,ar075Gloss),.22,.95);
   #endif`);
 };
 material.customProgramCacheKey=()=> 'ar075-gloss|'+(key||'');material.needsUpdate=true;return aligned;
}
// The mask is sampled at world scale on the original floor mesh itself. It cannot spill onto props,
// cut holes or create a second physical layer. Existing warning effects and markFloor remain separate.
function lightProjection(material,map,ctx,st,id,time){
 if(!material||!map)return;
 const room=!!ctx.theme?.room,boss=ctx.arenas?.at(-1),rect=ctx.rect||[-20,-25,20,25];
 const center=id==='3-6'&&boss?[boss.x,boss.z]:id==='4-1'&&boss?[boss.x,boss.z]:[(rect[0]+rect[2])/2,(rect[1]+rect[3])/2];
 const mode=id==='3-6'||id==='4-1'?2:room?1:0;
 const uniforms={ar075Map:{value:map},ar075Tone:{value:new T.Color(st.tone)},ar075Gain:{value:st.gain},ar075Center:{value:new T.Vector2(...center)},ar075Rect:{value:new T.Vector4(...rect)},ar075Scale:{value:st.spread},ar075Angle:{value:st.angle},ar075Mode:{value:mode},ar075Time:time};
 const common=`uniform sampler2D ar075Map;uniform vec3 ar075Tone;
 uniform float ar075Gain,ar075Scale,ar075Angle,ar075Mode,ar075Time;uniform vec2 ar075Center;uniform vec4 ar075Rect;
 float ar075Lighting(vec2 world){
  vec2 q=world-ar075Center,uv;float fade=1.;
  if(ar075Mode>1.5){
    uv=q/(ar075Scale*2.1)+.5;
    fade=(1.-smoothstep(.25,.48,length(uv-.5)));
  }else if(ar075Mode>.5){
    float depth=ar075Rect.z-world.x;
    uv=vec2(depth/ar075Scale,fract((world.y+depth*.30)/(ar075Scale*1.35)));
    fade=smoothstep(0.,.16,uv.x)*(1.-smoothstep(.63,1.,uv.x))*smoothstep(0.,.11,uv.y)*(1.-smoothstep(.89,1.,uv.y));
  }else{
    mat2 rot=mat2(cos(ar075Angle),sin(ar075Angle),-sin(ar075Angle),cos(ar075Angle));
    uv=fract(rot*q/ar075Scale+.5);
    fade=smoothstep(0.,.045,uv.x)*smoothstep(0.,.045,uv.y)*(1.-smoothstep(.955,1.,uv.x))*(1.-smoothstep(.955,1.,uv.y));
  }
  float k=texture2D(ar075Map,clamp(uv,.001,.999)).r;
  return pow(clamp(k,0.,1.),1.25)*fade*ar075Gain*(.94+.06*sin(ar075Time*.32+world.y*.22));
 }`;
 if(material.isShaderMaterial&&material.fragmentShader.includes('haze(lit)')){
  Object.assign(material.uniforms,uniforms);
  material.fragmentShader=common+'\n'+material.fragmentShader.replace('gl_FragColor=vec4(haze(lit),1.);','lit+=ar075Tone*ar075Lighting(vW.xz);gl_FragColor=vec4(haze(lit),1.);');
  material.needsUpdate=true;
 }else if(material.isMeshStandardMaterial){
  const original=material.onBeforeCompile,key=material.customProgramCacheKey?.();
  material.onBeforeCompile=function(s,r){
   original?.call(this,s,r);Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec2 ar075At;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n ar075At=(modelMatrix*vec4(transformed,1.)).xz;');
   s.fragmentShader=common+'\nvarying vec2 ar075At;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=ar075Tone*ar075Lighting(ar075At);\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey=()=> 'ar075-light|'+(key||'');material.needsUpdate=true;
 }
}
// Visible side-wall blemishes on actual wall surfaces only, verified by ray casting each corner and centre.
// All meshes stay children of the existing wall, honoring the original wall hide/show logic.
function wallDressing(maps,ctx,st,r){
 if(!ctx.theme?.room||!ctx.sides?.length||!ctx.rect)return;
 const [x0,z0,x1,z1]=ctx.rect,h=ctx.theme.room.height,bb=ctx.theme.room.bay||4;
 const orientations={North:{x0,z0,dx:1,dz:0,nx:0,nz:1,len:x1-x0,angle:0},South:{x0:x1,z0:z1,dx:-1,dz:0,nx:0,nz:-1,len:x1-x0,angle:PI},West:{x0,z0:z1,dx:0,dz:-1,nx:1,nz:0,len:z1-z0,angle:PI/2},East:{x0:x1,z0,dx:0,dz:1,nx:-1,nz:0,len:z1-z0,angle:-PI/2}};
 const ray=new T.Raycaster(),p=new T.Vector3(),dir=new T.Vector3(),max=ctx.low?2:4;
 const mats={};
 for(const s of ctx.sides){
  const a=orientations[s.name];if(!a||!s.mesh)continue;s.mesh.updateWorldMatrix(true,false);
  let placed=0;
  for(let u=bb*.42;u<a.len-bb*.38&&placed<max;u+=bb*(1.35+r()*.55)){
   const hanging=maps.hanging&&r()<.22,texture=hanging?maps.hanging:maps.wallDecal;if(!texture)continue;
   const w=hanging?1.15:.7+r()*.38,hh=hanging?.85:.65+r()*.45;
   // Upper wall marks over solid panel only. Actual geometry raycast is responsible for all window/art holes.
   const y=hanging?h-.95:1.7+r()*.45,x=a.x0+a.dx*u,z=a.z0+a.dz*u;
   let valid=true;const hitDepth=0.75;
   for(const [ox,oy] of [[0,0],[-w/2,-hh/2],[w/2,hh/2],[-w/2,hh/2],[w/2,-hh/2]]){
    p.set(x+a.dx*ox+a.nx*hitDepth,y+oy,z+a.dz*ox+a.nz*hitDepth);dir.set(-a.nx,0,-a.nz);
    ray.set(p,dir);ray.near=0;ray.far=hitDepth+.03;
    const hit=ray.intersectObject(s.mesh,false)[0];
    if(!hit||Math.abs(hit.distance-hitDepth)>.055){valid=false;break;}
   }
   if(!valid)continue;
   const cell=hanging?Math.floor(r()*16):Math.floor(r()*16);
   const key=hanging?'hanging':'wall';
   const mat=mats[key]||(mats[key]=ctx.keep(alphaMaterial(texture,hanging?.60:.48)));
   const g=atlasQuad(texture,cell,w,hh);
   const m=new T.Mesh(ctx.keep(g),mat);m.name=hanging?'AR075 hanging accent':'AR075 wall wear';m.position.set(x+a.nx*.012,y,z+a.nz*.012);m.rotation.y=a.angle;m.renderOrder=-1;s.mesh.add(m);
   if(!hanging&&maps.wallDecalGlow){const glow=new T.Mesh(ctx.keep(atlasQuad(maps.wallDecalGlow,cell,w,hh)),mats.glow||(mats.glow=ctx.keep(glowing(maps.wallDecalGlow,.13))));glow.position.copy(m.position).add(new T.Vector3(a.nx*.006,0,a.nz*.006));glow.rotation.copy(m.rotation);glow.renderOrder=-1;glow.name='AR075 wall fissure decal glow';s.mesh.add(glow);}
   placed++;
  }
 }
}
// A few actual translucent world-space sheets in the peripheral volume, not fullscreen post-processing.
// Positioned high on room/forest boundaries; fade away near the camera and bottom to leave the battle legible.
function beamDressing(maps,ctx,st,id,time,r){
 if(!maps.beam||ctx.low||!st.beamGain||!ctx.rect)return;
 const [x0,z0,x1,z1]=ctx.rect,room=!!ctx.theme?.room;
 const material=ctx.keep(new T.ShaderMaterial({
  name:'AR075 upper air light',side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  uniforms:{map:{value:maps.beam},tone:{value:new T.Color(st.tone)},strength:{value:st.beamGain},time},
  vertexShader:'varying vec2 q;varying float nearDist;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);nearDist=length(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'uniform sampler2D map;uniform float strength,time;uniform vec3 tone;varying vec2 q;varying float nearDist;void main(){float edge=smoothstep(0.,.18,q.x)*smoothstep(0.,.18,q.y)*(1.-smoothstep(.84,1.,q.x))*(1.-smoothstep(.92,1.,q.y));float a=texture2D(map,q).r*edge*strength*smoothstep(3.2,6.0,nearDist)*(.91+.09*sin(time*.52+q.y*3.));gl_FragColor=vec4(tone,a);}'
 }));
 const spots=room?[[x1-1.7,(z0+z1)/2],[x1-1.7,z0+(z1-z0)*.29]]:edgeCandidates(ctx.rings,ctx.solid,r,10,1.4).filter(([x,z])=>!nearArena(x,z,ctx.arenas,1.18)).slice(0,3);
 for(const [x,z] of spots){
  const h=room?Math.min(4.4,ctx.theme.room.height*.62):4.8,mesh=new T.Mesh(ctx.keep(new T.PlaneGeometry(room?5.6:4.1,h)),material);
  mesh.name='AR075 faint peripheral beam';mesh.position.set(x,2.55+h*.5,z);mesh.rotation.y=room?PI/2:0;mesh.rotation.z=room?-.19:.12;mesh.renderOrder=-1;ctx.root.add(mesh);
 }
}
// Long grime strips (8 rows): narrow, surface-bound scuffs, not collision or dark obstruction.
function grimeDressing(maps,ctx,id,r){
 if(!maps.edgeGrime)return;
 const p=[],uv=[],norm=[],idx=[],rows=id.startsWith('3-')?[0,1,6,7]:id==='2-1'||id==='1-4'?[2,3,4,5]:[0,1,4,5];
 for(const [x,z,yaw] of edgeCandidates(ctx.rings,ctx.solid,r,ctx.low?8:5.3,.9).slice(0,ctx.low?13:25)){
  const width=.26+r()*.10,len=1.8+r()*.6,angle=yaw,cs=Math.cos(angle),sn=Math.sin(angle),cell=sample(rows,r);
  const verts=[[-width/2,-len/2],[-width/2,len/2],[width/2,len/2],[width/2,-len/2]];
  if(verts.some(([a,b])=>ctx.solid(x+a*cs+b*sn,z-a*sn+b*cs))||nearArena(x,z,ctx.arenas,1.02))continue;
  const at=p.length/3,v0=1-(cell+1)/8+.003,v1=1-cell/8-.003;
  for(const [i,[a,b]] of verts.entries()){p.push(x+a*cs+b*sn,.010,z-a*sn+b*cs);norm.push(0,1,0);uv.push(i===0||i===3?.002:.998,i<2?v1:v0);}
  idx.push(at,at+1,at+2,at,at+2,at+3);
 }
 if(!idx.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
 add(ctx,g,alphaMaterial(maps.edgeGrime,.43),'AR075 kerb wear strips');
}
// Very sparse 3x3 sprite atlas additions in existing beds or on raised office surround.
// Never place on walk route; avoid all known model props and open-water interior holes.
function plantedDressing(maps,ctx,id,r){
 const map=maps.flowers||maps.plants;if(!map)return;
 const spots=edgeCandidates(ctx.rings.filter(a=>!a.hole),(x,z)=>!ctx.solid(x,z),r,ctx.low?9.5:6.4,1.5);
 const p=[],uv=[],nor=[],idx=[],office=!!maps.plants,limit=ctx.low?7:14;
 let count=0;
 for(const [x,z,yaw] of spots){
  if(count>=limit)break;
  if(ctx.rect&&(x<ctx.rect[0]+.5||x>ctx.rect[2]-.5||z<ctx.rect[1]+.5||z>ctx.rect[3]-.5))continue;
  if(nearArena(x,z,ctx.arenas,1.12)||ctx.placed?.some(q=>Math.abs(q.x-x)<(q.w||1)*.5+.65&&Math.abs(q.z-z)<(q.d||1)*.5+.65))continue;
  // Explicitly require blocked, raised non-walk surround at all footprint sample positions.
  if(!inside(x,z,.42,(a,b)=>!ctx.solid(a,b),yaw))continue;
  const size=office?.65+r()*.22:.52+r()*.32,cell=office?sample([0,1,2,3,5,6,7],r):Math.floor(r()*9);
  const [u0,v0,u1,v1]=cellUV(cell,map,3),base=ctx.DAIS??.15;
  for(const angle of [yaw,yaw+PI/2]){
   const at=p.length/3,dx=Math.cos(angle)*size*.5,dz=Math.sin(angle)*size*.5;
   for(const [a,b,u,v] of [[-1,0,u0,v0],[1,0,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]]){p.push(x+a*dx,base+b*size,z+a*dz);uv.push(u,v);nor.push(-Math.sin(angle),0,Math.cos(angle));}
   idx.push(at,at+1,at+2,at,at+2,at+3);
  }count++;
 }
 if(!idx.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();
 const m=new T.MeshStandardMaterial({map,transparent:false,alphaTest:.32,side:T.DoubleSide,roughness:.89});add(ctx,g,m,'AR075 peripheral '+(office?'office plants':'flower bed accents'),ctx.root,0);
}
// Outdoor wear on real existing masonry only. Raycast an instanced boundary-wall face,
// sample every corner, and require the same physical wall instance; never float a sticker in air.
function outsideWallDressing(maps,ctx,r){
 if(!maps.wallOutdoor||ctx.theme?.room)return;
 const candidates=[];ctx.root.traverse(m=>{if(m.isInstancedMesh&&/^(Boundary wall|Campus wall)$/.test(m.name))candidates.push(m);});
 const mat=ctx.keep(alphaMaterial(maps.wallOutdoor,.57)),ray=new T.Raycaster(),local=new T.Matrix4(),world=new T.Matrix4(),center=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3(),normal=new T.Vector3(),across=new T.Vector3(),origin=new T.Vector3(),direction=new T.Vector3();
 let total=0;for(const wall of candidates){
  wall.updateWorldMatrix(true,false);wall.geometry.computeBoundingBox();const box=wall.geometry.boundingBox;
  if(!box)continue;
  for(let i=2;i<wall.count&&total<(ctx.low?5:12);i+=5){
   wall.getMatrixAt(i,local);world.multiplyMatrices(wall.matrixWorld,local);world.decompose(center,quat,scale);
   const c=box.getCenter(new T.Vector3()).applyMatrix4(world);
   // Point toward the actual stage center, not the back of the exterior wall.
   normal.set(0,0,1).applyQuaternion(quat).setY(0).normalize();
   if(ctx.rect){const x=(ctx.rect[0]+ctx.rect[2])/2,z=(ctx.rect[1]+ctx.rect[3])/2;if(normal.x*(x-c.x)+normal.z*(z-c.z)<0)normal.negate();}
   across.set(normal.z,0,-normal.x);direction.copy(normal).negate();
   const height=Math.min(.78,(box.max.y-box.min.y)*scale.y*.42),width=Math.min(.92,(box.max.x-box.min.x)*scale.x*.30);
   if(height<.2||width<.2)continue;
   const hits=[];
   for(const [u,v] of [[0,0],[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
    origin.copy(c).addScaledVector(normal,2).addScaledVector(across,u*width);origin.y+=v*height;
    ray.set(origin,direction);ray.near=0;ray.far=4;
    const hit=ray.intersectObject(wall,false).find(h=>h.instanceId===i);
    if(hit)hits.push(hit);
   }
   if(hits.length!==5||hits.some(q=>Math.abs(q.distance-hits[0].distance)>.07))continue;
   const mesh=new T.Mesh(ctx.keep(atlasQuad(maps.wallOutdoor,sample([0,1,2,3,4,6,9,12,13],r),width,height)),mat);
   mesh.position.copy(hits[0].point).addScaledVector(normal,.012);mesh.rotation.y=Math.atan2(normal.x,normal.z);mesh.name='AR075 outdoor masonry marks';mesh.renderOrder=-1;ctx.root.add(mesh);total++;
  }
 }
}
// Optional school hanging trim: existing cloister geometry only; positioned under soffit above actor head.
function schoolHanging(maps,ctx,r){
 if(!maps.hangingSchool)return;
 if(ctx.id!=='1-1')return;
 // Two flag strips bound to the existing cloister posts under the 3.45m canopy, never central walkway.
 const mat=ctx.keep(alphaMaterial(maps.hangingSchool,.72));
 for(const [x,z] of [[-3.45,-23.2],[3.2,-31.0]]){
  const mesh=new T.Mesh(ctx.keep(atlasQuad(maps.hangingSchool,Math.floor(r()*8),2.35,.55)),mat);
  mesh.position.set(x,3.15,z);mesh.rotation.y=PI/2;mesh.name='AR075 cloister side bunting';mesh.renderOrder=-1;ctx.root.add(mesh);
 }
}
function airDressing(maps,ctx,id,time,r){
 if(!maps.particles||ctx.low||id==='1-1')return; // original campus petal animation remains
 const spots=edgeCandidates(ctx.rings,ctx.solid,r,8,1.4).filter(([x,z])=>!nearArena(x,z,ctx.arenas,.9)).slice(0,14);
 if(!spots.length)return;
 const cells=id==='4-1'?[12,13,14,15]:id==='2-1'?[4,5,6,7,10,11]:id.startsWith('3-')?[8,9,14,15]:[0,1,2,3,4,5,6,7];
 const p=[],seeds=[],ix=[];
 for(const [x,z] of spots)for(let k=0;k<3;k++){p.push(x+(r()-.5)*.7,2.0+r()*2.2,z+(r()-.5)*.7);seeds.push(r(),r(),r());ix.push(sample(cells,r));}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));g.setAttribute('cell',new T.Float32BufferAttribute(ix,1));
 const mat=ctx.keep(new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{map:{value:maps.particles},time},
  vertexShader:'attribute vec3 seed;attribute float cell;uniform float time;varying float c,fade,angle;void main(){vec3 p=position+vec3(sin(time*.35+seed.x*38.)*.32,sin(time*.44+seed.y*20.)*.45,cos(time*.28+seed.z*34.)*.32);vec4 m=modelViewMatrix*vec4(p,1.);fade=smoothstep(3.,6.,-m.z)*(1.-smoothstep(22.,32.,-m.z));c=cell;angle=time*.16+seed.y*6.283;gl_Position=projectionMatrix*m;gl_PointSize=clamp(70./max(1.,-m.z),3.,10.);}',
  fragmentShader:'uniform sampler2D map;varying float c,fade,angle;void main(){vec2 uv=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)-.5;uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*uv+.5;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;vec2 cell=vec2(mod(c,4.),3.-floor(c/4.));vec4 a=texture2D(map,(cell+mix(vec2(.012),vec2(.988),uv))*.25);gl_FragColor=vec4(a.rgb,a.a*fade*.56);}' }));
 const points=new T.Points(ctx.keep(g),mat);points.name='AR075 upper air motes';points.renderOrder=-1;ctx.root.add(points);
}
function peripheralMist(maps,ctx,id,time,r){
 if(ctx.low||(!maps.mist&&!maps.haze))return;
 const map=maps.mist||maps.haze,spots=edgeCandidates(ctx.rings.filter(o=>!o.hole),(x,z)=>!ctx.solid(x,z),r,12,2.4).filter(([x,z])=>!nearArena(x,z,ctx.arenas,1.2)).slice(0,4);
 if(!spots.length)return;
 const mat=ctx.keep(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,uniforms:{map:{value:map},time,tone:{value:new T.Color(id==='4-1'?'#24403f':'#536c84')},atlas:{value:maps.mist?0:1}},
  vertexShader:'varying vec2 q;varying float d;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);d=length(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'uniform sampler2D map;uniform vec3 tone;uniform float time,atlas;varying vec2 q;varying float d;void main(){vec2 uv=q;uv.x=clamp(uv.x+sin(q.y*3.+time*.17)*.035,.005,.995);if(atlas>.5)uv=uv*.48;float m=texture2D(map,uv).r;float a=m*smoothstep(0.,.20,q.x)*(1.-smoothstep(.80,1.,q.x))*(1.-smoothstep(.64,1.,q.y))*smoothstep(5.,10.,d)*.10;gl_FragColor=vec4(tone,a);}'
 }));
 for(const [x,z,yaw] of spots){const m=new T.Mesh(ctx.keep(new T.PlaneGeometry(5.5,1.5)),mat);m.name='AR075 bank mist';m.position.set(x,(ctx.DAIS??.24)+.72,z);m.rotation.y=yaw;m.renderOrder=-1;ctx.root.add(m);}
}
function lampPoolDressing(maps,ctx,st){
 if(!maps.lampPool||!ctx.practicals?.length)return;
 const mat=ctx.keep(new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{map:{value:maps.lampPool},tone:{value:new T.Color('#ffe6af')}},
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D map;uniform vec3 tone;varying vec2 q;void main(){float a=texture2D(map,q).r*(1.-smoothstep(.27,.49,length(q-.5)))*.09;gl_FragColor=vec4(tone,a);}' }));
 for(const l of ctx.practicals.slice(0,3)){const rad=Math.min(1.45,(l.reach||3)*.32);if(!inside(l.x,l.z,rad,ctx.solid)||nearArena(l.x,l.z,ctx.arenas,.8))continue;const m=new T.Mesh(ctx.keep(new T.PlaneGeometry(rad*2,rad*2).rotateX(-PI/2)),mat);m.position.set(l.x,.011,l.z);m.name='AR075 authored practical lamp pool';m.renderOrder=-1;ctx.root.add(m);}
}

export function dressSceneAtmosphere(sceneArt,options={}){
 if(!sceneArt||!options.root||!options.keep)return null;
 const id=options.id||options.root.name.split(' ')[0];
 if(options.floor?.material&&sceneArt.gloss)applyFloorGloss(options.floor.material,sceneArt.gloss,options.keep);
 // Village had a dedicated, approved stack (wet reflections, lamps, existing stone and decals).
 // Let the already-installed night module own all other effects.
 if(id==='2-2')return{update(){}};
 const st=style[id];if(!st||!options.solid)return null;
 const ctx={...options,rings:options.rings||[],arenas:options.arenas||[]};
 const r=rng([...id].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),8275)),time={value:0};
 if(!options.theme?.dusk)lightProjection(options.floor?.material,sceneArt.light,ctx,st,id,time);
 floorMarks(sceneArt,ctx,st,r);if(!options.theme?.look&&!options.theme?.dusk)medallions(sceneArt,ctx);
 wallDressing(sceneArt,ctx,st,r);beamDressing(sceneArt,ctx,st,id,time,r);
 grimeDressing(sceneArt,ctx,id,r);plantedDressing(sceneArt,ctx,id,r);outsideWallDressing(sceneArt,ctx,r);airDressing(sceneArt,ctx,id,time,r);peripheralMist(sceneArt,ctx,id,time,r);lampPoolDressing(sceneArt,ctx,st);
 return{update(clock){time.value=ctx.calm?0:clock;}};
}
export function dressCampusAtmosphere(sceneArt,options={}){
 if(!sceneArt||!options.root||!options.keep||!options.onPath)return null;
 const ctx={...options,id:'1-1',rings:(options.routeRings||[]).map((points,i)=>({points,hole:!!i})),solid:(x,z)=>!options.onPath(x,z),rect:[-40,-72,40,62],arenas:options.arenas||[]};
 const time={value:0},r=rng(1107),st=style['1-1'];
 lightProjection(options.paving,sceneArt.light,ctx,st,'1-1',time);if(!options.look)floorMarks(sceneArt,ctx,st,r);if(!options.look)medallions(sceneArt,ctx);
 grimeDressing(sceneArt,ctx,'1-1',r);plantedDressing(sceneArt,ctx,'1-1',r);outsideWallDressing(sceneArt,ctx,r);schoolHanging(sceneArt,ctx,r);
 return{update(clock){time.value=options.calm?0:clock;}};
}
