// A true textured ground surface built from current walk clearance, never a whole-scene illustration.
import * as T from '../../vendor/three/three.module.min.js';
export function buildWalkSurface(boundary, extents, style){
 const [x0,z0,x1,z1]=extents;
 const step=style.step??.28,tile=style.tile??3.5,level=style.y??0;
 if(!(x1>x0&&z1>z0&&step>=.13&&tile>0&&Number.isFinite(level)))throw Error('Invalid walk floor extents');
 const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step);
 if(nx*nz>420000)throw Error('Walk floor grid exceeds draw budget');
 const positions=[],normals=[],uv=[];
 const cv=(x,z)=>[x,z,!boundary.blocked({x,z},.023)];
 const use=p=>{positions.push(p[0],level,p[1]);normals.push(0,1,0);uv.push(p[0]/tile,-p[1]/tile)};
 const mk=(a,b)=>cv((a[0]+b[0])/2,(a[1]+b[1])/2);
 function tri(tc){
  const cut=[];
  for(let i=0;i<3;i++){
   const a=tc[i],b=tc[(i+1)%3];
   if(a[2])cut.push(a);
   if(a[2]!==b[2]){
    let l=a,r=b;for(let n=0;n<5;n++){const m=mk(l,r);if(m[2]===l[2])l=m;else r=m;}
    cut.push(l[2]?l:r);
   }
  }
  for(let i=1;i+1<cut.length;i++){use(cut[0]);use(cut[i]);use(cut[i+1]);}
 }
 const xs=Array.from({length:nx+1},(_,x)=>x0+(x1-x0)*x/nx);
 let prev=xs.map(x=>cv(x,z0));
 for(let z=0;z<nz;z++){
  const next=xs.map(x=>cv(x,z0+(z1-z0)*(z+1)/nz));
  for(let x=0;x<nx;x++){
   const a=prev[x],b=prev[x+1],c=next[x+1],d=next[x];
   const mid=cv((a[0]+c[0])/2,(a[1]+c[1])/2);
   if(a[2]&&b[2]&&c[2]&&d[2]&&mid[2]){[a,d,c,a,c,b].forEach(use);continue;}
   if(!a[2]&&!b[2]&&!c[2]&&!d[2]&&!mid[2])continue;
   tri([a,d,mid]);tri([d,c,mid]);tri([c,b,mid]);tri([b,a,mid]);
  }
  prev=next;
 }
 if(!positions.length)throw Error('No real walk surface');
 const g=new T.BufferGeometry;
 for(const [key,values,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])
  g.setAttribute(key,new T.Float32BufferAttribute(values,size));
 g.computeBoundingSphere();
 return g;
}
// Separate material color grade from illumination. The UV artwork and grain stay intact.
function gradeSurface(material,style){
 const sat=style.saturation??1,mix=style.baseMix??0;
 if(sat===1&&!mix)return material;
 material.onBeforeCompile=shader=>{
  shader.uniforms.surfaceSaturation={value:sat};
  shader.uniforms.surfacePlateMix={value:mix};
  shader.uniforms.surfacePlate={value:new T.Color(style.base??'#353340')};
  shader.fragmentShader=`uniform float surfaceSaturation;uniform float surfacePlateMix;uniform vec3 surfacePlate;
`+
   shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float surfaceValue=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
   diffuseColor.rgb=mix(vec3(surfaceValue),diffuseColor.rgb,surfaceSaturation);
   diffuseColor.rgb=mix(diffuseColor.rgb,surfacePlate*(.83+surfaceValue*.62),surfacePlateMix);`);
 };
 material.customProgramCacheKey=()=> 'brave-surface-grade-v1';
 return material;
}
export function makeCinematicFloor(boundary,extents,texture,style={}){
 if(!texture?.image)throw Error('A tile material is required; no blank stage fallback');
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.anisotropy=4;texture.needsUpdate=true;
 const material=new T.MeshStandardMaterial({map:texture,color:style.tint??0xffffff,roughness:style.roughness??.68,metalness:.03});
 gradeSurface(material,style);
 const mesh=new T.Mesh(buildWalkSurface(boundary,extents,style),material);
 mesh.name='Navigable physical grade';mesh.receiveShadow=true;
 return mesh;
}

// Physical surrounding ground/deck. This layer is visual and cannot change walk collision.
export function makeCinematicPerimeter(extents,texture,o={}){
 if(!texture?.image)throw Error('Missing physical perimeter material');
 const [x0,z0,x1,z1]=extents,w=x1-x0,d=z1-z0,inside=o.kind==='interior';
 const over=inside?.62:7.5,mx=w+over*2,mz=d+over*2;
 const cols=Math.max(12,Math.min(42,Math.ceil(mx/1.91))),rows=Math.max(12,Math.min(46,Math.ceil(mz/1.91)));
 const tint=new T.Color(o.tint??(inside?'#a49b91':'#757a86'));
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;texture.needsUpdate=true;
 const roughness=inside?.86:.96,top=new T.PlaneGeometry(mx,mz,cols,rows).rotateX(-Math.PI/2);
 const p=top.attributes.position,uv=top.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  const y=inside?-.028:-.19+Math.min(.13,Math.sin(x*.29)*Math.cos(z*.25)*.16+Math.sin(z*.16+x*.46)*.066);
  p.setY(i,(o.channels??[]).some(([a,b,c,d])=>x+(x0+x1)/2>=a&&x+(x0+x1)/2<=c&&z+(z0+z1)/2>=b&&z+(z0+z1)/2<=d)?Math.min(y,-1.08):y);
  uv.setXY(i,x/(o.tile??5),-z/(o.tile??5));
 }
 p.needsUpdate=true;uv.needsUpdate=true;top.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({color:tint,map:texture,roughness}),root=new T.Group,upper=new T.Mesh(top,mat);
 root.name='Textured 3D surround';root.position.set((x0+x1)/2,0,(z0+z1)/2);upper.receiveShadow=true;gradeSurface(mat,o);root.add(upper);
 const wallMat=new T.MeshStandardMaterial({color:tint.clone().multiplyScalar(.58),map:texture,roughness});
 const slab=new T.Mesh(new T.BoxGeometry(mx,inside?.52:1.24,mz),wallMat);slab.position.y=inside?-.31:-1.75;slab.receiveShadow=true;
 root.add(slab);
 return {group:root,dispose(){root.removeFromParent();top.dispose();slab.geometry.dispose();mat.dispose();wallMat.dispose();}};
}

// Urgency-free architectural inlay: thin metal set into the walking surface.
// This is clipped to the actual collision contour; it never changes actor height or navigation.
export function makeEntryInlay(boundary,a){
 if(!a)return null;
 const group=new T.Group(), mats=[a.color,a.inner].map(color=>new T.MeshStandardMaterial({
  color,metalness:.45,roughness:.60,emissive:color,emissiveIntensity:.13*(a.visibility??.4),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 const styles=[1,.81];
 for(let k=0;k<2;k++){
  const f=styles[k],w=a.w*f/2,d=a.d*f/2,y=.005+(k*.002);
  const t=[{x:a.x-w,z:a.z},{x:a.x,z:a.z-d},{x:a.x+w,z:a.z},{x:a.x,z:a.z+d}];
  for(let l=0;l<4;l++){
   let aa=t[l],bb=t[(l+1)%4],dx=bb.x-aa.x,dz=bb.z-aa.z,L=Math.hypot(dx,dz),n=Math.ceil(L/.21),p=[];
   for(let h=0;h<n;h++){
    const m={x:aa.x+dx*h/n,z:aa.z+dz*h/n},q={x:aa.x+dx*(h+1)/n,z:aa.z+dz*(h+1)/n};
    if(boundary.lineClear(m,q,.05))p.push([m,q]);
   }
   for(const [m,q] of p){
    const geo=new T.PlaneGeometry(Math.hypot(q.x-m.x,q.z-m.z)+.001,k===0?.030:.016).rotateX(-Math.PI/2);
    const object=new T.Mesh(geo,mats[k]);object.position.set((m.x+q.x)/2,y,(m.z+q.z)/2);
    object.rotation.y=-Math.atan2(q.z-m.z,q.x-m.x);object.receiveShadow=true;group.add(object);
   }
  }
 }
 return {group,dispose(){group.traverse(o=>o.geometry?.dispose());mats.forEach(m=>m.dispose());}};
}
