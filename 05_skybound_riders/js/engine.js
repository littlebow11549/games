import * as T from '../vendor/three/three.module.js';
import { makeSky } from './sky.js?v=r51';
import { makeOcean } from './ocean.js?v=r51';
import { Chase } from './chase.js?v=r51';
import { createFx } from './fx.js?v=r51';
import { Goals } from './goals.js?v=r51';
import { Encounters } from './encounters.js?v=r51';
import { makeAirspace } from './airspace.js';
import { Flight } from './flight.js?v=r51';
import { createRider } from './riders/index.js?v=r51';

export function createRenderer(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.info.autoReset=false;
  return renderer;
}
export async function createSession(renderer,options,emit=()=>{}){
  const {map,id,quality,seed,zone}=options;
  const camera=new T.PerspectiveCamera(60,1,.22,26700);
  const scene=new T.Scene();
  const sky=await makeSky(scene,map,quality);
  const world=options.streets?await (await import('./cities/geo-city.js?v=r51')).mappedTaipei(quality,seed):
    map==='wild' ? (await import('./wild/index.js?v=r51')).createWild(quality,sky,zone) :
    await (await import('./cities/index.js?v=r51')).createCity(map,quality,seed,options.soar);
  if(world.ready)await world.ready;
  const ocean=makeOcean(scene,map,sky,quality,world);
  const rider=createRider(id,quality);
  scene.add(world.root,rider.root);
  const immersive=options.soar||options.streets;
  const arms=immersive?(await import('./riders/view-arms.js?v=r51')).makeViewArms(quality,id):null;
  if(arms)scene.add(arms.root);
  const fx=createFx(scene,rider,id,quality,world,sky.weather);
  const f=new Flight(id,world,world.spawn,emit);
  const chase=new Chase(camera,f,world);
  if(options.streets&&!options.soar&&options.mode==='free'){
    const {depart}=await import('./soar.js?v=r51');
    depart({f,chase,options,world},options.departure);
  }
  const goals=new Goals(f,world,options,emit);
  const encounters=new Encounters(options,world,emit);
  const airspace=options.soar?null:makeAirspace(scene,encounters,goals);
  const previous=new T.Vector3();
  let disposed=false;
  let ratio=1;
  renderer.shadowMap.enabled=quality!=='low';
  function resize(width=innerWidth,height=innerHeight,scale=1){
    ratio=Math.min(devicePixelRatio,quality==='high'?1.75:1.32,
      Math.sqrt(({low:540000,medium:1250000,high:2400000})[quality]/(width*height)))*scale;
    renderer.setDrawingBufferSize(width,height,ratio);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  resize();
  function draw(dt,look=0){
    const {reduced}=options;
    if(disposed)return;
    renderer.info.reset();
    rider.update({time:f.time,dt,speed:f.speed,turn:f.turn,pitch:f.pitch,boost:f.boost,hit:f.hit,
      skill:f.skillTime>0?1:0,takeoff:f.takeoff,idle:f.takeoff===0,reduced});
    chase.update(f,rider.root,dt,reduced,look,options.view);
    world.update({time:f.time,x:f.x,y:f.y,z:f.z,camera,quality,reduced,dt});
    const time=reduced?f.time*.33:f.time;
    sky.update(f,time,camera);
    airspace?.update(f,camera,reduced);
    // In first person the body is a camera anchor, never a veil over the skyline.
    if(immersive&&chase.view==='first')rider.root.visible=false;
    // Only the avatar receives dynamic shadows in the city. Skip an empty depth pass.
    if(immersive)renderer.shadowMap.enabled=quality!=='low'&&rider.root.visible;
    fx.update(f,time,reduced,chase.view);
    if(arms)arms.root.visible=false;
    ocean.update(time,f,camera,renderer);
    if(arms&&chase.view==='first'&&f.flow)arms.update({f,camera,reduced});
    renderer.render(scene,camera);
  }
  function step(dt,intent){
    previous.set(f.x,f.y,f.z);
    f.update(dt,intent);
    if(!options.soar)encounters.update(dt,f,previous);
    goals.update(f,previous);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    airspace?.dispose();arms?.dispose();fx.dispose();rider.dispose();world.dispose();ocean.dispose();sky.dispose();
    scene.clear();renderer.renderLists.dispose();
  }
  return {camera,scene,sky,world,rider,arms,f,chase,goals,encounters,options,resize,step,draw,dispose,
    review:{scene,camera,renderer,THREE:T},get ratio(){return ratio;}};
}
