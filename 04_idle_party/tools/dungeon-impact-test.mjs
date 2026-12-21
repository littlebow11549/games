import test from 'node:test';
import assert from 'node:assert/strict';
import {dungeonImpact} from '../js/dungeon-impact.js';

function fight(seq, enemyHp, frontHp=100) {
  return {seq,party:[frontHp,100,100,100].map(hp=>({hp})),enemy:{hp:enemyHp}};
}
function labels(impact,now,reduced=false) {
  const seen=[];
  const context={save(){},restore(){},strokeText(){},fillText(...args){seen.push(args);}};
  impact.draw(context,Array(4).fill([80,120]),[250,125],320,180,now,reduced);
  return seen;
}

test('A confirmed hit lands once, accounts for overkill and fades after combat',()=>{
  const impact=dungeonImpact();
  assert.equal(impact.update(fight(0,60),0,false).approach,1);
  const lethal={...fight(1,-30,93),finishAt:1,won:true};
  impact.update(lethal,1,false);
  assert.ok(impact.update(lethal,1.28,false).recoil(4)>0);
  assert.ok(impact.update(lethal,1.50,false).fall>0);
  assert.deepEqual(labels(impact,1.50).map(([t])=>t),['−7','−60']);
  assert.equal(impact.update(lethal,2,false).fall,1);
  assert.deepEqual(labels(impact,2),[]);
  assert.equal(lethal.enemy.hp,-30);
});

test('Reduced motion keeps four separate damage labels without moving actors',()=>{
  const impact=dungeonImpact();
  for(let i=0;i<=4;i++) {
    const motion=impact.update(fight(i,100-i*10),i*.1,true);
    assert.equal(motion.approach,0);
    assert.equal(motion.recoil(4),0);
  }
  const hits=labels(impact,.41,true);
  assert.equal(new Set(hits.map(h=>h.join('/'))).size,4);
  const lost=impact.update({...fight(5,60),finishAt:.5,won:false},1,true);
  assert.equal(lost.fall,0);
});
