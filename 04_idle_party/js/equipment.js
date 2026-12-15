import {addWeapon, assignOwnedCopy, getStockRows} from './arsenal.js';

export const GEAR_SLOTS = [
  {id:'head', label:'頭飾'}, {id:'cloak', label:'披肩'}, {id:'hands', label:'手套'},
  {id:'boots', label:'鞋靴'}, {id:'charm', label:'護符'}
];
const designs = [
  ['courier-cap','飛郵風帽',1,0], ['wayfarer-cape','驛路斗篷',0,2], ['brass-glove','銅扣護手',1,1],
  ['trail-boots','踏霧短靴',0,1], ['trail-compass','引航羅盤',2,0],
  ['plume-beret','赤羽獵帽',0,2], ['red-scarf','霞翼領巾',2,0], ['duelist-glove','紫鋼鬥手',3,0],
  ['silver-greaves','銀翼長靴',1,1], ['crystal-ward','晶露護符',0,3]
];
export const GEAR = designs.map(([id,name,attack,guard], index) => ({
  id, name, attack, guard, slot:GEAR_SLOTS[index % 5].id, rarity:index < 5 ? 'N' : 'R', art:index
}));
const byId = new Map(GEAR.map(item => [item.id,item]));
export const gearEnabled = state => state.preview === true || state.dev === true;

function addGear(state,item) {
  state.gearCounts ??= {};
  state.gearCounts[item.id] = (state.gearCounts[item.id] || 0) + 1;
  return item;
}

export function grantDungeonGear(state, dungeonIndex, clearNumber = 1) {
  if (!gearEnabled(state) || state.readOnly || !Number.isInteger(dungeonIndex) || dungeonIndex < 0 || dungeonIndex >= 5
      || !Number.isSafeInteger(clearNumber) || clearNumber < 1) return null;
  return addGear(state,GEAR[dungeonIndex + (clearNumber % 2 === 0 ? 5 : 0)]);
}

export function claimGearKit(state) {
  if (!gearEnabled(state) || state.readOnly || state.gearKitClaimed) return {ok:false,message:'目前無法領取行裝。'};
  addWeapon(state,'trail-knife');
  for (const item of GEAR.slice(0,5)) addGear(state,item);
  state.gearKitClaimed = true;
  return {ok:true,message:'已收到驛路短刀與五件旅團行裝。'};
}

export function getGearStock(state) {
  return GEAR_SLOTS.flatMap(slot => getStockRows(GEAR.filter(item => item.slot === slot.id),
    state.gearCounts,state.equippedGear?.[slot.id]));
}

export function equipGear(state, copyId, heroId) {
  if (!gearEnabled(state)) return {ok:false,message:'行裝尚在試玩中。'};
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
  if (!gearEnabled(state) || !state.equippedGear) return 0;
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
