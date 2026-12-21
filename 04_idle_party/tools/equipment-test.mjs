import assert from 'node:assert/strict';
import {act, advance, createState, getTrainingQuote, normalizeTraining} from '../js/model.js';
import {GEAR, GEAR_SLOTS, getGearStock, grantDungeonGear, gearBonus} from '../js/equipment.js';
import {getArmory, grantWeaponDrop, WEAPON_LIST} from '../js/arsenal.js';
import {renderArmory} from '../js/arsenal-ui.js';

const dutyHeroes = {guard:['pot','forge-tortoise'],attack:['runner','flare-skater'],heal:['medic','rain-cantor'],control:['flag','moth-signal']};
const allItems = [...WEAPON_LIST,...GEAR];
const isWeapon = item => WEAPON_LIST.includes(item);
const countsKey = item => isWeapon(item) ? 'weaponCounts' : 'gearCounts';
const copy = item => item.id+':1';
const slotOwner = (state, item) => isWeapon(item) ? state.equippedWeapons : state.equippedGear?.[item.slot];
const inventory = (state,item) => (isWeapon(item) ? getArmory(state) : getGearStock(state)).find(row=>row.id===item.id);
function equip(state,item,key,heroId) {
  return isWeapon(item) ? act(state,'equipWeapon',{weaponId:key,heroId}) : act(state,'equipGear',{gearId:key,heroId});
}
function failsWithoutChange(state,action) {
  const before=structuredClone(state);
  assert.equal(action().ok,false);
  assert.deepEqual(state,before);
}

// Exercise each supported and unsupported pairing through the game command.
for(const item of allItems) {
  assert.ok(['guard','attack','heal','control','all'].includes(item.duty),item.id);
  for(const [duty,[one,two]] of Object.entries(dutyHeroes)) {
    const state=createState(true);
    state[countsKey(item)]={[item.id]:1};
    if(item.duty!=='all' && item.duty!==duty) {
      failsWithoutChange(state,()=>equip(state,item,copy(item),one));
      continue;
    }
    assert.ok(equip(state,item,copy(item),one).ok,item.id+' → '+one);
    assert.equal(inventory(state,item).freeCount,0);
    const invalidHero=Object.entries(dutyHeroes).find(([key])=>key!==duty)?.[1][0];
    if(item.duty!=='all') failsWithoutChange(state,()=>equip(state,item,copy(item),invalidHero));
    assert.ok(equip(state,item,copy(item),two).ok,item.id+' → '+two);
    assert.equal(slotOwner(state,item)[one],undefined);
    assert.equal(slotOwner(state,item)[two],copy(item));
    assert.equal(inventory(state,item).freeCount,0);
    failsWithoutChange(state,()=>equip(state,item,item.id+':2',one));
    for(const key of ['','bad',item.id+':0',item.id+':01',item.id+':1:2']) {
      failsWithoutChange(state,()=>equip(state,item,key,one));
    }
    assert.ok(equip(state,item,copy(item),'').ok);
    assert.equal(inventory(state,item).freeCount,1);
  }
}

const universal=WEAPON_LIST.find(item=>item.rarity==='RAINBOW');
const everyHero=createState(true);
everyHero.weaponCounts={[universal.id]:1};
for(const heroId of everyHero.owned) {
  assert.ok(equip(everyHero,universal,copy(universal),heroId).ok,heroId);
  assert.deepEqual(everyHero.equippedWeapons,{[heroId]:copy(universal)});
}

const allAuto=createState(true);
for(const item of allItems) {
  allAuto[countsKey(item)]??={};
  allAuto[countsKey(item)][item.id]=1;
}
const starters=Object.values(dutyHeroes).map(([hero])=>hero);
assert.ok(act(allAuto,'autoEquip',{heroIds:starters}).ok);
for(const [duty,[hero]] of Object.entries(dutyHeroes)) {
  for(const slot of ['weapon',...GEAR_SLOTS.map(slot=>slot.id)]) {
    const key=(slot==='weapon'?allAuto.equippedWeapons:allAuto.equippedGear[slot])[hero];
    const item=allItems.find(item=>key?.startsWith(item.id+':'));
    assert.ok(item && (item.duty===duty || item.duty==='all'),hero+' '+slot);
  }
  assert.match(renderArmory(allAuto,hero),/6\s*\/\s*6/);
}
assert.equal(new Set(Object.values(allAuto.equippedWeapons)).size,4);
for(const slot of GEAR_SLOTS) assert.equal(new Set(Object.values(allAuto.equippedGear[slot.id])).size,4);
const autoPersisted=normalizeTraining(JSON.parse(JSON.stringify(allAuto)));
assert.deepEqual(getArmory(autoPersisted),getArmory(allAuto));
assert.deepEqual(getGearStock(autoPersisted),getGearStock(allAuto));
assert.equal(act(autoPersisted,'autoEquip',{heroIds:starters}).ok,false);

// A v1 snapshot had no duty restrictions. Carry original stacks, owner, and battle stats.
const legacy=createState();
legacy.weaponCounts={'copper-lance':2};
legacy.equippedWeapons={pot:'copper-lance:2'};
const oldIds=['courier-cap','wayfarer-cape','brass-glove','trail-boots','trail-compass'];
legacy.gearCounts=Object.fromEntries(oldIds.map(id=>[id,2]));
legacy.equippedGear=Object.fromEntries(oldIds.map(id=>[GEAR.find(item=>item.id===id).slot,{pot:id+':2'}]));
const restored=normalizeTraining(JSON.parse(JSON.stringify(legacy)));
assert.deepEqual(restored.weaponCounts,legacy.weaponCounts);
assert.deepEqual(restored.gearCounts,legacy.gearCounts);
assert.deepEqual(restored.equippedWeapons,legacy.equippedWeapons);
assert.deepEqual(restored.equippedGear,legacy.equippedGear);
assert.ok([...getGearStock(restored),...getArmory(restored)].every(row=>row.count===2 && row.freeCount===1));
assert.match(renderArmory(restored,'pot'),/6\s*\/\s*6/);
assert.equal(gearBonus(restored,'pot','guard'),4);
assert.equal(getTrainingQuote(restored,'pot').attack,getTrainingQuote(createState(),'pot').attack+10);
const grandfathered=allItems.filter(item=>slotOwner(restored,item)?.pot===item.id+':2' && item.duty!=='guard' && item.duty!=='all');
assert.ok(grandfathered.length);
const held=structuredClone(restored);
act(held,'autoEquip',{heroIds:['pot']});
for(const item of grandfathered) {
  assert.equal(slotOwner(held,item).pot,item.id+':2');
  assert.ok(equip(held,item,item.id+':2','').ok);
  failsWithoutChange(held,()=>equip(held,item,item.id+':2','pot'));
}
// Accessories that were legal to wear before duties existed are grandfathered as well.
const olderHealer=createState();
olderHealer.gearCounts={'crystal-ward':2,'courier-cap':4};
olderHealer.equippedGear={charm:{medic:'crystal-ward:2'},head:{flag:'courier-cap:3'}};
const mixed=normalizeTraining(JSON.parse(JSON.stringify(olderHealer)));
const oldGear=structuredClone(mixed.equippedGear);
assert.equal(gearBonus(mixed,'medic','guard'),3);
assert.equal(gearBonus(mixed,'flag','attack'),1);
act(mixed,'autoEquip',{heroIds:['medic','flag','pot','runner']});
assert.equal(mixed.equippedGear.charm.medic,oldGear.charm.medic);
assert.equal(mixed.equippedGear.head.flag,oldGear.head.flag);
const charm=GEAR.find(item=>item.id==='crystal-ward');
assert.ok(equip(mixed,charm,'crystal-ward:2','').ok);
failsWithoutChange(mixed,()=>equip(mixed,charm,'crystal-ward:2','medic'));
assert.ok(equip(mixed,charm,'crystal-ward:2','runner').ok);
for(const block of [{phase:'battle'},{readOnly:true}]) {
  const locked={...restored,...block};
  failsWithoutChange(locked,()=>equip(locked,WEAPON_LIST.find(i=>i.id==='copper-lance'),'copper-lance:2',''));
}
function battle(state) {
  state.distance=100;
  advance(state,0.05);
  assert.equal(state.phase,'battle');
  for (const member of state.party) {
    member.hold=true;member.attackTimer=100;
    if (member.id!=='pot') member.hp=0;
  }
  state.party[0].attackTimer=0;
  state.enemy.attackTimer=0;
  advance(state,.05);
  return {hp:state.party[0].hp,enemy:state.enemy.hp};
}
const armed=battle(structuredClone(restored)),bare=battle(createState());
assert.equal(armed.hp-bare.hp,4);
assert.equal(bare.enemy-armed.enemy,10);

// Every drop source grants the copy it advertises; the starter kit alone fills the guard's six slots.
const newbie=createState();
assert.ok(act(newbie,'claimGearKit').ok);
failsWithoutChange(newbie,()=>act(newbie,'claimGearKit'));
assert.ok(act(newbie,'autoEquip',{heroIds:['pot']}).ok);
assert.match(renderArmory(newbie,'pot'),/6\s*\/\s*6/);
const gallery=createState();
for(const index of [-1,10,1.2]) assert.equal(grantDungeonGear(gallery,index,1),null);
assert.equal(grantDungeonGear(gallery,0,0),null);
const collected=new Set();
for(let index=0;index<10;index++) {
  for(let clear=1;clear<=20;clear++) {
    const item=grantDungeonGear(gallery,index,clear);
    assert.ok(GEAR.includes(item) && gallery.gearCounts[item.id]>0);
    collected.add(item.id);
  }
  const stage=(index+1)*3;
  const run={...createState(),stage,distance:stage*100};
  advance(run,.05);
  run.enemy.hp=1;run.party[0].attackTimer=0;
  advance(run,.05);
  assert.equal(run.lastEvent.gearDrop.id,grantDungeonGear(createState(),index,1).id);
  assert.equal(run.gearCounts[run.lastEvent.gearDrop.id],1);
}
assert.deepEqual(collected,new Set(GEAR.map(item=>item.id)));
for(const [elite,tierRoll,expected] of [[false,.1,'N'],[false,.9,'R'],[true,.1,'R'],[true,.9,'SR']]) {
  const duties=new Set();
  for(const selector of [.125,.375,.625,.875]) {
    const rolls=elite?[tierRoll,selector]:[.19,tierRoll,selector];
    const item=grantWeaponDrop(gallery,elite,()=>rolls.shift());
    assert.equal(item.rarity,expected);
    assert.ok(gallery.weaponCounts[item.id]>0);
    duties.add(item.duty);
  }
  assert.deepEqual(duties,new Set(Object.keys(dutyHeroes)));
}
console.log('PASS: four duties, single-copy ownership and transfers, six-slot auto loadouts, legacy inventory and battle bonuses, field and dungeon drops.');
