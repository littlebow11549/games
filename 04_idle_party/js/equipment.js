import {addWeapon, assignOwnedCopy, getStockRows} from './arsenal.js?v=20261231-R6.8-monsters1';

import {GEAR, GEAR_SLOTS} from './equipment-catalog.js?v=20261221-13b';
export {GEAR, GEAR_SLOTS} from './equipment-catalog.js?v=20261221-13b';
const byId = new Map(GEAR.map(item => [item.id,item]));

function addGear(state,item) {
  state.gearCounts ??= {};
  state.gearCounts[item.id] = (state.gearCounts[item.id] || 0) + 1;
  return item;
}

export function grantGear(state,id) {
  const item = byId.get(id);
  return !state.readOnly && item ? addGear(state,item) : null;
}

export function grantDungeonGear(state, dungeonIndex, clearNumber = 1) {
  if (state.readOnly || !Number.isInteger(dungeonIndex) || dungeonIndex < 0 || dungeonIndex >= 10
      || !Number.isSafeInteger(clearNumber) || clearNumber < 1) return null;
  return addGear(state,GEAR[(dungeonIndex + ((clearNumber-1) % 4) * GEAR_SLOTS.length) % GEAR.length]);
}

export function claimGearKit(state) {
  if (state.readOnly || state.gearKitClaimed) return {ok:false,message:'目前無法領取行裝。'};
  addWeapon(state,'trail-knife');
  for (const item of GEAR.filter(item => item.duty === 'guard')) addGear(state,item);
  state.gearKitClaimed = true;
  return {ok:true,message:'已收到驛路短刀與五件守護行裝，守護隊員可穿戴全套。'};
}

export function getGearStock(state) {
  return GEAR_SLOTS.flatMap(slot => getStockRows(GEAR.filter(item => item.slot === slot.id),
    state.gearCounts,state.equippedGear?.[slot.id]));
}

export function equipGear(state, copyId, heroId) {
  const item = typeof copyId === 'string' && byId.get(copyId.split(':')[0]);
  if (!item) return {ok:false,message:'找不到這件裝備。'};
  const owners = state.equippedGear?.[item.slot] || {};
  const result = assignOwnedCopy(state,byId,state.gearCounts,owners,copyId,heroId);
  if (result.ok) {
    state.equippedGear ??= {};
    state.equippedGear[item.slot] = owners;
  }
  return result;
}

export function gearBonus(state, heroId, stat) {
  if (!state.equippedGear) return 0;
  let total = 0;
  for (const {id:slot} of GEAR_SLOTS) {
    const key = state.equippedGear[slot]?.[heroId];
    if (typeof key !== 'string') continue;
    const [id,raw] = key.split(':');
    const item = byId.get(id), copy = Number(raw);
    if (item?.slot === slot && Number.isSafeInteger(copy) && copy >= 1 && copy <= (state.gearCounts?.[id] || 0) && key === id + ':' + copy)
      total += item[stat];
  }
  return total;
}
