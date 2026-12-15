import assert from 'node:assert/strict';
import {createState,advance} from '../js/model.js';
import {sideCommand,tickSide} from '../js/side-expeditions.js';
for(const [type,route,coins] of [['boss',null,25],['supply',null,40],['explore','spring',20],['explore','vault',40]]) {
  const state=createState();state.preview=true;
  state.distance=41;
  const field=JSON.stringify([state.party,state.phase,state.distance,state.bestDistance,state.tickets,state.victories,state.stage]);
  assert.ok(sideCommand(state,'sideStart',{type}).ok);
  assert.equal(sideCommand(state,'sideStart',{type}).ok,false);
  let turns=0;
  for(;turns<1200 && state.sideRun.status!=='won';turns++) {
    if(state.sideRun.status==='choice') {assert.ok(sideCommand(state,'sideRoute',{route}).ok);continue;}
    for(let slot=0;slot<4 && state.sideRun.status==='battle';slot++) {
      for(const skillId of ['primary','secondary','ultimate'])sideCommand(state,'sideCast',{slot,skillId});
    }
    tickSide(state,.1);
    assert.notEqual(state.sideRun.status,'defeat');
  }
  assert.equal(state.sideRun.status,'won');
  assert.equal(state.coins,coins);
  assert.equal(state.sideClears[type],1);
  assert.equal(Object.values(state.gearCounts).reduce((n,v)=>n+v,0),1);
  const reloaded=JSON.parse(JSON.stringify(state));
  tickSide(reloaded,2);
  assert.equal(reloaded.coins,coins);
  assert.ok(sideCommand(reloaded,'sideLeave').ok);
  assert.equal(JSON.stringify([reloaded.party,reloaded.phase,reloaded.distance,reloaded.bestDistance,reloaded.tickets,reloaded.victories,reloaded.stage]),field);
  advance(reloaded,.1);
  assert.ok(reloaded.distance>41);
}
const regular=createState();
assert.equal(sideCommand(regular,'sideStart',{type:'boss'}).ok,false);
regular.preview=true;
sideCommand(regular,'sideStart',{type:'boss'});
assert.equal(sideCommand(regular,'sideRoute',{route:'vault'}).ok,false);
assert.ok(sideCommand(regular,'sideLeave').ok);
assert.equal(regular.coins,0);
console.log('PASS: four routes, active skills, field isolation, cancellation, settlement, reload and resume.');
