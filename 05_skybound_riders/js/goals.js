import {angleDiff,clamp,segmentDistanceSquared} from './math.js';
import {MODES,RIDERS,MAPS,SCORE_KEY} from './config.js';

export function createStore(review){
  const memory=new Map();
  return {
    ok:true,
    text(key){
      if(memory.has(key))return memory.get(key);
      if(review) return null;
      try{return localStorage.getItem(key);}catch{this.ok=false;return null;}
    },
    read(key,fallback){
      try{return JSON.parse(this.text(key)??'null')??fallback;}catch{return fallback;}
    },
    write(key,value){
      const text=JSON.stringify(value);
      memory.set(key,text);
      if(!review)try{localStorage.setItem(key,text);}catch{this.ok=false;}
    }
  };
}
export function records(storage){
  const saved=storage.read(SCORE_KEY,[]);
  if(!Array.isArray(saved))return [];
  return saved.filter(r=>r&&MODES.includes(r.mode)&&MAPS.includes(r.map)&&RIDERS.includes(r.id)
    &&Number.isFinite(r.score)&&r.score>=0&&Number.isFinite(r.time)&&r.time>=0).slice(0,40);
}
export function saveFlight(storage,record){
  const prev=records(storage);
  const rank=(a,b)=>a.mode==='race'?a.time-b.time||b.score-a.score:b.score-a.score||b.distance-a.distance;
  if(record.end==='unfinished'||(record.mode==='mission'&&record.end!=='success')||record.distance<10)return false;
  const group=[record,...prev.filter(r=>r.mode===record.mode)].sort(rank).slice(0,10);
  storage.write(SCORE_KEY,[...group,...prev.filter(r=>r.mode!==record.mode)]);
  return group[0]===record;
}

export function bearing(f,p){
  const dx=p.x-f.x,dz=p.z-f.z,dy=p.y-f.y;
  const yaw=angleDiff(Math.atan2(dx,-dz),f.yaw);
  const elevation=Math.atan2(dy,Math.hypot(dx,dz))-f.pitch;
  const direction=Math.abs(yaw)>2.36?'behind':Math.abs(yaw)>.20?(yaw<0?'left':'right'):
    Math.abs(elevation)>.14?(elevation>0?'upDir':'downDir'):'ahead';
  return {yaw,elevation,direction,distance:Math.hypot(dx,dy,dz)};
}
function course(world,spawn,zone){
  let x=spawn.x,z=spawn.z,y=spawn.y;
  const gates=[];
  const head=spawn.yaw;
  const offsets=[0,-.12,-.4,-.35,.12,.52,.39,-.12];
  // Optional targets in open air. The pilot may approach a missed ring from any side.
  for(let i=0;i<8;i++){
    const yaw=head+offsets[i];
    const span=i===0?355:478+i*19;
    x+=Math.sin(yaw)*span;z-=Math.cos(yaw)*span;
    const safe=Math.max(0,world.heightAt(x,z))+54;
    y=Math.min(Math.max(safe,spawn.y+Math.sin(i*.93)*69, y-96),5350);
    if(!i)y=Math.max(world.heightAt(x,z)+9,spawn.y);
    if(zone==='dunes'&&i<2)y=Math.max(world.heightAt(x,z)+18,spawn.y);
    for(let j=0;j<14;j++){
      const hit=world.probe(x,y,z,35);
      if(!hit)break;
      y=Math.max(y+25,hit.top+46);
    }
    gates.push({x,y,z,yaw,r:56,key:'gate'});
  }
  return gates;
}

// Rings accept either direction, only a segment intersecting their open plane scores.
export function crossesGate(prev,p,gate){
  const s=Math.sin(gate.yaw),c=Math.cos(gate.yaw);
  const a=(prev.x-gate.x)*s-(prev.z-gate.z)*c;
  const b=(p.x-gate.x)*s-(p.z-gate.z)*c;
  if(a*b>0||a===b)return false;
  const k=clamp(a/(a-b));
  const x=prev.x-gate.x+(p.x-prev.x)*k;
  const z=prev.z-gate.z+(p.z-prev.z)*k;
  const y=prev.y-gate.y+(p.y-prev.y)*k;
  return x*x+y*y+z*z<=(gate.r*.956)**2;
}
export class Goals {
  constructor(f,world,options,emit){
    this.mode=options.mode;
    this.options=options;
    this.emit=emit;
    this.world=world;
    this.gates=this.mode==='race'?course(world,f.spawn,options.map==='wild'?options.zone:''):[];
    this.index=0;this.time=0;this.moving=0;this.sonic=false;this.visited=new Set();
    this.end='';this.waypoint=null;
  }
  get target(){return this.mode==='race'?this.gates[this.index]:this.waypoint;}
  navigate(key){this.waypoint=this.world.places.find(p=>p.key===key)||null;}
  update(f,prev){
    if(this.end || f.takeoff<1)return;
    const elapsed=f.flow?f.time:Math.max(0,f.time-2.25);
    if(f.speed>=10&&Math.hypot(f.x-prev.x,f.z-prev.z,f.y-prev.y)>.05)this.moving+=elapsed-this.time;
    this.time=elapsed;
    if(f.sonic)this.sonic=true;
    const target=this.target;
    if(target&&(this.mode==='race'?crossesGate(prev,f,target):segmentDistanceSquared(prev,f,target)<=(target.r||115)**2)){
      if(this.mode==='race'){
        this.index++;
        this.emit('gate');
        if(this.index===this.gates.length)this.end='success';
      } else {
        this.emit('arrival',target.key);this.visited.add(target.key);this.waypoint=null;
      }
    }
    if(this.mode==='mission') {
      if(f.collected>=5&&this.sonic&&this.time<=90) this.end='success';
      else if(this.time>=90)this.end='failedRun';
    }
    if(this.mode==='survive'&&f.hits>=3)this.end='failedRun';
  }
  report(f){
    const end=this.end||(this.mode==='free'?'free':'unfinished');
    const {mode,id,map}=this.options;
    const time=this.time;
    const score=Math.max(0,Math.round(f.distance*.115+f.collected*175+this.index*240+this.visited.size*360+
      f.nearMiss*85+f.peak*1.1+Number(this.sonic)*305-f.hits*135+
      (this.mode==='survive'?this.moving*21:0)+(end==='success'?Math.max(300,2650-time*13):0)));
    const grade=score>=3500?'S':score>=1750?'A':score>=810?'B':'C';
    return {mode,id,map,score,time,grade,end,distance:f.distance,peak:f.peak,collected:f.collected,hits:f.hits};
  }
}
