import * as T from '../vendor/three/three.module.js';
import {makeSpeedLines} from './velocity.js?v=r55-flight';
import { makeSky } from './sky.js?v=r55-flight';
import { makeOcean, loadTides } from './ocean.js?v=r55-flight';
import { airflow,senseAir } from './soar.js?v=r54-world';
import { Chase } from './chase.js?v=r55-flight';
import { createFx } from './fx.js?v=r55-flight';
import { Goals } from './goals.js?v=r55-flight';
import { Encounters } from './encounters.js?v=r55-flight';
import { SkyEvents } from './sky-events.js?v=r55-flight';
import { makeEventFx } from './sky-event-fx.js?v=r55-flight';
import { makeAlternateFx } from './alternate-fx.js?v=r55-flight';
import { makeAirspace } from './airspace.js?v=r55-flight';
import { Flight } from './flight.js?v=r55-flight';
import { presentation } from './presentation.js?v=r55-flight';
import { createRider } from './riders/index.js?v=r55-flight';

export function createRenderer(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.info.autoReset=false;
  return renderer;
}
export async function createSession(renderer,options,emit=()=>{},{signal,progress}={}){
  const {map,id,quality,seed,zone}=options;
  const camera=new T.PerspectiveCamera(60,1,.22,26700);
  const scene=new T.Scene();
  // Download the terrain, sky, selected skin and first-person rig
  // concurrently. The world can be built as soon as its own inputs arrive.
  let loaded=1;
  const completed=value=>{
    if(!signal?.aborted)progress?.(++loaded);
    return value;
  };
  const skyTask=makeSky(scene,map,quality);
  const tideTask=map==='wild'?loadTides().catch(()=>null):null;
  const hands=import('./riders/view-arms.js?v=r55-flight');
  const terrain=options.streets||options.mapped?import('./cities/geo-city.js?v=r55-flight').then(m=>{
    signal?.throwIfAborted?.();return m.mappedCity(map,quality,seed,undefined,signal);
  }):
    map==='wild'?Promise.all([import('./wild/index.js?v=r55-flight'),skyTask]).then(([m,sky])=>{signal?.throwIfAborted?.();return m.createWild(quality,sky,zone)}):
    import('./cities/index.js?v=r55-flight').then(m=>{
      signal?.throwIfAborted?.();return m.createCity(map,quality,seed,options.soar);
    });
  const rider=createRider(id,quality,options.fitted);
  // Cancelling the load should stop this actor's download immediately.
  // A disposed gallery/airspace never receives the next player's materials.
  const cancelActor=()=>rider.dispose();
  signal?.addEventListener('abort',cancelActor,{once:true});
  let sky,tides,world,rig;
  try{
    [sky,tides,world,rig]=await Promise.all([skyTask.then(completed),tideTask,terrain.then(async world=>{
      await world.ready;
      return completed(world);
    }),hands,rider.ready.then(completed)]);
    signal?.throwIfAborted?.();
  }catch(e){
    if(!signal?.aborted)rider.dispose();
    for(const task of [skyTask,tideTask,terrain])Promise.resolve(task).then(value=>value?.dispose(),()=>{});
    throw e;
  }finally{
    signal?.removeEventListener('abort',cancelActor);
  }
  const ocean=makeOcean(scene,map,sky,quality,world,tides);
  const arms=rig.makeViewArms(quality,id);
  scene.add(world.root,rider.root,arms.root);
  const fx=createFx(scene,rider,id,quality,world,sky.weather);
  const f=new Flight(id,world,world.spawn,emit);
  const chase=new Chase(camera,f,world);
  if((options.streets||options.mapped)&&!options.soar&&options.mode==='free'){
    const {depart}=await import('./soar.js?v=r54-world');
    depart({f,chase,options,world},options.departure);
  }
  // Distinguish sensory feedback from the Taipei free-flight controls.
  if(!f.flow)f.breeze=airflow(f);
  const goals=new Goals(f,world,options,emit);
  const encounters=new Encounters(options,world,emit);
  const events=options.soar?null:new SkyEvents(options,world,emit);
  const eventFx=events?makeEventFx(scene,events,quality):null;
  const alternate=options.soar?null:makeAlternateFx(scene,quality,id);
  const airspace=options.soar?null:makeAirspace(scene,encounters,goals);
  const lines=makeSpeedLines(scene);
  const previous=new T.Vector3();
  let disposed=false;
  let ratio=1,bufferWidth=0,bufferHeight=0;
  renderer.shadowMap.enabled=quality!=='low';
  function project(width,height){
    if(!width||!height){
      const frame=renderer.domElement.getBoundingClientRect();
      width=frame.width||innerWidth;height=frame.height||innerHeight;
    }
    lines.size(width,height);
    if(camera.aspect!==width/height){
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
    }
  }
  function resize(width,height,scale=1){
    if(!width||!height){
      const frame=renderer.domElement.getBoundingClientRect();
      width=frame.width||innerWidth;height=frame.height||innerHeight;
    }
    const density=Math.min(devicePixelRatio,quality==='high'?1.75:1.32,
      Math.sqrt(({low:540000,medium:1250000,high:2400000})[quality]/(width*height)))*scale;
    // Reassigning canvas.width also invalidates the back buffer on phones
    // that emit several identical resize events when the address bar moves.
    project(width,height);
    if(bufferWidth===width&&bufferHeight===height&&ratio===density)return;
    bufferWidth=width;bufferHeight=height;ratio=density;
    renderer.setDrawingBufferSize(width,height,ratio);
  }
  resize();
  const display=presentation(f);
  let staging;
  function draw(dt,look=0,phase){
    const {reduced}=options;
    if(disposed)return;
    const f=display.sample(phase,dt);
    renderer.info.reset();
    rider.update({time:f.time,dt,speed:f.speed,turn:f.turn,pitch:f.pitch,boost:f.boost,hit:f.hit,
      skill:f.skillTime>0?1:0,takeoff:f.takeoff,idle:f.takeoff===0,reduced});
    chase.update(f,rider.root,dt,reduced,look,options.view,lines.kick);
    world.update({time:f.time,x:f.x,y:f.y,z:f.z,camera,quality,reduced,dt});
    const time=reduced?f.time*.33:f.time;
    sky.update(f,time,camera);
    airspace?.update(f,camera,reduced);
    eventFx?.update(f,camera,reduced,encounters.warning);
    // In first person the body is a camera anchor, never a veil over the skyline.
    if(chase.view==='first')rider.root.visible=false;
    // Only the avatar receives dynamic shadows in the city. Skip an empty depth pass.
    if(options.soar||options.streets||options.mapped)renderer.shadowMap.enabled=quality!=='low'&&rider.root.visible;
    fx.update(f,time,reduced,chase.view);
    world.upperWake?.(f,fx.spray);
    arms.root.visible=false;
    if(alternate)alternate.root.visible=false;
    lines.hide();
    ocean.update(time,f,camera,renderer,fx.spray);
    alternate?.update(f,camera,reduced,chase.view);
    lines.draw(f,reduced,camera,chase.view);
    if(chase.view==='first')arms.update({f,camera,reduced});
    if(staging)scene.add(staging);
    renderer.render(scene,camera);
    if(staging){
      scene.remove(staging);
      staging=null;
    }
  }
  function resolveAir(dt,intent){
    lines.step(f,intent,dt);
    if(!f.flow)senseAir(f,dt);
    if(!options.soar)encounters.update(dt,f,previous);
  }
  function step(dt,intent){
    display.beforeStep();
    previous.set(f.x,f.y,f.z);
    f.update(dt,intent,resolveAir);
    events?.update(dt,f,previous,encounters.warning);
    goals.update(f,previous);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    lines.dispose();eventFx?.dispose();alternate?.dispose();airspace?.dispose();arms?.dispose();fx.dispose();rider.dispose();world.dispose();ocean.dispose();sky.dispose();
    scene.clear();renderer.renderLists.dispose();
  }
  // The first draw alone misses invisible pickups, wing beats, hands, spray
  // and the boost shader. Queue them in parallel while still on the loader.
  // No simulation step and no extra scene render are needed for compilation.
  try{
    const ready=renderer.compileAsync(scene,camera);
    // Touch static vertex buffers through Three's normal upload path in
    // the first frame. An invisible material means zero extra draw calls.
    // These wrappers never own, clone or dispose the actual geometry.
    const off=new T.MeshBasicMaterial({visible:false});
    staging=new T.Group();
    const visited=new Set();
    for(const part of [arms,airspace,eventFx,alternate,fx,options.reduced?null:lines]){
      part?.root.traverse(o=>{
        if(!o.geometry||o.isSprite||visited.has(o.geometry))return;
        visited.add(o.geometry);
        const buffer=new T.Mesh(o.geometry,off);
        buffer.frustumCulled=false;
        staging.add(buffer);
      });
    }
    if(!options.reduced)lines.reserve(renderer);
    await ready;
    signal?.throwIfAborted?.();
  }catch(error){
    dispose();
    throw error;
  }
  return {camera,scene,sky,world,rider,arms,f,spray:fx.spray,chase,goals,encounters,events,options,project,resize,step,draw,dispose,
    review:{scene,camera,renderer,THREE:T},get ratio(){return ratio;}};
}
