import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {encounters,navigation} from '../js/stage-art/illustrated-route.js';

test('a swept actor slides on its side of a wall even when the requested endpoint is clear',()=>{
  const rows=['#######','#S.#.B#','#..#..#','#..#..#','#.....#','#..E..#','#######'];
  const maze=makeStoryMaze(T,rows,1);
  for(const radius of [.33,.5,.84]){
    const start=new T.Vector3(-1.5,0,-1.5),end=new T.Vector3(1.5,0,-.5);
    assert.ok(!maze.blocked(start,radius)&&!maze.blocked(end,radius));
    assert.ok(!maze.lineClear(start,end,radius));
    maze.constrainMove(end,start,radius);
    assert.ok(end.x<0 && !maze.blocked(end,radius),'walk, push, or dash must stay west of the wall');
    assert.equal(end.z,-.5,'slide along the unobstructed axis');
    assert.ok(maze.lineClear(start,end,radius));
  }
  maze.dispose();
});

test('a step along a painted boundary cannot jump sideways to a coarse grid node',()=>{
  for(const id of ['1-3','2-1','3-2']){
    const dir=new URL('../assets/runtime/stage-art/routes/'+id+'/',import.meta.url);
    const data=JSON.parse(readFileSync(new URL('scene.json',dir)));
    const {rows,cell,boundary}=navigation(data,readFileSync(new URL('walk.bin',dir)));
    const maze=makeStoryMaze(T,rows,cell,boundary);
    let collisions=0;
    for(const p of maze.walkCells){
      if(maze.blocked(p,.5))continue;
      for(let axis=0;axis<8;axis++){
        const dx=.29*Math.cos(axis*Math.PI/4),dz=.29*Math.sin(axis*Math.PI/4);
        const start=new T.Vector3(p.x,0,p.z),end=start.clone();
        for(let i=0;i<6;i++){
          end.x+=dx;end.z+=dz;
          if(maze.blocked(end,.5)){
            maze.constrainMove(end,start,.5);
            assert.ok(!maze.blocked(end,.5));
            assert.ok(start.distanceTo(end)<=.290001,id+' snapped to a grid point');
            collisions++;break;
          }
          start.copy(end);
        }
      }
    }
    assert.ok(collisions>50,id+' did not sample its boundaries');
    maze.dispose();
  }
});

test('small and large enemies can follow the floor from each wave entry into the fight',()=>{
  const floors=JSON.parse(readFileSync(new URL('./illustrated-floors.json',import.meta.url)));
  for(const id of Object.keys(floors)){
    const dir=new URL('../assets/runtime/stage-art/routes/'+id+'/',import.meta.url);
    const data=JSON.parse(readFileSync(new URL('scene.json',dir)));
    const {rows,cell,boundary}=navigation(data,readFileSync(new URL('walk.bin',dir)));
    const maze=makeStoryMaze(T,rows,cell,boundary);
    const wave=encounters(data);
    for(const radius of [.33,.84])for(let k=0;k<Math.max(1,data.waveCount);k++){
      const hero=maze.nearestWalkable(wave.objective(k),radius+.2);
      for(const spawn of [wave.spawnPoint,wave.waveSpawnPoint])for(let n=0;n<4;n++){
        const enemy=spawn(hero,maze,k,radius);
        const before=enemy.clone(),direction=new T.Vector3();
        assert.ok(!maze.blocked(enemy,radius),id+' enemy spawned inside terrain');
        for(let i=0;i<180 && enemy.distanceTo(hero)>radius+1.2;i++){
          before.copy(enemy);
          maze.steer(enemy,hero,direction,radius);
          enemy.addScaledVector(direction,.35);
          maze.constrainMove(enemy,before,radius);
          assert.ok(!maze.blocked(enemy,radius),id+' enemy entered terrain');
        }
        assert.ok(enemy.distanceTo(hero)<=radius+1.2,id+' enemy stuck on wave '+k);
      }
    }
    maze.dispose();
  }
});

test('the gym wave approaches from clear nearby lanes while the meeting room limits occupancy',()=>{
  const limits=[];
  for(const id of ['1-2','3-3']){
    const dir=new URL('../assets/runtime/stage-art/routes/'+id+'/',import.meta.url);
    const data=JSON.parse(readFileSync(new URL('scene.json',dir)));
    const {rows,cell,boundary}=navigation(data,readFileSync(new URL('walk.bin',dir)));
    const maze=makeStoryMaze(T,rows,cell,boundary);
    const wave=encounters(data),hero=maze.nearestWalkable(wave.objective(0),.8);
    limits.push(wave.waveCapacity(0,maze));
    if(id==='1-2'){
      let near=0,far=0;
      for(let i=0;i<16;i++){
        const p=wave.waveSpawnPoint(hero,maze,0,.55),d=p.distanceTo(hero);
        if(d>=4.4&&d<7&&maze.lineClear(hero,p,.55))near++;
        if(d>10)far++;
      }
      assert.ok(near>=10&&far>=2,'expected close groups and reinforcements from the gym doors');
    }
    maze.dispose();
  }
  assert.ok(limits[0]>=24 && limits[1]<=10,'occupancy must follow usable room area');
});
