import assert from 'node:assert/strict';
import {act, advance, createState, getTrainingQuote} from '../js/model.js';
import {GEAR, GEAR_SLOTS, getGearStock, grantDungeonGear, gearBonus} from '../js/equipment.js';
import {getArmory} from '../js/arsenal.js';
import {renderArmory} from '../js/arsenal-ui.js';

const equip = (state,gearId,heroId) => act(state,'equipGear',{gearId,heroId});
const stock = (state,id) => getGearStock(state).find(row => row.id === id);
const old = createState();
const saved = structuredClone(old);
assert.equal(equip(old,'courier-cap:1','pot').ok,false);
assert.deepEqual(old,saved);
assert.match(renderArmory(old),/data-armory-hero/);

const view = {...old, weaponCounts:{'trail-knife':1}, equippedWeapons:{pot:'trail-knife:1'}};
assert.ok(act(view,'claimGearKit').ok);
assert.equal(act(view,'claimGearKit').ok,false);
assert.equal(getArmory(view)[0].freeCount,1);
assert.equal(view.equippedWeapons.pot,'trail-knife:1');
for (const row of getGearStock(view)) assert.ok(equip(view,row.freeId,'pot').ok);
const equippedPanel = renderArmory(view,'pot');
assert.match(equippedPanel,/裝備 6 \/ 6 件/);
assert.equal((equippedPanel.match(/data-kit-slot=/g)||[]).length,6);
assert.match(equippedPanel,/data-equip-weapon="trail-knife:1"/);
assert.match(renderArmory(view,'bear'),/裝備 0 \/ 6 件/);
assert.equal(gearBonus(view,'pot','guard'),4);
assert.equal(getTrainingQuote(view,'pot').attack,getTrainingQuote(old,'pot').attack+5);

const snapshot = structuredClone(view);
for (const id of ['bad', 'courier-cap:0','courier-cap:01','courier-cap:2','courier-cap:1:2',null]) {
  assert.equal(equip(view,id,'pot').ok,false);
}
for (const hero of ['queen','selevna','missing',undefined]) assert.equal(equip(view,'courier-cap:1',hero).ok,false);
assert.equal(equip(view,'courier-cap:1','pot').ok,false);
for (const index of [-1,10,1.2]) assert.equal(grantDungeonGear(view,index,1),null);
assert.equal(grantDungeonGear(view,0,0),null);
assert.deepEqual(view,snapshot);

for (let i=0;i<GEAR_SLOTS.length;i++) {
  assert.equal(grantDungeonGear(view,i,2),GEAR[i+5]);
  assert.equal(grantDungeonGear(view,i,3),GEAR[i]);
}
const outerDrops = createState();
for(let i=5;i<10;i++) {
  assert.equal(grantDungeonGear(outerDrops,i,1),GEAR[i]);
  assert.equal(grantDungeonGear(outerDrops,i,2),GEAR[i-5]);
}
assert.ok(equip(view,'plume-beret:1','pot').ok);
assert.equal(stock(view,'courier-cap').freeCount,2);
assert.ok(equip(view,'courier-cap:2','runner').ok);
assert.ok(equip(view,'plume-beret:1','runner').ok);
assert.equal(stock(view,'plume-beret').freeCount,0);
assert.equal(view.equippedGear.head.pot,undefined);
assert.ok(equip(view,'plume-beret:1','').ok);
assert.equal(stock(view,'plume-beret').freeCount,1);
assert.equal(stock(view,'courier-cap').freeCount,2);
assert.deepEqual(getGearStock(JSON.parse(JSON.stringify(view))),getGearStock(view));

for (const block of [{phase:'battle'},{readOnly:true}]) {
  const locked = {...view,...block}, before = structuredClone(locked);
  assert.equal(equip(locked,'courier-cap:1','bear').ok,false);
  assert.deepEqual(locked,before);
}

function battle(state) {
  state.distance=100;
  advance(state,0.05);
  assert.equal(state.phase,'battle');
  for (const member of state.party) {
    member.hold=true;
    member.attackTimer=100;
    if (member.id!=='pot') member.hp=0;
  }
  state.party[0].attackTimer=0;
  state.enemy.attackTimer=0;
  advance(state,.05);
  return {hp:state.party[0].hp,enemy:state.enemy.hp};
}
for (let stage=3;stage<=30;stage+=3) {
  const road={...createState(),stage,distance:stage*100};
  advance(road,.05);
  road.enemy.hp=1;
  road.party[0].attackTimer=0;
  advance(road,.05);
  const expected=GEAR[stage/3-1];
  assert.equal(road.lastEvent.gearDrop.id,expected.id);
  assert.equal(road.gearCounts[expected.id],1);
}

const a=battle(structuredClone(snapshot)), b=battle(createState());
assert.equal(a.hp-b.hp,4);
assert.equal(b.enemy-a.enemy,5);
console.log('PASS: six equipped slots, live save integration, legacy weapon ownership, one-time kit, ten dungeon drops, copy transfers/replacements, save round-trip, action locks and battle damage.');
