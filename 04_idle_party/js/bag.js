import {canEquipItem} from './equipment-catalog.js?v=20261221-13b';
import {heroDuty} from './roster-expansion.js?v=20261221-17b';
// Shared bag: rarity-based auto-sell and role-aware auto-equip.
import {WEAPON_LIST} from './arsenal.js?v=20261231-R6.8-monsters1';
import {GEAR, GEAR_SLOTS} from './equipment.js?v=20261231-R6.8-monsters1';

export const BAG_MAX = 1000; // Free capacity, including pre-expansion saves.
export const BAG_STEP = 100;
export const BAG_COST = 100;
export const BAG_LIMIT = 3000;

export function bagCapacity(state) {
  const capacity = state.bagCapacity;
  return Number.isSafeInteger(capacity) && capacity >= BAG_MAX && capacity <= BAG_LIMIT &&
    (capacity - BAG_MAX) % BAG_STEP === 0 ? capacity : BAG_MAX;
}

export function expandBag(state, payload) {
  if (state.readOnly) return {ok:false, message:'唯讀分頁無法擴充背包。'};
  const current = bagCapacity(state);
  if (current >= BAG_LIMIT) return {ok:false, message:'背包已達擴充上限。'};
  // The confirmed starting capacity also guards against repeated submissions.
  if (payload?.capacity !== current) return {ok:false, message:'背包容量已變更，請重新確認。'};
  if (!Number.isSafeInteger(state.stones) || state.stones < BAG_COST)
    return {ok:false, message:'星石不足，無法擴充背包。'};
  state.stones -= BAG_COST;
  state.bagCapacity = current + BAG_STEP;
  refreshBagFull(state);
  return {ok:true, message:'已使用 ' + BAG_COST + ' 星石，背包擴充至 ' + state.bagCapacity.toLocaleString('zh-TW') + ' 格。'};
}

export const SELL_PRICE = {N:10, R:30, SR:80, SSR:200};
export const SELL_TIERS = ['N','R','SR'];
// Each item keeps this many spare copies so auto-equip can still dress a full party.
export const KEEP_SPARE = 4;
const tierRank = {N:0, R:1, SR:2, SSR:3, UR:4, RAINBOW:5};

// Every kind of item with where its owner map lives in the save.
function families(state) {
  return [
    {slot:'weapon', items:WEAPON_LIST, counts:state.weaponCounts || {}, owners:state.equippedWeapons || {}},
    ...GEAR_SLOTS.map(slot => ({slot:slot.id, items:GEAR.filter(item => item.slot === slot.id),
      counts:state.gearCounts || {}, owners:state.equippedGear?.[slot.id] || {}}))
  ];
}

function equippedCopies(owners, id) {
  return Object.entries(owners).filter(([,key]) => typeof key === 'string' && key.startsWith(id + ':'));
}

// Free (unequipped) copies fill the bag; equipped copies are worn, not carried.
export function bagCount(state) {
  let total = 0;
  for (const family of families(state)) for (const item of family.items) {
    const count = family.counts[item.id] || 0;
    if (count) total += Math.max(0, count - equippedCopies(family.owners, item.id).length);
  }
  return total;
}

export function getBagSettings(state) {
  const settings = state.bagSettings || {};
  return {autoSell:settings.autoSell !== false, maxTier:SELL_TIERS.includes(settings.maxTier) ? settings.maxTier : 'R'};
}

// Copies of one item are interchangeable. Keep existing owner keys valid
// after a sale, even when the last numbered copy used to be equipped.
function removeCopies(family, id, worn, amount) {
  family.counts[id] -= amount;
  worn.sort((a,b) => Number(a[1].split(':')[1]) - Number(b[1].split(':')[1]))
    .forEach(([heroId], index) => { family.owners[heroId] = id + ':' + (index + 1); });
}

export function saleStock(state) {
  const stock = [];
  for (const family of families(state)) for (const item of family.items) {
    if (!SELL_TIERS.includes(item.rarity)) continue;
    const free = (family.counts[item.id] || 0) - equippedCopies(family.owners,item.id).length;
    if (Number.isSafeInteger(free) && free > 0)
      stock.push({...item, slot:family.slot, free, price:SELL_PRICE[item.rarity]});
  }
  return stock;
}

// Validate the entire selection before changing a single count. Manual sales
// can include the last spare, but never worn copies or protected rarities.
export function quoteSale(state, payload) {
  const items = payload?.items;
  if (!Array.isArray(items) || !items.length) return {ok:false, message:'請先選擇要販賣的裝備。'};
  const available = new Map(saleStock(state).map(item => [item.id,item]));
  const lines = [];
  let sold = 0, coins = 0;
  for (const row of items) {
    const item = available.get(row?.id);
    const count = row?.count;
    if (!item || !Number.isSafeInteger(count) || count < 1 || count > item.free)
      return {ok:false, message:'請確認裝備與可販賣數量。'};
    available.delete(item.id);
    const value = item.price * count;
    sold += count;
    coins += value;
    lines.push({id:item.id, slot:item.slot, name:item.name, rarity:item.rarity, count, coins:value});
  }
  if (!Number.isSafeInteger(coins) || !Number.isSafeInteger((state.coins ?? 0) + coins))
    return {ok:false, message:'金幣超出可儲存範圍。'};
  return {ok:true, sold, coins, lines, message:'已販賣 ' + sold + ' 件裝備，獲得 ' + coins.toLocaleString('zh-TW') + ' 金幣。'};
}

export function sellSelected(state, payload) {
  if (state.readOnly) return {ok:false, message:'唯讀分頁無法販賣。'};
  const revision = state.bagRevision ?? 0;
  if (payload?.revision !== revision || !Number.isSafeInteger(revision + 1))
    return {ok:false, message:'背包已更新，請重新選擇。'};
  const quote = quoteSale(state,payload);
  if (!quote.ok) return quote;
  const slots = new Map(families(state).map(family => [family.slot,family]));
  for (const line of quote.lines) {
    const family = slots.get(line.slot);
    removeCopies(family, line.id, equippedCopies(family.owners,line.id), line.count);
  }
  state.coins = (state.coins ?? 0) + quote.coins;
  state.bagRevision = revision + 1;
  refreshBagFull(state);
  return quote;
}

// Sell free copies at or below maxTier beyond KEEP_SPARE. Equipped copies are renumbered 1..n so keys stay valid.
export function sellSurplus(state, maxTier, reason = 'manual') {
  if (state.readOnly) return {ok:false, message:'唯讀分頁無法販賣。'};
  const limit = tierRank[maxTier];
  if (limit === undefined || limit >= tierRank.SSR) return {ok:false, message:'請選擇販賣稀有度。'};
  let sold = 0, coins = 0;
  const lines = [];
  for (const family of families(state)) for (const item of family.items) {
    if (tierRank[item.rarity] === undefined || tierRank[item.rarity] > limit) continue;
    const count = family.counts[item.id] || 0;
    const worn = equippedCopies(family.owners, item.id);
    const spare = Math.min(KEEP_SPARE, count - worn.length);
    const free = count - worn.length - spare;
    if (free <= 0) continue;
    removeCopies(family, item.id, worn, free);
    const value = free * SELL_PRICE[item.rarity];
    sold += free; coins += value;
    lines.push({id:item.id, name:item.name, rarity:item.rarity, count:free, coins:value});
  }
  if (!sold) return {ok:false, message:'沒有可販賣的' + maxTier + (maxTier === 'N' ? '' : '以下') + '閒置裝備。'};
  state.coins = (state.coins || 0) + coins;
  state.bagRevision = (state.bagRevision ?? 0) + 1;
  refreshBagFull(state);
  if (reason === 'auto') {
    const report = state.sellReport || {count:0, coins:0, times:0, items:{}};
    report.count += sold; report.coins += coins; report.times++;
    report.at = Date.now();
    for (const line of lines) {
      const entry = report.items[line.id] || {name:line.name, rarity:line.rarity, count:0, coins:0};
      entry.count += line.count; entry.coins += line.coins;
      report.items[line.id] = entry;
    }
    state.sellReport = report;
  }
  return {ok:true, sold, coins, lines, message:'已販賣 ' + sold + ' 件裝備，獲得 ' + coins.toLocaleString('zh-TW') + ' 金幣。'};
}

// Recompute the saved pause flag on restore without selling anything during a read.
export function refreshBagFull(state) {
  if (bagCount(state) >= bagCapacity(state)) state.bagFull = true;
  else delete state.bagFull;
  return state;
}

// Called after anything that can add items. Full bag: auto-sell if enabled, otherwise halt the march.
export function enforceBag(state) {
  if (state.readOnly) return;
  if (!refreshBagFull(state).bagFull) return;
  const settings = getBagSettings(state);
  if (settings.autoSell) sellSurplus(state, settings.maxTier, 'auto');
}

export function setBagSettings(state, payload) {
  if (state.readOnly) return {ok:false, message:'唯讀分頁無法變更設定。'};
  const current = getBagSettings(state);
  const next = {
    autoSell:typeof payload.autoSell === 'boolean' ? payload.autoSell : current.autoSell,
    maxTier:SELL_TIERS.includes(payload.maxTier) ? payload.maxTier : current.maxTier
  };
  state.bagSettings = next;
  enforceBag(state);
  return {ok:true, message:'自動販賣' + (next.autoSell ? '已開啟（' + next.maxTier + (next.maxTier === 'N' ? '' : ' 以下') + '）' : '已關閉')};
}

export function dismissSellReport(state) {
  if (!state.sellReport) return {ok:false, message:'沒有販賣通知。'};
  delete state.sellReport;
  return {ok:true, message:'已確認販賣通知。'};
}

// Role weights: guardians value damage reduction, strikers value attack, healers and support lean on survival.
const dutyClass = {guard:'guardian',attack:'striker',heal:'healer',control:'support'};
export const CLASS_LABEL = {guardian:'守護', striker:'輸出', healer:'治療', support:'控場'};
const classWeights = {guardian:{attack:1, guard:3}, striker:{attack:3, guard:1}, healer:{attack:1, guard:2}, support:{attack:2, guard:2}};
export const heroClass = id => dutyClass[heroDuty(id)] || 'support';

export function itemScore(heroId, item) {
  if (!canEquipItem(heroId,item)) return 0;
  const w = classWeights[heroClass(heroId)];
  return (item.attack || 0) * w.attack + (item.guard || 0) * w.guard;
}

// Re-dress the listed heroes with the best free or self-held copies; other heroes' gear is never taken.
export function autoEquip(state, heroIds) {
  if (state.readOnly || state.phase === 'battle') return {ok:false, message:'請在整備或行軍時變更裝備。'};
  const targets = [...new Set(heroIds)].filter(id => state.owned.includes(id));
  if (!targets.length) return {ok:false, message:'請選擇已招募的隊員。'};
  state.equippedWeapons ??= {};
  state.equippedGear ??= {};
  let changes = 0;
  for (const family of families(state)) {
    const owners = family.slot === 'weapon' ? state.equippedWeapons : (state.equippedGear[family.slot] ??= {});
    const before = Object.fromEntries(targets.map(id => [id, owners[id]]));
    // Pre-season equipment can remain in place until an explicit swap or unequip.
    // Keep those copies out of the allocation pool, even when both owners are targets.
    const open = new Set(targets.filter(id => {
      const key = before[id];
      if (typeof key !== 'string') return true;
      const [itemId, number] = key.split(':');
      const oldItem = family.items.find(item => item.id === itemId);
      const copy = Number(number);
      const valid = oldItem && Number.isSafeInteger(copy) && copy > 0 &&
        key === itemId + ':' + copy && copy <= (family.counts[itemId] || 0);
      return !valid || canEquipItem(id,oldItem);
    }));
    for (const id of open) delete owners[id];
    // Pool of copies the targets may use: everything not worn by someone else.
    const pool = [];
    for (const item of family.items) {
      const count = family.counts[item.id] || 0;
      const taken = new Set(equippedCopies(owners, item.id).map(([,key]) => key));
      for (let copy = 1; copy <= count; copy++) if (!taken.has(item.id + ':' + copy)) pool.push({item, key:item.id + ':' + copy});
    }
    while (open.size && pool.length) {
      let best = null;
      for (const heroId of open) for (const entry of pool) {
        const score = itemScore(heroId, entry.item);
        // Ties keep a hero's previous copy, then prefer the hero listed first.
        const keep = before[heroId] === entry.key ? 0.001 : 0;
        if (score > 0 && (!best || score + keep > best.score)) best = {heroId, entry, score:score + keep};
      }
      if (!best) break;
      owners[best.heroId] = best.entry.key;
      open.delete(best.heroId);
      pool.splice(pool.indexOf(best.entry), 1);
    }
    for (const id of targets) if (owners[id] !== before[id]) changes++;
  }
  if (!changes) return {ok:false, message:'目前已是最合適的裝備。'};
  return {ok:true, changes, message:'已依職業自動裝備，變更 ' + changes + ' 個部位。'};
}
