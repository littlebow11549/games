import * as T from '../../vendor/three/three.module.min.js';
import {makeCinematicFloor,makeCinematicPerimeter,makeEntryInlay} from './cinematic-floor.js?v=20261224assets';
import {loadCinematicProps} from './cinematic-stage-models.js?v=20261224assets';
import {mountCinematicMotion,verifyMotion} from './cinematic-scene-motion.js?v=20261224assets';
import {prepareRouteGameplay} from './illustrated-route.js?v=20261224assets';
import {campusLayout, mapPoint} from './campus-route-layout.js?v=20261224assets';
import {makeCampusEncounters} from './campus-route-scene.js?v=20261224assets';
import {fixtureWalkBoundary} from './cinematic-fixture-boundary.js?v=20261224assets';
const base=new URL('../../assets/runtime/stage-art/cinematic/',import.meta.url);
const txt=new T.TextureLoader();
const read=async url=>{
 const r=await fetch(url);if(!r.ok)throw new Error('Cinematic map asset unavailable: '+url.pathname);
 return r.json();
};
const rgb=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
const asset=(p,suffix)=>typeof p==='string'&&p.endsWith(suffix)&&/^[a-z0-9][a-z0-9_./-]+$/i.test(p)&&!p.includes('..');
const assetTex=p=>['.png','.webp','.jpg'].some(s=>asset(p,s));

export function validateStageRelease(j,id){
 if(j?.format!=='brave-cinematic-v1'||j.stage!==id||!Array.isArray(j.props)||!j.roles)
  throw Error('Scene has no release manifest: '+id);
 const keys=new Set(j.props.map(k=>k.id));
 const {landmark,structure,boundary}=j.roles;
 for(const [name,list] of Object.entries({landmark,structure,boundary})){
  if(!Array.isArray(list)||!list.length||list.some(x=>!keys.has(x)))throw Error('Missing model role '+name+': '+id);
 }
 const used=new Set([...landmark,...structure,...boundary]);
 if(used.size<3)throw Error('A single model does not constitute a level: '+id);
 if(!assetTex(j.floor?.map)||!rgb(j.light?.background)||!rgb(j.light?.sun)||!rgb(j.light?.fill))
  throw Error('Missing authored palette/floor: '+id);
 if(!Array.isArray(j.walkExtents)||j.walkExtents.length!==4||!j.walkExtents.every(Number.isFinite))
  throw Error('Invalid ground extents: '+id);
 const [l,t,r,b]=j.walkExtents;
 if(!(l<r&&t<b&&r-l<300&&b-t<300))throw Error('Invalid ground size: '+id);
 if(j.perimeter&&(!assetTex(j.perimeter.map)||!rgb(j.perimeter.tint)||!['interior','outdoor'].includes(j.perimeter.kind)))throw Error('Invalid perimeter material '+id);
 if(j.light.practicals&&(!Array.isArray(j.light.practicals)||j.light.practicals.length>3||j.light.practicals.some(l=>![l.x,l.y,l.z,l.reach,l.intensity].every(Number.isFinite)||l.reach<0||l.intensity<0||!rgb(l.color))))throw Error('Invalid practical light: '+id);
 const moving=verifyMotion(j.motion,keys);
 const policies=new Map(j.props.map(p=>[p.id,p.collisionPolicy]));
 if(moving.wind.some(w=>policies.get(w.id)!=='visual-only'))throw Error('Wind must move only decoration: '+id);
 if((id==='1-1'||id==='2-2')&&(!moving.water.length||!moving.wind.length))
  throw Error('Original water and wind must be preserved: '+id);
 return j;
}
export async function prepareCinematicScene(id){
 const j=validateStageRelease(await read(new URL(id+'/scene.json',base)),id);
 let game;
 if(id==='1-1'){
  const p0=mapPoint(0,0),p1=mapPoint(1122,1402);
  game={meta:campusLayout(),encounter:makeCampusEncounters(),
    framing:{width:p1.x-p0.x,depth:p1.z-p0.z,span:j.span??26}};
 }else game=await prepareRouteGameplay(id,{polish:true});
 if(j.portraitSpan&&typeof j.portraitSpan==='number'&&j.portraitSpan>10&&j.portraitSpan<35)game.framing={...game.framing,span:j.portraitSpan};
 const terrainBoundary=game.meta.boundary;
 game.meta={...game.meta,boundary:fixtureWalkBoundary(terrainBoundary,j.props)};
 const attempts=await Promise.allSettled([
  txt.loadAsync(new URL(j.floor.map,base).href),loadCinematicProps(j,base,game.meta.boundary),j.perimeter?txt.loadAsync(new URL(j.perimeter.map,base).href):null
 ]);
 if(attempts.some(o=>o.status==='rejected')){
   for(const o of attempts)if(o.status==='fulfilled')o.value?.dispose();
   throw attempts.find(o=>o.status==='rejected').reason;
 }
 const [texture,props,perimeterTexture]=attempts.map(o=>o.value);
 let floor,perimeter;
 try{
  floor=makeCinematicFloor(terrainBoundary,j.walkExtents,texture,j.floor);
  if(perimeterTexture)perimeter=makeCinematicPerimeter(j.walkExtents,perimeterTexture,j.perimeter);
 }catch(e){props.dispose();floor?.material.dispose();floor?.geometry.dispose();texture.dispose();perimeterTexture?.dispose();throw e;}
 let used=false;
 return {meta:game.meta,get available(){return !used;},dress(scene,sun){
  if(used)throw Error('Cinematic scene preparation already used');
  used=true;
  const g=new T.Group;g.name='Cinematic playable / '+id;
  let placed;
  try{placed=props.mount(g);}catch(e){props.dispose();floor.material.dispose();floor.geometry.dispose();texture.dispose();perimeter?.dispose();perimeterTexture?.dispose();throw e;}
  g.add(floor);if(perimeter)g.add(perimeter.group);
  const inlay=makeEntryInlay(game.meta.boundary,j.entryInlay);if(inlay)g.add(inlay.group);
  const motion=mountCinematicMotion(g,placed.group,j.motion);
  const hidden=sun.parent.children.filter(o=>o.visible&&!o.isLight&&o!==sun.target&&o.userData.keepCinematicVisible!==true);
  const prev={background:scene.background,fog:scene.fog,color:sun.color.clone(),intensity:sun.intensity};
  hidden.forEach(o=>o.visible=false);
  const fill=new T.HemisphereLight(j.light.fill,j.light.background,j.light.fillIntensity??1.6);
  scene.background=new T.Color(j.light.background);scene.fog=null;
  sun.color.set(j.light.sun);sun.intensity=j.light.sunIntensity??2.35;
  g.add(fill);
  for(const l of j.light.practicals??[]){
    const bulb=new T.PointLight(l.color,l.intensity,l.reach,2);bulb.position.set(l.x,l.y,l.z);g.add(bulb);
  }
  scene.add(g);
  let disposed=false;
  return {...game.encounter,framing:game.framing,group:g,cinematicMetrics:{
   stage:id,models:placed.models,renderedTriangles:placed.renderedTriangles,instances:placed.instances,floorTriangles:floor.geometry.attributes.position.count/3
  },update:motion.update,dispose(){
    if(disposed)return;disposed=true;
    inlay?.dispose();motion.dispose();props.dispose();floor.material.dispose();floor.geometry.dispose();texture.dispose();perimeter?.dispose();perimeterTexture?.dispose();
    g.removeFromParent();hidden.forEach(o=>o.visible=true);
    scene.background=prev.background;scene.fog=prev.fog;sun.color.copy(prev.color);sun.intensity=prev.intensity;
  }};
 }};
}
