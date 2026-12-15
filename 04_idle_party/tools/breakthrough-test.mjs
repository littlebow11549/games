import assert from 'node:assert/strict';
import {act, advance, createState, getTrainingQuote, normalizeTraining, ROSTER, settleOffline} from '../js/model.js';
import {drawStarLabel, getBreakthrough, renderBreakthrough} from '../js/breakthrough.js';
import {renderDrawResults} from '../js/shop-ui.js';

const hero = ROSTER.find(h => h.id === 'pot');
const alwaysFirst = () => 0;
const state = createState();
state.tickets = 11;
state.stones = 160;
assert.deepEqual([getBreakthrough(state,hero).stars,getBreakthrough(state,hero).copies],[1,0]);
const draws = [];
for (let index = 1; index <= 11; index++) {
  if (index === 10) {
    const featured=act(state,'bannerDraw',{kind:'featured',count:1},alwaysFirst);
    draws.push(featured.results[0]);
  } else {
    // The permanent pool's tenth pull has its own SSR guarantee.
    if (index === 11) {
      const guarantee = act(state,'draw',{},alwaysFirst);
      assert.equal(guarantee.hero.rarity,'SSR');
      assert.equal(guarantee.breakthrough.copies,1);
    }
    draws.push(act(state,'draw',{},alwaysFirst));
  }
}
assert.deepEqual(draws.map(d=>d.breakthrough.stars),[1,2,3,4,4,5,5,6,6,7,7]);
assert.deepEqual(draws.map(d=>d.breakthrough.copies),[1,2,3,4,5,6,7,8,9,10,11]);
assert.equal(draws[9].breakthrough.unlocked,'引路星');
assert.equal(draws[10].breakthrough.unlocked,null);
assert.equal(state.coins,12*20);
for (const id of ['queen','selevna']) {
  const limited = ROSTER.find(profile => profile.id === id);
  const trial = createState();
  assert.equal(getBreakthrough(trial,limited).stars,0);
  trial.owned.push(id);
  assert.equal(getBreakthrough(trial,limited).stars,1);
}
assert.equal(getBreakthrough(state,hero).passives.length,6);
assert.match(renderBreakthrough(state,hero),/7 星 · 滿突/);
assert.match(renderDrawResults({ok:true,results:[draws[9]]}),/突破 7 星 · 引路星/);
assert.equal(drawStarLabel(draws[10].breakthrough),'7 星滿突');
const ten=createState();
ten.stones=1600;
const batch=act(ten,'stoneDraw',{count:10},alwaysFirst);
assert.deepEqual(batch.results.slice(0,9).map(d=>d.breakthrough.copies),[1,2,3,4,5,6,7,8,9]);
assert.equal(batch.results.at(-1).hero.rarity,'SSR');
assert.match(renderDrawResults(batch),/突破 6 星 · 調息/);
const old=createState();
old.drawHistory=[{id:'pot',currency:'ticket'}, {id:'pot',currency:'featured'}, {id:'queen',currency:'featured'}, {id:'selevna',currency:'featured'}, {id:'unknown'}];
old.bannerHistory={featured:{names:['陶阿圓']}};
normalizeTraining(old);
assert.deepEqual(old.recruitCopies,{pot:2,queen:1,selevna:1});
assert.deepEqual(normalizeTraining(JSON.parse(JSON.stringify(old))).recruitCopies,{pot:2,queen:1,selevna:1});
const live=createState();
live.tickets=1;
assert.deepEqual(act(live,'draw',{},alwaysFirst).breakthrough,{stars:1,copies:1,unlocked:null});
assert.equal(live.recruitCopies.pot,1);
assert.match(renderBreakthrough(live,hero),/1 星/);
assert.equal(getTrainingQuote(state,hero.id).attack,getTrainingQuote(live,hero.id).attack+2);

function fight(copies) {
  const s=createState(true);
  s.recruitCopies={pot:copies};
  act(s,'skipElite');
  s.party.forEach(h => { h.hold=true; h.attackTimer=100; });
  s.party[0].attackTimer=0;
  return s;
}
const first=fight(1), max=fight(10);
advance(first,0.05);
advance(max,0.05);
assert.equal(first.enemy.hp-max.enemy.hp,2);
assert.equal(max.party[0].attackTimer,first.party[0].attackTimer*0.92);
for (const s of [first,max]) {
  s.enemy.windup=0.01; s.enemy.targetRow='front';
  advance(s,0.05);
  act(s,'cast',{slot:0});
}
assert.equal(first.party[0].hp,hero.baseHp-52);
assert.equal(max.party[0].hp,hero.baseHp-48);
assert.equal(first.party[0].cd-max.party[0].cd,1);
for (const s of [first,max]) {
  s.bestDistance=100; s.savedAt=1000; s.coins=0;
  settleOffline(s,3601000);
}
assert.deepEqual([first.offline.heroes[0].xpGained, first.coins], [20,60]);
assert.deepEqual([max.offline.heroes[0].xpGained,max.coins], [23,66]);
assert.equal(max.offline.heroes[1].xpGained,20);
const idle=createState();
idle.bestDistance=100; idle.phase='defeat'; idle.recruitCopies={pot:3};
for (let i=0;i<1800;i++) advance(idle,2);
assert.equal(idle.party[0].xp,8);
assert.equal(idle.party[1].xp,5);
const veteran=createState();
veteran.training.runner={level:250,xp:0};
const quote=getTrainingQuote(veteran,'runner');
veteran.coins=quote.cost;
assert.equal(act(veteran,'train',getTrainingQuote(veteran,'runner')).ok,true);
assert.equal(veteran.training.runner.level,251);
console.log('PASS: 10 copies, 7 stars, 6 cumulative passives, both banners, legacy receipts, battle, offline and Lv.251');
