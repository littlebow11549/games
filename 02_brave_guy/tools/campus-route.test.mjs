import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {campusLayout,mapPoint} from '../js/stage-art/campus-route-layout.js';

const {rows,cell,boundary}=campusLayout();
const maze=makeStoryMaze(T,rows,cell,boundary);

test('painted paths make a two-way loop and connect the locker, arena and exit',()=>{
  const paths=[
    [[559,1220],[559,1050],[460,1047],[376,1034],[300,1000],[271,935],[275,904],[295,869],[332,847],[385,823],[420,801],[433,769],[430,722],[444,689],[480,670],[555,650]],
    [[555,650],[650,672],[695,705],[750,751],[800,802],[820,838],[808,867],[774,909],[739,954],[705,991],[679,1015],[626,1040],[555,1050]],
    [[555,650],[700,669],[954,675]],
    [[555,650],[560,558],[560,347],[560,238],[560,123]]
  ];
  for(const path of paths)for(let i=1;i<path.length;i++){
    const a=mapPoint(...path[i-1]),b=mapPoint(...path[i]);
    assert.ok(maze.lineClear(a,b,.5)&&maze.lineClear(b,a,.5),JSON.stringify(path.slice(i-1,i+1)));
  }
});
test('player radius cannot cut across the planted island, canal, conservatory or bell',()=>{
  for(const xy of [[561,850],[100,890],[940,911],[656,1005],[905,610]]){
    const p=mapPoint(...xy);assert.ok(maze.blocked(p,.5));maze.collide(p,.5);assert.equal(maze.blocked(p,.5),false);
  }
  assert.equal(maze.lineClear(mapPoint(271,935),mapPoint(774,909),.5),false);
  for(const p of [maze.start,maze.boss,maze.exit])assert.equal(maze.blocked(p,.5),false);
});
