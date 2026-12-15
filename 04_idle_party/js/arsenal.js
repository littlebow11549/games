import {STONES_PER_DRAW} from './shop.js?v=20261215-r2';

const weapons = [
  {id:'trail-knife', name:'驛路短刀', rarity:'N', attack:1},
  {id:'bell-hammer', name:'渡鐘短鎚', rarity:'R', attack:3},
  {id:'copper-lance', name:'銅脈長槍', rarity:'SR', attack:6},
  {id:'astral-bow', name:'星盤長弓', rarity:'SSR', attack:10},
  {id:'tide-glaive', name:'潮汐星刃', rarity:'SSR', attack:12},
  {id:'well-scepter', name:'回聲星杖', rarity:'SSR', attack:12}
];
const weaponById = new Map(weapons.map(item => [item.id, item]));
const PITY_MAX = 10;
const PERIOD = 14 * 24 * 60 * 60 * 1000;
const EPOCH = Date.parse('2026-12-14T00:00:00+08:00');
const featuredHeroes = [
  {id:'yaocen', name:'曜岑・裂航', rarity:'SSR', alternate:'bear'},
  {id:'kuroha', name:'梨栖・玄羽', rarity:'UR', alternate:'neon'}
];

export function getBannerInfo(kind, now = Date.now()) {
  if (!['weapon','limited','featured'].includes(kind)) return null;
  const period = Math.floor((Number(now) - EPOCH) / PERIOD);
  if (!Number.isFinite(period)) return null;
  const rotation = ((period % 2) + 2) % 2;
  const permanent = kind === 'weapon';
  const heroPool = kind === 'featured';
  const featured = heroPool ? featuredHeroes[rotation]
    : weaponById.get(permanent ? 'astral-bow' : ['tide-glaive','well-scepter'][rotation]);
  const mainRates = heroPool
    ? [{rarity:'N',rate:60},{rarity:'R',rate:25},{rarity:'SR',rate:5}]
    : [{rarity:'N',rate:50},{rarity:'R',rate:35},{rarity:'SR',rate:10}];
  return {
    id:permanent ? 'weapon' : kind + ':' + period, kind,
    name:permanent ? '常駐武器池' : heroPool ? '限時角色精選' : '限定武器池',
    start:permanent ? null : EPOCH + period*PERIOD, end:permanent ? null : EPOCH + (period+1)*PERIOD,
    price:STONES_PER_DRAW, pityMax:PITY_MAX, featured:{...featured},
    rates:[...mainRates,{rarity:featured.rarity,rate:heroPool ? 10 : 5}].map(tier => ({
      ...tier, weaponName:heroPool ? null : (tier.rarity === featured.rarity ? featured.name : weapons.find(item => item.rarity === tier.rarity).name)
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
  if (heroId !== '' && (!state.owned.includes(heroId) || heroId === 'queen')) return {ok:false,message:'請選擇已招募的隊員。'};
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

function sampleTier(info, pity, random) {
  if (pity + 1 >= info.pityMax) return info.featured.rarity;
  let value = random() * 100;
  for (const {rarity,rate} of info.rates) {
    if (value < rate) return rarity;
    value -= rate;
  }
  return info.featured.rarity;
}

export function drawBanner(state, payload, random, roster, grantHero, now = Date.now()) {
  const {kind, count, bannerId} = payload;
  const info = getBannerInfo(kind, now);
  if (!info || (count !== 1 && count !== 10)) return {ok:false,message:'請選擇有效卡池與抽數。'};
  if (bannerId !== undefined && bannerId !== info.id) return {ok:false,message:'卡池已輪替，請確認新卡池後再抽。'};
  if (state.readOnly || (state.stones ?? 0) < info.price * count) return {ok:false,message:'無法扣款，請確認星石與分頁狀態。'};
  state.stones -= info.price * count;
  state.bannerPity ??= {};
  let pity = state.bannerPity[kind] || 0;
  const results = [];
  for (let index=0; index<count; index++) {
    const rarity = sampleTier(info, pity, random);
    const high = rarity === info.featured.rarity;
    pity = high ? 0 : pity + 1;
    if (kind === 'featured') {
      let hero;
      if (high) {
        const featured = state.featuredGuaranteed === true || random() < 0.5;
        const id = featured ? info.featured.id : info.featured.alternate;
        hero = roster.find(item => item.id === id);
        state.featuredGuaranteed = !featured;
      } else {
        const tier = roster.filter(item => item.rarity === rarity);
        hero = tier[Math.floor(random() * tier.length)];
      }
      results.push({rewardType:'hero',...grantHero(state, hero, 'featured')});
    } else {
      const weapon = high ? info.featured : weapons.find(item => item.rarity === rarity);
      addWeapon(state, weapon.id);
      results.push({rewardType:'weapon',weapon});
    }
  }
  state.bannerPity[kind] = pity;
  state.bannerHistory ??= {};
  state.bannerHistory[kind] = {bannerId:info.id, names:results.map(item => (
    item.hero ? item.hero.name + (item.duplicate ? '（重複 +20 金幣）' : '') : item.weapon.name
  ))};
  return {ok:true,kind,bannerId:info.id,results,message:info.name + '完成 ' + count + ' 抽。'};
}
