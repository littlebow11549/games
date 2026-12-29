// The campaign and evaluation mode share the same encounter rules.
// An explicit comparison URL affects only the current page, never the save.
export const useThreeRush = search => new URLSearchParams(search).get('rush') !== 'old';

// Two fights, then the boss. Points on the actual walkable ground (x,z), followed
// by the forward limit of that battle; each pair uses the two roomiest stretches.
// These thirteen maps run towards -Z. Crossing a depth triggers the encounter on
// either fork, even if the player ignores the suggested path.
const ROUTES = {
  '1-1': [[0,26,17], [0,-8,-19]],
  '1-2': [[0,26,19], [0,3,-21]],
  '1-3': [[3,25,20], [18,-9,-16]],
  '1-4': [[0,17,12], [-4,0,-5]],
  '2-1': [[0,39,21], [-3,-4,-37]],
  '2-2': [[0,21,13], [1,8,-20]],
  '3-1': [[0,22,13], [0,11,7.6]],
  '3-2': [[0,14,8], [0,3,-13]],
  '3-3': [[0,6.5,.4], [0,-1,-4.3]],
  '3-4': [[0,17,11], [1,0,-5]],
  '3-5': [[0,20,15], [-12,9,-11]],
  '3-6': [[0,16,9], [-2,-3,-9]],
  '3-7': [[-7,16,8], [2,-16,-26]]
};

// Only the school gate needs a roster of its own. The finale keeps its
// authored empty wave list and enters the boss scene straight after dialogue.
const SCHOOL_GATE = [{ganqiao:8}, {ganqiao:9,folaidi:2,jiasen:2}];

// Every stage with ordinary enemies has two waves, the second larger than the first.
// WAVE_GROWTH is measured against the authored rosters in story.js.
const WAVE_GROWTH = [2, 2.1];
export function rushWaves(stage) {
  const groups=stage.id==='1-4' ? SCHOOL_GATE : stage.waves;
  if (!groups.length || (stage.boss && !ROUTES[stage.id])) return null;
  const peak={};
  for (const group of groups) for (const [kind,n] of Object.entries(group)) {
    peak[kind]=Math.max(peak[kind]||0,n);
  }
  const opening=groups.length===1 ? .7 : 1;
  return [groups[0],peak].map((group,i)=>Object.fromEntries(Object.entries(group)
    .map(([kind,n])=>[kind,Math.max(1,Math.round(n*(i ? 1 : opening)*WAVE_GROWTH[i]))])));
}

export function createRushRoute(id,maze) {
  if (!ROUTES[id]) return null;
  const stops=ROUTES[id].map(([x,z,limit])=>({
    target:maze.nearestWalkable({x,z},.65), trigger:z+.25, limit
  }));
  const last=stops.length;
  const gates=stops.map(({limit})=>({
    axis:'z',at:limit,lo:maze.bounds.minX,hi:maze.bounds.maxX,open:false
  }));
  const boss=maze.nearestWalkable(maze.boss,.65);
  const bossReach=Math.min(6,(stops[last-1].limit-boss.z)*.72);
  let cleared=0, serial=0;
  const within=(p,r=0)=>cleared===last || p.z>=stops[cleared].limit+r;
  const progress={
    ready:(k,p)=>k===cleared && k<last && p.z<=stops[k].trigger,
    readyBoss:p=>cleared===last && Math.hypot(p.x-boss.x,p.z-boss.z)<=bossReach,
    debug:()=>gates,
    total:last,
    get cleared(){return cleared;},
    // Called in simulation, never on a timer or by the rendering loop.
    release(k) {
      if(k!==cleared || k>=last)return false;
      gates[cleared++].open=true;
      return true;
    },
    skip(){while(cleared<last)this.release(cleared);},
    allows:p=>within(p,.95),
    // A placement (respawn or warp) can be projected through a wall by
    // terrain correction. Pick the nearest valid cell on the unlocked side.
    recover(p,r,from) {
      if(within(p,r))return;
      if(from && within(from,r) && !maze.blocked(from,r)){
        p.x=from.x; p.z=from.z;
        return;
      }
      let best=Infinity,closest;
      for(const cell of maze.walkCells){
        const d=(cell.x-p.x)**2+(cell.z-p.z)**2;
        if(d<best && within(cell,r) && !maze.blocked(cell,r)){
          best=d; closest=cell;
        }
      }
      if(closest){p.x=closest.x;p.z=closest.z;}
    },
    clamp(p,r) {
      if (!within(p,r))p.z=stops[cleared].limit+r;
    }
  };

  // Never pull from a door across a planted island, or from the locked
  // side of a gate. Narrow corridors use a shorter approach along the lane.
  function spawnPoint(hero,maze,k,r,crowd=[]) {
    const phase=serial++*2.399963;
    const p=hero.clone();
    // Arrive on open floor beyond the crowd first; share a spot only when none is left.
    const free=()=>crowd.every(e=>e.state==='dead'||Math.hypot(e.pos.x-p.x,e.pos.z-p.z)>=(e.def.body??e.def.radius)+r+.1);
    if(crowd.length)for(const reach of [6.5,8,5,3.5]){
      for(let j=0;j<16;j++){
        const theta=phase+j*Math.PI/8;
        p.set(hero.x+Math.sin(theta)*reach,0,hero.z+Math.cos(theta)*reach);
        if(within(p,r+.12)&&free()&&!maze.blocked(p,r+.12)&&maze.lineClear(hero,p,Math.min(.48,r+.04)))return p;
      }
    }
    for(const reach of [5.5,3.5,2.5]){
      for(let j=0;j<16;j++){
        const theta=phase+j*Math.PI/8;
        p.set(hero.x+Math.sin(theta)*reach,0,hero.z+Math.cos(theta)*reach);
        if(within(p,r+.12)&&!maze.blocked(p,r+.12)&&maze.lineClear(hero,p,Math.min(.48,r+.04)))return p;
      }
    }
    // A player backed into a cul-de-sac may not see a broad enough
    // landing. Search around the corner along a connected approach, using
    // the existing .36 squeezed-enemy clearance on the narrow part.
    const queue=[hero],seen=new Set();
    for(let i=0;i<queue.length;i++){
      const from=queue[i];
      for(const point of maze.walkCells){
        if(seen.has(point)||!within(point,.36)||
           Math.hypot(point.x-from.x,point.z-from.z)>maze.cell*1.6||
           !maze.lineClear(from,point,.36))continue;
        seen.add(point);
        if(Math.hypot(point.x-hero.x,point.z-hero.z)>=2.5 &&
           within(point,r+.06)&&!maze.blocked(point,r+.06))return p.set(point.x,0,point.z);
        queue.push(point);
      }
    }
    // A disconnected grid sliver still has an approach on the main route.
    const target=stops[Math.max(0,k)].target;
    return maze.nearestWalkable(target,r+.04);
  }
  const limits=stops.map(({target,limit},k)=>{
    const back=k===0?maze.start.z+2:stops[k-1].limit;
    const cells=maze.walkCells.filter(p=>p.z>limit+.6 && p.z<=back &&
      Math.hypot(p.x-target.x,p.z-target.z)<12 && !maze.blocked(p,.65));
    return Math.max(5,Math.min(56,Math.floor(cells.length*maze.cell**2/3)));
  });
  const capacity=k=>cleared===last?24:limits[Math.max(0,k)];
  return {progress,spawnPoint,waveSpawnPoint:spawnPoint,capacity,waveCapacity:capacity,
    objective:k=>stops[k]?.target??boss};
}

// One reusable draw per closed boundary. Mark only the walkable openings,
// leaving the authored scenery and navigation field untouched.
export function makeRushBarrier(T,scene,maze,route){
  const gates=route.progress.debug();
  const segments=gates.map(({at,lo,hi})=>{
    const positions=[],colors=[];
    function strip(x,x2,y,y2,c){
      positions.push(x,y,at,x2,y,at,x2,y2,at, x,y,at,x2,y2,at,x,y2,at);
      for(let i=0;i<6;i++)colors.push(...c);
    }
    for(let x=lo;x<hi;x+=.52){
      if(maze.blocked({x:x+.26,z:at},.1))continue;
      strip(x,x+.52,.035,.14,[1,.13,.02]);
      strip(x,x+.32,.31,.41,[1,.62,.05]);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return geometry;
  });
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const mesh=new T.Mesh(segments[0],material);
  mesh.name='Rush | locked passage';
  scene.add(mesh);
  return {
    update(enabled){
      const next=segments[route.progress.cleared];
      mesh.visible=enabled&&!!next;
      if(next)mesh.geometry=next;
    },
    dispose(){
      mesh.removeFromParent();
      for(const s of segments)s.dispose();
      material.dispose();
    }
  };
}
