import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {navigation,encounters} from '../js/stage-art/illustrated-route.js';

const root=new URL('../assets/runtime/stage-art/routes/',import.meta.url);
const ids=Object.keys(JSON.parse(readFileSync(new URL('./illustrated-floors.json',import.meta.url))));
for(const id of ids)test('Illustrated stage '+id+' has reachable encounters and clear entry points',()=>{
  const dir=new URL(id+'/',root);
  const m=JSON.parse(readFileSync(new URL('scene.json',dir)));
  assert.equal(m.tiles.length,readdirSync(dir).filter(f=>f.endsWith('.webp')).length);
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
