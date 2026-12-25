import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {campusLayout,mapPoint} from '../js/stage-art/campus-route-layout.js';
import {navigation} from '../js/stage-art/route-data.js';

const root=new URL('../assets/runtime/stage-art/routes/',import.meta.url);
const heroRadius=.5, largeRadius=.84;
const ids=['1-0','1-1','1-2','1-3','1-4','2-1','2-2','3-0','3-1','3-2','3-3','3-4','3-5','3-6','3-7','4-1'];
const dirs=Array.from({length:8},(_,n)=>[Math.cos(n*Math.PI/4),Math.sin(n*Math.PI/4)]);
const openDocs={
 '1-0':{name:'宿舍北門門階',flatGround:[[50,19],[50,21],[50,23],[50,25]]},
 '3-4':{name:'留言牆北側抬高平台',flatGround:[[50,34.5],[50,36],[50,38],[50,39.5]]},
 '1-2':{name:'西球場空地與階梯',clearances:[[87,57],[87,60]],flatGround:[[50,32],[50,38],[50,43],[50,49]]},
 '2-1':{name:'西溪踏石間水縫',flatGround:[[17,59.35],[18,59.1],[19,58.85],[20,58.65],[21,58.5]]},
 '3-5':{name:'屋頂上下兩處台階',flatGround:[[50,32],[50,35],[50,38],[50,79],[50,83],[50,86]]},
};
function auditStage(id){
  const dir=new URL(id+'/',root);
  const meta=id==='1-1'?null:JSON.parse(readFileSync(new URL('scene.json',dir)));
  const raw=meta?readFileSync(new URL('walk.bin',dir)):null;
  if(meta)assert.equal(raw.length,meta.fieldSize[0]*meta.fieldSize[1],id+' SDF size');
  const nav=meta?navigation(meta,raw):campusLayout();
  const maze=makeStoryMaze(T,nav.rows,nav.cell,nav.boundary);
  const convert=meta?([x,y])=>({x:(x/100-.5)*meta.width,z:(y/100-.5)*meta.depth}):([x,y])=>mapPoint(x*11.22,y*14.02);
  const totals={moves:0,touching:0,tunnellingProbes:0};
  try {
    for(const radius of [heroRadius,largeRadius]){
      const picks=maze.walkCells.filter(p=>!maze.blocked(p,radius));
      assert.ok(picks.length>0,id+' no walkable sample');
      // Fixed spacings independent of each stage density; stable across runs.
      for(let k=0;k<picks.length;k+=Math.max(1,Math.floor(picks.length/360))){
        const {x,z}=picks[k];
        for(const [dx,dz] of dirs){
          const start={x,z};
          const intended={x:x+.35*dx,z:z+.35*dz};
          const blocked=maze.blocked(intended,radius);
          const end={...intended};
          maze.constrainMove(end,start,radius);
          totals.moves++;
          assert.ok(!maze.blocked(end,radius),id+' accepted obstructed destination');
          assert.ok(Math.hypot(end.x-x,end.z-z)<=.350002,id+' sweep jumped past requested travel');
          if(blocked)totals.touching++;
          // Runtime long moves are split into .35 steps; this independent long
          // segment probe additionally checks thin walls with open endpoints.
          const far={x:x+nav.cell*1.4*dx,z:z+nav.cell*1.4*dz};
          if(Math.abs(dx*dz)<1e-8&&!maze.blocked(far,radius)&&!maze.lineClear(start,far,radius)){
            const stop={...far};maze.constrainMove(stop,start,radius);
            totals.tunnellingProbes++;
            assert.ok(!maze.blocked(stop,radius),id+' thin wall accepted blocked endpoint');
            assert.ok(Math.hypot(stop.x-far.x,stop.z-far.z)>1e-6,id+' crossed blocked segment to open endpoint');
          }
        }
      }
    }
  } finally {maze.dispose();}
  assert.ok(totals.touching>0,id+' no wall-adjacent move was tested');
  const issue=openDocs[id];
  const known=issue?{
    name:issue.name,
    clearanceIsBlocked:issue.clearances?.map(p=>nav.boundary.blocked(convert(p),heroRadius)),
    paintedStepOrWaterOnWalkablePlane:issue.flatGround.map(p=>!nav.boundary.blocked(convert(p),heroRadius)),
  }:undefined;
  return {...totals,known};
}

test('all sixteen live stage packages: swept movement',t=>{
  for(const id of ids)t.diagnostic(id+' '+JSON.stringify(auditStage(id)));
});
