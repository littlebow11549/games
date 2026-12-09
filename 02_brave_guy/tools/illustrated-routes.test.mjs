import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {campusLayout,mapPoint} from '../js/stage-art/campus-route-layout.js';
import {navigation,encounters} from '../js/stage-art/illustrated-route.js';

const root=new URL('../assets/runtime/stage-art/routes/',import.meta.url);
const ids=Object.keys(JSON.parse(readFileSync(new URL('./illustrated-floors.json',import.meta.url))));
for(const id of ids)test('Illustrated stage '+id+' has reachable encounters and clear entry points',()=>{
  const dir=new URL(id+'/',root);
  const m=JSON.parse(readFileSync(new URL('scene.json',dir)));
  // Registered polish crops are not extra map tiles and are loaded only by
  // the opted-in art modules. Still require every authored tile exactly once.
  const files=readdirSync(dir);
  const tiles=files.filter(f=>f.endsWith('.webp')&&!f.endsWith('-polish.webp')).sort();
  assert.deepEqual(m.tiles.map(t=>t.file).sort(),tiles);
  assert.ok(Math.abs(m.tiles.reduce((sum,t)=>sum+t.w*t.h,0)-1)<1e-7);
  const {rows,cell,boundary}=navigation(m,readFileSync(new URL('walk.bin',dir)));
  const maze=makeStoryMaze(T,rows,cell,boundary);
  const {progress,spawnPoint}=encounters(m);
  const key=p=>Math.round(p.x/cell)+','+Math.round(p.z/cell);
  const cells=new Map(maze.walkCells.filter(p=>!maze.blocked(p,.48)).map(p=>[key(p),p]));
  const queue=[maze.start],seen=new Set([key(maze.start)]);
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    for(const [dx,dz] of [[cell,0],[-cell,0],[0,cell],[0,-cell]]){
      const k=key({x:p.x+dx,z:p.z+dz}),next=cells.get(k);
      if(next&&!seen.has(k)&&maze.lineClear(p,next,.48)){queue.push(next);seen.add(k);}
    }
  }
  assert.ok(seen.has(key(maze.boss))&&seen.has(key(maze.exit)),'boss/exit disconnected from entrance');
  assert.ok(!maze.blocked(maze.boss,1.5));
  for(let k=0;k<Math.max(1,m.waveCount);k++){
    const a=queue.find(p=>progress.ready(k,p));
    assert.ok(a,'wave '+k+' has no accessible trigger');
    for(let i=0;i<5;i++){
      const from=spawnPoint(a,maze,k,.55);
      assert.ok(!maze.blocked(from,.55));
      assert.ok(Math.hypot(from.x-a.x,from.z-a.z)>2,'spawn overlaps hero');
      assert.ok(queue.some(p=>Math.hypot(p.x-from.x,p.z-from.z)<cell*2&&maze.lineClear(p,from,.48)),'spawn disconnected');
    }
  }
  assert.ok(queue.some(p=>progress.readyBoss(p)));
});

test('the hero cannot enter seats and can still use the adjacent aisles',()=>{
  // Independently picked from the published tiles, including furniture already behind a wall.
  const cases={
    '1-0':{seats:[[84.1,45.3]],aisle:[[77,38],[77,53]]},
    '1-2':{seats:[[25,36],[75,36],[80,52.4]],aisle:[[50,42],[50,31]]},
    '1-3':{seats:[[16.7,54.8]],aisle:[[33,65],[34,60]]},
    '1-4':{seats:[[88,43],[90,61]],aisle:[[77,60],[80,46]]},
    '3-0':{seats:[[9.6,36.5],[91.2,48.5]],aisle:[[25,47],[25,35]]},
    '3-2':{seats:[[27.1,58.5],[16.5,76.7],[22.9,76.7]],aisle:[[32,62],[32,57]]},
    '3-3':{seats:[[39,32],[39.8,25],[31.9,45.2]],aisle:[[50,23],[50,45]]},
    '3-4':{seats:[[87.4,22.6],[10,65]],aisle:[[80,24],[80,30]]},
    '3-5':{seats:[[55.2,10.2]],aisle:[[48,19],[48,26]]},
    '3-7':{seats:[[94.4,40]],aisle:[[69,34],[69,46]]},
    '4-1':{seats:[[50,11.9],[5,43]],aisle:[[50,23],[50,38]]}
  };
  for(const [id,{seats,aisle}] of Object.entries(cases)){
    const dir=new URL(id+'/',root);
    const m=JSON.parse(readFileSync(new URL('scene.json',dir)));
    const {boundary}=navigation(m,readFileSync(new URL('walk.bin',dir)));
    const point=([x,y])=>({x:(x/100-.5)*m.width,z:(y/100-.5)*m.depth});
    for(const seat of seats)assert.ok(boundary.blocked(point(seat),.5),id+' seat '+seat);
    assert.ok(boundary.lineClear(point(aisle[0]),point(aisle[1]),.5),id+' aisle');
  }
});


test('painted obstacles stop a player but their adjacent paths stay open in all sixteen stages',()=>{
  // Footprints and open paving sampled independently from the stitched artwork (percent).
  const sites = [
    ['1-0','west bed',[15,74],[25,74]], ['1-1','campus garden',[50,62],[28,62]],
    ['1-2','west hoop base',[20,22],[24,22]], ['1-3','flag dais and curved walk',[62.5,45.3],[48.1,67.7]],
    ['1-4','maple planter',[40,66],[35,66]], ['2-1','roots and crystals',[67,36],[60,36]],
    ['2-2','cherry planter',[32,59.3],[40.5,59.3]], ['3-0','manager desk',[50,22],[50,28]],
    ['3-1','punch clock',[51,16],[68,20]], ['3-2','closed office door',[66.9,34.4],[59,35]],
    ['3-3','west conference table',[32,38],[23,38]], ['3-4','server cabinet',[16,36],[28,40.5]],
    ['3-5','flower bed and pergola walk',[50,60],[16,61]], ['3-6','display case',[73,39],[62,39]],
    ['3-7','closed elevator',[49.9,88.2],[50,77]], ['4-1','crystal plinth',[50,71.6],[54,71.6]],
  ];
  for(const [id,label,solid,open] of sites){
    let boundary,world;
    if(id==='1-1'){
      boundary=campusLayout().boundary;
      world=([x,y])=>mapPoint(x*1122/100,y*1402/100);
    }else{
      const dir=new URL(id+'/',root);
      const m=JSON.parse(readFileSync(new URL('scene.json',dir)));
      boundary=navigation(m,readFileSync(new URL('walk.bin',dir))).boundary;
      world=([x,y])=>({x:(x/100-.5)*m.width,z:(y/100-.5)*m.depth});
    }
    assert.ok(boundary.blocked(world(solid),.5),id+' '+label+' footprint');
    assert.ok(!boundary.blocked(world(open),.5),id+' '+label+' adjoining floor');
  }
});
