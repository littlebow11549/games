import './register.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
const THREE = await import('three');
const { TeamMotion } = await import('../../js/combat/team-motion.js');
const { Game } = await import('../../js/core/game.js');
import { readJson } from './helpers.mjs';

const pairs = readJson('data/combat/resonance.json').bonds.list.slice(0,3);
function setup(ult=pairs[0]) {
  const heroes=ult.heroes.map(id=>({id,alive:true,mesh:new THREE.Group(),x:0,z:0,radius:.4,face:{x:0,z:1}}));
  const [hero,reserve]=heroes;
  reserve.mesh.visible=false;
  reserve.mesh.userData.artHero={on:true,clips:new Map(),mixer:{stopAllAction(){}}};
  const cast={hero,ult,t:.8,bond:true};
  const game={
    scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),camRig:{boss:false},
    party:{heroes,active:hero,cast},fx:{},pres:{},canWalk:()=>true,
  };
  game.camera.position.set(0,9,7);
  return {game,hero,reserve,cast};
}
test('Quick Pass entered from the title allocates the combat batch once, never in campaign',()=>{
  const {game}=setup();
  const ensure=Game.prototype.prepareTeamMotion.bind(game);
  ensure();
  assert.equal(game.scene.children.length,0);
  game.cityReview=true;
  ensure();ensure();
  assert.equal(game.scene.children.length,1);
  assert.equal(game.pres.pairMotion,true);
});
for(const move of pairs) test(move.nameZh+' uses one bounded draw batch, clears and respects reduced motion',()=>{
  const {game,hero,cast}=setup(move);
  const team=new TeamMotion(game);
  team.begin(cast);cast.t=.2;
  assert(team.pushIn>0);
  game.camRig.boss=true;
  assert.equal(team.pushIn,0);
  assert(team.release(cast));
  assert.equal(team.release(cast),false);
  game.party.cast=null;
  for(let i=0;i<24;i++){
    team.update(hero,1/30);
    const lines=team.lines;
    if(i<12){
      assert(lines.n>0 && lines.n<4096);
      assert(lines.data.array.slice(0,9*lines.n).every(Number.isFinite));
      assert.equal(lines.stride,3); // tapered left, luminous centre, tapered right
      assert.equal(lines.mesh.geometry.drawRange.count,(lines.n/3-1)*12);
    }
  }
  assert.equal(team.burst,null);
  assert.equal(team.lines.mesh.visible,false);
  game.reduceMotion=true;
  team.begin(cast);
  assert(!team.release(cast));
  assert.equal(team.partner,null);
});
test('Reserve prefers a clear lane and is released on interruption without moving its simulation root',()=>{
  const {game,cast,reserve}=setup();
  game.canWalk=(x,z)=>x<0 && z===0;
  const team=new TeamMotion(game);
  reserve.mesh.position.set(2,0,1);
  team.begin(cast);
  assert.deepEqual(team.offset,[-1,0]);
  assert.equal(team.partner,reserve);
  team.clear();
  assert.equal(team.partner,null);
  assert.deepEqual(reserve.mesh.position.toArray(),[2,0,1]);
  assert.deepEqual([reserve.x,reserve.z],[0,0]);
  game.canWalk=()=>false;
  team.begin(cast);
  assert.equal(team.partner,null);
});

test('Bond effects preserve damage, healing, cleanse and the rectangular lane for both casting orders',async()=>{
  const { Party } = await import('../../js/combat/party.js');
  function run(ult,review,reverse) {
    const {game,hero,reserve,cast}=setup(ult);
    const actor=reverse ? reserve : hero;
    cast.hero=actor;
    game.party.active=actor;
    for (const member of game.party.heroes) {
      member.maxHp=100;
      member.dot={dps:1};
    }
    const events=[];
    Object.assign(game,{
      foes:[{x:0,z:1},{x:3,z:2},{x:0,z:-1},{x:0,z:13},{x:0,z:17}].map((p,id)=>({...p,id,radius:.12})),
      shake(){},hud:{toast(){}},overdrive:{purify(n){events.push(['purify',n]);}},
    });
    game.fx.disc=()=>{};
    if(review) {
      game.fx.team=new TeamMotion(game);
      game.fx.team.begin(cast);
    }
    const party=Object.assign(Object.create(Party.prototype),{
      g:game,heroes:game.party.heroes,
      dealDamage:(f,dmg,o)=>events.push([f.id,dmg,o.knock,o.stun]),
      heal:(who,n)=>events.push([who.id,n]),
    });
    party.finishUlt(cast);
    if(ult.params.len)assert.deepEqual(events.filter(e=>typeof e[0]==='number').map(e=>e[0]),[0,3]);
    return [events,party.heroes.map(h=>h.dot)];
  }
  for(const ult of pairs)for(const reverse of [false,true])
    assert.deepEqual(run(ult,true,reverse),run(ult,false,reverse));
});

test('Screen ribbons follow both projectile teams and real dash samples, then disappear',()=>{
  const {game,hero}=setup();
  const team=new TeamMotion(game);
  const mat=team.lines.mesh.material;
  assert.equal(mat.blending,THREE.CustomBlending);
  assert.equal(mat.blendSrc,THREE.OneFactor);
  assert.equal(mat.blendDst,THREE.OneMinusSrcColorFactor);
  assert.equal(mat.premultipliedAlpha,true);
  assert.equal(mat.depthWrite,false);
  const enemy={team:'foe',r:.2}, fox={team:'hero',hero:{id:'baizhi'},r:.2};
  game.projectiles={list:[enemy,fox]};
  game.party.dash={h:hero,dir:hero.face};
  const foe={state:'dash',targets:[]};
  game.foes=[foe];
  for(let i=0;i<6;i++) {
    for(const o of [enemy,fox,hero,foe]){o.x=.2*i;o.z=.02*i*i;}
    team.update(hero,1/30);
  }
  assert.equal(team.lines.n,6*5*3);
  const data=team.lines.data.array;
  assert(data[3]>data[4]);
  assert(data[15*9+3]<data[15*9+4]);
  assert(Math.abs((data[3*9+2]+data[5*9+2])/2-.32)<1e-5);
  game.projectiles.list=[];game.party.dash=null;foe.state='recover';
  team.update(hero,1/30);
  assert.equal(team.lines.n,0);
});

test('enemy swings survive a player cast, expire and clear in reduced motion',()=>{
  const {game,hero,cast}=setup();
  const team=new TeamMotion(game);
  for(const shape of [{shape:'circle',r:2},{shape:'ring',rIn:2,rOut:4},{shape:'cone',arc:110,r:3},
    {shape:'rect',len:5,w:1},{shape:'trail',len:4,w:2}]){
    assert(team.enemyStrike(hero,hero.face,shape,true));
  }
  team.begin(cast);
  team.update(hero,.04);
  assert.equal(team.arcs.length,5);
  assert(team.lines.data.array.slice(0,team.lines.n*9).every(Number.isFinite));
  game.party.cast=null;
  team.update(hero,.4);
  assert.equal(team.lines.n,0);
  team.enemyStrike(hero,hero.face,{shape:'circle',r:3},false);
  game.reduceMotion=true;
  team.update(hero,.02);
  assert.equal(team.arcs.length,0);
  assert.equal(team.lines.mesh.visible,false);
});

test('chain hops, thunder stomp and fire skills share the Screen batch, including rapid recasts',()=>{
  const {game,hero}=setup();
  const team=new TeamMotion(game);
  for(let i=0;i<6;i++)assert(team.lightning({x:i,z:2},{x:i+1,z:3},i));
  for(const kind of ['stomp','spin_aoe','dash_burst'])assert(team.shock(hero,3,kind));
  team.update(hero,.03);
  assert.equal(team.links.filter(l=>l.age>0).length,1);
  for(let i=0;i<20;i++) {
    team.update(hero,1/30);
    assert(team.lines.n<4096);
    assert(team.lines.data.array.slice(0,team.lines.n*9).every(Number.isFinite));
  }
  assert.equal(team.lines.n,0);
  game.reduceMotion=true;
  assert.equal(team.lightning(hero,hero,0),false);
  assert.equal(team.shock(hero,2,'stomp'),false);
});
