// Eye-level versions of every stage after 1-1. Collision, rooms and waves come from the
// existing route data; this module only decides what stands around the walkable ground.
import * as T from '../../vendor/three/three.module.min.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
import {prepareRouteGameplay,forestNavigation,encounters,SUPPLIES} from '../stage-art/route-data.js?v=20261229view2';
import {fixtureWalkBoundary} from '../stage-art/cinematic-fixture-boundary.js?v=20261226duo';
import {makeCinematicFloor} from '../stage-art/cinematic-floor.js?v=20261226duo';
import {traceOutline} from './outline.js?v=20261226duo';
import {leafyTree,sprigTexture} from './leafy-tree.js?v=20261230tree1';
import {canopy,rng,inRing,strip,dark,shapeOf,cards,bush,barkTexture,cherryTree,greenTree} from './stage-kit.js?v=20261226duo';
import {toneOf,shared,resetShared,setMood,setLamps,setDusk,setRoom,SUN,propMaterial,groundMaterial,skyMaterial,waterMaterial,blankTexture} from './campus-material.js?v=20261229view2';
import {backing,buildRoom,surfaceTexture} from './eye-room.js?v=20261229view2';
import {outlook,loadOutlook,countryside} from './eye-view.js?v=20261229view2';
import {buildVaultDoor} from './vault-door.js?v=20261226duo';
import {dressFx,fxSamples} from './campus-fx.js?v=20261227rush1';
import {loadNightAtmo,dressNight,nightLamps,litWindows,wetFloor} from './night-atmo.js?v=20261229view2';
import {EYE_THEMES} from './eye-themes.js?v=20261229view2';

import {dressSurface,shoreTexture,MATERIAL_DETAIL,loadStageSurfaces} from './surface-detail.js?v=20261229view2';
import {loadSceneArt,selectPropArt} from './scene-art-v2.js?v=20261229view2';
import {dressSceneAtmosphere} from './scene-atmosphere-v2.js?v=20261229view2';

const art=new URL('../../assets/runtime/stage-art/',import.meta.url),cinema=new URL('cinematic/',art),campus=new URL('campus-view/',art);
const TREE_TRIAL=new URLSearchParams(location.search).get('tree')==='new';
const PI=Math.PI,DAIS=.24;
import {loadTreasury,dressTreasury,mirrorFloor,haloMaterial,calmBrass,brassTrim,buildCounter,buildStrongbox,BUILT_COUNTER,BUILT_STRONGBOX} from './treasury.js?v=20261229view2';
import {litFloor,sunShafts,backWash,beamCone,lampCells} from './room-light.js?v=20261229view2';
import {duskFloor,fallenLeaves} from './dusk.js?v=20261229view2';
const BUILT_VAULT='built/vault-door',BUILT=new Set([BUILT_VAULT,BUILT_COUNTER,BUILT_STRONGBOX]);
const isTree=p=>/campus-cherry/.test(p.glb),isPlanter=p=>/planter/.test(p.glb);

async function forestGame(){
  const at=f=>new URL('routes/2-1/'+f,art);
  const [m,b]=await Promise.all([fetch(at('scene.json')).then(r=>r.json()),fetch(at('walk.bin')).then(r=>r.arrayBuffer())]);
  return {meta:forestNavigation(m,new Uint8Array(b),true),encounter:encounters(m),framing:m,supplies:SUPPLIES};
}

export async function prepareEyeStage(id,{renderer,quality}){
  const theme=EYE_THEMES[id];if(!theme)throw Error('No eye-level theme for '+id);
  const textures=new T.TextureLoader(),models=new GLTFLoader();
  const [scene,game]=await Promise.all([
    id==='2-1'?null:fetch(new URL(id+'/scene.json',cinema)).then(r=>{if(!r.ok)throw Error(id+' scene '+r.status);return r.json();}),
    id==='2-1'?forestGame():prepareRouteGameplay(id)]);
  const data=scene??{props:[],floor:theme.floor,walkExtents:[-game.framing.width/2,-game.framing.depth/2,game.framing.width/2,game.framing.depth/2],light:theme.lights};
  const ground=game.meta.boundary;
  // Dark window panels that once hid behind the high camera become hedges at eye level.
  const hedge=p=>(theme.hedge||[]).some(k=>p.glb.includes(k))?{...p,glb:'shared/campus-planter-53b66df1.glb',h:1.1}:p;
  // Approved AR-071 models take the place of the older ones: same spot, same footprint.
  const swaps=Object.entries(theme.swap||{});
  const drawn=p=>{if(theme.textures?.vault&&p.glb.includes('round-vault'))return {...p,glb:BUILT_VAULT};const s=swaps.find(([k])=>p.id===k||p.glb.includes(k));return !s?p:typeof s[1]==='string'?{...p,glb:s[1]}:{...p,...s[1]};};
  // A piece with a natural size fills a longer footprint with several copies instead of stretching; two rows stand back to back.
  const bank=p=>{
    if(!p.unit)return [p];
    const [uw,ud]=p.unit,fit=turn=>{const W=turn?p.d:p.w,D=turn?p.w:p.d,n=Math.max(1,Math.round(W/uw)),r=Math.max(1,Math.min(2,Math.round(D/ud))),x=W/n/uw,z=D/r/ud;return {turn,n,r,W,D,cost:Math.abs(Math.log(x))+Math.abs(Math.log(z))+Math.abs(Math.log(x/z))};};
    const a=fit(false),b=fit(true),f=b.cost<a.cost-.05?b:a,yaw=(p.yaw||0)+(f.turn?PI/2:0),c=Math.cos(yaw),s=Math.sin(yaw),list=[];
    for(let j=0;j<f.r;j++)for(let i=0;i<f.n;i++){const deep=Math.min(f.D/f.r,p.deep??99),lx=((i+.5)/f.n-.5)*f.W,lz=f.r>1?(j?1:-1)*(f.D-deep)/2:0;list.push({...p,id:p.id+'-'+j+i,x:p.x+lx*c+lz*s,z:p.z-lx*s+lz*c,w:f.W/f.n,d:deep,yaw:yaw+(f.r>1&&j===0?PI:0)});}
    return list;
  };
  const props=[...data.props.filter(p=>!(theme.skip||[]).some(k=>p.id===k||p.glb.includes(k))).map(hedge).map(drawn).flatMap(bank),...(theme.props||[])];
  // Collision keeps answering to the original fixtures, whatever is drawn.
  const meta={...game.meta,boundary:fixtureWalkBoundary(ground,data.props)};
  const decor=theme.decor||[],glbs=[...new Set([...props.filter(p=>!isTree(p)),...decor,...(theme.islands||[])].filter(p=>!isPlanter(p)&&!BUILT.has(p.glb)).map(p=>p.glb))];
  const outdoor=!theme.room,tex=theme.textures,sheet=f=>textures.loadAsync(new URL('eye-textures/'+f,art).href);
  const layers=theme.atmo?loadNightAtmo(art,theme.atmo):theme.treasury?loadTreasury(art):null;
  const farAway=theme.room?loadOutlook(theme.room.view):theme.land?loadOutlook(theme.land.view):null;
  const loads=await Promise.allSettled([
    tex?sheet(tex.floor):textures.loadAsync(new URL(data.floor.map,cinema).href),
    textures.loadAsync(new URL('foliage.webp',campus).href),
    outdoor?textures.loadAsync(new URL('horizon.webp',campus).href):null,
    outdoor?textures.loadAsync(new URL('ground_grass.webp',campus).href):null,
    tex?sheet(tex.wall):null,
    tex?sheet(tex.brass):null,
    ...(theme.campus||[]).map(f=>models.loadAsync(new URL(f+'.glb',campus).href)),
    ...glbs.map(f=>models.loadAsync(new URL(f,/^(night-tripo|eye-props)\//.test(f)?art:cinema).href)),
  ]);
  const bad=loads.find(l=>l.status==='rejected');
  if(bad){farAway?.then(v=>{v?.map.dispose();v?.sky?.dispose();});layers?.then(l=>l&&Object.values(l).forEach(t=>t.dispose()));for(const l of loads)if(l.status==='fulfilled'&&l.value){if(l.value.scene)freeModel(l.value);else l.value.dispose();}throw bad.reason;}
  const detailArt=MATERIAL_DETAIL?await loadStageSurfaces(renderer,id,theme.surface):null;
  const got=await layers,atmo=theme.atmo?got:null,gilt=theme.treasury?got:null;
  // The treasury brings its own stone, kerb and light; from the shared set it only takes what hangs in the room.
  const sceneArt=theme.room&&renderer.capabilities.maxTextureSize<4096?null:await loadSceneArt(renderer,id,theme.treasury?.sceneArt,theme.sceneSwap);
  const [floorMap,foliage,horizon,grass,wallMap,brassMap,...rest]=loads.map(l=>l.value);
  const kits=Object.fromEntries((theme.campus||[]).map((f,i)=>[f,rest[i]])),gltf=new Map(glbs.map((f,i)=>[f,rest[(theme.campus||[]).length+i]]));
  const farView=await farAway;
  let used=false;
  return {meta,get available(){return !used;},dress(world,sun,camera,hero,fx){
    used=true;return dress({id,theme,data,props,game,ground,outdoor,scene:world,sun,camera,hero,fx,renderer,quality,floorMap,foliage,horizon,grass,wallMap,brassMap,kits,gltf,detailArt,atmo,sceneArt,gilt,farView});
  }};
}
function freeModel(m){m.scene.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const mat of[].concat(o.material)){for(const v of Object.values(mat))if(v?.isTexture)v.dispose();mat.dispose();}});}

// Authored models use standard materials; they dissolve between camera and hero like the rest.
function seeThrough(mat){
  const before=mat.onBeforeCompile;
  mat.onBeforeCompile=(s,r)=>{
    before?.call(mat,s,r);s.uniforms.eyeHero=shared.heroAt;s.uniforms.eyeOn=shared.seeThrough;
    s.vertexShader='varying vec3 eyeW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 #ifdef USE_INSTANCING
 eyeW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 eyeW=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif`);
    s.fragmentShader='varying vec3 eyeW;uniform vec3 eyeHero;uniform float eyeOn;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
 {vec3 d=eyeHero-cameraPosition;float k=dot(eyeW-cameraPosition,d)/dot(d,d);
 if(k<.88){float q=length(eyeW-cameraPosition-d*max(k,0.));vec2 b=floor(mod(gl_FragCoord.xy,4.));
 if(mix(1.,smoothstep(.55,1.55,q),eyeOn)<fract(dot(b,vec2(.5,.8125))+.03))discard;}}`);
  };
  mat.customProgramCacheKey=()=>'eye-level-prop';
}

// Free spots on the raised ground, along the edges of `rect`, that touch neither the route nor another prop.
export function lineUp(item,rect,{solid,taken}){
  const [x0,z0,x1,z1]=rect,out=[],gap=item.gap??.5;
  for(const side of item.sides||['W','E','N','S']){
    const flat=side==='N'||side==='S',len=(flat?x1-x0:z1-z0),step=item.w+gap,n=Math.floor((len-.8)/step),lead=(len-n*step)/2+step/2;
    for(let i=0;i<n;i++){
      if(item.every&&i%item.every!==(item.phase??0))continue;
      const u=lead+i*step,off=item.d/2+(item.off??.35),yaw={N:0,S:PI,W:PI/2,E:-PI/2}[side];
      const x=flat?x0+u:side==='W'?x0+off:x1-off,z=flat?(side==='N'?z0+off:z1-off):z0+u,hw=(flat?item.w:item.d)/2,hd=(flat?item.d:item.w)/2;
      let ok=true;for(let a=-1;a<=1&&ok;a+=.5)for(let b=-1;b<=1&&ok;b+=.5)if(!solid(x+a*(hw+.22),z+b*(hd+.22)))ok=false;
      if(!ok||taken.some(t=>Math.abs(t.x-x)<t.hw+hw+.12&&Math.abs(t.z-z)<t.hd+hd+.12))continue;
      taken.push({x,z,hw,hd});out.push({...item,x,z,yaw:yaw+(item.turn||0)});
    }
  }
  return out;
}
const span=p=>{const c=Math.abs(Math.cos(p.yaw||0)),s=Math.abs(Math.sin(p.yaw||0));return {x:p.x,z:p.z,hw:(p.w*c+p.d*s)/2,hd:(p.w*s+p.d*c)/2};};

function dress({id,theme,data,props,game,ground,outdoor,scene,sun,camera,hero,fx,renderer,quality,floorMap,foliage,horizon,grass,wallMap,brassMap,kits,gltf,detailArt,atmo,sceneArt,gilt,farView}){
  const tex=theme.textures;resetShared();setMood(theme.mood);setDusk(theme.dusk);if(theme.dusk?.pane)shared.paneTone.value.set(theme.dusk.pane).multiplyScalar(theme.dusk.paneGain??1);shared.seeThrough.value=1;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;shared.wind.value=calm?.25:1;
  const root=new T.Group();root.name=id+' | Eye level';
  const own=[],keep=o=>(own.push(o),o),low=quality?.shadows===false;
  new Set(Object.values(detailArt||{}).filter(t=>t?.isTexture)).forEach(keep);
  new Set(Object.values(sceneArt||{}).filter(t=>t?.isTexture)).forEach(keep);
  if(farView){keep(farView.map);if(farView.sky)keep(farView.sky);}
  const roomArt=sceneArt;if(theme.treasury)sceneArt=null;
  // Keep all legacy textures owned even after switching references.
  if(wallMap)keep(wallMap);
  if(sceneArt?.grass&&grass){keep(grass);grass=sceneArt.grass;}
  if(sceneArt?.foliage){keep(foliage);foliage=sceneArt.foliage;}
  if(sceneArt?.sky&&horizon){keep(horizon);horizon=sceneArt.sky;}
  const glow=atmo&&theme.atmo.lamps,lampsAt=glow?nightLamps(theme,props,movePorch(theme,{...data.light,...theme.lights}.practicals)):[];
  if(glow)setLamps(low?[]:lampsAt,glow);
  const world=sun.parent,hidden=world.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target);hidden.forEach(o=>o.visible=false);
  const hemi=world.children.find(o=>o.isHemisphereLight);
  const before={background:scene.background,fog:scene.fog,color:sun.color.clone(),intensity:sun.intensity,hemi:hemi?.intensity};
  const solid=(x,z)=>ground.blocked({x,z},.02);
  const rings=traceOutline(solid,data.walkExtents,.4),outer=rings.filter(r=>!r.hole),holes=rings.filter(r=>r.hole);
  const taken=props.filter(p=>p.collisionPolicy!=='visual-only'||(p.h>.5&&(p.y??0)<1&&!isTree(p))).map(span);

  // ---- the room or yard rectangle: everything walkable plus the authored furniture
  const rect=theme.rect?[...theme.rect]:(()=>{
    const r=[1e9,1e9,-1e9,-1e9],grow=(x,z)=>{r[0]=Math.min(r[0],x);r[1]=Math.min(r[1],z);r[2]=Math.max(r[2],x);r[3]=Math.max(r[3],z);};
    for(const o of outer)for(const p of o.points)grow(p.x,p.y);
    for(const p of props)if(!isTree(p)&&p.collisionPolicy!=='visual-only'){const s=span(p);grow(s.x-s.hw,s.z-s.hd);grow(s.x+s.hw,s.z+s.hd);}
    const m=theme.margin??(outdoor?6:.6);return [r[0]-m,r[1]-m,r[2]+m,r[3]+m];
  })();
  // The bright end of a hall is its north wall.
  const look=theme.look&&{...theme.look,floor:{...theme.look.floor,back:theme.look.floor.back&&{...theme.look.floor.back,z:rect[1]+.4}}};if(look){setRoom(look.room,{height:theme.room.height,grid:lampCells(rect)});if(look.panel)shared.paneTone.value.set(look.panel).multiplyScalar(look.panelGain??1);}
  const add=(g,m,name,parent=root)=>{const o=new T.Mesh(keep(g),m);o.name=name;parent.add(o);return o;};
  const far=outdoor?0:13,frame=[[rect[0]-far,rect[1]-far],[rect[2]+far,rect[1]-far],[rect[2]+far,rect[3]+far],[rect[0]-far,rect[3]+far]].map(([x,y])=>({x,y}));

  // ---- walking surface, kerb, raised surround
  const floor=makeCinematicFloor(ground,data.walkExtents,sceneArt?.floor||detailArt?.floor||floorMap,{...data.floor,...theme.floorStyle,...(sceneArt?.floor?{tile:sceneArt.profile.tile,tint:theme.paving||'#ffffff',baseMix:0,saturation:1,roughness:detailArt?.profile.roughness??.82}:detailArt?{tile:detailArt.profile.tile,tint:detailArt.profile.tint||'#ffffff',baseMix:0,saturation:1,roughness:detailArt.profile.roughness,...theme.surface?.grade}:{})});keep(floor.geometry);keep(floor.material);keep(floorMap);floor.receiveShadow=true;root.add(floor);if(theme.pavingGain)floor.material.color.multiplyScalar(theme.pavingGain);
  if(!sceneArt?.floor||id==='3-6')dressSurface(floor.material,keep,{size:1024});
  if(theme.mark)markFloor(floor.material,theme,game.encounter,game.framing,rect);
  if(look)litFloor(floor.material,look.floor,{rect,height:theme.room.height,low});
  if(theme.dusk)duskFloor(floor.material,theme.dusk.floor,shared.time);
  if(atmo&&theme.atmo.wet){const at=[];for(let k=0;k<Math.max(1,game.framing.waveCount||1);k++){const a=game.encounter.objective(k);if(a)at.push(a);}wetFloor(floor.material,low?lampsAt.slice(0,6):lampsAt,low?[]:litWindows((theme.buildings||[]).filter(b=>b[0]==='campus_wing').flatMap(b=>b[2]),at),theme.atmo.wet);}
  const vaultAt=props.find(p=>p.glb===BUILT_VAULT);
  if(theme.treasury){
    mirrorFloor(floor.material,theme.treasury,{rect,height:theme.room.height,vault:vaultAt&&{x:vaultAt.x,z:vaultAt.z+vaultAt.d/2}});
    // The walk mesh ends in small steps; a slab of the same stone just below closes them against the kerb.
    const t=detailArt?.profile.tile??theme.floorStyle?.tile??5,g=new T.PlaneGeometry(rect[2]-rect[0],rect[3]-rect[1]).rotateX(-PI/2).translate((rect[0]+rect[2])/2,-.02,(rect[1]+rect[3])/2),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/t,-p.getZ(i)/t);add(g,floor.material,'Floor underlay').receiveShadow=true;
  }
  const gold=theme.treasury&&brassMap,kerbMap=keep(gold?brassTrim(brassMap.image):surfaceTexture('kerb',theme.kerb||'#b9a7a0'));let kerbArt=sceneArt?.kerb;
  if(id==='3-6'&&kerbArt?.image){const cv=document.createElement('canvas');cv.width=kerbArt.image.width;cv.height=kerbArt.image.height;const gx=cv.getContext('2d');gx.drawImage(kerbArt.image,0,0);gx.globalCompositeOperation='multiply';gx.fillStyle='#d8b16e';gx.globalAlpha=.76;gx.fillRect(0,0,cv.width,cv.height);kerbArt=keep(new T.CanvasTexture(cv));kerbArt.colorSpace=T.SRGBColorSpace;kerbArt.wrapS=kerbArt.wrapT=T.RepeatWrapping;kerbArt.anisotropy=4;}
  const kerbMat=keep(propMaterial(gold?kerbMap:kerbArt||detailArt?.rock||detailArt?.floor||kerbMap,{gain:theme.kerbGain}));
  const profile=theme.treasury?[[0,-.04,.60],[0,DAIS-.01,.42],[.04,DAIS+.035,.36],[.30,DAIS+.035,.06],[.34,DAIS-.01,.02]]:sceneArt?.kerb?[[0,-.04,.03],[0,DAIS-.03,.42],[.05,DAIS,.55],[.34,DAIS,.97]]:[[0,-.04,.60],[0,DAIS-.03,.42],[.05,DAIS,.36],[.34,DAIS,.02]];
  const kerbGeo=dark(mergeGeometries(rings.map(r=>strip(r.points,r.hole?-1:1,profile))));
  if(sceneArt?.kerb){const uv=kerbGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*3.4/2.4);}
  add(kerbGeo,kerbMat,'Kerb');
  const contact=keep(new T.ShaderMaterial({name:'Kerb shade',transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,
    vertexShader:'varying float k;void main(){k=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;void main(){gl_FragColor=vec4(.07,.03,.14,.46*k*k);}'}));
  add(mergeGeometries(rings.map(r=>strip(r.points,r.hole?1:-1,[[0,.012,1],[.85,.012,0]]))),contact,'Kerb shade').renderOrder=1;
  const ponds=theme.pond?holes.filter(r=>r.area>theme.pond):[];
  if(ponds.length)add(dark(mergeGeometries(ponds.map(r=>shapeOf(r.points))).translate(0,.10,0)),keep(waterMaterial(theme.water||'#1f5f7a',(MATERIAL_DETAIL||sceneArt?.water)?shoreTexture(ponds,keep):null,sceneArt?.water||detailArt?.water)),'Ponds');
  const topShapes=[shapeOf(frame,outer.map(r=>r.points)),...holes.filter(r=>!ponds.includes(r)).map(r=>shapeOf(r.points))].map(g=>g.translate(0,DAIS-.004,0));
  let turf;
  if(outdoor&&!theme.paved){
    for(const t of[grass,horizon]){t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;keep(t);}
    turf=keep(groundMaterial(grass,{grass:true,authoredGrass:!!sceneArt?.grass,tone:atmo&&theme.atmo.turf,area:new T.Vector4(0,0,.01,.01),plazas:[new T.Vector4(),new T.Vector4()]}));
    add(mergeGeometries(topShapes),turf,'Verge');
  }else{
    const s=theme.surround,g=mergeGeometries(topShapes),uv=g.attributes.uv,tile=sceneArt?.surround?({surround_plank:4,surround_stone:4.4,surround_carpet:3}[sceneArt.profile.surround]??s.tile):s.tile;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/tile,uv.getY(i)/tile);
    const m=new T.MeshStandardMaterial({map:sceneArt?.surround||(s.from?detailArt?.[s.from]:detailArt?.floor)||keep(surfaceTexture(s.kind,s.color,s.accent)),color:look?.surround||sceneArt?.surround?new T.Color(look?.surround||'#ffffff').lerp(new T.Color(s.color),look?.surround?0:.35):s.tint??0xffffff,roughness:detailArt?.profile.roughness??.85});if(!sceneArt?.surround)dressSurface(m,keep);if(look)litFloor(m,{...look.floor,...look.around},{rect,height:theme.room.height,low});seeThrough(m);keep(m);add(g,m,'Raised surround').receiveShadow=true;
    if(horizon){horizon.colorSpace=T.SRGBColorSpace;horizon.wrapS=T.RepeatWrapping;keep(horizon);}if(grass)keep(grass);
  }

  if(theme.court){
    const [cx,cz,w,d]=theme.court,m=new T.MeshStandardMaterial({map:keep(courtTexture(w,d,sceneArt?.court?.image||detailArt?.floor?.image,sceneArt?.court?6:4,theme.courtTone)),roughness:.8,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});keep(m);
    dressSurface(m,keep);if(theme.dusk)duskFloor(m,theme.dusk.floor,shared.time);
    const g=new T.PlaneGeometry(w,d).rotateX(-PI/2).translate(cx,.012,cz);add(g,m,'Painted court').receiveShadow=true;
  }

  // ---- authored props, instanced per model
  const placed=props.filter(p=>!isTree(p)).map(p=>{
    const lifted=p.collisionPolicy!=='fixture'&&p.collisionPolicy!=='portal'&&p.collisionPolicy!=='bridge'&&solid(p.x,p.z)&&(p.y??0)<.1;
    return {...p,y:(p.y??0)+(lifted?DAIS:0)};
  });
  const walls=()=>backing(placed.map(p=>({...span(p),h:p.h,glb:p.glb||''})),rect,taken);let backs=theme.room?walls():{};
  for(const item of theme.decor||[])placed.push(...lineUp(item,rect,{solid,taken}).map(p=>({...p,y:DAIS+(item.y||0)})));
  if(theme.islands)holes.forEach((h,i)=>{
    const xs=h.points.map(p=>p.x),zs=h.points.map(p=>p.y),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2,W=Math.max(...xs)-Math.min(...xs),D=Math.max(...zs)-Math.min(...zs);
    if(!inRing(x,z,h.points)||taken.some(t=>Math.abs(t.x-x)<t.hw+W*.3&&Math.abs(t.z-z)<t.hd+D*.3))return;
    const fit=theme.islands.filter(o=>o.min<=Math.min(W,D)),o=fit[i%Math.max(1,fit.length)];if(!o)return;
    const turn=o.w>=o.d!==W>=D,room=Math.min(1.5,.74*W/(turn?o.d:o.w),.74*D/(turn?o.w:o.d));
    placed.push({...o,x,z,w:o.w*room,d:o.d*room,h:o.h*Math.min(1.25,room),yaw:turn?PI/2:0,y:DAIS});taken.push({x,z,hw:W/2,hd:D/2});
  });
  // Once more with everything the stage has added: no tall bookcase in front of a window.
  if(theme.room)backs=walls();
  // Tall pieces standing against a wall come and go with that wall.
  const wallOf=p=>{if(outdoor||p.h<2||isPlanter(p))return '';const q=span(p),near=[['West',q.x-q.hw-rect[0]],['North',q.z-q.hd-rect[1]],['East',rect[2]-q.x-q.hw],['South',rect[3]-q.z-q.hd]].sort((a,b)=>a[1]-b[1])[0];return near[1]<1.1?near[0]:'';};
  const attached=[],byModel=new Map();for(const p of placed)if(!isPlanter(p)){const k=p.glb+'|'+wallOf(p);byModel.set(k,[...(byModel.get(k)||[]),p]);}
  if(brassMap){keep(brassMap);brassMap.colorSpace=T.SRGBColorSpace;brassMap.wrapS=brassMap.wrapT=T.RepeatWrapping;brassMap.flipY=false;brassMap.anisotropy=4;}
  if(tex?.vault&&placed.some(p=>p.glb===BUILT_VAULT)){
    const door=buildVaultDoor({brass:brassMap,steel:surfaceTexture('brushed',tex.vault.steel)});gltf.set(BUILT_VAULT,door);
    for(const m of[door.gold,door.green]){m.userData.eye=true;m.color.setScalar(m===door.gold?tex.vault.gold:1);m.emissive.set('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=tex.vault.lift;seeThrough(m);}
  }
  if(theme.treasury&&brassMap){
    const maps={gold:()=>calmBrass(brassMap.image,'#d2a24a'),green:()=>surfaceTexture('brushed','#1f6a52'),stone:()=>surfaceTexture('kerb','#d9cfbd')};
    if(placed.some(p=>p.glb===BUILT_COUNTER))gltf.set(BUILT_COUNTER,buildCounter(maps));
    if(placed.some(p=>p.glb===BUILT_STRONGBOX))gltf.set(BUILT_STRONGBOX,buildStrongbox(maps));
    for(const k of[BUILT_COUNTER,BUILT_STRONGBOX])gltf.get(k)?.scene.traverse(o=>{if(o.isMesh)seeThrough(o.material);});
  }
  const pivot=new T.Object3D(),shift=new T.Matrix4(),part=new T.Matrix4();let triangles=0;
  for(const [key,list] of byModel){
    const [file,wall]=key.split('|');
    const source=gltf.get(file).scene;source.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(source),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3());
    shift.makeTranslation(-mid.x,-box.min.y,-mid.z);
    source.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of[].concat(o.material)){if(!m.userData.eye){m.userData.eye=true;if(m.userData.gain)m.color.multiplyScalar(m.userData.gain);const oldMap=m.map,propMap=selectPropArt(m,sceneArt,file);if(propMap){keep(propMap);if(oldMap)keep(oldMap);}
        else if(brassMap&&m.name==='bronze'){m.map?.dispose();m.map=brassMap;}m.metalness=0;m.metalnessMap=null;m.roughness=Math.max(.7,m.roughness);if(theme.propGain)for(const [k,v] of Object.entries(theme.propGain))if((file+' '+m.name).includes(k)){m.color.multiply(toneOf(v));break;}if(/rock|stone|slate/i.test(file)&&(!sceneArt||!file.startsWith('eye-props/')))dressSurface(m,keep,{rock:true,albedo:sceneArt?.mat_stone||detailArt?.rock});else if(m.map&&!m.transparent)dressSurface(m,keep,{size:256});seeThrough(m);const lift=Object.entries(theme.lift||{}).find(([k])=>file.includes(k))?.[1]??theme.modelLift;if(m.emissiveMap&&/crystal-ribs|obsidian-throne|gold-counter/.test(file))m.emissiveIntensity=1.6;else if(lift){m.emissiveMap=m.map;m.emissive=new T.Color(lift);m.emissiveIntensity=1;}}}
      const batch=new T.InstancedMesh(o.geometry,o.material,list.length);batch.name='Model / '+file.split('/').pop();
      list.forEach((p,i)=>{pivot.position.set(p.x,p.y,p.z);pivot.rotation.set(0,p.yaw||0,0);pivot.scale.set(p.w/size.x,p.h/size.y,p.d/size.z);pivot.updateMatrix();batch.setMatrixAt(i,part.multiplyMatrices(pivot.matrix,shift).multiply(o.matrixWorld));});
      batch.castShadow=!low;batch.receiveShadow=true;batch.computeBoundingSphere();root.add(batch);own.push(batch);if(wall)attached.push([wall,batch]);
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*list.length;
    });
  }
  // Planters: a painted trough and the same leaves as the campus.
  foliage.colorSpace=T.SRGBColorSpace;foliage.anisotropy=4;keep(foliage);
  const leafMat=keep(propMaterial(foliage,{card:true,tone:atmo?theme.atmo.leaf:theme.treasury?.leaf})),troughs=placed.filter(isPlanter);
  if(troughs.length){
    const box=keep(dark(new T.BoxGeometry(1,1,1).translate(0,.5,0))),trough=new T.InstancedMesh(box,theme.treasury&&brassMap?keep(propMaterial(keep(brassTrim(brassMap.image,true)))):kerbMat,troughs.length),sprigs={leaf:[],white:[],pink:[]};trough.name='Planter troughs';
    troughs.forEach((p,i)=>{
      pivot.position.set(p.x,p.y,p.z);pivot.rotation.set(0,p.yaw||0,0);pivot.scale.set(p.w,.52,p.d);pivot.updateMatrix();trough.setMatrixAt(i,pivot.matrix);
      const n=Math.max(1,Math.round(p.w/.8)),m=Math.max(1,Math.round(p.d/1.1)),c=Math.cos(p.yaw||0),q=Math.sin(p.yaw||0);
      for(let a=0;a<n;a++)for(let b=0;b<m;b++){const u=((a+.5)/n-.5)*p.w,v=((b+.5)/m-.5)*p.d;sprigs[(i+a+b)%3?'leaf':i%2?'white':'pink'].push([p.x+u*c+v*q,p.z-u*q+v*c,(i+a*2+b)*1.7,.62+((i*7+a*3+b)%5)*.07,p.y+.40]);}
    });
    trough.computeBoundingSphere();root.add(trough);own.push(trough);
    for(const [k,list] of Object.entries(sprigs))if(list.length){
      const m=new T.InstancedMesh(keep(bush(k,k.length*7)),leafMat,list.length);m.name='Planter '+k;
      list.forEach(([x,z,yaw,s,y],i)=>{pivot.position.set(x,y,z);pivot.rotation.set(0,yaw,0);pivot.scale.setScalar(s);pivot.updateMatrix();m.setMatrixAt(i,pivot.matrix);});m.computeBoundingSphere();root.add(m);own.push(m);
    }
  }
  // Soft contact pools under everything that stands on the ground.
  const pools=placed.filter(p=>p.h>.3&&(p.y??0)<.5);
  if(pools.length){
    const m=keep(new T.ShaderMaterial({name:'Contact pool',transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float a=smoothstep(1.,.45,abs(u.x))*smoothstep(1.,.45,abs(u.y));gl_FragColor=vec4(.07,.03,.14,.42*a);}'}));
    const batch=new T.InstancedMesh(keep(new T.PlaneGeometry(1,1).rotateX(-PI/2)),m,pools.length);
    pools.forEach((p,i)=>{pivot.position.set(p.x,Math.max(.016,p.y+.014),p.z);pivot.rotation.set(0,p.yaw||0,0);pivot.scale.set(p.w*1.45,1,p.d*1.55);pivot.updateMatrix();batch.setMatrixAt(i,pivot.matrix);});
    batch.renderOrder=1;batch.computeBoundingSphere();root.add(batch);own.push(batch);
  }

  // ---- what closes the space
  let sides=[],dome=null;
  const arenas=[];for(let k=0;k<Math.max(1,game.framing.waveCount||1);k++){const a=game.encounter.objective(k);if(a)arenas.push(a);}
  let start=null;{const {rows,cell}=game.meta,mid=Math.floor(rows.length/2);rows.forEach((row,j)=>{const i=row.indexOf('S');if(i>=0)start={x:(i-mid)*cell,z:(j-mid)*cell};});}
  const env={sceneArt,detailArt,root,arenas,start,ponds,add,keep,own,rect,rings,outer,holes,solid,taken,props,theme,kits,foliage,leafMat,turf,rng,low,DAIS};
  if(theme.room){
    const baseRoom=wallMap?{...theme.room,maps:{wall:wallMap.image,brass:brassMap.image,wallGain:tex.wallGain,brassGain:tex.brassGain},...tex.room,vaultX:placed.find(p=>p.glb===BUILT_VAULT)?.x}:{...theme.room};
    if(look?.sconce)baseRoom.halo=true;
    const room=buildRoom(rect,roomArt?{...baseRoom,...(id==='3-6'?{bays:['lamp','lockers','banner','lockers'],art:'lockers'}:{}),sceneArt:roomArt}:baseRoom,backs),
      mat=keep(propMaterial(keep(room.atlas),{detail:sceneArt||theme.treasury&&roomArt?null:detailArt?.wall,trim:sceneArt||theme.treasury&&roomArt?null:detailArt?.trim||detailArt?.metal,wallGlow:sceneArt?.wallGlow}));
    sides=room.sides.map(s=>({mesh:add(s.geometry,mat,'Wall '+s.name),name:s.name,seen:s.seen}));
    // The panes hang on their wall, so they come and go with it.
    if(room.sides.some(s=>s.glass)){const view=outlook(theme.room.view,look?.view,farView);if(view.map!==farView?.map)keep(view.map);keep(view.material);room.sides.forEach((s,i)=>{if(s.glass)add(s.glass,view.material,'Outlook '+s.name,sides[i].mesh);});}
    if(room.sides.some(s=>s.halo)){const m=keep(haloMaterial(theme.treasury||{lamp:look.sconceTone||look.lamp,sconce:look.sconce}));room.sides.forEach((s,i)=>{if(s.halo)add(s.halo,m,'Sconce light '+s.name,sides[i].mesh).renderOrder=2;});}
    add(room.ceiling,mat,'Ceiling');
    if(look){backWash(look.floor,{rect,height:theme.room.height,add,keep,wall:sides[0].mesh});if(!low){sunShafts(look.floor,{rect,height:theme.room.height,add,keep});beamCone(look.floor,{height:theme.room.height,add,keep});}}
  }else{
    dome=new T.Mesh(keep(new T.SphereGeometry(60,48,24)),keep(skyMaterial(horizon,theme.night,!!sceneArt?.sky)));dome.name='Horizon';dome.frustumCulled=false;dome.renderOrder=-10;root.add(dome);
    if(farView?.sky){const land=add(new T.SphereGeometry(58,48,24),keep(countryside(farView,theme.land)),'Countryside');land.frustumCulled=false;land.renderOrder=-9;}
    dressYard(env);
  }
  // The hidden forest cache heals once, exactly as in the high-camera view.
  let supply=null;
  if(game.supplies){
    const at=game.supplies,m=keep(new T.MeshStandardMaterial({color:0xffc4dc,emissive:0xc0588a,emissiveIntensity:1,roughness:.5}));let taken=false;
    const gem=add(new T.OctahedronGeometry(.26,0),m,'Forest supplies');gem.position.set(at.x,.62,at.z);
    supply={update(t){if(calm)return;gem.position.y=.62+Math.sin(t*2.4)*.09;gem.rotation.y=t*.75;},
      collect(p){if(taken||Math.hypot(p.x-at.x,p.z-at.z)>at.reach)return false;taken=true;gem.visible=false;return true;}};
  }

  // ---- light
  const L={...data.light,...theme.lights};
  // The old house hid its lamp under the roof; the new one is solid, so the lamp hangs at the door.
  L.practicals=movePorch(theme,L.practicals);
  scene.background=new T.Color(L.background);scene.fog=theme.fog?new T.Fog(theme.fog[0],theme.fog[1],theme.fog[2]):null;
  sun.color.set(L.sun);sun.intensity=L.sunIntensity??2.2;if(hemi)hemi.intensity=theme.hemi??.55;
  root.add(new T.HemisphereLight(L.fill,L.ground||L.background,L.fillIntensity??1.7));
  for(const l of (L.practicals||[]).slice(0,low?1:3)){const b=new T.PointLight(theme.lampTone??l.color,l.intensity*(theme.lampPower??1),l.reach*1.25,2);b.position.set(l.x,l.y+DAIS,l.z);
    // The lamp above the vault sits inside the solid door; bring it out in front.
    if(theme.textures?.vault&&Math.hypot(l.x-1.17,l.z+24.37)<1)b.position.set(l.x-1.6,4.9,l.z+2.6);root.add(b);}
  if(theme.pools)lightPools(theme.pools,theme,placed,L.practicals||[],{root,own,keep,pivot,rect,map:atmo?.pool});
  if(atmo)dressNight(atmo,theme.atmo,{lamps:lampsAt,root,own,keep,rings,solid,arenas,houses:(theme.buildings||[]).filter(b=>b[0]==='campus_wing').flatMap(b=>b[2]),DAIS,low,calm});
  if(theme.dusk)fallenLeaves({root,keep,own,solid,rect,rng:rng(77),count:low?30:80,...theme.dusk.litter});
  const atmosphere=dressSceneAtmosphere(sceneArt,{id,root,keep,own,rings,solid,arenas,rect,theme,low,calm,DAIS,floor,sides,start,atmo,practicals:L.practicals,placed});
  if(theme.treasury){
    const free=(theme.treasury.pots||[]).flatMap(q=>lineUp(q,rect,{solid,taken})).map((p,i)=>({...p,s:p.h*(.92+.16*((i*7%5)/4))}));
    dressTreasury(gilt,theme.treasury,{root,own,keep,rings,solid,rect,arenas,vault:vaultAt&&{...vaultAt,wall:theme.room.height-.5},free,DAIS,low,calm});
  }
  scene.add(root);
  const undressFx=fx?dressFx(fx,{calm}):()=>{};
  const samples=fxSamples();samples.position.set(0,-40,0);root.add(samples);renderer.compile(root,camera,scene);samples.visible=false;

  let clock=0,gone=false;
  function update(dt){
    clock+=dt;shared.time.value=clock;atmosphere?.update(clock);shared.heroAt.value.set(hero.pos.x,1.15,hero.pos.z);
    // From behind a wall the room stays open, so tight corners never hide the fight.
    for(const s of sides){const v=s.seen(camera.position);s.mesh.visible=v;for(const [wall,o] of attached)if(wall===s.name)o.visible=v;}
    supply?.update(clock);if(glow)shared.view.value=renderer.domElement.height;
  }
  update(0);
  const reach=outdoor?4:9;
  return {...game.encounter,group:root,eyeStats:{start,triangles,rings:rings.length,placed:placed.length},
    ...(supply?{collectForestSupplies:supply.collect}:{}),
    // Furniture dissolves in front of the camera instead of pushing it into the hero's back.
    thirdPerson:{blocks:[],bounds:[rect[0]-reach,rect[1]-reach,rect[2]+reach,rect[3]+reach],lid:theme.room?theme.room.height-.7:null},
    sunFrom:theme.sunFrom?new T.Vector3(...theme.sunFrom).normalize():SUN,update,dispose(){
      if(gone)return;gone=true;undressFx();samples.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});root.removeFromParent();for(const o of own)o.dispose?.();
      for(const g of[...gltf.values(),...Object.values(kits)])freeModel(g);resetShared();
      hidden.forEach(o=>o.visible=true);scene.background=before.background;scene.fog=before.fog;sun.color.copy(before.color);sun.intensity=before.intensity;if(hemi)hemi.intensity=before.hemi;
    }};
}

const movePorch=(theme,list=[])=>theme.porch?list.map(l=>Math.hypot(l.x-theme.porch.from[0],l.z-theme.porch.from[1])<1?{...l,x:theme.porch.to[0],y:theme.porch.to[1],z:theme.porch.to[2]}:l):list;

// Warm light lying on the ground under every lamp: additive discs, one draw call.
function lightPools(o,theme,placed,practicals,{root,own,keep,pivot,rect,map}){
  const at=[];
  for(const [,part,list] of theme.buildings||[])if(part==='lamp')for(const [x,z] of list)at.push([x,z,1]);
  for(const p of placed)if(/lantern|lamp/.test(p.glb||''))at.push([p.x,p.z,1]);
  for(const l of practicals)at.push([l.x,l.z,1]);
  if(o.vault)for(const p of placed)if(/vault/.test(p.glb||''))for(const k of[2,1.5,1.1])at.push([p.x,p.z+(p.z<(rect[1]+rect[3])/2?2.2:-2.2),k]);
  if(!at.length)return;
  const m=keep(new T.ShaderMaterial({name:'Lamp pools',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{tone:{value:new T.Color(o.color)},power:{value:o.power},...(map?{map:{value:map}}:{})},
    vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:map?'varying vec2 u;uniform vec3 tone;uniform float power;uniform sampler2D map;void main(){float k=texture2D(map,u*.5+.5).r*smoothstep(1.,.8,length(u));gl_FragColor=vec4(tone*k*power,1.);}':'varying vec2 u;uniform vec3 tone;uniform float power;void main(){float r=length(u),k=pow(max(0.,1.-r),2.1),rays=.88+.12*cos(atan(u.y,u.x)*4.);gl_FragColor=vec4(tone*k*power*rays,1.);}'}));
  const batch=new T.InstancedMesh(keep(new T.PlaneGeometry(2,2).rotateX(-PI/2)),m,at.length);batch.name='Lamp pools';
  at.forEach(([x,z,k],i)=>{pivot.position.set(x,.022,z);pivot.rotation.set(0,i,0);pivot.scale.set(o.reach*k,1,o.reach*k);pivot.updateMatrix();batch.setMatrixAt(i,pivot.matrix);});
  batch.renderOrder=2;batch.computeBoundingSphere();root.add(batch);own.push(batch);
}

// A basketball court painted flat: the long side runs along x.
function courtTexture(w,d,image,tile=4,[field,key]=['#5a66b8','#c9693f']){
  const k=1024/w,c=document.createElement('canvas');c.width=1024;c.height=Math.round(d*k);const g=c.getContext('2d'),r=rng(77),H=c.height;
  g.fillStyle=key;g.fillRect(0,0,1024,H);g.fillStyle=field;g.fillRect(k,k,1024-2*k,H-2*k);
  g.fillStyle=key;for(const x of[k,1024-6.8*k])g.fillRect(x,H/2-2.45*k,5.8*k,4.9*k);g.beginPath();g.arc(512,H/2,1.8*k,0,7);g.fill();
  for(let i=0;i<2600;i++){g.fillStyle=r()<.5?'#ffffff0d':'#1a10400f';const s=2+r()*9;g.fillRect(r()*1024,r()*H,s*2.2,s*.5);}
  if(image){g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=.74;const scale=tile*k;for(let y=0;y<H;y+=scale)for(let x=0;x<1024;x+=scale)g.drawImage(image,x,y,scale,scale);g.restore();}
  g.strokeStyle='#fff4e2';g.lineWidth=.12*k;g.strokeRect(k,k,1024-2*k,H-2*k);g.beginPath();g.moveTo(512,k);g.lineTo(512,H-k);g.stroke();
  g.beginPath();g.arc(512,H/2,1.8*k,0,7);g.stroke();
  for(const [x,s] of[[k,1],[1024-k,-1]]){g.strokeRect(Math.min(x,x+s*5.8*k),H/2-2.45*k,5.8*k,4.9*k);g.beginPath();g.arc(x+s*5.8*k,H/2,1.8*k,0,7);g.stroke();g.beginPath();g.ellipse(x+s*1.5*k,H/2,6.7*k,Math.min(6.7*k,H/2-1.6*k),0,s>0?-PI/2:PI/2,s>0?PI/2:PI*1.5);g.stroke();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}

// Way-finding set into the floor itself, so shadows and warnings still read on top:
// a runner up the middle, a medallion in each arena, and window light from the west.
function markFloor(material,theme,encounter,framing,rect){
  const M=theme.mark,arenas=[];
  for(let k=0;k<Math.max(1,framing.waveCount||1);k++){const a=encounter.objective(k);if(a&&!arenas.includes(a))arenas.push(a);}
  const list=Array.from({length:3},(_,i)=>{const a=arenas[i];return a?new T.Vector4(a.x,a.z,Math.min(a.rx,a.rz)*(M.size??.8),1):new T.Vector4();});
  const before=material.onBeforeCompile,key=material.customProgramCacheKey?.();
  material.onBeforeCompile=(s,r)=>{
    before?.call(material,s,r);
    Object.assign(s.uniforms,{arena:{value:list},markA:{value:new T.Color(M.color)},markB:{value:new T.Color(M.trim)},runner:{value:new T.Vector4(M.x??list[0].x,M.runner??0,M.inner??0,M.glow??0)},pane:{value:new T.Vector4(rect[0],theme.room?.bay||5,M.pane??0,0)},paneTone:{value:new T.Color(M.paneTone||'#ffd9a0')}});
    s.vertexShader='varying vec2 markAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n markAt=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader='varying vec2 markAt;uniform vec4 arena[3],runner,pane;uniform vec3 markA,markB,paneTone;\nfloat inkBand(float d,float a,float b){float w=max(fwidth(d),.004);return smoothstep(a-w,a+w,d)*(1.-smoothstep(b-w,b+w,d));}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float grain=.72+.56*dot(diffuseColor.rgb,vec3(.34))/max(.08,dot(diffuseColor.rgb,vec3(.34))+.12),fill=0.,trim=0.,nearest=9.;
 for(int i=0;i<3;i++){
  if(arena[i].w<.5)continue;
  vec2 q=markAt-arena[i].xy;float d=length(q),R=arena[i].z,a=atan(q.x,-q.y)/6.2831853;nearest=min(nearest,d/R);
  fill=max(fill,1.-smoothstep(R-.02,R+.02,d));
  trim=max(trim,max(inkBand(d,R-.26,R-.08),inkBand(d,R*.62,R*.62+.10)));
  float ray=abs(fract(a*8.+.5)-.5)/8.*6.2831853*max(d,.001),tip=mix(.62,.02,smoothstep(R*.08,R*.60,d));
  trim=max(trim,(1.-smoothstep(tip,tip+.03,ray))*step(d,R*.60)*runner.z);
  float tick=abs(fract(a*24.+.5)-.5)/24.*6.2831853*d;trim=max(trim,(1.-smoothstep(.07,.10,tick))*inkBand(d,R*.70,R*.80));
 }
 float side=abs(markAt.x-runner.x);
 if(runner.y>0.&&nearest>1.){fill=max(fill,1.-smoothstep(runner.y-.01,runner.y+.02,side));trim=max(trim,inkBand(side,runner.y-.30,runner.y-.16));}
 diffuseColor.rgb=mix(diffuseColor.rgb,markA*grain,fill*.72);
 diffuseColor.rgb=mix(diffuseColor.rgb,markB*grain,trim*.90);
 if(pane.z>0.){
  float inx=markAt.x-pane.x,run=markAt.y-inx*.62,b=abs(fract(run/pane.y)-.5)*pane.y,bar=smoothstep(.05,.10,abs(fract(run/pane.y)-.5)*pane.y);
  float beam=(1.-smoothstep(pane.y*.27,pane.y*.30,b))*bar*smoothstep(1.0,1.5,inx)*(1.-smoothstep(5.5,12.,inx));
  diffuseColor.rgb*=1.+paneTone*beam*pane.z;
 }`);
    if(M.glow)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=markB*trim*runner.w;');
  };
  material.customProgramCacheKey=()=>'eye-floor'+(M.glow?'-glow':'')+(key||'');
}

// Lawns, planting, trees, boundary walls and distant buildings of the open-air stages.
function dressYard({sceneArt,detailArt,root,arenas,start,ponds,add,keep,own,rect,rings,holes,solid,taken,props,theme,kits,foliage,leafMat,turf,low}){
  const pivot=new T.Object3D(),r=rng(theme.seed||41);
  const put=(name,geometry,material,list)=>{
    if(!list.length)return;const m=new T.InstancedMesh(geometry,material,list.length);m.name=name;
    list.forEach(([x,z,yaw=0,s=1,y=0,sy=1],i)=>{pivot.position.set(x,y,z);pivot.rotation.set(0,yaw,0);pivot.scale.set(s,s*sy,s);pivot.updateMatrix();m.setMatrixAt(i,pivot.matrix);});
    m.computeBoundingSphere();root.add(m);own.push(m);
  };
  const [x0,z0,x1,z1]=rect,inside=(x,z,m=0)=>x>x0+m&&x<x1-m&&z>z0+m&&z<z1-m;
  if(turf){
    const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,g=new T.PlaneGeometry(2,2,44,52).rotateX(-PI/2),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const far=(v,half)=>{const a=Math.abs(v);return Math.sign(v)*(a<.62?a/.62*half:half+(a-.62)/.38*70);},x=cx+far(p.getX(i),w/2),z=cz+far(p.getZ(i),d/2);
      const o=Math.max(Math.abs(x-cx)-w/2,Math.abs(z-cz)-d/2),k=T.MathUtils.smoothstep(o,0,46);
      p.setXYZ(i,x,o<=.01?-.5:DAIS-.05+k*(theme.hills??6)+.25*Math.sin(x*.21)*Math.cos(z*.18)*Math.min(1,o/6),z);
    }
    g.computeVertexNormals();add(dark(g),turf,'Hills');
  }
  // models of the 1-1 campus kit
  const sheets=new Map();
  const piece=(file,name)=>{
    const g=kits[file];g.scene.updateMatrixWorld(true);let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&(!name||o.name===name))mesh=o;});if(!mesh)throw Error('Missing campus piece '+name);
    if(!sheets.has(file)){mesh.material.map.anisotropy=4;sheets.set(file,keep(propMaterial(mesh.material.map,{detail:detailArt?.wall,trim:detailArt?.trim})));}
    const geo=keep(mesh.geometry.clone());geo.applyMatrix4(mesh.matrixWorld);if(!geo.attributes.color)dark(geo);
    if(theme.windowGlow){const c=geo.attributes.color;for(let i=0;i<c.count;i++)if(c.getX(i)>.05)c.setX(i,Math.min(1,c.getX(i)*theme.windowGlow));}
    return [geo,sheets.get(file)];
  };
  for(const [file,name,list] of theme.buildings||[]){put('Campus '+(name||file),...piece(file,name),list);}
  if(theme.fence){
    const wall=[],post=[],gate=theme.fence.gate??[];
    const run=(a,b,fixed,flat)=>{const n=Math.round((b-a)/4),s=(b-a)/n;for(let i=0;i<n;i++){const u=a+(i+.5)*s,x=flat?u:fixed,z=flat?fixed:u;if(gate.some(([gx,gz,R])=>Math.hypot(gx-x,gz-z)<R))continue;wall.push([x,z,flat?0:PI/2]);if(i%3===0)post.push([flat?u-s/2:fixed,flat?fixed:u-s/2]);}};
    run(x0,x1,z0,true);run(x0,x1,z1,true);run(z0,z1,x0,false);run(z0,z1,x1,false);
    put('Boundary wall',...piece('campus_kit','wall'),wall);put('Boundary pillar',...piece('campus_kit','pillar'),post);
  }
  // planting follows the kerb; larger shrubs and trees fill the lawns
  const leaf=leafMat,blade=keep(propMaterial(foliage,{card:true,upright:true})),bark=keep(propMaterial(sceneArt?.bark||keep(barkTexture())));
  const wet=(x,z)=>ponds.some(r=>inRing(x,z,r.points)),clear=(x,z,m)=>solid(x,z)&&!wet(x,z)&&[0,1,2,3,4,5].every(k=>solid(x+Math.cos(k*1.047)*m,z+Math.sin(k*1.047)*m))&&!taken.some(t=>Math.abs(t.x-x)<t.hw+m*.8&&Math.abs(t.z-z)<t.hd+m*.8);
  const mixOf=theme.beds||['white','pink','leaf'],beds={white:[],pink:[],leaf:[]},tufts=[];
  for(const ring of rings){
    const pts=ring.points;let left=0;
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b.x-a.x,b.y-a.y)||1;let nx=(b.y-a.y)/l,nz=-(b.x-a.x)/l;
      if(!solid((a.x+b.x)/2+nx*.35,(a.y+b.y)/2+nz*.35)){nx=-nx;nz=-nz;}
      for(;left<l;left+=(theme.bedGap??1.15)+r()*.8){
        const t=left/l,o=.95+r()*.4,x=a.x+(b.x-a.x)*t+nx*o,z=a.y+(b.y-a.y)*t+nz*o;if(!clear(x,z,.55)||!inside(x,z,.5))continue;
        const wave=Math.sin(x*.42+z*.31),k=mixOf[wave>.35?1:wave<-.3?0:2]||'leaf';beds[k].push([x,z,r()*6.28,.72+r()*.4,DAIS-.03]);
        if(r()<.5){const X=x+nx*1.15,Z=z+nz*1.15;if(clear(X,Z,.6)&&inside(X,Z,.5))beds.leaf.push([X,Z,r()*6.28,1+r()*.5,DAIS-.03]);}
      }
      left-=l;
    }
  }
  // A clipped hedge between the boundary wall and the houses, out of reach.
  if(theme.hedgeRow){const [z,a,b]=theme.hedgeRow;for(let x=a;x<=b;x+=1.7)beds.leaf.push([x+(r()-.5)*.6,z+(r()-.5)*.8,r()*6.28,1.9+r()*.5,DAIS+.35]);}
  for(const k of Object.keys(beds))put('Shrubs '+k,keep(bush(k,k.length*7)),leaf,beds[k]);
  const g=rng((theme.seed||41)+9);if(theme.tufts!==0)for(let i=0,q=0;i<7000&&q<(low?500:theme.tufts??1200);i++){const x=x0+g()*(x1-x0),z=z0+g()*(z1-z0);if(!clear(x,z,.3))continue;q++;tufts.push([x,z,0,.24+g()*.28,DAIS-.03]);}
  put('Grass tufts',keep(cards([{at:new T.Vector3(),n:new T.Vector3(0,1,0),size:1,cell:'grass',sway:.16,occ:.9}])),blade,tufts);
  const cherries=[],greens=[],spots=[];
  const plant=(x,z,s,kind)=>{
    // The camera needs open sky behind the hero wherever a fight is held.
    if(start&&Math.hypot(x-start.x,(z-start.z-3)*.7)<9)return;
    if(arenas.some(a=>Math.hypot((x-a.x)/(a.rx+5),(z-a.z)/(a.rz+(z>a.z?13:6)))<1))return;
    if(spots.some(p=>Math.hypot(p[0]-x,p[1]-z)<(p[2]+s)*(theme.treeGap??2.1)))return;spots.push([x,z,s]);(kind==='cherry'?cherries:greens).push([x,z,r()*6.28,s,DAIS-.1]);};
  const kind=()=>r()<(theme.cherry??.5)?'cherry':'green';
  for(const p of props)if(isTree(p))plant(p.x,p.z,p.h/6.6,kind());
  for(const h of holes)if(h.area>30&&!ponds.includes(h)){const xs=h.points.map(p=>p.x),zs=h.points.map(p=>p.y),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;if(clear(x,z,1.4))plant(x,z,h.area>90?.95:.72,kind());}
  const want=theme.trees??16,room=theme.treeRoom??2.1;for(let i=0;i<1600&&spots.length<want;i++){const x=x0-7+r()*(x1-x0+14),z=z0-7+r()*(z1-z0+14);if(clear(x,z,room)&&(inside(x,z,2)||!inside(x,z,-2)))plant(x,z,(theme.treeSize??.85)+r()*.5,kind());}
  // A wooded slope behind the far buildings, where nobody walks; it closes the bare lawn under the sky.
  // A loose belt of trees on the lawn beyond the wall, in clumps, so open yards do not end in bare grass.
  if(theme.belt){const q=rng(31),cx=(x0+x1)/2,cz=(z0+z1)/2,n=low?theme.belt>>1:theme.belt;for(let i=0;i<n;i++){
    const a=(i+q()*1.6)/n*2*PI,o=13+q()*q()*26,c=Math.cos(a),s=Math.sin(a),m=Math.min((x1-x0)/2/Math.max(Math.abs(c),.01),(z1-z0)/2/Math.max(Math.abs(s),.01))+o,x=cx+c*m,z=cz+s*m,e=Math.max(Math.abs(x-cx)-(x1-x0)/2,Math.abs(z-cz)-(z1-z0)/2);
    if(e>8&&!spots.some(p=>Math.hypot(p[0]-x,p[1]-z)<4)&&!(theme.buildings||[]).some(b=>b[2].some(([u,w])=>Math.hypot(u-x,w-z)<12)))(q()<.22?cherries:greens).push([x,z,q()*6.28,.7+q()*.45,DAIS-.3+T.MathUtils.smoothstep(e,0,46)*(theme.hills??6)]);}}
  if(theme.backTrees&&!low){const [a,b,n]=theme.backTrees,q=rng(9),cz=(z0+z1)/2,half=(z1-z0)/2;for(let i=0;i<n;i++){const x=(i/(n-1)-.5)*124+(q()-.5)*3,z=a+(b-a)*(i%2?q()*.35:.55+q()*.45),k=T.MathUtils.smoothstep(Math.abs(z-cz)-half,0,46);if(Math.abs(x)>5)greens.push([x,z,q()*6.28,.62+q()*.26,DAIS-1.5+k*(theme.hills??6)]);}}
  const ct=cherryTree(),gt=greenTree();
  for(const g of[ct.trunk,ct.top,gt.trunk,gt.top])keep(g);
  // An ancient tree is a model of trunk and branches; its crown is made of the same leaves as the wood around it.
  const old=props.filter(p=>p.crown);if(old.length)put('Ancient crown',keep(canopy(21,'leaf',[[0,7.0,0,1.5],[1.7,6.3,.5,1.15],[-1.6,6.4,-.5,1.15],[.4,6.2,-1.7,1.1],[-.5,6.1,1.7,1.1]],11,1.05)),leaf,old.map(p=>[p.x,p.z,p.yaw||0,p.h/7,DAIS]));
  // ?tree=new swaps the greens nearest the start for the trial tree; without it nothing changes.
  if(TREE_TRIAL&&greens.length){
    const near=greens.reduce((m,g,i)=>{const d=Math.hypot(g[0]-(start?.x||0),g[1]-(start?.z||0));return d<m[1]?[i,d]:m;},[0,1e9])[0],one=greens.splice(near,1),lt=leafyTree(low?520:1000);
    const art=keep(sprigTexture());keep(lt.trunk);keep(lt.top);
    put('Trial trunk',lt.trunk,bark,one);put('Trial leaves',lt.top,keep(propMaterial(art,{card:true,tone:theme.atmo?.leaf})),one);
  }
  put('Cherry trunks',ct.trunk,bark,cherries);put('Cherry blossom',ct.top,leaf,cherries);put('Tree trunks',gt.trunk,bark,greens);put('Tree leaves',gt.top,leaf,greens);
}
