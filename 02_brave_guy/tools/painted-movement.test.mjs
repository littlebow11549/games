import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {encounters,navigation} from '../js/stage-art/route-data.js';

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
  assert.ok(limits[0]>=24 && limits[1]>=4 && limits[1]<limits[0]/2,'occupancy must follow usable room area');
});

test('optional gym half-court clearance follows the painted entrance without admitting props',()=>{
  const dir=new URL('../assets/runtime/stage-art/routes/1-2/',import.meta.url);
  const data=JSON.parse(readFileSync(new URL('scene.json',dir)));
  const patch=JSON.parse(readFileSync(new URL('walk-polish.json',dir)));
  const liveField=readFileSync(new URL('walk.bin',dir));
  const candidate=Buffer.from(liveField),candidateRows=data.rows.slice();
  assert.deepEqual(patch.fieldSize,data.fieldSize);
  for(const [start,base64] of patch.runs){
    const bytes=Buffer.from(base64,'base64');
    assert.ok(start>=0 && start+bytes.length<=candidate.length);
    candidate.set(bytes,start);
  }
  let coarseAdded=0;
  for(const [index,row] of patch.rows){
    assert.equal(row.length,candidateRows[index].length);
    for(let i=0;i<row.length;i++){
      const before=candidateRows[index][i];
      assert.ok(before===row[i]||(before==='#'&&row[i]==='.'),'new grid nodes must not move spawn/exit/boss or block old floor');
      if(before!==row[i])coarseAdded++;
    }
    candidateRows[index]=row;
  }
  assert.ok(coarseAdded>0);
  assert.ok(candidate.every((v,i)=>v>=liveField[i]),'preview may not remove existing clearance');
  const original=navigation(data,liveField).boundary;
  const polished=navigation({...data,rows:candidateRows},candidate).boundary;
  const point=(x,y)=>new T.Vector3((x/100-.5)*data.width,0,(y/100-.5)*data.depth);
  const path=[[87,54],[87,57],[87,60],[88,62],[87,64]].map(([x,y])=>point(x,y));
  assert.ok(!original.blocked(path[0],.5)&&!original.blocked(path.at(-1),.5));
  assert.ok(original.blocked(path[1],.5)&&original.blocked(path[2],.5),'original invisibly cut through the painted court');
  for(let i=1;i<path.length;i++){
    assert.ok(polished.lineClear(path[i-1],path[i],.5),'must reach both sides without an invisible boundary');
    assert.ok(polished.lineClear(path[i],path[i-1],.5),'entrance must also work from the outside');
  }
  // Authored independently on the painted bases: rack, bench, planted fence,
  // outside planting, and the main court bleachers must remain solid.
  for(const [x,y] of [[94.9,55.6],[79.5,52.2],[79.1,57.75],[95,60],[96,57.5],[21,36]]){
    assert.ok(original.blocked(point(x,y),.5)&&polished.blocked(point(x,y),.5),[x,y].join(','));
  }
});

test('no spot the hero can stand on leaves an enemy without a direction, and a squeezed body gets free',()=>{
  const dir=new URL('../assets/runtime/stage-art/routes/3-3/',import.meta.url);
  const data=JSON.parse(readFileSync(new URL('scene.json',dir)));
  const {rows,cell,boundary}=navigation(data,readFileSync(new URL('walk.bin',dir)));
  const maze=makeStoryMaze(T,rows,cell,boundary);
  const out=new T.Vector3();
  for(const p of maze.walkCells){
    if(maze.blocked(p,.5))continue;
    const hero=new T.Vector3(p.x,0,p.z);
    for(const radius of [.39,.5,.7,.84]){
      const from=maze.nearestWalkable(new T.Vector3(maze.boss.x,0,maze.boss.z),radius);
      if(from.distanceTo(hero)<2)continue;
      maze.steer(from,hero,out,radius);
      assert.ok(out.length()>.9,`radius ${radius} has no direction towards ${p.x},${p.z}`);
    }
  }
  const goal=new T.Vector3(.3,0,-6.6667);
  for(const [x,z] of [[7.83,-1.15],[8.16,-2.32],[5.6,7.43]]){
    const pos=new T.Vector3(x,0,z),prev=new T.Vector3();
    for(let i=0;i<300&&pos.distanceTo(goal)>1;i++){prev.copy(pos);maze.steer(pos,goal,out,.5);pos.addScaledVector(out,.2);maze.constrainMove(pos,prev,.5);}
    assert.ok(pos.distanceTo(goal)<=1,`stuck at ${pos.x},${pos.z}`);
  }
  maze.dispose();
});
