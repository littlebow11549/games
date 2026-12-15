import {DUNGEONS} from './dungeons.js?v=20261215-R3.3';

export const SUBLEVELS_PER_DISTRICT = 100;
export const SUBLEVELS_PER_CIRCUIT = DUNGEONS.length * SUBLEVELS_PER_DISTRICT;
const checkpointEnds = [34,67,100];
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
  const name = boss ? region.bossName : region.mobs[sector < 2 ? sector : (sublevel - 68) % region.mobs.length];
  const legacyDistance = (legacyWorldStage - 1) * 100 + Math.floor((sublevel - start) * 100 / (end - start));
  const distance = pacing === 'fixed-district' ? legacyDistance : pacing === 'fixed-sublevel' ? index * 100 : undefined;
  if (distance === undefined) throw new RangeError('A distance policy must be selected');
  return Object.freeze({index,circuit:lap + 1,district:region.index + 1,districtId:region.id,
    districtName:region.name,sublevel,name,mechanic:boss ? region.mechanic : 'basic',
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
