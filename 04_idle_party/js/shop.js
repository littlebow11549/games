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
