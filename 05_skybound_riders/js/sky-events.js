// Optional opportunities only. No contact damage, course/mission counters,
// autopilot, or draws from the traffic and pickup RNG streams.
import {clamp,randomSeed,segmentDistanceSquared} from './math.js?v=r54-world';
import {crossesGate} from './goals.js?v=r55-flight';
export {eventLabels} from './sky-event-labels.js?v=r55-flight';

const kinds=['wind','comet','fork','boost','kite','lantern'];
const origin={x:0,y:0,z:0};
function offset(f,forward,side,up,r){
  const s=Math.sin(f.track),c=Math.cos(f.track);
  return {x:f.x+s*forward+c*side,y:f.y+up,z:f.z-c*forward+s*side,r,yaw:f.track};
}

// Spawn checks are infrequent. Probe the route, not just the destination.
// Reject gates that intersect a roof, the ceiling or the edge turn zone.
function clear(w,a,p,r=0,water=false){
  const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z;
  const n=Math.max(1,Math.ceil(Math.hypot(x,y,z)/12));
  const edge=Math.min(2450,590+3.83*(a.speed||0));
  if(p.y+r>=5800||Math.hypot(p.x,p.z)+r>w.radius-edge)return false;
  for(let i=1;i<=n;i++){
    const px=a.x+x*i/n,py=a.y+y*i/n,pz=a.z+z*i/n;
    const margin=i===n?Math.max(r,2.55):2.55;
    const ground=Math.max(0,w.heightAt(px,pz));
    if(py<ground+margin||w.probe(px,py,pz,Math.max(7,margin)))return false;
    if(water&&w.waterAt(px,pz)==null)return false;
  }
  return true;
}
function prize(f,key){
  if(key==='skyEnergy'&&(f.unlimited||f.energy>=99))key='skyCool';
  if(key==='skyCool'&&!(f.skillCooldown>0||f.altCooldown>0))key='skyShield';
  return key;
}
function grant(f,key){
  // Keep active effects alive when trimming a cooldown measured from cast.
  if(key==='skyCool'){
    f.skillCooldown=Math.max(0,f.skillCooldown-4);
    if(f.altCooldown>0)f.altCooldown=Math.max(0,f.altCooldown-4);
  }else if(key==='skyEnergy'){
    f.energy=Math.min(100,f.energy+35);
    f.dry=false;
  }else{
    const item=key==='skyShield'?'shield':'magnet';
    f.effects[item]=(f.effects[item]||0)+8;
  }
}

function place(kind,f,w,sign,rng){
  const d=clamp(f.speed*(2.85+rng()*.55),145,1400);
  const h=f.y,alt=f.alt;
  if(kind==='wind'||kind==='fork'||kind==='comet'){
    if(Math.abs(f.pitch)>.32||Math.abs(f.turn)>.43||f.speed<29)return;
    const dip=alt>d*.3+125&&(h>5450||rng()<.47);
    const lift=d*(dip?-1:1);
    if(kind==='wind'){
      const p=offset(f,d,sign*.048*d,.142*lift,.102*d);
      if(clear(w,f,p,p.r))return {label:'skyWind',targets:[p],base:'skyEnergy'};
    }else if(kind==='fork'){
      // Keep both choices inside the thumb buttons in a portrait chase view.
      // A shallow descent stays clear of the rider's shoulders.
      const targets=[-1,1].map(i=>offset(f,d,i*.114*d,.062*lift,.082*d));
      if(targets.every(p=>clear(w,f,p,p.r)))return {label:'skyFork',targets,base:'skyChoice'};
    }else{
      // The star traverses a diagonal. Its intercept is about three seconds
      // away, then it slows to a stop so coasting riders can catch up.
      const a=offset(f,d*.74,sign*d*.17,.126*lift,.096*d);
      const b=offset(f,d*1.16,-sign*d*.11,.126*lift,a.r);
      if(clear(w,f,a,a.r)&&clear(w,f,b,b.r)&&clear(w,a,b,b.r)){
        return {label:'skyComet',targets:[{...a}],a,b,relative:{},base:'skyCool'};
      }
    }
  }else if(kind==='skim'){
    if(!w.waterAt||alt<12||alt>42||f.speed<32||f.speed>155)return;
    const level=w.waterAt(f.x,f.z);
    if(level!=null&&clear(w,f,offset(f,d*1.2,0,level+6-h,0),0,true)){
      return {label:'skySkim',hold:1,base:'skyEnergy'};
    }
  }else if(kind==='lantern'){
    const dive=alt>155&&(h>5690||rng()<.48);
    const dir=dive?-1:1;
    if(clear(w,f,offset(f,Math.max(68,f.speed*1.4),0,dir*48,0))){
      return {label:dive?'skyDive':'skyClimb',sign:dir,start:h,base:'skyCool'};
    }
  }else if(kind==='boost'){
    if(!f.unlimited&&(f.dry||f.energy<25))return;
    if(clear(w,f,offset(f,140+f.speed*1.35,0,0,0)))return {label:'skyBoost',hold:1.2,base:'skyEnergy'};
  }else if(kind==='kite'){
    const span=clamp(f.speed,45,460);
    if(clear(w,f,offset(f,span,sign*span*.33,0,0))){
      return {label:sign<0?'skyLeft':'skyRight',hold:.7,base:'skyMagnet'};
    }
  }
}

function advance(e,f,prev,dt){
  const [p,q]=e.targets;
  if(e.kind==='comet'){
    // Swept relative motion, including a dash that crosses the entire star.
    const {a,b,relative:v}=e,k=clamp((e.duration-e.left)/4.4);
    v.x=prev.x-p.x;v.y=prev.y-p.y;v.z=prev.z-p.z;
    p.x=a.x+(b.x-a.x)*k;p.y=a.y;p.z=a.z+(b.z-a.z)*k;
    const u=e.now;
    u.x=f.x-p.x;u.y=f.y-p.y;u.z=f.z-p.z;
    if(segmentDistanceSquared(v,u,origin)<=p.r*p.r)return e.reward;
  }else if(p){
    if(crossesGate(prev,f,p))return q?'skyShield':e.reward;
    if(q&&crossesGate(prev,f,q))return 'skyMagnet';
  }else if(e.kind==='lantern'){
    e.progress=clamp((f.y-e.start)*e.sign/40);
    if(e.progress>=1&&f.pitch*e.sign>.075)return e.reward;
  }else{
    const ok=e.kind==='boost'?f.burn:e.kind==='kite'?f.turn*e.sign>.35&&f.speed>8:
      f.skim.wet&&f.skim.pressure>.08;
    e.progress=ok?clamp(e.progress+dt/e.hold):0;
    if(e.progress>=1-1e-8)return e.reward;
  }
}
export class SkyEvents {
  constructor(options,world,emit=()=>{}){
    // A reproducible QA seed still yields different routes across airspaces.
    let seed=options.seed^0x76affd31;
    const area=options.map==='wild'?options.zone:options.map;
    if(area){
      for(const ch of area+options.mode)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
      if(options.mode==='free'&&options.map!=='wild')seed^=options.departure||0;
    }
    this.rng=randomSeed(seed);
    this.mode=options.mode;
    this.world=world;this.emit=emit;
    this.next=8.2+this.rng()*4.4;
    this.active=null;this.pool=[];this.last='';this.count=0;
    // Visual receipt only. Cancellation and expiration never write a hit.
    this.cometHit={time:-Infinity,x:0,y:0,z:0,r:0};
  }
  start(f){
    const {pool,rng,world}=this;
    if(!pool.length)pool.push(...kinds);
    if(f.alt>=12&&f.alt<43&&world.waterAt?.(f.x,f.z)!=null&&!pool.includes('skim'))pool.push('skim');
    // Prefer an unplayed, eligible event. Don't spend a whole flight waiting
    // for the last unobstructed gate in a dense city.
    for(let round=0;round<2;round++){
      const start=Math.floor(rng()*pool.length);
      for(let i=0;i<pool.length;i++){
        const j=(start+i)%pool.length,kind=pool[j];
        if(kind===this.last)continue;
        const sign=rng()<.5?-1:1;
        const spec=place(kind,f,world,sign,rng);
        if(!spec)continue;
        pool.splice(j,1);
        const duration=6.2+rng()*2;
        this.active={kind,sign,duration,left:duration,progress:0,targets:[],
          reward:prize(f,spec.base),now:{},...spec};
        this.last=kind;this.count++;
        this.emit('skyStart',spec.label);
        return;
      }
      pool.splice(0,pool.length,...kinds);
    }
    this.next=f.time+.8;
  }
  update(dt,f,prev,warning){
    if(!(dt>0)||f.takeoff<1)return;
    const e=this.active;
    if(!e){
      if(f.time<this.next)return;
      // Match the HUD and the in-world cues, including far aircraft. An
      // unseen challenge must not finish while its first prompt is hidden.
      if(f.invincible>0||f.edgeWarning||warning||f.rebound>0||f.hit){
        this.next=f.time+.75;return;
      }
      this.start(f);
      return;
    }
    e.left=Math.max(0,e.left-dt);
    e.reward=prize(f,e.base);
    const safe=!(f.invincible>0||f.edgeWarning);
    const win=safe&&advance(e,f,prev,dt);
    if(!win&&e.left>0&&safe)return;
    this.active=null;
    const rest=this.mode==='survive'?9:this.mode==='race'?8:6.5;
    this.next=f.time+rest+this.rng()*3.4+(this.count%3===0?3.5:0);
    if(win&&e.kind==='comet'&&!warning&&!f.hit){
      const p=e.targets[0],hit=this.cometHit;
      hit.time=f.time;hit.x=p.x;hit.y=p.y;hit.z=p.z;hit.r=p.r;
    }
    if(win){grant(f,win);this.emit('skyWin',win);}
    else this.emit('skySkip',e.label);
  }
}
