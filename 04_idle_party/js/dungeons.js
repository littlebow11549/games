// Three road segments form one dungeon. The fifteenth victory completes a circuit.
const definitions = [
  {
    id: 'mist-pass', name: '霧嶺古道', bossName: '銅角遺衛', mobs: ['霧林巡獸', '苔牙獾'],
    mechanic: 'charge', hint: '牠低頭刨土時，預留護盾迎接前排撞擊。'
  },
  {
    id: 'broken-ferry', name: '斷帆渡口', bossName: '沉鐘潮鰩', mobs: ['碎帆鷺', '繫纜泥鰻'],
    mechanic: 'tide', hint: '尾鰭掀起的潮浪會越過前衛，讓後排治療員留住急救。'
  },
  {
    id: 'copper-mine', name: '赤銅礦廊', bossName: '鉚甲礦蠍', mobs: ['銅鬚甲蟲', '塵鉚礦偶'],
    mechanic: 'armor', hint: '鉚甲抵銷一半普攻傷害，傷害技能可以穿過甲片。'
  },
  {
    id: 'echo-well', name: '回聲星井', bossName: '空鳴繭母', mobs: ['井底弦蛾', '星膜幼繭'],
    mechanic: 'mend', hint: '繭母鳴唱時會回復生命，妮洛可用「斷流」打斷。'
  },
  {
    id: 'star-observatory', name: '天穹觀星臺', bossName: '蝕星天儀', mobs: ['逆行星傀', '晷面遊靈'],
    mechanic: 'alternate', hint: '觀察星盤指向哪排，前排留盾、後排留治療。'
  }
];
export const DUNGEONS = Object.freeze(definitions.map((dungeon, index) =>
  Object.freeze({...dungeon, index, mobs: Object.freeze(dungeon.mobs)})));

export function getDungeon(stage) {
  const offset = Number.isSafeInteger(stage) && stage >= 1 ? stage - 1 : 0;
  const position = offset % (DUNGEONS.length * 3);
  return {...DUNGEONS[Math.floor(position / 3)], cycle:1 + Math.floor(offset / (3 * DUNGEONS.length)),
    stageInDungeon:1 + position % 3};
}
