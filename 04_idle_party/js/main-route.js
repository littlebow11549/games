import {MAIN_DIFFICULTIES, DIFFICULTIES} from './combat-difficulty.js?v=20261225-glow1';
import {DUNGEONS, restoreWorldRoute} from './dungeons.js?v=20261215-R3.3';

export const SUBLEVELS_PER_DISTRICT = 50;
export const SUBLEVELS_PER_CIRCUIT = DUNGEONS.length * SUBLEVELS_PER_DISTRICT;
export const ELITE_PATROL_LEVELS = Object.freeze([17,34]);
const checkpointEnds = [...ELITE_PATROL_LEVELS,SUBLEVELS_PER_DISTRICT];
const formerEnds = [34,67,100];
const legacyPerCircuit = DUNGEONS.length * checkpointEnds.length;

function validateIndex(value) {
  if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('Invalid main-route level');
  return value;
}

export function mainNode(index, pacing) {
  const offset = validateIndex(index) - 1;
  const lap = Math.floor(offset / SUBLEVELS_PER_CIRCUIT);
  const withinCircuit = offset % SUBLEVELS_PER_CIRCUIT;
  const region = DUNGEONS[Math.floor(withinCircuit / SUBLEVELS_PER_DISTRICT)];
  const sublevel = 1 + withinCircuit % SUBLEVELS_PER_DISTRICT;
  const sector = checkpointEnds.findIndex(end => sublevel <= end);
  const end = checkpointEnds[sector], start = checkpointEnds[sector - 1] ?? 0;
  const legacyWorldStage = lap * legacyPerCircuit + region.index * 3 + sector + 1;
  const boss = sublevel === SUBLEVELS_PER_DISTRICT;
  const elitePatrol = ELITE_PATROL_LEVELS.includes(sublevel);
  const name = boss ? region.bossName : region.mobs[sector < 2 ? sector : (sublevel - checkpointEnds[1] - 1) % region.mobs.length];
  const legacyDistance = (legacyWorldStage - 1) * 100 + Math.floor((sublevel - start) * 100 / (end - start));
  const distance = pacing === 'fixed-district' ? legacyDistance : pacing === 'fixed-sublevel' ? index * 100 : undefined;
  if (distance === undefined) throw new RangeError('A distance policy must be selected');
  return Object.freeze({index,circuit:lap + 1,district:region.index + 1,districtId:region.id,
    districtName:region.name,sublevel,name,elitePatrol,mechanic:boss ? region.mechanic : elitePatrol ? 'patrolCharge' : 'basic',
    code:(region.index + 1) + '–' + String(sublevel).padStart(2,'0'),
    legacyWorldStage,legacyCheckpoint:sublevel === end,boss,distance,legacyDistance});
}

export function legacyCheckpointIndex(legacyWorldStage) {
  const n = validateIndex(legacyWorldStage) - 1;
  return Math.floor(n / legacyPerCircuit) * SUBLEVELS_PER_CIRCUIT
    + Math.floor(n % legacyPerCircuit / 3) * SUBLEVELS_PER_DISTRICT + checkpointEnds[n % 3];
}

// Projection only: the integrating engine still owns health, rewards and save migration.
export function legacyProgressTarget({legacyWorldStage, distanceInStage, phase}) {
  const n = validateIndex(legacyWorldStage);
  const checkpoint = legacyCheckpointIndex(n);
  if (phase === 'battle' || phase === 'defeat') return checkpoint;
  const start = n === 1 ? 1 : legacyCheckpointIndex(n - 1) + 1;
  if (!Number.isFinite(distanceInStage) || distanceInStage < 0 || distanceInStage > 100)
    throw new RangeError('Invalid progress inside legacy stage');
  const absolute = (n - 1) * 100 + distanceInStage;
  for (let i = start; i < checkpoint; i++)
    if (mainNode(i,'fixed-district').legacyDistance > absolute) return i;
  return checkpoint;
}

export function currentMainNode(state) {
  if (state.sideBattle || state.sideSceneStage) return null;
  const offset = state.worldRoute?.stageOffset || 0;
  const worldStage = Math.max(1,state.stage + offset);
  const start = worldStage === 1 ? 1 : legacyCheckpointIndex(worldStage-1) + 1;
  const end = legacyCheckpointIndex(worldStage);
  const recorded = state.mainNodeIndex;
  const index = Number.isSafeInteger(recorded) && recorded >= start && recorded <= end ? recorded
    : legacyProgressTarget({legacyWorldStage:worldStage,phase:state.phase,
        distanceInStage:Math.max(0,Math.min(100,state.distance-(state.stage-1)*100))});
  const node = mainNode(index,'fixed-district');
  return offset ? {...node,distance:node.distance-offset*100} : node;
}
export function mainNodeStart(state,node=currentMainNode(state)) {
  if (!node || node.index === 1) return 0;
  return Math.max(0,mainNode(node.index-1,'fixed-district').distance-(state.worldRoute?.stageOffset||0)*100);
}


export function newMainCampaign() {
  return {version:1, runs:{}};
}

function localStage(index) {
  return 1 + (index - 1) % SUBLEVELS_PER_CIRCUIT;
}

function convertOldNode(index) {
  const part = Math.floor((index - 1) / 100);
  const old = 1 + (index - 1) % 100;
  const sector = formerEnds.findIndex(end => old <= end);
  const oldStart = formerEnds[sector-1] ?? 0, newStart = checkpointEnds[sector-1] ?? 0;
  const oldEnd = formerEnds[sector], newEnd = checkpointEnds[sector];
  // Terminal encounters (including bosses) retain their own encounter; a skirmish
  // immediately before a checkpoint may not turn into a boss during an old battle.
  const scaled = Math.ceil((old-oldStart)*(newEnd-newStart)/(oldEnd-oldStart));
  return part*SUBLEVELS_PER_DISTRICT + (old === oldEnd ? newEnd : Math.min(newEnd-1,newStart+scaled));
}

export function restoreMainCampaign(state) {
  if (state.mainCampaign || state.sideBattle || state.sideSceneStage || !Number.isSafeInteger(state.stage)) return state;
  const offset = restoreWorldRoute(state).worldRoute.stageOffset || 0;
  const worldStage = Math.max(1,state.stage+offset);
  const sector = (worldStage-1)%3;
  const oldBase = Math.floor((worldStage-1)/3)*100;
  const oldStart = oldBase+(formerEnds[sector-1]??0)+1;
  const oldEnd = oldBase+formerEnds[sector];
  const oldIndex = state.mainNodeIndex;
  if (Number.isSafeInteger(oldIndex) && oldIndex >= oldStart && oldIndex <= oldEnd)
    state.mainNodeIndex = convertOldNode(oldIndex);
  else delete state.mainNodeIndex;
  const node = currentMainNode(state);
  state.mainNodeIndex = node.index;
  state.mainCampaign = newMainCampaign();
  // Historical saves tracked one shared road. Preserve it once at baseline difficulty;
  // the previous difficulty selector never recorded proof of individual hard/hell clears.
  const verified = Math.min(SUBLEVELS_PER_CIRCUIT,node.index-1);
  let clears=Array.from({length:verified},(_,i)=>i+1);
  if (offset) {
    // Saves from the original five-region map never visited the five regions added later.
    const regions=new Set(state.worldRoute.cleared);
    clears=clears.filter(level=>{
      const part=DUNGEONS[Math.floor((level-1)/SUBLEVELS_PER_DISTRICT)].id;
      return regions.has(part) || (part===node.districtId && 1+(level-1)%SUBLEVELS_PER_DISTRICT < node.sublevel);
    });
  }
  state.mainCampaign.runs.normal = {clears};
  if (!DIFFICULTIES.some(mode=>mode.id===state.mainDifficulty)) state.mainDifficulty='normal';
  if (state.mainDifficulty !== 'normal') {
    state.mainCampaign.runs.normal.position = {index:node.index, stage:state.stage, offset, distance:state.distance};
  }
  return state;
}

const baseModes = DIFFICULTIES.map(mode=>mode.id);

function completed(runs,id) {
  const clears=runs[id]?.clears ?? [];
  return clears.length===SUBLEVELS_PER_CIRCUIT && new Set(clears).size===SUBLEVELS_PER_CIRCUIT &&
    clears.every(index=>Number.isInteger(index) && index>=1 && index<=SUBLEVELS_PER_CIRCUIT);
}

function unlocked(runs,id) {
  if (baseModes.includes(id)) return true;
  return id === 'nightmare' && baseModes.every(mode=>completed(runs,mode));
}

export function mainActiveDifficulty(state) {
  return unlocked(state.mainCampaign?.runs ?? {},state.mainDifficulty) ? state.mainDifficulty : 'normal';
}

// A checkpoint's first clear in each difficulty contributes to the story only.
// Economy, tickets, rewards, and the historic mileage record still use bestDistance.
export function mainStoryDistance(state) {
  let milestones=0;
  for (const {id} of MAIN_DIFFICULTIES) {
    const clears=state.mainCampaign?.runs?.[id]?.clears ?? [];
    for (const index of clears) {
      const sublevel=1+(index-1)%SUBLEVELS_PER_DISTRICT;
      if (checkpointEnds.includes(sublevel)) milestones++;
    }
  }
  return Math.max(state.bestDistance||0,milestones*100);
}

export function mainCampaignStatus(snapshot) {
  const state = snapshot.mainCampaign ? snapshot : restoreMainCampaign({...snapshot});
  const runs = state.mainCampaign?.runs ?? {};
  const total = SUBLEVELS_PER_CIRCUIT;
  const modes = MAIN_DIFFICULTIES.map(({id,label})=>{
    const seen = new Set(runs[id]?.clears);
    const parts = DUNGEONS.map(({index,id,name})=>{
      const start=index*SUBLEVELS_PER_DISTRICT;
      const clearedLevels=[];
      for (let n=1;n<=SUBLEVELS_PER_DISTRICT;n++) if (seen.has(start+n)) clearedLevels.push(n);
      const cleared=clearedLevels.length;
      return {id,name,number:index+1,clearedLevels,cleared,total:SUBLEVELS_PER_DISTRICT,complete:cleared===SUBLEVELS_PER_DISTRICT};
    });
    const cleared=parts.reduce((sum,part)=>sum+part.cleared,0);
    return {id,label,unlocked:unlocked(runs,id),cleared,total,complete:cleared===total,parts};
  });
  const active=mainActiveDifficulty(state);
  return {parts:DUNGEONS.length,perPart:SUBLEVELS_PER_DISTRICT,total,active,pending:state.pendingMainDifficulty??null,
    nightmareUnlocked:unlocked(runs,'nightmare'),worldCompleted:modes.every(mode=>mode.complete),modes};
}

export function recordMainClear(state,node,difficulty) {
  if (!node || state.practiceStage) return;
  const runs = restoreMainCampaign(state).mainCampaign.runs;
  const id = difficulty ?? 'normal';
  if (!unlocked(runs,id)) return;
  const run = runs[id] ??= {clears:[]};
  const level = localStage(node.index);
  if (run.clears.includes(level)) return false;
  run.clears.push(level);
  return run.clears.length===SUBLEVELS_PER_CIRCUIT && MAIN_DIFFICULTIES.every(mode=>completed(runs,mode.id));
}

function changeMainTrack(state,id) {
  const current = mainActiveDifficulty(state);
  if (current === id) return;
  const runs=state.mainCampaign.runs;
  const node=currentMainNode(state);
  const previous=runs[current] ??= {clears:[]};
  previous.position={index:node.index,stage:state.stage,distance:state.distance,offset:state.worldRoute.stageOffset||0};
  const resume=runs[id]?.position;
  state.mainDifficulty=id;
  state.mainNodeIndex=resume?.index ?? 1;
  state.stage=resume?.stage ?? 1;
  state.distance=resume?.distance ?? 0;
  state.worldRoute.stageOffset=resume?.offset ?? 0;
}

export function requestMainDifficulty(state,id) {
  if (state.readOnly || state.sideBattle || state.sideSceneStage) return {ok:false,message:'目前無法調整主線難度'};
  const runs=restoreMainCampaign(state).mainCampaign.runs;
  if (!unlocked(runs,id)) return {ok:false,message:'此主線難度尚未開放。'};
  delete state.pendingMainDifficulty;
  const label=MAIN_DIFFICULTIES.find(mode=>mode.id===id).label;
  if (id !== (state.mainDifficulty??'normal') && (state.phase==='battle' || state.phase==='defeat' || state.stationShelter==='battle'))
    state.pendingMainDifficulty=id;
  else changeMainTrack(state,id);
  return {ok:true,message:'主線難度：'+label+(state.pendingMainDifficulty?' · 下一場新戰鬥生效':'')};
}

export function applyPendingMainDifficulty(state) {
  const pending=state.pendingMainDifficulty;
  if (!pending) return;
  delete state.pendingMainDifficulty;
  if (unlocked(state.mainCampaign.runs,pending)) changeMainTrack(state,pending);
}
