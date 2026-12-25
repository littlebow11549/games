// 難度（data/combat/difficulty.json）：easy／normal／hard 的倍率與全滅規則。純函式，可在 node 測試。
export const LEVELS = ['easy', 'normal', 'hard'];

export function getDifficulty(diffData, id) {
  const L = diffData.levels;
  return { id: L[id] ? id : diffData.default, ...(L[id] ?? L[diffData.default]) };
}

/** 同時上場上限：房間強度（encounters.intensity[tier].maxConcurrent）加上難度加減。 */
export function maxConcurrent(encounters, tier, diff) {
  const base = encounters.intensity[String(tier)]?.maxConcurrent ?? 8;
  return Math.max(1, base + (diff.maxConcurrentAdd ?? 0));
}

/** 全滅後怎麼重來：restart_room 從這間房、checkpoint 回最近的休息房、restart_stage 整關（祝福清空）。 */
export function wipeAction(diff, stage = null) {
  const action = { restart_room: 'room', checkpoint: 'checkpoint', restart_stage: 'stage' }[diff.wipeRule] ?? 'stage';
  // 休息房標了 hardCheckpoint 的關卡，連整關重來的難度也從那裡接續。
  return action === 'stage' && stage?.rested?.hardCheckpoint ? 'checkpoint' : action;
}

/** 結算畫面的重來說明：回傳語系 key，null 表示照難度資料的文字。 */
export function wipeNote(diff, stage) {
  const action = wipeAction(diff, stage);
  if (action !== 'stage' && stage?.tides?.escortFailed) return 'end.wipe.room';
  if (action !== 'checkpoint') return null;
  if (stage?.checkpoint === 'weather') return 'end.wipe.tower';
  if (stage?.checkpoint === 'drumhall') return 'end.wipe.drums';
  return stage?.rested ? 'end.wipe.rest' : 'end.wipe.start';
}
