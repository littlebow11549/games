// Flyover pressure and entrainment in world metres and seconds. Effects never
// write flight kinematics. Keep the same read-only object for the sound mixer.
import {clamp,smooth,mix} from './math.js?v=r54-world';

const keel={blade:1.09,angel:.69,pilot:.57,psy:.91,armor:.39};
export const rise=(v,dt)=>dt*(v-4.905*dt);

export function sprayFlow(id,world){
  const levelAt=world.waterAt||((x,z)=>world.heightAt(x,z)<0?0:null);
  const state={water:false,level:0,gap:0,strength:0,impact:0,serial:0,speed:0,turn:0,
    acceleration:0,vertical:0,active:false,x:0,z:0,track:0,bow:0,time:-1};
  // A world-space trail, sampled at draw cadence. Sample the old pose when a
  // bead left the surface, so a bank cannot rotate already airborne drops.
  const history=Array.from({length:64},()=>({}));
  let head=0,length=0,lastWet=-10,lastHit=-10,armed=true,falling=0,oldY=0;
  function update(f,rider){
    const t=f.time,elapsed=t-state.time;
    const x=f.x,z=f.z,speed=Math.max(0,f.speed*Math.cos(f.pitch));
    const leap=Math.max(4,elapsed*Math.max(speed,state.speed)*1.5+3);
    const seek=elapsed===0&&(x!==state.x||z!==state.z||f.y!==oldY);
    const reset=state.time<0||elapsed<0||elapsed>.52||seek||(x-state.x)**2+(z-state.z)**2>leap*leap;
    const dt=reset?0:elapsed;
    if(reset){
      head=length=0;lastWet=lastHit=-10;armed=true;falling=0;state.impact=0;
    }
    const level=levelAt(x,z),wet=level!=null;
    let low=f.y-keel[id];
    if(wet&&rider){
      // Use the actual animated sword edge, jet housings or low wingtip.
      // Cap long trailing effects at the structural extent of the vehicle.
      for(let i=0;i<rider.sockets.length;i++)low=Math.min(low,rider.sockets[i].matrixWorld.elements[13]-.079);
      low=Math.max(low,f.y-2.12);
    }
    const gap=wet?Math.max(0,low-level):0;
    const vertical=Math.max(0,-f.vertical,dt?(oldY-f.y)/dt:0);
    // Preserve a brief contact even if the current frame was rendered
    // after the collision already reversed the rider's vertical velocity.
    const entry=wet&&f.skim?.wet&&t-f.skim.at<.14?f.skim.entry*Math.exp(-(t-f.skim.at)*5):0;
    const descent=Math.max(vertical,falling*Math.exp(-dt*12),entry);
    const input=f.flow||f.breeze;
    let accel=dt||reset?clamp(input?.acceleration||0,-1,1):state.acceleration;
    if(dt>.001)accel=Math.max(accel,clamp((speed-state.speed)/(dt*116),-1,1));
    const thrust=clamp(f.boost||0);
    const jet=id==='pilot'||id==='armor';
    const range=8.8+Math.min(7.9,.048*speed)+thrust*3.25+(jet?1.38:0);
    const reach=wet?smooth(range,1.45,gap):0;
    const pressure=smooth(5,33,speed)*(.246+.53*smooth(14,148,speed)+.193*smooth(127,327,speed)
      +thrust*.143+.097*accel+.045*Math.abs(f.turn)+(jet?.06:0));
    const slam=wet?smooth(6.55,1.28,gap)*smooth(9,72,descent):0;
    let impact=state.impact*Math.exp(-dt*5.7);
    if(!wet||gap>5.8||descent<3)armed=true;
    const hit=armed&&slam>.31;
    const enters=reset||!state.water||state.gap>3.86;
    if(hit||enters&&reach*pressure>.27&&gap<=3.86){
      if(t-lastHit>.39||hit&&t-lastHit>.1){
        state.serial++;
        lastHit=t;
      }
      if(hit)armed=false;
    }
    // The contact ID fires once, while the following simulation steps may
    // carry a stronger downward impulse. Sample that impulse at physics
    // time so hitting a trough between renders cannot weaken the crest.
    if(!armed)impact=Math.max(impact,slam);
    if(entry>0){
      const age=Math.max(0,t-f.skim.at);
      const crest=smooth(6.55,1.28,2.55-keel[id])*smooth(9,72,f.skim.entry);
      impact=Math.max(impact,crest*Math.exp(-Math.max(0,age-.034)*5.7));
    }
    if(!wet||gap>=range)impact=0;
    const strength=wet?clamp(pressure*reach+.39*slam+.55*impact):0;
    if(strength>.018)lastWet=t;
    state.active=t-lastWet<.65;
    state.time=t;state.x=x;state.z=z;state.track=f.track;state.turn=f.turn;
    state.level=level??0;state.water=wet;state.gap=gap;
    state.strength=strength;state.impact=impact;state.speed=speed;
    state.acceleration=accel;state.vertical=vertical;
    // Advancing pressure front. First and third person see the same water.
    state.bow=3.35+Math.min(8.5,.87*gap)+Math.min(8.8,speed*.027)+1.75*thrust;
    oldY=f.y;falling=descent;
    if(!state.active){length=0;return;}
    if(length&&elapsed>0)head=(head+1)%history.length;
    if(!length||elapsed>0)length=Math.min(length+1,history.length);
    const item=history[head];
    item.x=x;item.z=z;item.time=t;item.track=f.track;item.speed=speed;
    item.level=state.level;item.gap=gap;item.turn=f.turn;item.bow=state.bow;
    item.strength=strength;item.impact=impact;
  }
  function past(age,out){
    const when=state.time-age;
    let b=history[head],a=b,k=head;
    for(let i=1;i<length&&a.time>when;i++){
      b=a;k=k?k-1:history.length-1;a=history[k];
    }
    const v=clamp((when-a.time)/Math.max(.000001,b.time-a.time));
    let angle=b.track-a.track;
    if(Math.abs(angle)>Math.PI)angle-=Math.sign(angle)*Math.PI*2;
    const track=a.track+angle*v;
    const sx=out.sx=Math.sin(track),cz=out.cz=Math.cos(track);
    out.speed=mix(a.speed,b.speed,v);
    // On the first frame after a seek prefill a straight flight path.
    const extra=out.speed*Math.min(0,when-a.time);
    out.x=mix(a.x,b.x,v)+sx*extra;out.z=mix(a.z,b.z,v)-cz*extra;
    out.turn=mix(a.turn,b.turn,v);out.bow=mix(a.bow,b.bow,v);
    out.gap=mix(a.gap,b.gap,v);out.level=a.level;
    out.strength=mix(a.strength,b.strength,v);out.impact=mix(a.impact,b.impact,v);
  }
  return {update,state,past,levelAt};
}
