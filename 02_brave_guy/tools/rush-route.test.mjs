import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import {STAGES} from '../js/story.js';
import {createRushRoute,makeRushBarrier,rushWaves,useThreeRush} from '../js/rush-route.js';
import {campusLayout} from '../js/stage-art/campus-route-layout.js';
import {makeStoryMaze} from '../js/stage-art/story-maze-engine.js';
import {forestNavigation,prepareRouteGameplay} from '../js/stage-art/route-data.js';
import {fixtureWalkBoundary} from '../js/stage-art/cinematic-fixture-boundary.js';

const assets=new URL('../assets/runtime/stage-art/',import.meta.url);
const read=path=>readFileSync(new URL(path,assets));
async function load(id){
  if(id==='1-1')return campusLayout();
  if(id==='2-1')return forestNavigation(JSON.parse(read('routes/2-1/scene.json')),read('routes/2-1/walk.bin'));
  const fetch=globalThis.fetch;
  try {
    globalThis.fetch=async url=>new Response(readFileSync(url));
    const {meta}=await prepareRouteGameplay(id);
    const {props}=JSON.parse(read('cinematic/'+id+'/scene.json'));
    return {...meta,boundary:fixtureWalkBoundary(meta.boundary,props)};
  } finally { globalThis.fetch=fetch; }
}

test('three hordes are the campaign default without debug flags or changes to saves',()=>{
  for(const query of ['', '?v=release','?from=game-center&lang=en','?lang=ja','?dev=all','?rush=3']){
    assert.equal(useThreeRush(query),true,query);
  }
  assert.equal(useThreeRush('?rush=old'),false);
  assert.equal(useThreeRush('?dev=all&rush=old'),false);
  assert.equal(useThreeRush(''),true);
});

const hordeStages=STAGES.filter(s=>s.boss && s.id!=='4-1');
test('only the 13 pre-finale boss stages receive three hordes, with the chapter roster and original story intact',()=>{
  const original=structuredClone(STAGES);
  assert.deepEqual(STAGES.filter(s=>!rushWaves(s)).map(s=>s.id),['1-0','3-0','4-1']);
  assert.equal(hordeStages.length,13);
  for(const stage of hordeStages){
    const waves=rushWaves(stage);
    assert.equal(waves.length,3);
    const totals=waves.map(group=>Object.values(group).reduce((a,b)=>a+b,0));
    assert.ok(totals[0]>0 && totals[0]<=totals[1] && totals[1]<=totals[2]);
    for(const group of stage.waves)for(const [key,n] of Object.entries(group))assert.ok(waves[2][key]>=Math.round(n*1.3));
  }
  assert.deepEqual(STAGES,original);
});

test('4-1 is a direct duel with no horde, gate or approach required from the arena start',async()=>{
  const finale=STAGES.find(s=>s.id==='4-1');
  assert.equal(finale.boss,'incubus');
  assert.ok(finale.intro.length && finale.outro.length);
  assert.deepEqual(finale.waves,[]);
  assert.equal(rushWaves(finale),null);
  const {rows,cell,boundary}=await load(finale.id);
  const maze=makeStoryMaze(T,rows,cell,boundary);
  try {
    assert.equal(createRushRoute(finale.id,maze),null);
    const at=maze.nearestWalkable({x:maze.boss.x,z:maze.boss.z+7},.5);
    assert.ok(!maze.blocked(at,.5));
    assert.ok(maze.lineClear(at,maze.boss,.5));
    assert.ok(Math.hypot(at.x-maze.boss.x,at.z-maze.boss.z)>=6);
  } finally { maze.dispose(); }
});

for(const {id} of hordeStages){
  test(id+' · actual collision, three separate stops and a final walk to the boss',async()=>{
    const {rows,cell,boundary}=await load(id);
    const maze=makeStoryMaze(T,rows,cell,boundary);
    const route=createRushRoute(id,maze),g=route.progress;
    const world=new T.Scene(),barrier=makeRushBarrier(T,world,maze,route);
    const hero=maze.nearestWalkable(maze.start,.5),dir=new T.Vector3();
    try {
      for(let k=0;k<4;k++){
        assert.equal(g.cleared,k);
        const dest=route.objective(k),start=hero.clone();
        const ready=p=>k===3?g.readyBoss(p):g.ready(k,p);
        assert.ok(!maze.blocked(dest,.5));
        assert.ok(!ready(hero),'must advance to trigger the next fight');
        for(let n=0;n<450 && !ready(hero);n++){
          const prev=hero.clone();
          if(maze.lineClear(hero,dest,.5))dir.copy(dest).sub(hero).normalize();
          else maze.steer(hero,dest,dir,.5);
          hero.addScaledVector(dir,Math.min(.3,hero.distanceTo(dest)));
          g.clamp(hero,.5);
          maze.constrainMove(hero,prev,.5);
          g.recover(hero,.5,prev);
          assert.ok(maze.lineClear(prev,hero,.5),'swept movement');
        }
        assert.ok(ready(hero),'unreachable stop '+k);
        if(k>0)assert.ok(hero.distanceTo(start)>2);
        if(k===3)break;
        assert.equal(g.readyBoss(maze.boss),false);
        assert.equal(g.ready(k+1,maze.boss),false);
        assert.equal(g.release(k+1),false);
        const gate=g.debug()[k],bypass=dest.clone().set(maze.boss.x,0,maze.boss.z);
        g.clamp(bypass,.5);
        maze.collide(bypass,.5);
        g.recover(bypass,.5);
        assert.ok(bypass.z>=gate.at+.5 && !maze.blocked(bypass,.5));
        assert.ok(route.waveCapacity(k)>=5);
        for(const r of [.33,.6,.84])for(let i=0;i<12;i++){
          const enemy=route.waveSpawnPoint(hero,maze,k,r);
          assert.ok(enemy.z>=gate.at+r && !maze.blocked(enemy,r));
          assert.ok(enemy.distanceTo(hero)>=2.4);
        }
        assert.equal(g.release(k),true);
        assert.equal(g.release(k),false);
        assert.ok(!ready(hero));
        barrier.update(true);
        assert.equal(world.children[0].visible,k<2);
      }
      const restart=createRushRoute(id,maze);
      assert.equal(restart.progress.cleared,0);
      restart.progress.skip();
      assert.ok(restart.progress.readyBoss(maze.boss));
    }finally{
      barrier.dispose();
      assert.equal(world.children.length,0);
      maze.dispose();
    }
  });
}

test('large enemies do not appear on the player in tight dead ends',async()=>{
  for(const [id,x,z] of [['2-1',22.4615,-15.4423],['3-2',13.4038,-.7885]]){
    const {rows,cell,boundary}=await load(id),maze=makeStoryMaze(T,rows,cell,boundary);
    const player=new T.Vector3(x,0,z),route=createRushRoute(id,maze);
    route.progress.release(0);
    for(let i=0;i<10;i++){
      const spawn=route.waveSpawnPoint(player,maze,1,.84);
      assert.ok(!maze.blocked(spawn,.84) && spawn.distanceTo(player)>=2.4);
      assert.ok(spawn.z>=route.progress.debug()[1].at+.84);
    }
    maze.dispose();
  }
});
