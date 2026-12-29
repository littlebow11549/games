import {items} from './config.js';
import {bearing} from './goals.js';
import {clamp,randomSeed,segmentDistanceSquared} from './math.js';

const colors=Object.keys(items);
const threats=['flock','crows','plane'];
const len2=(x,y,z)=>x*x+y*y+z*z;
const sq=n=>n*n;
const zero={x:0,y:0,z:0};
// Each bird occupies its own moving volume. A real gap between the flocks is safe.
export function wings(kind,rand){
  const flock=kind==='flock';
  return Array.from({length:flock?13:24},(_,i)=>{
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
  }
  clearance(point,rise,radius){
    const {world}=this;
    const {x,z}=point;
    if(Math.hypot(x,z)>world.radius-140)return false;
    point.y=Math.max(point.y,Math.max(world.heightAt(x,z),0)+rise);
    for(let j=0;j<4;j++){
      const hit=world.probe(x,point.y,z,radius);
      if(!hit)return point.y<5770;
      point.y=hit.top+rise;
    }
    return false;
  }
  placeItem(f){
    const rand=this.random;
    const dx=Math.sin(f.track),dz=-Math.cos(f.track);
    const mission=this.mode==='mission';
    const first=!this.items;
    const span=first?245:Math.max(150,Math.min(1070,f.speed*(2.25+rand()*.72)));
    const count=first?1:mission?3:2;
    let last='';
    for(let i=0;i<count;i++){
      const width=clamp(span*.085,23,50);
      const shift=i===0?first?0:(rand()-.48)*(mission?13:29):(i===1?1:-1)*(width+rand()*13);
      const range=span+i*21;
      const p={id:++this.serial,x:f.x+dx*range-dz*shift,z:f.z+dz*range+dx*shift,
        y:clamp(f.y+clamp(Math.tan(f.pitch),-.59,.63)*range+(i?rand()*28-9:0),4,5740),
        until:f.time+13,phase:rand()*6.28};
      if(!this.clearance(p,6.8,5))continue;
      if(this.cargo.some(o=>len2(p.x-o.x,p.y-o.y,p.z-o.z)<sq(25)))continue;
      if(!this.bag.length)this.bag=[...colors];
      let k=Math.floor(rand()*this.bag.length);
      if((last===this.bag[k]||first&&this.bag[k]==='slow')&&this.bag.length>1)k=(k+1)%this.bag.length;
      last=p.key=this.bag.splice(k,1)[0];
      this.cargo.push(p);this.items++;
    }
    const every=mission?3.4:this.mode==='race'?7.7:5.35;
    this.nextItem=f.time+every+rand()*1.25;
  }
  placeTraffic(f){
    const rand=this.random;
    const kind=threats[this.kindIndex++%threats.length],plane=kind==='plane';
    const survive=this.mode==='survive';
    const side=rand()<.5?1:-1;
    const t=plane?5.42:4.65;
    const span=clamp(f.speed,52,455)*t;
    const heading=f.track+side*(1.32+rand()*.7);
    const v=plane?82+rand()*34:kind==='flock'?18:14;
    const sin=Math.sin(heading),cos=Math.cos(heading);
    const vx=sin*v,vz=-cos*v;
    const miss=survive?0:(rand()-.5)*(plane?15:9);
    const dx=Math.sin(f.track),dz=-Math.cos(f.track);
    const aim={x:f.x+dx*span-dz*miss,z:f.z+dz*span+dx*miss,
      y:clamp(f.y+span*clamp(Math.tan(f.pitch),-.48,.54),plane?32:6,5720)};
    const p={...aim};
    const limit=plane?11:5;
    const n=plane?22:7;
    let safe=true;
    // Avoid trajectories that take a plane through a tower or mountain.
    for(let i=-n;i<=n;i++){
      const q={x:aim.x+vx*i*t/n,z:aim.z+vz*i*t/n,y:p.y};
      if(!this.clearance(q,limit,plane?28:7)){safe=false;break;}
      p.y=q.y;
    }
    if(safe){
      const h={...p,kind,id:++this.serial,cos,sin,heading,vx,vz,until:f.time+t*2,
        birds:plane?null:wings(kind,rand),before:{cos,sin},closest:1e9};
      h.x-=vx*t;h.z-=vz*t;
      this.traffic.push(h);
    }
    this.nextTraffic=f.time+(survive?Math.max(2.67,6.18-f.time*.026):
      this.mode==='race'?14:9.5)+rand()*(survive?.9:4.1);
  }
  update(dt,f,prev){
    if(f.time>=this.nextItem&&this.cargo.length<8)this.placeItem(f);
    if(f.time>=this.nextTraffic&&this.traffic.length<5)this.placeTraffic(f);
    for(let i=this.cargo.length-1;i>=0;i--){
      const c=this.cargo[i];
      const d=segmentDistanceSquared(prev,f,c);
      if(d<sq(f.effects.magnet?72:15)){
        f.collect(c.key);this.cargo.splice(i,1);
      }else if(f.time>c.until||d>sq(3700))this.cargo.splice(i,1);
    }
    for(let i=this.traffic.length-1;i>=0;i--){
      const h=this.traffic[i];
      if(h.until<f.time){this.traffic.splice(i,1);continue;}
      h.before.x=h.x;h.before.y=h.y;h.before.z=h.z;
      h.x+=h.vx*dt;h.z+=h.vz*dt;
      const d=len2(h.x-f.x,h.y-f.y,h.z-f.z);
      if(!h.touched&&d<sq(54)&&contact(h,prev,f)){
        h.touched=true;f.collide(h.kind);
      }
      if(!h.touched&&d>h.closest&&h.closest<sq(31)&&!h.passed){
        h.passed=true;f.nearMiss++;
      }
      h.closest=Math.min(h.closest,d);
    }
    if(f.time>=this.nextScan){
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
      for(const h of this.traffic){
        if(h.touched||h.passed)continue;
        const x=h.x-f.x,z=h.z-f.z,y=h.y-f.y;
        const dx=h.vx-vx,dz=h.vz-vz;
        const eta=-(x*dx+z*dz-y*vy)/(dx*dx+dz*dz+vy*vy||1);
        const separation=len2(x+dx*eta,y-vy*eta,z+dz*eta);
        if(eta<0||eta>3.82||separation>sq(h.kind==='plane'?51:34)||eta>=(best?.eta??Infinity))continue;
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
          kind=base<=0?'water':'ground';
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
