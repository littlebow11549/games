import {dailyRewardDay} from './daily-rewards.js?v=20261215-R3.3';

export const DUNGEON_DAILY_LIMIT=5;
export const DUNGEON_RESET_LIMIT=5;
export const DUNGEON_RESET_PRICE=10;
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
  const resets=record?.day===today ? record.resets?.[key]??0 : 0;
  const clockBlocked=!integerDay(today)
    || (record!==undefined && (!integerDay(record?.day) || record.day>today))
    || (legacy?.day!==undefined && (!integerDay(legacy.day) || legacy.day>today));
  const invalid=!validSpent(own) || !validSpent(carried) || !validSpent(resets) || resets>DUNGEON_RESET_LIMIT;
  const max=DUNGEON_DAILY_LIMIT*(1+(invalid?0:resets));
  return {today,clockBlocked,invalid,carried:invalid?0:carried,resetsUsed:invalid?DUNGEON_RESET_LIMIT:resets,
    resetsRemaining:clockBlocked || invalid?0:DUNGEON_RESET_LIMIT-resets,
    remaining:clockBlocked || invalid ? 0 : Math.max(0,max-own-carried)};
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

// Internal quota operation only. The game command must validate the exact stage,
// obtain the configured price and atomically charge the wallet before publishing.
export function grantDungeonReset(state,kind,stageId,expectedDay,expectedResets,now=Date.now()) {
  const status=dungeonDayStatus(state,kind,stageId,now);
  if(state.readOnly || status.clockBlocked || status.invalid || !status.resetsRemaining ||
    status.remaining!==0 || status.today!==expectedDay || expectedResets!==status.resetsUsed)return false;
  const current=state.dungeonDaily?.day===status.today ? state.dungeonDaily : {day:status.today,spent:{}};
  const key=kind+'/'+stageId;
  state.dungeonDaily={...current,resets:{...current.resets,[key]:status.resetsUsed+1}};
  return true;
}

export function payDungeonReset(state,kind,stageId,quote,now=Date.now()) {
  const status=dungeonDayStatus(state,kind,stageId,now);
  if(state.readOnly || status.clockBlocked || status.invalid || quote.day!==status.today ||
    quote.resets!==status.resetsUsed)return {ok:false,message:'副本紀錄已變動，請重新確認。'};
  if(status.remaining!==0)return {ok:false,message:'請先用完本關目前的次數。'};
  if(!status.resetsRemaining)return {ok:false,message:'今日重置已用完，台北時間 00:00 恢復。'};
  if(!Number.isSafeInteger(state.stones) || state.stones<DUNGEON_RESET_PRICE)return {ok:false,message:'星石不足，需要 10 顆。'};
  if(!grantDungeonReset(state,kind,stageId,quote.day,quote.resets,now))return {ok:false,message:'無法重置，未扣星石。'};
  state.stones-=DUNGEON_RESET_PRICE;
  return {ok:true,message:'已使用 '+DUNGEON_RESET_PRICE+' 星石，補回本關 '+DUNGEON_DAILY_LIMIT+' 次。'};
}
