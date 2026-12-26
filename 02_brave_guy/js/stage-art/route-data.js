// Where actors may walk, where enemies enter and when a room is cleared. No drawing here:
// js/new-view builds what stands around this ground.
import * as T from '../../vendor/three/three.module.min.js';
import {mapPoint} from './campus-route-layout.js?v=20261226items';

const base=new URL('../../assets/runtime/stage-art/routes/',import.meta.url);
const world=(p,m)=>({x:(p[0]/100-.5)*m.width,z:(p[1]/100-.5)*m.depth});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function navigation(m,field){
  const {width,depth,fieldSize:[w,h]}=m;
  function clearance(p){
    const x=(p.x/width+.5)*w-.5,y=(p.z/depth+.5)*h-.5;
    if(x<0||y<0||x>=w-1||y>=h-1)return 0;
    const i=Math.floor(x)+Math.floor(y)*w,u=x%1,v=y%1;
    return ((1-v)*(field[i]*(1-u)+field[i+1]*u)+v*(field[i+w]*(1-u)+field[i+w+1]*u))/32;
  }
  const boundary={
    blocked:(p,r=.2)=>clearance(p)<=r,
    lineClear(a,b,r=.2){
      const len=distance(a,b);
      for(let d=0;d<len;){
        const t=d/len,room=clearance({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})-r;
        if(room<=0)return false;
        d+=Math.max(.025,room*.8);
      }
      return clearance(b)>r;
    }
  };
  return {rows:m.rows,cell:m.cell,boundary};
}

export function encounters(m){
  const arenas=m.arenas.map(([x,y,rx,ry])=>({...world([x,y],m),rx:rx*m.width/100,rz:ry*m.depth/100}));
  const room=k=>arenas[Math.min(arenas.length-1,Math.floor(Math.max(0,k)*arenas.length/Math.max(1,m.waveCount)))];
  const inside=(p,a)=>((p.x-a.x)/a.rx)**2+((p.z-a.z)/a.rz)**2<=1.12;
  const progress={ready:(k,p)=>inside(p,room(k)),readyBoss:p=>inside(p,arenas.at(-1)),allows:()=>true,clamp(){},debug:()=>[],sync:()=>[]};
  const doors=m.doors.map(([from,to])=>[world(from,m),world(to,m)]);
  let serial=0;
  function spawnPoint(hero,maze,wave,r){
    const a=room(wave),s=serial++,door=doors[s%doors.length],dir={x:door[0].x-a.x,z:door[0].z-a.z};
    const length=Math.hypot(dir.x/a.rx,dir.z/a.rz)||1;
    const spread=((Math.floor(s/doors.length)%5)-2)*.34;
    const rim={x:a.x+dir.x/length+spread,z:a.z+dir.z/length};
    const candidates=[door[0],door[1],rim,{x:a.x-dir.x/length,z:a.z-dir.z/length}];
    for(const pt of candidates){
      const q=maze.nearestWalkable(new T.Vector3(pt.x+spread,0,pt.z+Math.sin(s*2.4)*.24),r+.08);
      if(distance(q,hero)>2.4&&distance(q,a)<Math.max(a.rx,a.rz)+4)return q;
    }
    const q=maze.walkCells.filter(p=>inside(p,a)&&!maze.blocked(p,r+.08)).sort((p,q)=>distance(q,hero)-distance(p,hero))[0]||a;
    return new T.Vector3(q.x,0,q.z);
  }
  function capacity(k){
    const a=room(k);
    return Math.max(4,Math.min(48,Math.floor(Math.PI*a.rx*a.rz/7)));
  }
  const roomLimits=new Map();
  function waveCapacity(k,maze){
    const a=room(k);
    if(!roomLimits.has(a)){
      // Chairs, islands and planting beds consume arena space too.
      const cells=maze.walkCells.filter(p=>inside(p,a)&&!maze.blocked(p,.65));
      roomLimits.set(a,Math.max(4,Math.floor(cells.length*maze.cell**2/5)));
    }
    return roomLimits.get(a);
  }
  let waveEntry=0;
  function waveSpawnPoint(hero,maze,k,r){
    const a=room(k),i=waveEntry++;
    // Keep a stream arriving from the authored entrances. The other squads
    // enter along open approaches to the player, inside the same encounter.
    if(!inside(hero,a)||i%4===3)return spawnPoint(hero,maze,k,r);
    const gate=doors[i%doors.length][0];
    const bearing=Math.atan2(gate.z-hero.z,gate.x-hero.x)+(i%3-1)*.28;
    const reach=4.6+(i%5)*.55;
    for(let n=0;n<9;n++){
      const angle=bearing+n*2.39996;
      const point=new T.Vector3(hero.x+Math.cos(angle)*reach,0,hero.z+Math.sin(angle)*reach);
      if(inside(point,a)&&!maze.blocked(point,r+.10)&&maze.lineClear(hero,point,r+.04))return point;
    }
    return spawnPoint(hero,maze,k,r);
  }
  return {progress,spawnPoint,capacity,waveCapacity,waveSpawnPoint,objective:k=>room(k)};
}

function applyWalkPatch(id,m,bytes,patch){
  if(patch){
    if (patch.fieldSize.join()!==m.fieldSize.join() || bytes.length!==m.fieldSize[0]*m.fieldSize[1]) throw Error(id+' walk patch size');
    for(const [i,data] of patch.runs){
      const run=atob(data);
      if(!Number.isInteger(i)||i<0||i+run.length>bytes.length) throw Error(id+' walk patch offset');
      for(let j=0;j<run.length;j++) bytes[i+j]=run.charCodeAt(j);
    }
    for(const [i,row] of patch.rows){
      if(!Number.isInteger(i)||typeof row!=='string'||row.length!==m.rows[i]?.length) throw Error(id+' walk patch row');
      m.rows[i]=row;
    }
  }
}
export async function prepareRouteGameplay(id){
 const dir=new URL(id+'/',base);
 const get=async name=>{const r=await fetch(new URL(name,dir));if(!r.ok)throw Error(id+' '+name+' '+r.status);return r;};
 const [m,field,patch]=await Promise.all([
   get('scene.json?v=20261208terrain').then(r=>r.json()),
   get('walk.bin?v=20261209maps').then(r=>r.arrayBuffer()),
   id==='1-2'?get('walk-polish.json?v=20261209walkroute').then(r=>r.json()):null
 ]);
 const bytes=new Uint8Array(field);
 applyWalkPatch(id,m,bytes,patch);
 return {meta:navigation(m,bytes),encounter:encounters(m),framing:m};
}

// 2-1: the west bridge deck. Its edge was measured on one tile of the route painting, `tile` is
// where that tile lies on the map, so the edge fits every actor size.
const bridge={x:110,y:170,tileWidth:1076,tileHeight:1011,tile:{x:0.0,y:0.49987222080245336,w:0.33343979559246245,h:0.25019166879631993,g:16}};
const strip=[291,657,103,324];
const north={x:219,y:239,slope:-.241},south={x:286,y:293,slope:-.244};
function clipsInside(a,b,planes){
  let lo=0,hi=1;
  for(const [x,y,c] of planes){
    const da=x*a.x+y*a.y+c,db=x*b.x+y*b.y+c;
    if(da<0&&db<0)return false;
    if(da>=0&&db>=0)continue;
    const at=da/(da-db);
    if(da<0)lo=Math.max(lo,at);else hi=Math.min(hi,at);
    if(lo>hi)return false;
  }
  return true;
}
export function fitForestBridgeNavigation(nav,meta){
  const tile=bridge.tile;
  const wx=meta.width*tile.w/(bridge.tileWidth-2*tile.g);
  const wz=meta.depth*tile.h/(bridge.tileHeight-2*tile.g);
  const originX=(tile.x-.5)*meta.width+(bridge.x-tile.g)*wx;
  const originZ=(tile.y-.5)*meta.depth+(bridge.y-tile.g)*wz;
  const pos=({x,z})=>({x:(x-originX)/wx,y:(z-originZ)/wz});
  const shared=[[1,0,-strip[0]],[-1,0,strip[1]],[0,1,-strip[2]],[0,-1,strip[3]]];
  const planes=new Map();
  function edges(radius){
    if(!planes.has(radius)){
      const inset=edge=>radius*Math.hypot(edge.slope/wx,1/wz);
      planes.set(radius,[
        [...shared,[north.slope,-1,north.y-north.slope*north.x+inset(north)]],
        [...shared,[-south.slope,1,-south.y+south.slope*south.x+inset(south)]]
      ]);
    }
    return planes.get(radius);
  }
  const baseline=nav.boundary;
  const blocked=(p,r=.2)=>{
    if(baseline.blocked(p,r))return true;
    const q=pos(p);
    if(q.x<strip[0]||q.x>strip[1]||q.y<strip[2]||q.y>strip[3])return false;
    return edges(r).some(poly=>poly.every(([x,y,c])=>x*q.x+y*q.y+c>=0));
  };
  const lineClear=(a,b,r=.2)=>{
    if(!baseline.lineClear(a,b,r))return false;
    const p=pos(a),q=pos(b);
    if(Math.max(p.x,q.x)<strip[0]||Math.min(p.x,q.x)>strip[1]||
       Math.max(p.y,q.y)<strip[2]||Math.min(p.y,q.y)>strip[3])return true;
    return !edges(r).some(poly=>clipsInside(p,q,poly));
  };
  return {...nav,boundary:{blocked,lineClear}};
}

// Collision and the hidden supply cache of the night forest.
export const SUPPLIES={x:26.2,z:-23.7,reach:1.1};
export function forestNavigation(m,source,night=true){
 const meta=fitForestBridgeNavigation(navigation(m,source),m);
 if(night){
   const native=meta.boundary;
   const posts=[[-6.96,-43.54],[-3.54,-43.75],[4.30,-44.19],[7.57,-44.52]];
   const hit=(q,r=.2)=>posts.some(([x,z])=>Math.abs(q.x-x)<.38+r&&Math.abs(q.z-z)<.55+r);
   meta.boundary={
     blocked(q,r){return native.blocked(q,r)||hit(q,r);},
     lineClear(a,b,r){
       if(!native.lineClear(a,b,r))return false;
       const k=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.16));
       for(let i=0;i<=k;i++)if(hit({x:a.x+(b.x-a.x)*i/k,z:a.z+(b.z-a.z)*i/k},r))return false;
       return true;
     }
   };
 }
 return meta;
}

export function stageProgress(meta,off,gates){
 const u=meta.unitsPerPx, s=meta.stretch;
 const toPx=p=>({x:(p.x+off)/u,y:(p.z+off)/(u*s)}), rooms=meta.rooms;
 const roomOf=p=>{const q=toPx(p);for(const [k,[x0,y0,x1,y1]] of Object.entries(rooms))if(q.x>=x0&&q.x<x1&&q.y>=y0&&q.y<y1)return k;return null};
 const deepIn=(p,k,inset=3)=>{const r=rooms[k];if(!r)return false;const q=toPx(p),i=inset/u,j=inset/(u*s);return q.x>=r[0]+i&&q.x<r[2]-i&&q.y>=r[1]+j&&q.y<r[3]-j;};
 const waveRoom=k=>meta.waveRooms?.[Math.max(0,Math.min(k,meta.waveRooms.length-1))]??null;
 return {
  roomOf,waveRoom,bossRoom:meta.bossRoom,
  debug:()=>gates.map(g=>({axis:g.axis,at:g.at,lo:g.lo,hi:g.hi,open:g.open})),
  ready(k,p){const r=waveRoom(k);return !r||k===0||deepIn(p,r)},readyBoss(p){return !meta.bossRoom||deepIn(p,meta.bossRoom)},
  allows(p,k){const r=waveRoom(k);return !r||roomOf(p)===r;},
  clamp(p,r){for(const g of gates){if(g.open)continue;const a=g.axis==='z'?p.x:p.z,b=g.axis==='z'?p.z:p.x;if(a<g.lo-r||a>g.hi+r)continue;const min=g.at+r+.05;if(b<min&&b>g.at-2.6){if(g.axis==='z')p.z=min;else p.x=min}}},
  sync({wave,cleared}){const opened=[];for(const g of gates){const open=wave>g.after||(wave===g.after&&cleared);if(open&&!g.open)opened.push(g.g.position);g.open=open;}return opened},
 };
}

export function makeCampusEncounters(){
  function room(x0,y0,x1,y1) {
    const a=mapPoint(x0,y0),b=mapPoint(x1,y1);return [a.x,a.z,b.x,b.z];
  }
  const progress=stageProgress({unitsPerPx:1,stretch:1,rooms:{
    bell:room(425,960,681,1140),specimen:room(392,554,731,743),clock:room(382,140,740,340)
  },waveRooms:['bell','specimen','specimen'],bossRoom:'clock'},0,[]);
  const originalReady=progress.ready;
  progress.ready=(k,p)=>k===0 ? progress.roomOf(p)==='bell' : originalReady(k,p);
  const entrances=[[[434,1035],[682,1021]],[[415,683],[712,686]]];
  let entry=0;
  function spawnPoint(hero,maze,k,r){
    const pair=entrances[k<1?0:1];
    const points=pair.map(([x,y])=>mapPoint(x,y));
    let p=points[entry++%2];
    if(Math.hypot(p.x-hero.x,p.z-hero.z)<3)p=points[entry%2];
    return maze.nearestWalkable(new T.Vector3(p.x,0,p.z+Math.sin(entry*2.4)*.5),r);
  }
  const objective=k=>mapPoint(561,k<1?1045:k<3?648:235);
  const capacity=k=>k<1?14:24;
  return {progress,spawnPoint,objective,capacity,waveCapacity:capacity,waveSpawnPoint:spawnPoint};
}
