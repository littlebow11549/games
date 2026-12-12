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
      assert.equal(lines.mesh.geometry.drawRange.count,3*lines.n-6);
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
