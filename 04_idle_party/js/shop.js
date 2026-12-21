// This local simulation never contacts a payment provider.
export const STONES_PER_DRAW = 160;
export const STONE_PACKS = [
  {id:'petal', name:'花箋星石', stones:80, twd:15},
  {id:'pouch', name:'一袋星石', stones:160, twd:30},
  {id:'vial', name:'一瓶星石', stones:480, twd:90},
  {id:'box', name:'一匣星石', stones:800, twd:150},
  {id:'chest', name:'一箱星石', stones:1600, twd:300},
  {id:'bowl', name:'星石獻禮', stones:3200, twd:600},
  {id:'cart', name:'星石礦車', stones:8000, twd:1500},
  {id:'vault', name:'星軌寶庫', stones:20000, twd:3750}
];

export function topUp(state, id) {
  const pack = STONE_PACKS.find(item => item.id === id);
  if (!pack) return {ok:false, message:'請重新選擇星石包。'};
  const balance = (state.stones ?? 0) + pack.stones;
  if (!Number.isSafeInteger(balance)) return {ok:false, message:'星石數量已達上限。'};
  state.stones = balance;
  return {ok:true, message:'領取完成，' + pack.stones.toLocaleString('zh-TW') + ' 星石已入帳。實際扣款 NT$0。'};
}

export const COINS_PER_STONE = 10;

export function coinExchangeQuote({stones, coins, readOnly}, amount) {
  if (readOnly) return {ok:false, message:'此分頁僅供查看，請回到可操作的分頁兌換。'};
  if (![stones, coins].every(n => Number.isSafeInteger(n) && n >= 0))
    return {ok:false, message:'無法讀取餘額，請重新開啟商城。'};
  if (!Number.isSafeInteger(amount) || amount < 1)
    return {ok:false, message:'請輸入大於 0 的整數。'};
  if (amount > stones) return {ok:false, message:'星石不足，還差 ' + (amount-stones).toLocaleString('zh-TW') + ' 星石。'};
  const gain = amount * COINS_PER_STONE;
  if (!Number.isSafeInteger(coins + gain)) return {ok:false, message:'超過金幣上限，請減少兌換數量。'};
  return {ok:true, amount, stones, coins, gain};
}

export function prepareCoinExchange(state, request) {
  if (request?.stones !== state.stones || request?.coins !== state.coins)
    return {ok:false, message:'餘額已變動，請重新確認兌換。'};
  // Recalculate the credit from the current wallet, never from the displayed reward.
  const quote = coinExchangeQuote(state, request.amount);
  if (!quote.ok) return quote;
  const {amount, gain, stones, coins} = quote;
  return {ok:true, next:{...state, stones:stones-amount, coins:coins+gain},
    message:'已使用 ' + amount.toLocaleString('zh-TW') + ' 星石，獲得 ' + gain.toLocaleString('zh-TW') + ' 金幣。'};
}
