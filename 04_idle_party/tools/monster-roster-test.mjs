import assert from 'node:assert/strict';
const get=file=>import(new URL("../js/"+file,import.meta.url));
const {encounter,createState}=await get('model.js');
const {mainNode}=await get('main-route.js');
const {ROAD_MONSTERS,roadMonsterNames}=await get('road-monsters.js');
const {DUNGEONS,getWorldDungeon}=await get('dungeons.js');
const {MAIN_DIFFICULTIES,DIFFICULTIES}=await get('combat-difficulty.js');
const {sideCommand,tickSide}=await get('side-expeditions.js');
const {MATERIAL_STAGES,materialStatus,materialCommand}=await get('material-expeditions.js');
const baseline=createState();
const cleared=Array.from({length:500},(_,i)=>i+1);
const mainSeen={},side=[],material=[];
for (const {id:mode} of MAIN_DIFFICULTIES){
  mainSeen[mode]={};const state=structuredClone(baseline);
  state.mainCampaign={version:1,runs:Object.fromEntries(DIFFICULTIES.map(({id})=>[id,{clears:cleared}]))};state.mainDifficulty=mode;
  for (let i=1;i<=500;i++){
    const node=mainNode(i,'fixed-district');
    state.mainNodeIndex=i;state.stage=node.legacyWorldStage;state.distance=node.distance;state.phase='march';encounter(state);
    const patrol=!node.boss && (mode==='nightmare' || node.elitePatrol);
    assert.equal(state.enemy.name,node.name);assert.equal(state.enemy.elite,node.boss || patrol);
    assert.equal(state.enemy.mechanic==='patrolCharge',patrol);
    assert.equal(state.enemy.difficulty,mode);assert.equal(state.enemy.mechanic,patrol?'patrolCharge':node.mechanic);
    mainSeen[mode][node.name]=(mainSeen[mode][node.name]??0)+1;
  }
  assert.equal(Object.keys(mainSeen[mode]).length,110);
}
const now=Date.UTC(2026,11,21,1);
const seenFight=(fight,art)=>({name:fight.enemy.name,stage:fight.stage,scene:fight.sideSceneStage,field:getWorldDungeon(fight).id,mechanic:fight.enemy.mechanic,art:art+'.webp'});
for(const {id:difficulty} of DIFFICULTIES){
  for(const [type,route] of [['boss',null],['supply',null],['explore','spring'],['explore','vault']]){
    const state=createState();for (const hero of state.party) hero.maxHp=2000;assert.ok(sideCommand(state,'sideStart',{type,difficulty},now).ok);
    let last='',report=[];
    for(let guard=0;guard<3000 && state.sideRun.status!=='won';guard++){
      const r=state.sideRun;if(r.status==='choice'){assert.ok(sideCommand(state,'sideRoute',{route},now).ok);continue;}
      assert.equal(r.status,'battle');const f=r.fight;
      assert.equal(f.enemy.difficulty,difficulty);
      if(last!==f.enemy.name){report.push(seenFight(f,r.route||type));last=f.enemy.name;}
      for(let slot=0;slot<4&&r.status==='battle';slot++)for(const skillId of ['primary','secondary','ultimate'])sideCommand(state,'sideCast',{slot,skillId},now);
      if(state.sideRun.status==='battle'&&state.sideRun.fight.enemy.name!==last)continue;
      tickSide(state,.1);
    }
    assert.equal(state.sideRun.status,'won');side.push({difficulty,type,route,report});
  }
  for(const [stageId,stage] of Object.entries(MATERIAL_STAGES)){
    const state=createState();const {today,revision}=materialStatus(state,now);
    assert.ok(materialCommand(state,'materialStart',{stageId,day:today,revision,difficulty},now).ok);
    assert.equal(state.materialRun.fight.enemy.difficulty,difficulty);
    material.push({difficulty,stageId,...seenFight(state.materialRun.fight,stage.art)});
  }
}
const ids=new Set(Object.keys(mainSeen.normal));assert.ok([...side.flatMap(x=>x.report),...material].every(x=>ids.has(x.name)));
const {monsterArt} = await get('monster-art.js');
const {statSync}=await import('node:fs');
const names=DUNGEONS.flatMap(d=>[...roadMonsterNames(d),d.bossName]);
assert.equal(ROAD_MONSTERS.length,80);
const cards=names.map(monsterArt);
assert.equal(new Set(cards.map(c=>c.id)).size,110);
assert.equal(new Set(cards.map(c=>c.url)).size,110);
for(const [i,card] of cards.entries()){
  assert.ok(statSync(new URL(card.url)).size>1000);
  assert.equal(card.boss,i%11===10);
  for(const counts of Object.values(mainSeen))assert.equal(counts[card.name],[6,6,5,5,5,5,5,4,4,4,1][i%11]);
}
for(const {id} of DIFFICULTIES){
  assert.deepEqual(side.filter(x=>x.difficulty===id).map(x=>x.report.map(f=>f.name)),
    [['銅角遺衛'],['銅鬚甲蟲','塵鉚礦偶'],['井底弦蛾','星膜幼繭'],['井底弦蛾','空鳴繭母']]);
  assert.deepEqual(material.filter(x=>x.difficulty===id).map(x=>x.name),['霧林巡獸','繫纜泥鰻','鉚甲礦蠍']);
}
console.log('PASS 110 monster identities, 2000 main encounters and unchanged side/material rooms');

// Elite patrols keep checkpoint currency but use a better weapon drop table.
const {act,simulate,normalizeTraining}=await get('model.js');
for (const index of [17,34]) {
  const node=mainNode(index,'fixed-district');
  const state=createState(true);
  assert.ok(act(state,'swap',{slot:0,id:'frostbear'}).ok);
  Object.assign(state,{mainNodeIndex:index,stage:node.legacyWorldStage,distance:node.distance});
  for (const hero of state.party) { hero.hold=true; hero.attackTimer=10; }
  encounter(state);
  simulate(state,.8);
  assert.ok(state.enemy.windup>0);
  assert.equal(state.enemy.targetRow,'front');
  const loaded=normalizeTraining(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(loaded.enemy,state.enemy);
  assert.ok(act(loaded,'cast',{slot:0}).ok);
  assert.equal(loaded.enemy.windup,0);
  simulate(state,2.5);
  assert.equal(state.enemy.completedCasts,1);
  const {coins,tickets}=loaded;
  loaded.enemy.hp=1;
  loaded.party[0].attackTimer=0;
  const original=Math.random;
  try {
    const rolls=[.25,.75,.1];
    Math.random=()=>rolls.shift() ?? .99;
    simulate(loaded,.05);
  } finally { Math.random=original; }
  assert.equal(loaded.mainNodeIndex,index+1);
  assert.equal(loaded.coins,coins+7+node.legacyWorldStage);
  assert.equal(loaded.tickets,tickets+1);
  assert.equal(loaded.lastEvent.weaponDrop.rarity,'R');
  assert.equal(loaded.lastEvent.gearDrop,undefined);
}
console.log('PASS patrol charge, restore, interrupt, checkpoint rewards and improved elite weapon drops');
