import {FlightFeat} from './feats.js?v=r52-ar122';
import {angleDiff,clamp,segmentDistanceSquared} from './math.js?v=r52-ar122';
import {MODES,RIDERS,MAPS,SCORE_KEY} from './config.js?v=r52-ar122';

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
function course(world,spawn,map,zone){
  // Each row is an authored line in world metres [east, altitude, south].
  // The first hoop opens along the runway. Leave room to brake before the
  // tightest bend, then give the player a long exit for a timed sprint.
  const routes={
    // Xinyi: pass west of 101 and over the Dome, bank back to the Keelung.
    taipei:[[4104,572,2068],[3830,478,1550],[3660,335,980],[3410,211,195],
      [3750,172,-285],[4330,141,-640],[4700,105,-1110],[4620,84,-1790]],
    // Shanghai: drop from the Bund to the inside line of the Huangpu bend.
    shanghai:[[-32,167,1065],[340,132,835],[850,85,606],[1380,96,644],
      [1870,122,902],[2360,95,1270],[2920,79,1510],[3560,136,1380]],
    // Tokyo: skirt Tokyo Tower, climb across the roofs, dive into the inlet
    // and turn east toward the Skytree.
    tokyo:[[-16,158,303],[-104,235,-176],[176,298,-550],[635,321,-860],
      [900,209,-1280],[987,142,-1730],[1280,186,-2090],[1730,272,-2310]],
    // Hollywood: climb over the sign ridge, then bank toward downtown.
    hollywood:[[-17,264,404],[88,363,38],[330,499,-390],[298,507,-845],
      [-110,427,-1250],[-665,398,-1650],[-1060,372,-2120],[-1010,277,-2770]],
    // Two reversing arcs along the wind-sculpted crests.
    dunes:[[-1071,154,-8904],[-1430,246,-9320],[-1230,222,-9850],[-670,188,-10200],
      [-350,159,-10670],[-560,152,-11240],[-1100,206,-11560],[-1610,184,-12180]],
    // Leave the narrow tree clearing, then slalom across the lower lake.
    grove:[[376,132,13800],[160,116,13370],[0,94,12950],[240,89,12530],
      [758,105,12100],[937,76,11600],[617,90,11140],[316,134,10620]],
    // Pull up over the waterfall lip before tracing the upper shelf upstream.
    cascade:[[1383,155,15535],[1368,231,15970],[1275,245,16400],[1076,216,16890],
      [822,229,17330],[723,268,17875],[790,310,18420],[883,438,19060]],
    // Alpine descent, saddle crossing, then a rising traverse of the west ridge.
    frost:[[-7683,1830,10948],[-7860,1530,10460],[-8080,1240,9930],[-7990,1340,9390],
      [-7670,1405,8920],[-7510,1200,8400],[-7810,1290,7910],[-8350,1410,7500]],
    // Follow both walls through the full hairpin without crossing a mesa.
    canyon:[[5530,205,-11460],[5980,173,-11900],[6471,193,-12300],[6818,219,-12700],
      [6820,170,-13100],[6446,209,-13500],[5861,165,-13900],[5311,145,-14300]],
    // Drape a climbing line over the central island, then dive to its north beach.
    isles:[[-620,185,2196],[-389,248,1720],[-242,351,1235],[-258,401,695],
      [-537,524,137],[-860,365,-435],[-719,236,-1000],[-366,138,-1610]],
    // Exit past the headland and follow the coast west toward the outer island.
    shore:[[-1790,233,4878],[-1570,217,4350],[-1390,181,3720],[-1500,120,3000],
      [-1890,94,2400],[-2440,76,1930],[-3090,84,1590],[-3850,117,1470]]
  };
  // The compact study map uses a different coordinate system. Anchor its
  // route to the actual spawn so local practice and isolated fixtures still work.
  const study=[[0,0,-355],[-66,36,-854],[-273,57,-1337],[-455,12,-1848],
    [-380,-45,-2410],[-85,-52,-2920],[151,4,-3490],[76,37,-4100]];
  const route=map==='wild'?routes[zone]||routes.dunes:
    map==='taipei'&&!world.roads?null:routes[map];
  const line=route||study.map(([x,y,z])=>[spawn.x+x,spawn.y+y,spawn.z+z]);
  return line.map(([x,y,z],i)=>{
    const prev=line[i-1]||[spawn.x,spawn.y,spawn.z],next=line[i+1];
    const incoming=Math.atan2(x-prev[0],prev[2]-z);
    const outgoing=next?Math.atan2(next[0]-x,z-next[2]):incoming;
    const yaw=incoming+.5*angleDiff(outgoing,incoming);
    // Roof heights can differ by seed. Keep the entire hoop clear.
    y=Math.max(y,Math.max(0,world.heightAt(x,z))+64);
    for(let j=0;j<14;j++){
      const hit=world.probe(x,y,z,57);
      if(!hit)break;
      y=Math.max(y+25,hit.top+61);
    }
    return {x,y,z,yaw,r:56,key:'gate'};
  });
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
    if(this.mode==='free'&&!options.soar)this.feat=new FlightFeat(options);
    this.options=options;
    this.emit=emit;
    this.world=world;
    this.gates=this.mode==='race'?course(world,f.spawn,options.map,options.zone):[];
    this.index=0;this.time=0;this.moving=0;this.sonic=false;this.visited=new Set();
    this.end='';this.waypoint=null;
  }
  get target(){return this.mode==='race'?this.gates[this.index]:this.waypoint;}
  navigate(key){this.waypoint=this.world.places.find(p=>p.key===key)||null;}
  update(f,prev){
    if(this.end || f.takeoff<1)return;
    const elapsed=f.flow?f.time:Math.max(0,f.time-2.25);
    if(f.speed>=10&&Math.hypot(f.x-prev.x,f.z-prev.z,f.y-prev.y)>.05)this.moving+=elapsed-this.time;
    if(this.feat?.update(f,Math.max(0,elapsed-this.time)))this.emit('seal',this.feat.key);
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
    return {mode,id,map,score,time,grade,end,seal:this.feat?.won?this.feat.key:null,distance:f.distance,peak:f.peak,collected:f.collected,hits:f.hits};
  }
}
