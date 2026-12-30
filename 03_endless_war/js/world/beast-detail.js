// EW-AUDIT.3.9 | geometry and UV-space detail for the dual preview only.
import * as T from 'three';
import { tailoredGeometry } from './hero-detail.js';
import { useBattleFoe } from './rig-policy.js';

const tiles=new Map(), etched=new WeakSet(), offsets=new WeakMap(), farCuts=new WeakMap();
const style={
  enemy01:'plate', enemy02:'scales', enemy03:'fur', enemy04:'rock', enemy05:'plume',
  enemy06:'rock', enemy07:'plate', enemy09:'plate', beast01:'fur', zhuyan:'fur',
  xiangliu:'scales', bifang:'plume', guard:'plate', zhulong:'scales',
  miner:'canvas', yanlie:'canvas', xuangui:'scales', jiuwei:'fur', wenyao:'scales',
  mini:'rock', pao:'fur', di:'plume', kui:'fur',
};

// A periodic height/roughness pair. Small-scale detail follows the existing
// UV islands, not the camera. Mips filter it away in the normal maze view.
export function beastTile(kind) {
  if(tiles.has(kind))return tiles.get(kind);
  const size=256,pixels=new Uint8Array(size*size*4);
  const {sin,cos,abs,PI,exp}=Math;
  const line=x=>exp(-x*x*85);
  for(let i=0;i<size*size;i++){
    const u=(i%size)*2*PI/size,v=(i>>8)*2*PI/size;
    const grain=sin(39*u+9*v)*cos(25*v-12*u)+.4*sin(58*u-5*v);
    let h=0;
    if(kind==='scales'){
      const arc=4*v+1.86*abs(sin(3*u+v));
      h=.36*cos(arc)-.62*line(sin(arc*.5))+.045*grain;
    }else if(kind==='canvas'){
      h=.22*cos(18*u)*cos(18*v)+.14*sin(36*v)+.08*grain-.35*line(sin(2*u+v));
    }else if(kind==='plate'){
      h=.13*sin(36*v+.52*sin(u*8))+.04*grain-.7*line(sin(u)*2)+.33*line(sin(u+.13)*2);
    }else if(kind==='rock'){
      const split=sin(3*u+.32*sin(5*v)+.13*sin(9*v))+.41*cos(4*v-.87*sin(2*u));
      h=.18*grain-.64*line(split)+.30*line(split+.16)+.1*cos(7*u+11*v);
    }else if(kind==='plume'){
      const rib=3*u+.64*sin(2*v),barb=26*v+9*abs(sin(rib));
      h=.26*cos(barb)+.51*line(sin(rib))-.22*line(sin(rib+.16));
    }else{
      const curl=2.6*sin(2*v+1.32*sin(3*u));
      h=.35*cos(21*u+curl+2*v)+.22*sin(36*u+curl-4*v)+.12*grain;
    }
    pixels[4*i]=Math.round(128+110*h);
    pixels[4*i+1]=Math.round(128+82*h+13*grain);
    pixels[4*i+2]=128;
    pixels[4*i+3]=255;
  }
  const map=new T.DataTexture(pixels,size,size);
  map.name='EW-'+kind;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  tiles.set(kind,map);
  return map;
}

function materialDetail(m,kind,bend) {
  if(!m?.map || !m.isMeshStandardMaterial || etched.has(m))return;
  etched.add(m);
  const source=m.onBeforeCompile,cache=m.customProgramCacheKey(),tile=beastTile(kind);
  const frequency={fur:6,rock:4,scales:4,plume:5,plate:5,canvas:7}[kind]??5;
  m.customProgramCacheKey=()=>cache+'|ew-hide-'+kind+(bend?'-ridge':'');
  m.onBeforeCompile=function(s,renderer){
    source.call(this,s,renderer);
    s.uniforms.ewHide={value:tile};
    if(bend)s.vertexShader='attribute float ewBend; varying float ewFlute;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\newFlute=ewBend;');
    s.fragmentShader=(bend?'varying float ewFlute;\n':'')+'uniform sampler2D ewHide;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 hideUV=vMapUv*${frequency}.0;
        vec2 hideField=texture2D(ewHide,hideUV).rg-vec2(128./255.);
        vec3 hideSource=texture2D(map,vMapUv,1.15).rgb*diffuse;
        vec3 hideEdge=clamp(diffuseColor.rgb-hideSource,vec3(-.14),vec3(.14));
        // Resist colour spreading across UV borders. Preserve the base dye.
        diffuseColor.rgb=max(.73*diffuseColor.rgb,diffuseColor.rgb*(1.+.52*hideField.r)+.58*hideEdge);
        // Bind-space creases follow the original sculpt through every pose.
        float flute=${bend?'ewFlute':'0.'};
        float groove=smoothstep(.028,.34,flute);
        float ridge=smoothstep(.085,.49,-flute);
        diffuseColor.rgb*=1.-groove*vec3(.51,.53,.45)+ridge*vec3(.22,.21,.18);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.31*hideField.g,.12,1.);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // View-space derivative of the actual relief, layered over the
        // original tangent normal where present. No second geometry pass.
        float hideDepth=hideField.r+dot(hideEdge,vec3(.42,.84,.14));
        vec2 reliefSlope=clamp(vec2(dFdx(hideDepth),dFdy(hideDepth)),vec2(-.35),vec2(.35));
        normal=normalize(normal-vec3(reliefSlope*.54,0.));
      `);
  };
  m.needsUpdate=true;
}

// Existing far rigs are shared by stage enemies and the two guardian forms.
// Begin UV and shape reads alongside the mesh. Leave the GLB usable on a
// slow/offline cache miss and never request the near GLB to display an LOD.
export function farModel(request,file){
  if(!useBattleFoe() || !file.endsWith('-far.glb'))return request;
  const key=file.split('/').pop().slice(0,-8);
  const url=new URL('../../assets/runtime/models/'+file.replace(/\.glb$/,'-color.webp'),import.meta.url);
  url.searchParams.set('v',globalThis.EW?.VERSION??'0');
  return Promise.all([
    request,
    import('./far-relief.js').catch(()=>null),
    new T.TextureLoader().loadAsync(url.href).catch(()=>null)
  ]).then(([asset,shapes,map])=>{
    const cut=shapes?.relief[key];
    if(!cut)return asset;
    const materials=new Set();
    let old;
    asset.scene.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of [].concat(o.material))materials.add(m);
      if(o.geometry.attributes.position.count===cut[0] && o.geometry.index?.count===cut[1]*3)
        old=o.material.map;
    });
    if(!old)return asset;
    if(map){
      map.colorSpace=old.colorSpace;map.flipY=old.flipY;
      map.wrapS=old.wrapS;map.wrapT=old.wrapT;map.anisotropy=4;
      map.name=key+'-far-color';
    }
    // Accessory UVs (bells, pennant, broken ring, crystals) stay independent.
    for(const m of materials)if(m.map===old){
      farCuts.set(m,cut);
      if(map){
        m.map=map;
        if(m.emissiveMap===old)m.emissiveMap=map;
      }
    }
    return asset;
  });
}

export function carveBeast(model,key,source){
  if(!useBattleFoe() || !style[key])return;
  model.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    if(o.isSkinnedMesh && !g.userData.beastCut && g.attributes.position.count>=120 && !g.groups.length){
      const projection=source??farCuts.get(o.material);
      let steps;
      if(projection && g.attributes.position.count===projection[0] && g.index?.count===projection[1]*3){
        if(!offsets.has(projection)){
          const bytes=atob(projection[2]);
          offsets.set(projection,Int8Array.from(bytes,c=>c.charCodeAt(0)));
        }
        steps=offsets.get(projection);
      }
      o.geometry=tailoredGeometry(g,'beast',steps,o.skeleton?.bones,key);
      if(g!==o.geometry)o.geometry.userData.beastCut={base:g.index.count/3,projected:!!steps};
    }
    if(g.attributes.uv)for(const m of [].concat(o.material))materialDetail(m,style[key],!!o.geometry.attributes.ewBend);
  });
}
