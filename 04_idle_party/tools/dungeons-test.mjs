import assert from 'node:assert/strict';
import {DUNGEONS, getDungeon, getWorldDungeon, restoreWorldRoute} from '../js/dungeons.js';
import {act, advance, createState, settleOffline} from '../js/model.js';

const bossNames = ['銅角遺衛','沉鐘潮鰩','鉚甲礦蠍','空鳴繭母','蝕星天儀','鏡沼鷺王','熔心窯偶','斷索風隼','沉月鐘靈','朝暉門衛'];
assert.deepEqual(DUNGEONS.map(d => d.bossName), bossNames);
for (let stage = 1; stage <= 61; stage++) {
  const d = getDungeon(stage);
  assert.equal(d.index, Math.floor((stage-1)/3) % 10);
  assert.equal(d.cycle, Math.ceil(stage/30));
  assert.equal(d.stageInDungeon, (stage-1)%3 + 1);
}
assert.equal(getDungeon(NaN).index, 0);
assert.equal(act(createState(), 'visitDungeon', {index:3}).ok, false);
assert.equal(act(createState(true), 'visitDungeon', {index:10}).ok, false);
function practice(index) {
  const state = createState(true);
  assert.ok(act(state,'visitDungeon',{index}).ok);
  assert.equal(state.enemy.name,bossNames[index]);
  assert.equal(state.bestDistance,0);
  assert.equal(state.tickets,10);
  return state;
}
function advanceUntil(state, predicate) {
  for (let i=0; i<3000 && !predicate(); i++) advance(state,0.05);
  assert.ok(predicate());
}
function tapPrimarySkills(state) {
  for (const hero of state.party) {
    if (state.phase !== 'battle') break;
    if (hero.hp <= 0 || hero.cd > 0) continue;
    if (hero.id === 'medic' && !state.party.some(h => h.hp > 0 && h.hp < h.maxHp*0.9)) continue;
    assert.ok(act(state,'cast',{slot:hero.slot}).ok);
  }
}
for (let i=0; i<10; i++) {
  const state = practice(i);
  const releases = new Set();
  advanceUntil(state, () => {
    for (const e of state.events) if (e.type === 'heavy') releases.add(e.text);
    // Jumping to a practice boss leaves initial mileage intact. Tap skills manually.
    tapPrimarySkills(state);
    return state.phase !== 'battle';
  });
  assert.equal(state.phase,'march',bossNames[i] + ' should be beatable by a review team');
  assert.equal(state.bestDistance,(i+1)*300);
  assert.ok(releases.size >= (i===4 ? 2 : 1));
  assert.equal(state.lastEvent.regionClear,DUNGEONS[i].id);
  assert.ok(state.lastEvent.gearDrop);
  assert.deepEqual(state.worldRoute.cleared,[DUNGEONS[i].id]);
  if (i===9) { assert.equal(getDungeon(state.stage).cycle,2); assert.equal(state.stage,31); }
}
const mine = practice(2), guard = mine.party[1];
for (const h of mine.party) { h.hold=true; h.attackTimer=20; }
guard.attackTimer=0;
const before = mine.enemy.hp;
advance(mine,0.05);
assert.equal(before-mine.enemy.hp, Math.round((guard.attack+guard.level)*0.5));
const after = mine.enemy.hp;
act(mine,'cast',{slot:1});
assert.equal(after-mine.enemy.hp, guard.attack*2 + guard.level*3);
const well = createState(true);
assert.ok(act(well,'swap',{slot:2,id:'nilo'}).ok);
act(well,'visitDungeon',{index:3});
advanceUntil(well,()=>well.enemy.windup>0);
assert.equal(well.enemy.targetRow,'self');
act(well,'cast',{slot:2});
assert.equal(well.enemy.windup,0);
const old = practice(1);
delete old.enemy.mechanic; delete old.enemy.completedCasts; delete old.enemy.targetRow;
old.enemy.name='銅角遺衛';
advance(old,0.05);
assert.equal(old.enemy.name,'沉鐘潮鰩');
assert.equal(old.enemy.targetRow,'back');
for(const h of old.party) h.hp=1;
old.enemy.hp=999999;
advanceUntil(old,()=>old.phase==='defeat');
act(old,'retry');
assert.equal(old.stage,6);
assert.equal(old.bestDistance,0);

// Walk the whole first circuit on a normal save. Train only at already-cleared
// milestones if the party retreats, then retry through the player's action.
const expedition = createState();
const initialTeam = expedition.party.map(h=>h.id);
let now = Date.UTC(2026,11,1), rests = 0;
for (let i=0; i<125000 && expedition.stage<31; i++) {
  if (expedition.phase==='battle' && expedition.bestDistance<200) tapPrimarySkills(expedition);
  if (expedition.phase==='defeat') {
    assert.ok(++rests<=8,'starting party should clear the first circuit with offline training');
    expedition.savedAt=now;
    now+=8*3600000;
    settleOffline(expedition,now);
    assert.ok(act(expedition,'retry').ok);
  }
  advance(expedition,0.05);
}
assert.deepEqual(expedition.party.map(h=>h.id),initialTeam);
assert.equal(expedition.bestDistance,3000);
assert.equal(expedition.stage,31);
assert.equal(expedition.tickets,30);
assert.deepEqual(expedition.worldRoute.cleared,DUNGEONS.map(d=>d.id));
console.log('PASS: all 10 practice bosses, manual counters, legacy battles, dev access, full normal first circuit with starting team and ' + rests + ' offline rest(s)');

// Review a R3 save in the second old circuit with a partially damaged old boss.
const migrated = practice(0);
Object.assign(migrated,{dev:false,stage:18,distance:1800,bestDistance:1700,coins:222,tickets:8});
delete migrated.worldRoute;
migrated.enemy.hp=21;
const beforeMigration=structuredClone(migrated);
restoreWorldRoute(migrated);
assert.equal(getWorldDungeon(migrated).id,'mist-pass');
assert.equal(getWorldDungeon(migrated).cycle,2);
assert.deepEqual(migrated.worldRoute.cleared,DUNGEONS.slice(0,5).map(x=>x.id));
const {worldRoute, ...kept} = migrated;
assert.deepEqual(kept,beforeMigration);
assert.deepEqual(restoreWorldRoute(structuredClone(migrated)),migrated);
migrated.enemy.hp=1;
advanceUntil(migrated,()=>migrated.phase==='march');
assert.equal(migrated.tickets,9);
assert.equal(migrated.lastEvent.regionClear,undefined);
migrated.stage=33;
assert.equal(getWorldDungeon(migrated).id,'glass-marsh');
assert.equal(getWorldDungeon(migrated).cycle,2);
migrated.stage=31;
assert.equal(getWorldDungeon(migrated).stageInDungeon,1);

// Each new boss really selects its target, timing, armor or healing effect.
function exposeCast(index, partyHp=9000) {
  const state=practice(index);
  for(const hero of state.party) {
    hero.hold=true;hero.attackTimer=20;hero.hp=partyHp;hero.maxHp=partyHp;
  }
  state.enemy.hp=Math.ceil(state.enemy.maxHp*.40);
  state.enemy.attackTimer=100;
  state.enemy.windup=.01;
  return state;
}
const marsh=exposeCast(5);
advance(marsh,.05);
assert.equal(marsh.enemy.targetRow,'back');
assert.ok(marsh.party[2].attackTimer>21 && marsh.party[0].attackTimer<20);

const kiln=exposeCast(6);
const testHit=kiln.party[1];
function strike(windup) {
  kiln.enemy.windup=windup;testHit.attackTimer=0;
  const hp=kiln.enemy.hp;
  advance(kiln,.05);
  return hp-kiln.enemy.hp;
}
const closed=strike(0), opened=strike(1);
assert.ok(opened >= closed*2-1);

for(const [index,sequence] of [[7,['back','front','back']],[8,['self','back','self']],[9,['front','back','self','front']]]) {
  const state=exposeCast(index);
  for (const target of sequence){
    const enemy=state.enemy;
    assert.equal(enemy.targetRow,target);
    const before=enemy.hp;
    enemy.windup=.01;
    advance(state,.05);
    if(target==='self')assert.ok(enemy.hp>before);
    if(index===7 && target==='back')assert.equal(enemy.heavyTimer,3);
  }
}
console.log('PASS: historical 15-stage R3 circuit migration and idempotence; five new boss mechanics and all first-clear IDs.');
