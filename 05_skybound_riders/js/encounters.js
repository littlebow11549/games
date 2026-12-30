import {formation} from './formations.js?v=r54-world';
import {items} from './config.js?v=r55-flight';
import {bearing} from './goals.js?v=r55-flight';
import {clamp,randomSeed,segmentDistanceSquared} from './math.js?v=r54-world';

const colors=Object.keys(items);
export const pickupRadius={near:25,magnet:72,tide:200};
// Distances are squared metres. The epsilon is below 0.001 micrometres
// at these radii and prevents a diagonal tangent missing on subtraction.
const within=(d,r)=>d<=r*r+1e-8;
// The extra pickup reach is forgiving around the silhouette, not a way
// to collect through the side of a building. Retain the established short
// range and the two powers that pull items from beyond the flight path.
function accessible(world,prev,f,c,d){
  if(within(d,15))return true;
  const dx=f.x-prev.x,dy=f.y-prev.y,dz=f.z-prev.z;
  const s=clamp(((c.x-prev.x)*dx+(c.y-prev.y)*dy+(c.z-prev.z)*dz)/(dx*dx+dy*dy+dz*dz||1));
  const px=prev.x+dx*s,py=prev.y+dy*s,pz=prev.z+dz*s;
  const n=Math.ceil(Math.sqrt(d)/3);
  for(let i=1;i<n;i++){
    const t=i/n,x=px+(c.x-px)*t,y=py+(c.y-py)*t,z=pz+(c.z-pz)*t;
    if(world.heightAt(x,z)>y||world.probe(x,y,z,1.52))return false;
  }
  return true;
}
const threats=['flock','crows','plane'];
const len2=(x,y,z)=>x*x+y*y+z*z;
const sq=n=>n*n;
// A narrow, aimable 40° fan follows the sword's actual flight path.
const fanEdge=sq(Math.cos(Math.PI/9));
function inFan(f,p,x,y,z){
  const dx=p.x-f.x,dy=p.y-f.y,dz=p.z-f.z;
  const d=len2(dx,dy,dz);
  if(d>sq(300)+1e-8)return false;
  const forward=dx*x+dy*y+dz*z;
  return forward>0&&forward*forward>=d*fanEdge-1e-8;
}
const zero={x:0,y:0,z:0};
// Each bird occupies its own moving volume. A real gap between the flocks is safe.
export const birdCount=kind=>kind==='flock'?13:24;
export function wings(kind,rand){
  const flock=kind==='flock';
  return Array.from({length:birdCount(kind)},(_,i)=>{
    const n=Math.floor((i+1)/2);
    return {
      x:!i?0:flock?(i%2?-1:1)*n*4.3:(rand()-.5)*30,
      y:!i?0:flock?Math.sin(i*.62)*1.5:(rand()-.5)*12,
      z:!i?0:flock?n*3.62+rand()*1.6:(rand()-.5)*31,
      phase:rand()*6.283,
      size:(flock?1.25:.83)*(.85+rand()*.34)
    };
  });
}
function local(p,o){
  const x=p.x-o.x,z=p.z-o.z;
  return {x:x*o.cos+z*o.sin,y:p.y-o.y,z:-x*o.sin+z*o.cos};
}
function contact(h,prev,f){
  const b=local(f,h);
  const a=local(prev,h.before);
  if(h.kind==='plane'){
    // Nose, fuselage, two swept wings, engines and vertical/horizontal stabilisers.
    for(const block of aircraftBoxes){
      if(segmentBox(a,b,block,1.52))return true;
    }
    return false;
  }
  return h.birds.some(bird=>segmentDistanceSquared(a,b,bird)<sq(bird.size+1.36));
}
const aircraftBoxes=[
  [0,0,0,3.62,3.66,30],[0,0,-31,2.4,2.6,3.6],[0,2.9,29,2.1,2,5],
  [0,8.3,28,1,6.1,3],[0,3,27,11.4,.68,2.8],
  ...[-1,1].flatMap(d=>[[10*d,-2.5,-4,2.2,2.17,3.94],[7*d,-1,-1,7,1,5.6],
    [17*d,-.48,4.5,5,.89,4.2],[26*d,.35,9.6,5,.69,2.4]])
];
function segmentBox(a,b,[x,y,z,w,h,d],r){
  let enter=0,leave=1;
  for(const [pos,delta,center,size] of [[a.x,b.x-a.x,x,w],[a.y,b.y-a.y,y,h],[a.z,b.z-a.z,z,d]]){
    if(Math.abs(delta)<1e-6){if(Math.abs(pos-center)>size+r)return false;continue;}
    let t=(center-size-r-pos)/delta,u=(center+size+r-pos)/delta;
    if(t>u)[t,u]=[u,t];
    enter=Math.max(enter,t);leave=Math.min(leave,u);
    if(enter>leave)return false;
  }
  return true;
}

export class Encounters{
  constructor(options,world,emit){
    this.world=world;this.emit=emit;this.mode=options.mode;
    this.random=randomSeed((options.seed||42)^0x53fc);
    this.cargo=[];this.traffic=[];
    this.warning=null;this.beep=0;this.nextScan=0;this.serial=0;
    this.nextItem=1.82;
    this.nextTraffic=this.mode==='survive'?2.95:5.42;
    this.kindIndex=Math.floor(this.random()*threats.length);
    this.items=0;this.bag=[];
    this.pattern=formation(options);
    this.wave=0;
    if(this.mode==='survive')this.kindIndex=0;
  }
  clearance(point,rise,radius){
    const {world}=this;
    const {x,z}=point;
    if(Math.hypot(x,z)>world.radius-140)return false;
    point.y=Math.max(point.y,Math.max(world.heightAt(x,z),0)+rise);
    for(let j=0;j<4;j++){
      const hit=world.probe(x,point.y,z,radius);
      if(!hit)return point.y<5770;
      point.y=hit.top+Math.max(rise,radius+.25);
    }
    return false;
  }
  // Test an approach as well as the pickup itself. Lift the approach over
  // obstacles if the remaining climb fits in a normal forward flight.
  approach(from,p){
    const dx=p.x-from.x,dz=p.z-from.z;
    const span=Math.hypot(dx,dz),n=Math.ceil(span/18);
    const requested=p.y,cap=Math.min(5769,from.y+.76*span);
    // Keep pickups out of the automatic turn at the map boundary.
    const margin=Math.min(1450,this.world.radius*.15);
    if(Math.hypot(p.x,p.z)>this.world.radius-margin)return false;
    for(let i=1;i<=n;i++){
      const a=i/n;
      const q={x:from.x+a*dx,z:from.z+a*dz,y:from.y+a*(p.y-from.y)};
      if(!this.clearance(q,i===n?7:3,i===n?5:2.1))return false;
      p.y=Math.max(p.y,from.y+(q.y-from.y)/a);
      if(p.y>cap)return false;
    }
    // A lift applied near the far end could put the earlier portion
    // through a bridge deck which originally passed overhead.
    if(p.y>requested+.001)for(let i=1;i<n;i++){
      const a=i/n;
      if(this.world.probe(from.x+a*dx,from.y+a*(p.y-from.y),from.z+a*dz,2.1))return false;
    }
    return true;
  }
  placeItem(f){
    const rand=this.random;
    const dx=Math.sin(f.track),dz=-Math.cos(f.track);
    const mission=this.mode==='mission',first=!this.items;
    const span=first?245:clamp(f.speed*(2.25+rand()*.72),150,1070);
    const beat=clamp(f.speed*1.18,108,400);
    const count=mission?3:first?1:2;
    const {path,follow=0}=this.pattern;
    const mirror=this.wave%2?-1:1;
    const skill=clamp(.78+f.time/105,.78,1.24);
    const slope=clamp(Math.tan(f.pitch),-.59,.63);
    const ground=Math.max(0,this.world.heightAt(f.x,f.z));
    const initial=this.cargo.length;
    let last='',prev=f,lead=f;
    for(let i=0;i<count&&this.cargo.length<8;i++){
      let range=span,shift=0,lift=0;
      if(mission&&i){
        const [forward,side,up]=path[i-1];
        range+=beat*forward;
        shift=side*beat*skill*mirror;
        lift=up*beat*skill;
      }else if(!mission){
        range+=i*21;
        shift=i?clamp(span*.085,23,50)+rand()*13:first?0:(rand()-.48)*29;
        lift=i?rand()*28-9:0;
      }
      // Tokyo offers a choice of two lanes from the same leading crystal.
      const from=i===2&&path[1][0]===path[0][0]?lead:prev;
      let p;
      for(const offset of mission?[0,.3,-.3]:[0]){
        const lane=shift+offset*beat*mirror;
        const x=f.x+dx*range-dz*lane,z=f.z+dz*range+dx*lane;
        const relief=mission&&i?clamp(Math.max(0,this.world.heightAt(x,z))-ground,-beat*.38,beat*.38)*follow:0;
        const q={x,z,y:clamp(f.y+slope*range+lift+relief,4,5740)};
        const reachable=mission?this.approach(from,q):this.clearance(q,6.8,5);
        if(!reachable)continue;
        if(this.cargo.some(o=>len2(q.x-o.x,q.y-o.y,q.z-o.z)<sq(25)))continue;
        p=q;break;
      }
      if(!p)continue;
      if(!this.bag.length)this.bag=[...colors];
      let k=Math.floor(rand()*this.bag.length);
      if((last===this.bag[k]||first&&this.bag[k]==='slow')&&this.bag.length>1)k=(k+1)%this.bag.length;
      last=p.key=this.bag.splice(k,1)[0];
      p.id=++this.serial;p.until=f.time+13;p.phase=rand()*6.28;
      this.cargo.push(p);this.items++;
      if(!i)lead=p;
      prev=p;
    }
    const placed=this.cargo.length>initial;
    if(placed)this.wave++;
    const every=mission?4.26:this.mode==='race'?7.7:5.35;
    this.nextItem=f.time+(placed?every+rand()*1.25:.85);
  }
  crossing(f,kind,heading,t,v,span,miss,lift){
    const plane=kind==='plane';
    const sin=Math.sin(heading),cos=Math.cos(heading);
    const vx=sin*v,vz=-cos*v;
    const dx=Math.sin(f.track),dz=-Math.cos(f.track);
    const aim={x:f.x+dx*span-dz*miss,z:f.z+dz*span+dx*miss,
      y:clamp(f.y+span*clamp(Math.tan(f.pitch),-.48,.54)+lift,plane?32:7,5720)};
    const limit=plane?12:kind==='flock'?5:8;
    const radius=plane?32:kind==='flock'?26:17;
    const n=Math.ceil(v*t/18)+1;
    // Check both ends of the crossing and allow room for the wings.
    let y=aim.y;
    for(let i=-n;i<=n;i++){
      const q={x:aim.x+vx*i*t/n,z:aim.z+vz*i*t/n,y};
      if(!this.clearance(q,limit,radius))return false;
      y=q.y;
    }
    if(y>aim.y)for(let i=-n;i<=n;i++){
      if(this.world.probe(aim.x+vx*i*t/n,y,aim.z+vz*i*t/n,radius))return false;
    }
    const h={x:aim.x-vx*t,y,z:aim.z-vz*t,kind,id:++this.serial,cos,sin,heading,vx,vz,until:f.time+t*2,
      birds:plane?null:wings(kind,this.random),before:{cos,sin},closest:1e9};
    this.traffic.push(h);
    return true;
  }
  placeTraffic(f){
    const rand=this.random;
    const survive=this.mode==='survive';
    const {waves,wing}=this.pattern;
    const index=this.kindIndex++;
    const [kind,angle]=survive?waves[index%waves.length]:[threats[index%threats.length],0];
    const plane=kind==='plane';
    const pressure=survive?clamp((f.time-12)/90):0;
    const heading=f.track+(survive?angle*Math.PI/180:(rand()<.5?1:-1)*(1.32+rand()*.7));
    const t=(plane?5.42:4.65)-.55*pressure;
    const span=clamp(f.speed*Math.cos(f.pitch),52,455)*t;
    const v=(plane?82+rand()*34:kind==='flock'?18:14)*(1+.21*pressure);
    const miss=survive?0:(rand()-.5)*(plane?15:9);
    const placed=this.crossing(f,kind,heading,t,v,span,miss,0);
    // Add a staggered flank after the opening. Leave the other side open
    // and follow each cluster with a recovery beat. Existing warnings and
    // abilities see every member independently, just like solo crossings.
    if(placed&&survive&&f.time>=20&&this.traffic.length<5&&index%(f.time<60?3:2)===1){
      const width=plane?118:74;
      this.crossing(f,kind,heading,t,v,span+width,wing[0]*width*.84,wing[1]*width);
    }
    const every=survive?6.18-3.38*pressure:this.mode==='race'?14:9.5;
    this.nextTraffic=f.time+(placed?every+rand()*(survive?.9:4.1):1.2);
  }
  update(dt,f,prev){
    const pull=f.id==='psy'&&f.skillTime>0;
    const shock=f.id==='armor'&&f.skillTime>0;
    const phase=f.id==='psy'&&f.altTime>0;
    const fan=f.id==='blade'&&f.altTime>0;
    const span=fan?Math.cos(f.pitch):0;
    const sx=fan?Math.sin(f.track)*span:0,sy=fan?Math.sin(f.pitch):0,sz=fan?-Math.cos(f.track)*span:0;
    let cut=false;
    const motion=pull?dt*.25:dt;
    if(f.time>=this.nextItem&&this.cargo.length<8)this.placeItem(f);
    if(f.time>=this.nextTraffic&&this.traffic.length<5)this.placeTraffic(f);
    for(let i=this.cargo.length-1;i>=0;i--){
      const c=this.cargo[i];
      const d=segmentDistanceSquared(prev,f,c);
      const caught=pull?within(d,pickupRadius.tide):f.effects.magnet?within(d,pickupRadius.magnet):
        within(d,pickupRadius.near)&&accessible(this.world,prev,f,c,d);
      if(caught||(fan&&c.key!=='slow'&&inFan(f,c,sx,sy,sz))){
        f.collect(c.key);this.cargo.splice(i,1);
      }else if(f.time>c.until||d>sq(3700))this.cargo.splice(i,1);
    }
    for(let i=this.traffic.length-1;i>=0;i--){
      const h=this.traffic[i];
      // Keep the original path length and resume normal speed after the pull.
      if(pull)h.until+=dt-motion;
      if(h.until<f.time){this.traffic.splice(i,1);continue;}
      h.before.x=h.x;h.before.y=h.y;h.before.z=h.z;
      h.x+=h.vx*motion;h.z+=h.vz*motion;
      const d=len2(h.x-f.x,h.y-f.y,h.z-f.z);
      if((shock&&d<=sq(160))||(fan&&inFan(f,h,sx,sy,sz))){
        cut=true;
        this.traffic.splice(i,1);
        continue;
      }
      if(!h.touched&&d<sq(54)&&contact(h,prev,f)){
        h.touched=true;
        if(phase)f.absorb(h.kind,20);
        else f.collide(h.kind);
      }
      if(!h.touched&&d>h.closest&&h.closest<sq(31)&&!h.passed){
        h.passed=true;f.nearMiss++;
      }
      h.closest=Math.min(h.closest,d);
    }
    // Contact can fall between scans. Clear the old distance on this tick,
    // including shield blocks. Recheck on the first vulnerable tick.
    if(f.invincible>0){
      this.warning=null;
      this.nextScan=f.time;
      return;
    }
    // Re-evaluate stale approach warnings immediately on cast and expiry.
    const field=shock?'armor':phase?(pull?'tidePhase':'phase'):pull?'psy':null;
    if(cut||f.time>=this.nextScan||this.field!==field){
      this.field=field;
      this.scan(f);
      this.nextScan=f.time+.085;
    }
  }
  scan(f){
    let best=null;
    if(f.takeoff===1&&f.invincible<=0){
      const pace=Math.cos(f.pitch)*f.speed;
      const vx=Math.sin(f.track)*pace,vz=-Math.cos(f.track)*pace;
      const vy=f.vertical;
      const slow=f.id==='psy'&&f.skillTime>0?.25:1;
      const cover=f.id==='armor'?f.skillTime:f.id==='psy'?f.altTime:0;
      for(const h of this.traffic){
        if(h.touched||h.passed)continue;
        const x=h.x-f.x,z=h.z-f.z,y=h.y-f.y;
        const dx=h.vx*slow-vx,dz=h.vz*slow-vz;
        const eta=-(x*dx+z*dz-y*vy)/(dx*dx+dz*dz+vy*vy||1);
        const separation=len2(x+dx*eta,y-vy*eta,z+dz*eta);
        if(eta<0||(cover>0&&eta<=cover)||eta>3.82||separation>sq(h.kind==='plane'?51:34)||eta>=(best?.eta??Infinity))continue;
        best={kind:h.kind,eta,...bearing(f,h)};
      }
      // Terrain cushion masks shallow undulations. A dive, cliff or physical object still warns.
      const reach=Math.min(best?.eta||2.85,2.85);
      const count=clamp(Math.ceil(f.speed*reach/11),8,100);
      for(let i=1;i<=count;i++){
        const eta=reach*i/count;
        const p={x:f.x+vx*eta,y:f.y+vy*eta,z:f.z+vz*eta};
        const base=this.world.heightAt(p.x,p.z);
        let kind;
        if(p.y<Math.max(0,base)+2.2&&(vy< -22||base>f.y+16)){
          const water=this.world.waterAt?this.world.waterAt(p.x,p.z):base<0?0:null;
          kind=water==null?'ground':'water';
        }else{
          const wall=this.world.probe(p.x,Math.max(p.y,base+2.55),p.z,3.4);
          if(wall)kind=wall.kind;
        }
        if(kind){best={kind,eta,...bearing(f,p)};break;}
      }
    }
    this.warning=best;
    if(best&&f.time>=this.beep){
      this.emit('warning',best.kind);
      this.beep=f.time+(best.eta<.8?.47:1.26);
    }
  }
}
