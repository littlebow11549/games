import assert from 'node:assert/strict';
import {ROSTER, createState, getMaxTrainingQuote, prepareMaxTraining} from '../js/model.js';
import {characterPower, squadPower, healingSkills} from '../js/party-power.js';

const copyThreshold = [0,2,3,4,6,8,10];
for (const level of [1,20,60,200]) {
  const view=createState(true);
  view.party=[];
  view.training=Object.fromEntries(ROSTER.map(hero=>[hero.id,{level,xp:0}]));
  for (const hero of ROSTER) {
    const scores=copyThreshold.map(copies=>{
      view.recruitCopies={[hero.id]:copies};
      return characterPower(view,hero.id).score;
    });
    assert(scores.every((score,i)=>Number.isSafeInteger(score) && (!i || score>scores[i-1])),hero.id);
  }
}
const anchor=createState(true);
anchor.recruitCopies={bear:8,frostbear:2}; // 5th and 1st duplicates after the initial copy.
assert(Math.abs(characterPower(anchor,'bear').score-characterPower(anchor,'frostbear').score)<=2);
assert.deepEqual(ROSTER.filter(hero=>healingSkills(hero).length>0).map(hero=>hero.id),['medic','kuroha','selevna','moss-herb','wax-mender','tea-steam','rain-cantor','dawn-suture','spring-crown']);

let view=createState();
const original=JSON.stringify(view);
assert.equal(characterPower(view,'frostbear'), null);
const baseline=squadPower(view);
assert.equal(baseline,view.party.reduce((sum,hero)=>sum+characterPower(view,hero.id).score,0));
assert.equal(JSON.stringify(view),original);
view.party[0].hp=1;
view.shield=20;
view.party[0].ward=5;
assert.equal(squadPower(view),baseline); // No changes from temporary battle state.
view.coins=25;
view=prepareMaxTraining(view,getMaxTrainingQuote(view,'bear')).next;
assert(squadPower(view)>baseline);
assert.equal(view.coins,10);
const trained=squadPower(view);
view.gearCounts={'plume-beret':1};
view.equippedGear={head:{bear:'plume-beret:1'}};
assert.equal(squadPower(view)-trained,24);
const equipped=squadPower(view);
const reserveScore=characterPower(view,'runner').score;
view.training.runner={level:20,xp:0};
assert.equal(squadPower(view),equipped);
assert(characterPower(view,'runner').score>reserveScore);
console.log('PASS: '+ROSTER.length+' progression curves; same-level guard benchmark; healer source; immutable power; temporary-state neutral; training, gear, and reserve.');
