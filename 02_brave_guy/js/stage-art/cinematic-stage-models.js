// Authored stage assembly units. Models are game-ready, textured Tripo GLBs.
// No baked background plate substitutes for floors, structures, or a missing model.
import * as T from '../../vendor/three/three.module.min.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
const loader=new GLTFLoader();
const finite=p=>[p.x,p.z,p.w,p.d,p.h,p.y??0,p.yaw??0].every(Number.isFinite)&&Math.min(p.w,p.d,p.h)>0;
const PATH=/^[A-Za-z0-9_./-]+\.glb$/;
export function validateScenePlacements(manifest){
 if(!manifest.stage||!Array.isArray(manifest.props)||!manifest.props.length)throw Error('Missing authored stage geometry');
 const ids=new Set();
 for(const p of manifest.props){
   if(!p.id||ids.has(p.id)||!finite(p)||!PATH.test(p.glb)||p.glb.includes('..')||
      !['blocked-zone','visual-only','portal','bridge','fixture'].includes(p.collisionPolicy))throw Error('Invalid placement '+String(p.id));
   if((p.collisionPolicy==='portal'||p.collisionPolicy==='bridge')&&!p.clearPath?.length)throw Error('Portal/deck path must be authored and tested: '+p.id);
   ids.add(p.id);
 }
 return manifest;
}
export function footprint(p){
 const c=Math.cos(p.yaw??0),s=Math.sin(p.yaw??0);
 const n=Math.max(4,Math.ceil(Math.max(p.w,p.d)/.32)),result=[];
 for(let a=0;a<=n;a++)for(let b=0;b<=n;b++){
  const x=(a/n-.5)*p.w,z=(b/n-.5)*p.d;
  result.push({x:p.x+x*c+z*s,z:p.z-x*s+z*c});
 }
 return result;
}
export function verifyPlacements(manifest,boundary){
 if(typeof boundary?.blocked!=='function'||typeof boundary?.lineClear!=='function')throw Error('Stage boundary required');
 for(const p of manifest.props){
  if(p.collisionPolicy==='blocked-zone'&&!footprint(p).every(q=>boundary.blocked(q,0.01)))throw Error('Model blocks live walkable space: '+p.id);
  if(p.clearPath)for(let i=0;i<p.clearPath.length;i++){
   const a=p.clearPath[i],prev=p.clearPath[i-1];
   if(boundary.blocked(a,.5)||prev&&!boundary.lineClear(prev,a,.5))throw Error('Unwalkable intended corridor: '+p.id);
  }
 }
}
function free(models){
 for(const model of models){
  const geos=new Set(),mats=new Set(),tex=new Set();
  model.scene.traverse(o=>{
   if(!o.isMesh)return;geos.add(o.geometry);
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    mats.add(mat);for(const v of Object.values(mat))if(v?.isTexture)tex.add(v);
   }
  });
  for(const res of [...geos,...mats,...tex])res.dispose?.();
 }
}
export async function loadCinematicProps(manifest,assetsBase,boundary){
 validateScenePlacements(manifest);verifyPlacements(manifest,boundary);
 const paths=[...new Set(manifest.props.map(p=>p.glb))];
 const attempts=await Promise.allSettled(paths.map(f=>loader.loadAsync(new URL(f,assetsBase).href)));
 const models=attempts.filter(a=>a.status==='fulfilled').map(a=>a.value);
 if(attempts.some(a=>a.status==='rejected')){free(models);throw Error('One or more textured models could not load for '+manifest.stage);}
 const sources=new Map();
 try{
  for(const [i,gltf] of models.entries()){
   let triangles=0,mapped=0;
   gltf.scene.traverse(o=>{
    if(!o.isMesh)return;
    const n=(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3;
    triangles+=n;
    if((Array.isArray(o.material)?o.material:[o.material]).some(m=>m.map?.image))mapped+=n;
   });
   const box=new T.Box3().setFromObject(gltf.scene),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   if(!triangles||mapped/triangles<.65||!size.toArray().every(v=>Number.isFinite(v)&&v>1e-5))
    throw Error('Rejected untextured or invalid geometry: '+paths[i]);
   if(triangles>140000)throw Error('Model exceeds scene budget before instancing: '+paths[i]);
   sources.set(paths[i],{gltf,triangles,box,size,center});
  }
 }catch(e){free(models);throw e;}
 let live=null,freed=false;
 return {
  mount(parent){
   if(live||freed)throw Error('Stage prop pack already used/disposed');
   const group=new T.Group;group.name='Cinematic stage / '+manifest.stage;
   let renderedTriangles=0;
   for(const p of manifest.props){
    const {gltf,triangles,box,size,center}=sources.get(p.glb);
    renderedTriangles+=triangles;
    const placement=new T.Group,normalized=new T.Group;
    placement.name='Textured GLB / '+p.id;
    placement.position.set(p.x,p.y??0,p.z);placement.rotation.y=p.yaw??0;
    normalized.scale.set(p.w/size.x,p.h/size.y,p.d/size.z);
    const object=gltf.scene.clone(true);
    object.position.sub(new T.Vector3(center.x,box.min.y,center.z));
    object.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    normalized.add(object);placement.add(normalized);group.add(placement);
   }
   if(renderedTriangles>(manifest.triangleBudget??290000))throw Error('Stage mesh placement budget exceeded: '+manifest.stage);
   parent.add(group);live=group;
   return {group,renderedTriangles,models:sources.size,instances:manifest.props.length};
  },
  dispose(){if(freed)return;freed=true;live?.removeFromParent();free(models);}
 };
}
