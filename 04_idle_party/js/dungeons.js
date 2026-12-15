// District IDs and saved distances are stable. Every district contains two encounters and a boss.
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
  },
  {
    id:'glass-marsh', name:'鏡蘆淺灘', bossName:'鏡沼鷺王', mobs:['蘆影水蛇','銀背沼蛙'],
    mechanic:'undertow', hint:'鷺王掠過後排時，濺起的水流會延後後排下一次普攻。預留護盾或打斷牠。'
  },
  {
    id:'ember-kiln', name:'暮火陶窯', bossName:'熔心窯偶', mobs:['灰釉陶犬','火芯窯蟹'],
    mechanic:'kiln', hint:'陶殼閉合時普攻減半。窯心亮起準備砸擊時，甲片打開，趁機輸出。'
  },
  {
    id:'wind-viaduct', name:'長風懸橋', bossName:'斷索風隼', mobs:['纜風翼蜥','鉤索山羊'],
    mechanic:'gust', hint:'風隼先突襲後排，再折返前排。兩次飛掠間隔短，跟著瞄準方向留招。'
  },
  {
    id:'moon-belfry', name:'望月鐘塔', bossName:'沉月鐘靈', mobs:['月階石梟','垂索鐘蝠'],
    mechanic:'chime', hint:'第一聲鐘鳴會修復自己，下一聲震擊後排。可用斷流打斷回血。'
  },
  {
    id:'dawn-gate', name:'曙星天門', bossName:'朝暉門衛', mobs:['金紋門獅','日輪哨衛'],
    mechanic:'dawn', hint:'門衛依序突刺前排、橫掃後排、舉戟回血。預留打斷封住第三式。'
  }
];
export const DUNGEONS = Object.freeze(definitions.map((dungeon, index) =>
  Object.freeze({...dungeon, index, mobs: Object.freeze(dungeon.mobs)})));

export const STAGES_PER_CIRCUIT = DUNGEONS.length * 3;

export function getDungeon(stage) {
  const offset = Number.isSafeInteger(stage) && stage >= 1 ? stage - 1 : 0;
  const position = offset % STAGES_PER_CIRCUIT;
  return {...DUNGEONS[Math.floor(position / 3)], cycle:1 + Math.floor(offset / STAGES_PER_CIRCUIT),
    stageInDungeon:1 + position % 3};
}

// Before the expansion a circuit took 15 victories. Keep the active district,
// enemy, displayed circuit, mileage and currency of an existing save.
export function restoreWorldRoute(state) {
  if (state.worldRoute) return state;
  const formerCycles = Math.max(0, Math.floor(((state.stage || 1) - 1) / 15));
  const cleared = DUNGEONS.slice(0, Math.min(5, Math.floor((state.bestDistance || 0) / 300)));
  state.worldRoute = {stageOffset: formerCycles * 15, cleared: cleared.map(region => region.id)};
  return state;
}

export function getWorldDungeon(state) {
  const stage = state.sideSceneStage || (state.stage + (state.worldRoute?.stageOffset || 0));
  return getDungeon(stage);
}
