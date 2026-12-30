import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {ROSTER, MAX_HERO_LEVEL, act, advance, createAccountStart, getMaxTrainingQuote, prepareMaxTraining} from '../js/model.js';
import {addWeapon, getBannerInfo, WEAPON_LIST} from '../js/arsenal.js';
import {enforceBag} from '../js/bag.js';
import {getBreakthrough, recordRecruit} from '../js/breakthrough.js';
import {DIFFICULTIES, MAIN_DIFFICULTIES} from '../js/combat-difficulty.js';
import {dungeonDayStatus} from '../js/dungeon-daily.js';
import {skillModeFor} from '../js/hero-skills.js';
import {currentMainNode, mainCampaignStatus, mainStoryDistance} from '../js/main-route.js';
import {MATERIAL_STAGES, materialCommand, materialStatus, tickMaterial} from '../js/material-expeditions.js';
import {expeditions, sideCommand, tickSide} from '../js/side-expeditions.js';
import {getStoryProgress} from '../js/story.js';

const weaponId = 'prism-astrolabe';
const partyIds = ['frostbear','eclipse-bell','queen','spring-crown'];
const step = 0.05; // Same simulation quantum as a foreground game session.
const encounters = [];
const report = {scenario:'Lv300, ten copies / seven stars, four prism astrolabes, no armor or consumables',
  party:[], main:[], side:[], material:[]};

function ok(result, context) {
  assert.equal(result.ok, true, context + ' / ' + result.message);
}

function buildEndgameFixture() {
  let state = createAccountStart('SJ-0000000000000000');
  assert.equal(state.dev,false);
  assert.equal(state.bestDistance,0);
  assert.equal(state.stones,0);
  assert.equal(MAX_HERO_LEVEL,300);
  assert.deepEqual(ROSTER.filter(hero=>hero.rarity==='RAINBOW').map(hero=>hero.id).sort(),[...partyIds].sort());
  assert.equal(WEAPON_LIST.find(item=>item.id===weaponId).rarity,'RAINBOW');
  const featured = getBannerInfo('featured').targets.map(hero=>hero.id);
  for (const [slot,id] of partyIds.entries()) {
    const card = ROSTER.find(hero=>hero.id===id);
    // The ONLY fixture inputs are ownership/copies, four natural weapons and
    // exactly the training coins required. All progression and combat start empty.
    state.owned.push(id);
    for (let copy=0; copy<10; copy++) recordRecruit(state,card,ROSTER);
    const growth = getBreakthrough(state,card);
    assert.deepEqual([growth.copies,growth.stars],[10,7]);
    const cost = getMaxTrainingQuote({...state,coins:Number.MAX_SAFE_INTEGER},id).cost;
    state.coins += cost;
    const quote = getMaxTrainingQuote(state,id);
    assert.equal(quote.targetLevel,300);
    const training = prepareMaxTraining(state,quote);
    ok(training,'train '+id);
    state = training.next;
    ok(act(state,'swap',{slot,id}),'deploy '+id);
    assert.equal(addWeapon(state,weaponId).id,weaponId);
    const copyId = weaponId+':'+(slot+1);
    ok(act(state,'equipWeapon',{heroId:id,weaponId:copyId}),'equip '+id);
    assert.equal(state.equippedWeapons[id],copyId);
    assert.equal(state.party[slot].level,300);
    report.party.push({id,name:card.name,slot,level:300,copies:growth.copies,stars:growth.stars,
      hp:state.party[slot].maxHp,weapon:copyId,trainingCoins:cost,currentlyFeatured:featured.includes(id)});
  }
  assert.equal(state.coins,0);
  assert.deepEqual(state.equippedGear??{},{});
  assert.deepEqual(mainCampaignStatus(state).modes.map(mode=>mode.cleared),[0,0,0,0]);
  return state;
}

const state = buildEndgameFixture();
let autoAt = null;
function enableAutoWhenEarned() {
  if (autoAt!==null || state.bestDistance<200) return;
  autoAt=state.bestDistance;
  for (const hero of state.party) {
    ok(act(state,'skillMode',{slot:hero.slot,mode:'auto'}),'enable auto');
    assert.equal(skillModeFor(hero,state),'auto');
  }
}

function fightMainLevel(difficulty, index) {
  const node = currentMainNode(state);
  const label = difficulty+' '+node.code+' / #'+index;
  assert.equal(node.index,index,label);
  assert.equal(state.phase,'march',label);
  let ticks=0;
  let casts=0;
  let leastHp=1;
  let enemy=null;
  for (; ticks<240/step; ticks++) {
    const fromSeq=state.seq;
    advance(state,step);
    for (const event of state.events) if (event.seq>fromSeq && event.type==='cast') casts++;
    for (const hero of state.party) leastHp=Math.min(leastHp,hero.hp/hero.maxHp);
    assert.notEqual(state.phase,'defeat',label+' defeated');
    if (enemy===null && state.enemy) {
      enemy=state.enemy;
      assert.ok(enemy.hp===enemy.maxHp && enemy.hp>0,label+' spawn with full HP');
      assert.equal(enemy.difficulty,difficulty,label);
      assert.equal(enemy.elite,node.boss || node.elitePatrol || difficulty==='nightmare',label+' elite identity');
      assert.equal(enemy.name,node.name,label+' enemy identity');
    }
    if (enemy && state.phase==='march') {
      assert.ok(enemy.hp<=0,label+' enemy defeated by the production combat loop');
      assert.ok(currentMainNode(state).index===index+1,label+' advance exactly one node');
      enforceBag(state); // Field sessions pause if loot fills the bag.
      assert.ok(!state.bagFull,label+' bag still permits marching');
      enableAutoWhenEarned();
      const won = {index,code:node.code,enemy:enemy.name,enemyHp:enemy.maxHp,boss:node.boss,
        seconds:(ticks+1)*step,casts,leastHp};
      encounters.push([difficulty,index,node.code,enemy.name,enemy.maxHp,enemy.hp,won.seconds.toFixed(2),casts]);
      return won;
    }
  }
  assert.fail(label+' timed out after 240 in-game seconds');
}

function summarize(fights) {
  const last=fights.at(-1);
  return {first:fights[0].index,last:last.index,beaten:fights.length,bosses:fights.filter(f=>f.boss).length,
    seconds:+fights.reduce((sum,f)=>sum+f.seconds,0).toFixed(2),autoCasts:fights.reduce((sum,f)=>sum+f.casts,0),
    minimumPartyMemberHpPercent:+(100*Math.min(...fights.map(f=>f.leastHp))).toFixed(2),
    lastFight:{code:last.code,enemy:last.enemy,fullHp:last.enemyHp,seconds:+last.seconds.toFixed(2)}};
}

let firstStoryEnding=null;
assert.equal(act(state,'mainDifficulty',{difficulty:'nightmare'}).ok,false);
for (const {id} of MAIN_DIFFICULTIES) {
  ok(act(state,'mainDifficulty',{difficulty:id}),'enter '+id);
  const fights=[];
  for (let index=1;index<=500;index++) {
    fights.push(fightMainLevel(id,index));
    if (!firstStoryEnding) {
      const miles=mainStoryDistance(state);
      if (getStoryProgress(miles).complete) firstStoryEnding={difficulty:id,index,storyMeters:miles};
    }
    if (index%50===0) {
      const campaign=mainCampaignStatus(state);
      assert.equal(campaign.modes.find(m=>m.id===id).cleared,index);
      assert.equal(campaign.worldCompleted,id==='nightmare' && index===500);
      assert.equal(campaign.nightmareUnlocked,id==='nightmare' || (id==='hell' && index===500));
    }
  }
  const track=mainCampaignStatus(state).modes.find(mode=>mode.id===id);
  assert.ok(track.complete && track.parts.length===10 && track.parts.every(p=>p.complete && p.cleared===50));
  assert.deepEqual([...state.mainCampaign.runs[id].clears].sort((a,b)=>a-b),fights.map(f=>f.index));
  assert.equal(fights.filter(f=>f.boss).length,10);
  report.main.push({difficulty:id,...summarize(fights)});
}
assert.equal(autoAt,200);
report.autoUnlockMeters=autoAt;

// Use the actual field journal mileage after all four tracks; no postgame laps.
const storyMeters=mainStoryDistance(state);
const story=getStoryProgress(storyMeters);
assert.ok(story.complete);
assert.equal(story.parts.flatMap(p=>p.chapters).length,18);
assert.equal(story.parts.at(-1).chapters.at(-1).id,'keys-home');
assert.equal(story.parts.at(-1).chapters.at(-1).at,4500);
assert.equal(state.bestDistance,3000);
assert.equal(storyMeters,12000);
assert.deepEqual(firstStoryEnding,{difficulty:'hard',index:250,storyMeters:4500});
report.story={bestDistance:state.bestDistance,storyMeters,chapters:18,parts:story.parts.length,
  journalComplete:story.complete,worldCompleted:mainCampaignStatus(state).worldCompleted,firstStoryEnding};

// Use the next Taipei day only if all five free runs of one stage were spent.
// No sweep, premium reset, item consumption or machine clock modification.
let now=Date.UTC(2026,11,21,4);
let freeDayChanges=0;
function freeDay(kind,id) {
  if (!dungeonDayStatus(state,kind,id,now).remaining) {
    now+=86400000;
    freeDayChanges++;
  }
  return dungeonDayStatus(state,kind,id,now).today;
}

function fightSide(type,difficulty,route) {
  const day=freeDay('side',type);
  const previous=state.sideClears?.[type]??0;
  ok(sideCommand(state,'sideStart',{type,difficulty,day},now),'start '+type);
  const run=state.sideRun;
  const foes=[];
  let routed=false;
  let ticks=0;
  while (run.status==='battle' || run.status==='choice') {
    assert.ok(++ticks<240/step,'side timed out: '+[type,difficulty,route]);
    if (run.status==='choice') {
      assert.equal(type,'explore');
      assert.equal(routed,false);
      ok(sideCommand(state,'sideRoute',{route},now),'choose '+route);
      routed=true;
    }
    const enemy=run.fight.enemy;
    if (foes.at(-1)!==enemy) {
      assert.ok(enemy.hp===enemy.maxHp && enemy.hp>0);
      assert.equal(enemy.difficulty,difficulty);
      foes.push(enemy);
    }
    tickSide(state,step);
  }
  assert.equal(run.status,'won');
  assert.equal(foes.length,type==='boss'?1:2);
  assert.equal(routed,type==='explore');
  assert.ok(foes.every(foe=>foe.hp<=0));
  assert.equal(state.sideClears[type],previous+1);
  assert.equal(state.sideManualClears[type+'/'+difficulty],true);
  assert.equal(run.receipt.coins,expeditions[type].coins+(route==='vault'?20:0));
  report.side.push({type,difficulty,route:route??null,rooms:foes.length,coins:run.receipt.coins});
  ok(sideCommand(state,'sideLeave',{},now),'leave '+type);
}

function fightMaterial(stageId,difficulty) {
  const day=freeDay('material',stageId);
  const previous=state.materialLedger?.stock?.[stageId]??0;
  const send=(type,fields)=>materialCommand(state,type,{...fields,revision:materialStatus(state,now).revision},now);
  ok(send('materialStart',{stageId,difficulty,day}),'start '+stageId);
  const run=state.materialRun;
  const enemy=run.fight.enemy;
  assert.ok(enemy.hp===enemy.maxHp && enemy.hp>0);
  assert.equal(enemy.difficulty,difficulty);
  while (run.status==='battle') {
    assert.ok(run.turn<100,'material timed out: '+stageId+' '+difficulty);
    ok(send('materialTurn',{runId:run.id}),'normal attack turn');
    while (run.remaining>0 && run.status==='battle') tickMaterial(state,step);
  }
  assert.equal(run.status,'won');
  assert.ok(enemy.hp<=0);
  assert.equal(state.materialLedger.stock[stageId],previous+1);
  report.material.push({stageId,difficulty,turns:run.turn,materials:1});
  ok(send('materialLeave',{runId:run.id}),'leave '+stageId);
}

for (const {id} of DIFFICULTIES) {
  for (const type of Object.keys(expeditions)) {
    if (type==='explore') {
      for (const route of ['spring','vault']) fightSide(type,id,route);
    } else fightSide(type,id);
  }
  for (const stageId of Object.keys(MATERIAL_STAGES)) fightMaterial(stageId,id);
}
assert.equal(report.side.length,12);
assert.equal(report.material.length,9);
assert.equal(state.stones,0);
assert.deepEqual(state.equippedGear??{},{});
assert.deepEqual(state.party.map(h=>h.id),partyIds);
report.freeDayChanges=freeDayChanges;
report.totalMain=report.main.reduce((sum,run)=>sum+run.beaten,0);
report.totalDungeonRooms=report.side.reduce((sum,run)=>sum+run.rooms,0)+report.material.length;
const json=JSON.stringify(report,null,2);
if (process.argv[2]) writeFileSync(process.argv[2],json+'\n');
if (process.argv[3]) {
  const header=['difficulty','encounter','region_level','enemy','spawn_hp','defeated_hp','seconds','auto_casts'];
  writeFileSync(process.argv[3],[header,...encounters].map(row=>row.join('\t')).join('\n')+'\n');
}
console.log('PASS',report.totalMain,'main stages,',
  report.side.length,'side routes,',report.material.length,'material runs,',report.story.chapters,'chapters');
