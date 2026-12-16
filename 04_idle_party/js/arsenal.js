import {GEAR, grantGear} from './equipment.js?v=20261216-frostbear1';
import {capacityBlock, duplicateGoldLabel} from './recruit-capacity.js?v=20261216-next1';
import {STONES_PER_DRAW} from './shop.js?v=20261215-R3.3';

import {countRecruitRoll} from './recruit-mileage.js?v=20261215-R3.3';

const weapons = [
  {id:'trail-knife', name:'驛路短刀', rarity:'N', attack:1},
  {id:'bell-hammer', name:'渡鐘短鎚', rarity:'R', attack:3},
  {id:'copper-lance', name:'銅脈長槍', rarity:'SR', attack:6},
  {id:'astral-bow', name:'星盤長弓', rarity:'SSR', attack:10},
  {id:'tide-glaive', name:'潮汐星刃', rarity:'SSR', attack:12},
  {id:'well-scepter', name:'回聲星杖', rarity:'SSR', attack:12}
];
const weaponById = new Map(weapons.map(item => [item.id, item]));
const PERIOD = 14 * 24 * 60 * 60 * 1000;
const EPOCH = Date.parse('2026-12-14T00:00:00+08:00');
// Content releases explicitly select the next edition. Owned heroes stay in the roster.
const heroEdition = {
  id:'star-court-03-frostbear',
  targets:[
    {id:'queen', name:'瑟菲菈・創星女王', rarity:'RAINBOW'},
    {id:'frostbear', name:'霜垣・奧洛', rarity:'RAINBOW'}
  ]
};

export function getBannerInfo(kind, now = Date.now(), targetId, edition = heroEdition) {
  if (!['weapon','limited','featured'].includes(kind)) return null;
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
    return {id:'featured:'+edition.id, kind, name:'限定角色池', start:null, end:null, price,
      highRate:LIMITED_RATE, targets, featured:{...featured,alternate:other?.id || featured.id}, rates};
  }
  const period = Math.floor((Number(now) - EPOCH) / PERIOD);
  if (!Number.isFinite(period)) return null;
  const rotation = ((period % 2) + 2) % 2;
  const permanent = kind === 'weapon';
  const featured = weaponById.get(permanent ? 'astral-bow' : ['tide-glaive','well-scepter'][rotation]);
  const rates = [{rarity:'N',rate:50},{rarity:'R',rate:35},{rarity:'SR',rate:10},{rarity:featured.rarity,rate:5}];
  return {
    id:permanent ? 'weapon' : kind + ':' + period, kind, name:permanent ? '常駐武器池' : '限定武器池',
    start:permanent ? null : EPOCH + period*PERIOD, end:permanent ? null : EPOCH + (period+1)*PERIOD,
    price, featured:{...featured}, rates:rates.map(tier => ({
      ...tier, weaponName:tier.rarity === featured.rarity ? featured.name : weapons.find(item => item.rarity === tier.rarity).name,
      gearNames:GEAR.filter(item => item.rarity === tier.rarity).map(item => item.name)
    }))
  };
}

export function weaponBonus(state, heroId) {
  const key = state.equippedWeapons?.[heroId];
  if (!key) return 0;
  const [id, copy] = key.split(':');
  return Number(copy) > 0 && Number(copy) <= (state.weaponCounts?.[id] || 0) ? weaponById.get(id)?.attack || 0 : 0;
}

export function addWeapon(state, id) {
  const weapon = weaponById.get(id);
  if (!weapon) return null;
  state.weaponCounts ??= {};
  state.weaponCounts[weapon.id] = (state.weaponCounts[weapon.id] || 0) + 1;
  return weapon;
}

export function grantWeaponDrop(state, elite, random = Math.random) {
  if (!elite && random() >= 0.2) return null;
  const pick = random();
  const id = elite ? (pick < 0.7 ? 'bell-hammer' : 'copper-lance') : (pick < 0.8 ? 'trail-knife' : 'bell-hammer');
  return addWeapon(state, id);
}

// Stacks keep an integer count in the save. Only equipped copies need a slot key.
export function getArmory(state) {
  return getStockRows(weapons, state.weaponCounts, state.equippedWeapons).map(({freeId, equipped, ...row}) => ({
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

export function drawBanner(state, payload, random, roster, grantHero, now = Date.now(), edition = heroEdition) {
  const {kind, count, bannerId} = payload;
  const info = getBannerInfo(kind, now, payload.targetId, edition);
  if (!info || (count !== 1 && count !== 10)) return {ok:false,message:'請選擇有效卡池與抽數。'};
  if (bannerId !== undefined && bannerId !== info.id) return {ok:false,message:'卡池已輪替，請確認新卡池後再抽。'};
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
    const milestone = kind === 'featured' && countRecruitRoll(state, 'featured');
    const rarity = milestone ? info.featured.rarity : sampleTier(info, random);
    const high = kind === 'featured' ? info.targets.some(target => target.rarity === rarity) : rarity === info.featured.rarity;
    if (kind === 'featured') {
      let hero;
      if (high) {
        const selected = milestone || state.featuredGuaranteed === true || random() < 0.5;
        const id = selected ? info.featured.id : info.featured.alternate;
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
      const weapon = high ? info.featured : weapons.find(item => item.rarity === rarity);
      const gearPool = !high && (rarity === 'N' || rarity === 'R') ? GEAR.filter(item => item.rarity === rarity) : [];
      // Keep the pool predominantly weapons: half of each N/R tier is routed to existing gear.
      const gearRoll = gearPool.length ? random() : 0;
      if (gearPool.length && gearRoll >= 0.5) {
        const pos = Math.min(gearPool.length - 1, Math.floor((gearRoll - 0.5) * 2 * gearPool.length));
        const gear = grantGear(state, gearPool[pos].id);
        results.push({rewardType:'gear',gear});
      } else {
        addWeapon(state, weapon.id);
        results.push({rewardType:'weapon',weapon});
      }
    }
  }
  state.bannerHistory ??= {};
  state.bannerHistory[kind] = {bannerId:info.id, ids:results.map(item => (item.hero || item.weapon || item.gear).id), names:results.map(item => (
    item.hero ? item.hero.name + (item.duplicate ? '（'+duplicateGoldLabel(item)+'）' : '') : (item.weapon || item.gear).name
  ))};
  return {ok:true,kind,bannerId:info.id,results,message:info.name + '完成 ' + count + ' 抽。'};
}

export const WEAPON_LIST = weapons;
