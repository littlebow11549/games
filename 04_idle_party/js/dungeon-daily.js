import {dailyRewardDay} from './daily-rewards.js?v=20261215-R3.3';

export const DUNGEON_DAILY_LIMIT=5;
const integerDay=Number.isSafeInteger;
const validSpent=value=>Number.isSafeInteger(value) && value>=0;

export function dungeonDayStatus(state,kind,stageId,now=Date.now()) {
  const today=dailyRewardDay(now);
  const record=state.dungeonDaily;
  const legacy=kind==='material'?state.materialLedger:null;
  const key=kind+'/'+stageId;
  const own=record?.day===today ? record.spent?.[key]??0 : 0;
  // The old shared ledger cannot identify the stages of spent runs. For that
  // one Taipei day only, conservatively carry its total into each material stage.
  const carried=legacy?.day===today ? legacy.spent??0 : 0;
  const clockBlocked=!integerDay(today)
    || (record!==undefined && (!integerDay(record?.day) || record.day>today))
    || (legacy?.day!==undefined && (!integerDay(legacy.day) || legacy.day>today));
  const invalid=!validSpent(own) || !validSpent(carried);
  return {today,clockBlocked,carried:invalid?0:carried,
    remaining:clockBlocked || invalid ? 0 : Math.max(0,DUNGEON_DAILY_LIMIT-own-carried)};
}

export function spendDungeonAttempt(state,kind,stageId,now=Date.now()) {
  const status=dungeonDayStatus(state,kind,stageId,now);
  if (!status.remaining) return false;
  const record=state.dungeonDaily?.day===status.today ? state.dungeonDaily : {day:status.today,spent:{}};
  const key=kind+'/'+stageId;
  record.spent??={};
  record.spent[key]=(record.spent[key]??0)+1;
  state.dungeonDaily=record;
  return true;
}
