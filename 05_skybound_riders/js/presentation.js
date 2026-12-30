// Interpolate between completed collision solutions, one tick behind real time.
// The flight, input, timers, collisions and results never consume this pose.
import {angleDiff,clamp,mix} from './math.js?v=r54-world';

const continuous=['time','x','y','z','speed','pitch','turn','roll','boost','vertical','takeoff','skillTime','skillCooldown','altTime','altCooldown'];
const impulses=['hit','boom','shieldHit'];
const wind=['pressure','pass','lean','pull','bankArm','liftArm','acceleration'];
const coordinates=['time','x','y','z','yaw','track','pitch','roll','turn'];

export function presentation(f){
  const prev={air:{},skim:{},effects:{}};
  const pose={id:f.id,world:f.world,stats:f.stats,skim:{},effects:{}};
  const air={},stamp={};
  let valid=false,showing=false;

  function beforeStep(){
    for(const key of continuous)prev[key]=f[key];
    for(const key of impulses)prev[key]=f[key];
    prev.yaw=f.yaw;prev.track=f.track;prev.alt=f.alt;
    prev.slideTime=f.slideTime;prev.burn=f.burn;
    prev.altSide=f.altSide;
    prev.effects.shield=f.effects.shield;prev.effects.turbo=f.effects.turbo;
    const a=f.flow||f.breeze;
    if(a)for(const key of wind)prev.air[key]=a[key];
    Object.assign(prev.skim,f.skim);
    prev.source=f.skim;
    valid=true;
  }

  function sameTick(){
    if(stamp.source!==f.skim||(stamp.speed!==f.speed&&stamp.skillTime===f.skillTime))return false;
    for(const key of coordinates)if(stamp[key]!==f[key])return false;
    return true;
  }

  function cut(){
    // Explicit capture, seek, reset or a discontinuous slide. Never replay
    // the discarded segment on a faster-than-physics display.
    valid=showing=false;
    return f;
  }

  function sample(phase,dt){
    // A paused resize or view change redraws the *visible* sample. Positive
    // dt without a phase is an exact fixed-step QA/capture request.
    if(dt===0&&showing&&sameTick())return pose;
    if(phase===undefined||!valid||prev.source!==f.skim||f.time<=prev.time)return cut();
    const k=clamp(phase);
    if(k===1||f.slideTime>prev.slideTime)return cut();
    const travel=Math.max(prev.speed,f.speed)*(f.time-prev.time)+.15;
    if((f.x-prev.x)**2+(f.z-prev.z)**2>travel*travel)return cut();

    for(const key of continuous)pose[key]=mix(prev[key],f[key],k);
    // A press can start a skill and instantly change sword speed between
    // physics ticks. Do not run its cooldown backwards before that edge.
    if(f.skillTime>prev.skillTime){
      pose.speed=prev.speed;
      pose.skillTime=prev.skillTime;
      pose.skillCooldown=prev.skillCooldown;
    }
    pose.yaw=prev.yaw+k*angleDiff(f.yaw,prev.yaw);
    if(f.altTime>prev.altTime){
      pose.altTime=prev.altTime;
      pose.altCooldown=prev.altCooldown;
    }
    pose.altSide=prev.altSide;
    pose.track=prev.track+k*angleDiff(f.track,prev.track);

    // Even a short chord can cut a corner between two valid substeps.
    // Follow the local floor at a crest; never invent a route through a wall.
    if(k>0){
      const ground=f.ground(pose.x,pose.z);
      pose.y=Math.max(pose.y,ground+2.55);
      if(pose.y>Math.max(f.y,prev.y)+1e-6||f.world.probe(pose.x,pose.y,pose.z,1.6))return cut();
      pose.alt=pose.y-ground;
    }else pose.alt=prev.alt;

    // A new strike belongs to the tick that registered it. Sending a future
    // contact timestamp to the spray decay function would amplify its crest.
    for(const key of impulses)pose[key]=f[key]>prev[key]?prev[key]:mix(prev[key],f[key],k);
    Object.assign(pose.skim,prev.skim);
    Object.assign(pose.effects,prev.effects);
    pose.burn=prev.burn;
    const a=f.flow||f.breeze;
    if(a)for(const key of wind)air[key]=mix(prev.air[key],a[key],k);
    pose.flow=f.flow?air:null;
    pose.breeze=f.breeze?air:null;
    for(const key of coordinates)stamp[key]=f[key];
    stamp.source=f.skim;stamp.speed=f.speed;stamp.skillTime=f.skillTime;
    showing=true;
    return pose;
  }
  return {beforeStep,sample};
}
