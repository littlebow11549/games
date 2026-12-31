import {recruitWeek, limitedShare, pickByShare} from './recruit-week.js?v=weekly1';
import {grantGear} from './equipment.js?v=20261231-R6.8-monsters1';
import {WEAPON_LIST, GEAR, canEquipItem, DUTY_LABEL} from './equipment-catalog.js?v=20261221-13b';
export {WEAPON_LIST} from './equipment-catalog.js?v=20261221-13b';
import {capacityBlock, duplicateGoldLabel} from './recruit-capacity.js?v=20261221-17b';
import {STONES_PER_DRAW} from './shop.js?v=20261215-R3.3';

import {countRecruitRoll} from './recruit-mileage.js?v=20261221-13b3';

const weaponById = new Map(WEAPON_LIST.map(item => [item.id,item]));
const weaponRates = [
  {rarity:'N', rate:50}, {rarity:'R', rate:35}, {rarity:'SR', rate:10},
  {rarity:'SSR', rate:4}, {rarity:'UR', rate:0.9}, {rarity:'RAINBOW', rate:0.1}
].map(({rarity,rate}) => {
  const pool = [...WEAPON_LIST, ...GEAR].filter(item => item.rarity === rarity);
  return {rarity,rate,items:pool.map(item => ({...item,percent:rate/pool.length}))};
});
// Field drops remain weapon-only even when a banner rarity also contains armor.
const weaponsByTier = new Map(weaponRates.map(tier => [tier.rarity,WEAPON_LIST.filter(item=>item.rarity===tier.rarity)]));

function selectItem(pool,random) {
  const index = pool.length === 1 ? 0 : Math.min(pool.length-1,Math.floor(random()*pool.length));
  return pool[index];
}
export function getBannerInfo(kind, now = Date.now(), targetId, edition = recruitWeek(now)) {
  if (kind !== 'weapon' && kind !== 'featured') return null;
  const price = STONES_PER_DRAW;
  if (kind === 'featured') {
    const targets = edition.targets;
    const featured = targetId === undefined ? targets[0] : targets.find(hero => hero.id === targetId);
    if (!featured) return null;
    const other = targets.find(hero => hero.id !== featured.id);
    // RAINBOW shares the limited 1% band; N–SSR retain their existing rates.
    const LIMITED_RATE = 1;
    const rates = [{rarity:'N',rate:60},{rarity:'R',rate:25},{rarity:'SR',rate:10},{rarity:'SSR',rate:4}];
    for (const hero of targets) {
      const row = rates.find(tier => tier.rarity === hero.rarity);
      if (row) row.rate += LIMITED_RATE / targets.length;
      else rates.push({rarity:hero.rarity,rate:LIMITED_RATE / targets.length});
    }
    return {id:'featured:'+edition.id, kind, name:'限定角色池', start:edition.start, end:edition.end, price,
      highRate:LIMITED_RATE, targets, featured:{...featured,alternate:other?.id || featured.id}, rates};
  }
  return {id:'weapon',kind,name:'武器池',start:null,end:null,price,
    featured:weaponById.get('prism-astrolabe'),rates:weaponRates};
}

export function weaponBonus(state, heroId) {
  const key = state.equippedWeapons?.[heroId];
  if (!key) return 0;
  const [id, copy] = key.split(':');
  return Number(copy) > 0 && Number(copy) <= (state.weaponCounts?.[id] || 0) ? weaponById.get(id)?.attack || 0 : 0;
}

export function addWeapon(state, id) {
  const weapon = weaponById.get(id);
  if (state.readOnly || !weapon) return null;
  state.weaponCounts ??= {};
  state.weaponCounts[weapon.id] = (state.weaponCounts[weapon.id] || 0) + 1;
  return weapon;
}

export function grantWeaponDrop(state, boss, random = Math.random, patrol = state.enemy?.mechanic === 'patrolCharge') {
  if (!boss && random() >= (patrol ? 0.30 : 0.20)) return null;
  const pick = random();
  const rarity = boss ? (pick < 0.70 ? 'R' : 'SR') : (pick < (patrol ? 0.70 : 0.80) ? 'N' : 'R');
  return addWeapon(state, selectItem(weaponsByTier.get(rarity),random).id);
}

// Stacks keep an integer count in the save. Only equipped copies need a slot key.
export function getArmory(state) {
  return getStockRows(WEAPON_LIST, state.weaponCounts, state.equippedWeapons).map(({freeId, equipped, ...row}) => ({
    ...row, freeWeaponId:freeId, equipped:equipped.map(copy => ({heroId:copy.heroId, weaponId:copy.copyId}))
  }));
}

export function getStockRows(items, counts = {}, owners = {}) {
  const rows = [];
  for (const item of items) {
    const count = counts?.[item.id] || 0;
    if (!count) continue;
    const equipped = Object.entries(owners || {}).filter(([,key]) => typeof key === 'string' && key.startsWith(item.id + ':'))
      .map(([heroId,copyId]) => ({heroId,copyId}));
    const used = new Set(equipped.map(copy => copy.copyId));
    let free = 1;
    while (used.has(item.id + ':' + free)) free++;
    rows.push({...item, count, equipped, freeCount:count-used.size, freeId:free <= count ? item.id + ':' + free : null});
  }
  return rows;
}

export function assignOwnedCopy(state, itemsById, counts, owners, copyId, heroId) {
  if (state.readOnly || state.phase === 'battle') return {ok:false,message:'請在整備或行軍時變更裝備。'};
  if (typeof copyId !== 'string') return {ok:false,message:'請選擇已持有的裝備。'};
  const [id, raw] = copyId.split(':');
  const copy = Number(raw), item = itemsById.get(id);
  if (!item || !Number.isSafeInteger(copy) || copy < 1 || copyId !== id + ':' + copy || copy > (counts?.[id] || 0))
    return {ok:false,message:'未持有這件裝備。'};
  if (heroId !== '' && !state.owned.includes(heroId)) return {ok:false,message:'請選擇已招募的隊員。'};
  if (heroId && !canEquipItem(heroId,item))
    return {ok:false,message:item.name + '限' + DUTY_LABEL[item.duty] + '職業裝備。'};
  const previous = Object.keys(owners).find(owner => owners[owner] === copyId);
  if (previous === heroId || (!previous && !heroId)) return {ok:false,message:'裝備沒有變動。'};
  if (previous) delete owners[previous];
  if (heroId) owners[heroId] = copyId;
  return {ok:true,message:item.name + (heroId ? ' 已裝備。' : ' 已卸下。')};
}

export function equipWeapon(state, weaponId, heroId) {
  const owners = state.equippedWeapons || {};
  const result = assignOwnedCopy(state, weaponById, state.weaponCounts, owners, weaponId, heroId);
  if (result.ok) state.equippedWeapons = owners;
  return result;
}

// No short pity: each roll follows the listed rates.
function sampleTier(info, random) {
  let value = random() * 100;
  for (const {rarity,rate} of info.rates) {
    if (value < rate) return rarity;
    value -= rate;
  }
  return info.featured.rarity;
}

export function drawBanner(state, payload, random, roster, grantHero, now = Date.now(), edition = recruitWeek(now)) {
  const {kind, count, bannerId} = payload;
  const info = getBannerInfo(kind, now, payload.targetId, edition);
  if (bannerId !== undefined && bannerId !== info?.id) return {ok:false,message:'卡池已輪替，請確認新卡池後再抽。'};
  if (!info || (count !== 1 && count !== 10)) return {ok:false,message:'請選擇有效卡池與抽數。'};
  if (state.readOnly || (state.stones ?? 0) < info.price * count) return {ok:false,message:'無法扣款，請確認星石與分頁狀態。'};
  if (kind === 'featured') {
    const highs = new Set(info.targets.map(hero=>hero.rarity));
    const ordinary = new Set(info.rates.filter(t=>!highs.has(t.rarity)).map(t=>t.rarity));
    const targets = new Set(info.targets.map(hero=>hero.id));
    const pool = roster.filter(hero=>targets.has(hero.id) || (!hero.limitedOnly && ordinary.has(hero.rarity)));
    const blocked = capacityBlock(state.owned,pool,count);
    if (blocked) return {ok:false,message:blocked};
  }
  state.stones -= info.price * count;
  const results = [];
  for (let index=0; index<count; index++) {
    const milestone = countRecruitRoll(state,kind);
    const rarity = milestone ? info.featured.rarity : sampleTier(info, random);
    if (kind === 'featured') {
      const high = info.targets.some(target => target.rarity === rarity);
      let hero;
      if (high) {
        const id = milestone || state.featuredGuaranteed === true ? info.featured.id
          : pickByShare(info.targets,random(),id=>limitedShare(info,id)).id;
        hero = roster.find(item => item.id === id);
        state.featuredGuaranteed = hero.id !== info.featured.id;
      } else {
        const tier = roster.filter(item => !item.limitedOnly && item.rarity === rarity);
        hero = tier[Math.min(tier.length - 1,Math.floor(random() * tier.length))];
      }
      const result = {rewardType:'hero', ...grantHero(state, hero, 'featured')};
      if (milestone) result.milestone = 200;
      results.push(result);
    } else {
      const item = milestone ? info.featured : selectItem(info.rates.find(tier=>tier.rarity===rarity).items,random);
      if (item.slot) {
        results.push({rewardType:'gear',gear:grantGear(state,item.id)});
      } else {
        const reward = {rewardType:'weapon',weapon:addWeapon(state,item.id)};
        if (milestone) reward.milestone = 200;
        results.push(reward);
      }
    }
  }
  state.bannerHistory ??= {};
  state.bannerHistory[kind] = {bannerId:info.id, ids:results.map(item => (item.hero || item.weapon || item.gear).id), names:results.map(item => (
    item.hero ? item.hero.name + (item.duplicate ? '（'+duplicateGoldLabel(item)+'）' : '') : (item.weapon || item.gear).name
  ))};
  return {ok:true,kind,bannerId:info.id,results,message:info.name + '完成 ' + count + ' 抽。'};
}
