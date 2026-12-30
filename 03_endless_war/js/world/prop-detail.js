// EW 3.9. Subdivide static painted props along their original tangent planes.
// Split UVs stay split. Shared edge displacement is resolved in position space
// so an atlas cut does not open a crack and a hard edge stays sharp.
import * as T from 'three';
import { useBattleFoe } from './rig-policy.js';

export function curvedProp(g) {
  const {position:p,normal:n,uv}=g.attributes;
  if (!p || !uv || !n || g.attributes.skinIndex || g.groups.length || g.morphAttributes.position) return g;
  const count=g.index?.count ?? p.count;
  const at=i=>g.index?g.index.getX(i):i;
  const positions=[],normals=[],coords=[],indices=[],ids=[],corners=new Map(),edges=new Map(),cuts=new Map();
  const a=new T.Vector3(),b=a.clone(),na=a.clone(),nb=a.clone(),d=a.clone();
  for (let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i); na.fromBufferAttribute(n,i);
    positions.push(a.x,a.y,a.z);normals.push(na.x,na.y,na.z);coords.push(uv.getX(i),uv.getY(i));
    const key=[a.x,a.y,a.z].join(',');
    if(!corners.has(key))corners.set(key,corners.size);
    ids.push(corners.get(key));
  }
  function edge(i,j) {
    const raw=i<j ? i*p.count+j : j*p.count+i;
    if (cuts.has(raw))return cuts.get(raw);
    const id=positions.length/3;
    cuts.set(raw,id);
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,j);d.subVectors(b,a);
    na.fromBufferAttribute(n,i);nb.fromBufferAttribute(n,j);
    const u=ids[i],v=ids[j],key=u<v ? u*p.count+v : v*p.count+u;
    let seam=edges.get(key);
    if(!seam){
      const mid=a.clone().lerp(b,.5);
      seam={mid,point:mid.clone(),copies:[],u,na:na.clone(),nb:nb.clone()};
      if(na.dot(nb)>.3 && d.lengthSq()>1e-14){
        const da=d.dot(na),db=d.dot(nb);
        // Cap curvature for long skinny source triangles.
        if(Math.max(Math.abs(da),Math.abs(db))<d.length()*.65 && da*db<=0){
          seam.point.addScaledVector(na,-da*.10).addScaledVector(nb,db*.10);
        }
      }
      edges.set(key,seam);
    }else if(na.dot(seam.u===u?seam.na:seam.nb)<.999 || nb.dot(seam.u===u?seam.nb:seam.na)<.999){
      seam.point.copy(seam.mid);
      for(const copy of seam.copies)seam.mid.toArray(positions,copy*3);
    }
    seam.copies.push(id);
    seam.point.toArray(positions,id*3);
    if(na.dot(nb)>-.999)na.add(nb).normalize();
    na.toArray(normals,id*3);
    coords.push((uv.getX(i)+uv.getX(j))*.5,(uv.getY(i)+uv.getY(j))*.5);
    return id;
  }
  for(let k=0;k<count;k+=3){
    const i=at(k),j=at(k+1),l=at(k+2),x=edge(i,j),y=edge(j,l),z=edge(l,i);
    indices.push(i,x,z, x,j,y, z,y,l, x,y,z);
  }
  const out=new T.BufferGeometry();
  for(const [key,array,size] of [['position',positions,3],['normal',normals,3],['uv',coords,2]])
    out.setAttribute(key,new T.Float32BufferAttribute(array,size));
  out.setIndex(indices);
  out.name=g.name;
  return out;
}

// A packed data texture, not another copy of the painted colours. Red stores
// fine relief, green surface wear, blue the metal mask. Reject large luminance
// discontinuities at UV island borders. Retain authored tangent-space normals.
export function finishPixels(buf,w,h,kind) {
  const hull=kind==='boat', gem=kind==='shard', core=kind==='core';
  const steel=kind==='supply'||kind.startsWith('prop_');
  const lum=new Uint8Array(w*h);
  for(let t=0;t<lum.length;t++){
    const i=t*4;
    lum[t]=(buf[i]*3+buf[i+1]*6+buf[i+2])*.1;
  }
  for(let t=0;t<lum.length;t++){
    const i=4*t,r=buf[i],g=buf[i+1],b=buf[i+2],l=lum[t];
    const gold=Math.min(1,Math.max(0,(r-b-18)/56))*Math.min(1,g/100);
    const glass=gem?1:Math.min(1,Math.max(0,(Math.min(g,b)-r-22)/85));
    const bright=Math.min(1,Math.max(0,(l-45)/145));
    let grain=0;
    if(t>=w&&t<lum.length-w&&t%w>0&&t%w<w-1) {
      const delta=l-(lum[t-1]+lum[t+1]+lum[t-w]+lum[t+w])*.25;
      if(Math.abs(delta)<38)grain=delta;
    }
    buf[i]=128+grain*2.1+bright*20;
    buf[i+1]=Math.max(58,(hull?212:steel?176:188)-bright*40-gold*51-glass*80-grain*.4);
    buf[i+2]=Math.min(172,(hull||core?7:steel?52:18)+gold*(hull?28:103)+bright*16);
    buf[i+3]=255;
  }
}
function detailMap(map,kind){
  const source=map.image;
  if(!source?.width || typeof document==='undefined') return null;
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.min(source.width,1024),h=canvas.height=Math.min(source.height,1024);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  finishPixels(pixels,w,h,kind);
  const tex=new T.DataTexture(new Uint8Array(pixels.buffer),w,h);
  tex.name='EW-finish-'+kind;
  tex.minFilter=T.LinearMipmapLinearFilter; tex.magFilter=T.LinearFilter;
  tex.wrapS=map.wrapS;tex.wrapT=map.wrapT;tex.flipY=map.flipY;
  tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
export function refineProp(mesh,kind,reflection){
  if(!useBattleFoe() || !mesh.isMesh || mesh.isSkinnedMesh) return;
  const m=mesh.material;
  if(!m?.isMeshStandardMaterial||!m.map||m.userData.ewProp)return;
  if(kind==='shard')return reflection && mirrorFinish(m,reflection);
  if(kind==='loot'||kind==='supply'||kind.startsWith('prop_stormtrain'))polish(m,kind);
  let mask;
  try { mask=detailMap(m.map,kind); } catch { return; }
  if(!mask)return;
  const old=mesh.geometry;
  // Keep AR-061 within the original 1500 triangle limit. No subdivision on the boat or core.
  if(kind.startsWith('prop_') && (old.index?.count??old.attributes.position.count)<12000){
    mesh.geometry=curvedProp(old);
    if(mesh.geometry!==old)old.dispose();
  }
  m.map.anisotropy=4;
  if(!m.normalMap){m.bumpMap=mask;m.bumpScale=kind==='boat'?.0016:.008;}
  m.roughnessMap=m.metalnessMap=mask;
  m.roughness=1;m.metalness=.86;
  m.userData.ewProp=kind;
  m.addEventListener('dispose',()=>mask.dispose());
  m.needsUpdate=true;
}

// AR-061. Keep every authored chip, UV island and vertex in pickup-shard.
// A projection in local XY avoids stretching the oversized face triangles
// across their tiny atlas cells. The station appears in the reflection only.
let station;
export async function prepareReflection(){
  if(!useBattleFoe() || typeof Image==='undefined')return;
  if(!station)station=(async()=>{
    const source=new Image();
    const url=new URL('../../assets/runtime/pic/chapters/mirror_platform.webp',import.meta.url);
    url.search=new URL(import.meta.url).search;
    source.src=url.href;
    await source.decode();
    // Limit the environment sample to AR-061's 1024 texel budget.
    const bitmap=await createImageBitmap(source,0,160,source.width,1024);
    const tex=new T.Texture(bitmap);
    tex.flipY=false;
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    tex.name='AR061-platform-reflection';
    tex.needsUpdate=true;
    return tex;
  })().catch(()=>{station=null;return null});
  return station;
}
function mirrorFinish(m,reflection){
  m.side=T.DoubleSide;
  m.roughness=.22;
  m.metalness=.17;
  m.emissiveIntensity=.25;
  m.bumpMap=null;
  m.userData.ewProp='shard';
  m.customProgramCacheKey=()=>'ew-reflected-platform';
  m.onBeforeCompile=s=>{
    s.uniforms.ewStation={value:reflection};
    s.vertexShader='varying vec4 ewGlass;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\newGlass=vec4(position,normal.z);');
    s.fragmentShader='varying vec4 ewGlass;uniform sampler2D ewStation;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        vec3 R=reflect(-V,normal);
        vec2 st=vec2(.445+.91*ewGlass.x,.684-(ewGlass.y-.53)*.72);
        st+=vec2(.038,-.028)*R.xy;
        vec3 view=texture2D(ewStation,clamp(st,.001,.999)).rgb;
        float sheet=smoothstep(.965,.9998,abs(ewGlass.w));
        float glint=smoothstep(.7,.96,abs(R.x*.45+R.y*.89));
        vec3 reflected=view*vec3(.90,1.01,1.24)+vec3(.004,.012,.054);
        outgoingLight=mix(outgoingLight*1.12+vec3(.054,.105,.28),reflected,sheet*.97)
          +vec3(.31,.62,.98)*glint*(.09+.54*(1.-sheet)) + vec3(.38,.62,.95)*pow(max(0.,1.-abs(dot(V,normal))),2.5);
        #include <opaque_fragment>`);
  };
  m.needsUpdate=true;
}

// Sky reflection on exposed glass. Preserve the underlying painted frames.
function polish(m,kind){
  const train=kind.startsWith('prop_stormtrain');
  m.customProgramCacheKey=()=>train?'ew-glass-rail':'ew-glass-treasure';
  m.onBeforeCompile=s=>{
    const mask=train?'smoothstep(.12,.46, diffuseColor.b - diffuseColor.r)':
      'smoothstep(.08,.48, max(diffuseColor.r,diffuseColor.g)-diffuseColor.b)';
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float enamel=${mask};
      vec3 skyDir=reflect(-normalize(vViewPosition),normal);
      float ribbon=1.-smoothstep(.025,.11,abs(skyDir.y-.29-.22*skyDir.x));
      float rim=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);
      ${train?`outgoingLight=mix(outgoingLight,outgoingLight*vec3(.23,.46,.76)
         +vec3(.14,.28,.33)*smoothstep(-.6,.42,skyDir.y),enamel);`:''}
      outgoingLight+=enamel*(ribbon*.39+rim*.55)*vec3(.78,.95,1.);
      #include <opaque_fragment>`);
  };
}
