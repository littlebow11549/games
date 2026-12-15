// Side battles live in the same atomic save as their payout, separately from the road.
import {act, encounter, simulate, refreshCombatMember} from './model.js?v=20261216-dungeon-reset10';
import {DIFFICULTIES} from './combat-difficulty.js?v=20261215-main100-dungeon5a';
import {dungeonDayStatus,spendDungeonAttempt,payDungeonReset} from './dungeon-daily.js?v=20261216-dungeon-reset10';
import {grantDungeonGear} from './equipment.js?v=20261216-rainbow-pool1';

export const expeditions = {
  boss:{name:'銅角試煉', type:'首領挑戰', note:'擋下銅角遺衛的前排重擊。', coins:25, stage:3},
  supply:{name:'赤銅運礦線', type:'資源副本', note:'護送兩段礦車，將補給金運回驛站。', coins:40, stage:1},
  explore:{name:'回聲雙徑', type:'探索副本', note:'先打通井口，再選擇星泉或寶庫。', coins:20, stage:1}
};
const result = (ok,message) => ({ok,message});

function startFight(run,stage,elite) {
  const f=run.fight;
  f.stage=stage;
  f.difficulty=run.difficulty??'normal';
  f.sideSceneStage=run.type==='supply'?6+stage:run.type==='explore'?9+stage:stage;
  f.shield=0;
  f.mark=0;
  encounter(f,elite);
  run.status='battle';
}

function finishRoom(state) {
  const run=state.sideRun;
  const f=run.fight;
  if(f.phase==='defeat') { run.status='defeat'; return; }
  if(f.phase!=='sideWon') return;
  if(run.type==='explore' && run.room===1) { run.status='choice'; return; }
  if(run.type==='supply' && run.room===1) {
    run.room=2;
    startFight(run,2,false);
    return;
  }
  if(!state.sideManualClears) {
    state.sideManualClears={};
    for(const id of Object.keys(expeditions)) if((state.sideClears?.[id]||0)>0)state.sideManualClears[id+'/normal']=true;
  }
  state.sideManualClears[run.type+'/'+(run.difficulty??'normal')]=true;
  run.receipt=awardClear(state,run.type,run.route==='vault'?20:0);
  run.status='won';
}

function awardClear(state,id,bonus=0) {
  state.sideClears??={};
  const clear=(state.sideClears[id]||0)+1;
  state.sideClears[id]=clear;
  const coins=expeditions[id].coins+bonus;
  const gear=grantDungeonGear(state,(clear-1)%5,Math.floor((clear-1)/5)+1);
  state.coins+=coins;
  return {coins,item:gear?.name||'',clear};
}

export function sideSweepUnlocked(state,id,difficulty) {
  // Only legacy Normal clears get transitional credit: old saves do not track difficulty.
  return state.sideManualClears?.[id+'/'+difficulty]===true
    || (!state.sideManualClears && difficulty==='normal' && (state.sideClears?.[id]||0)>0);
}

export function tickSide(state,seconds) {
  const run=state.sideRun;
  if(!run || run.status!=='battle' || !Number.isFinite(seconds))return;
  let left=Math.min(seconds,2);
  while(left>0.000001 && run.status==='battle') {
    const step=Math.min(left,.05);
    simulate(run.fight,step);
    finishRoom(state);
    left-=step;
  }
}

export function sideCommand(state,type,payload={},now=Date.now()) {
  if(state.readOnly) return result(false,'此分頁無法操作副本');
  const run=state.sideRun;
  if(type==='sideReset') {
    if(run || !Object.hasOwn(expeditions,payload.type) || ['battle','turn'].includes(state.materialRun?.status))
      return result(false,'請先結束目前的副本。');
    return payDungeonReset(state,'side',payload.type,payload,now);
  }
  if(type==='sideSweep') {
    const id=payload.type, difficulty=payload.difficulty??'normal';
    if(run || !Object.hasOwn(expeditions,id) || ['battle','turn'].includes(state.materialRun?.status))
      return result(false,'請先結束目前的副本。');
    if(!DIFFICULTIES.some(option=>option.id===difficulty))return result(false,'請選擇有效的副本難度。');
    const quota=dungeonDayStatus(state,'side',id,now);
    if(quota.clockBlocked || payload.day!==quota.today)return result(false,'日期已變動，請確認台北日期與今日次數。');
    if(!quota.remaining)return result(false,'此副本目前沒有剩餘次數。');
    if(payload.count!==quota.remaining)return result(false,'剩餘次數已變動，請重新確認。');
    if(!sideSweepUnlocked(state,id,difficulty))return result(false,'先手動通關這個難度，再使用一鍵掃蕩。');
    const draft={dungeonDaily:structuredClone(state.dungeonDaily),sideClears:structuredClone(state.sideClears),
      gearCounts:structuredClone(state.gearCounts),coins:state.coins};
    let paid=0;
    const items=Object.create(null);
    for(let i=0;i<quota.remaining;i++){
      if(!spendDungeonAttempt(draft,'side',id,now))return result(false,'次數不足，未扣除次數。');
      const receipt=awardClear(draft,id);
      paid+=receipt.coins;
      if(receipt.item) items[receipt.item]=(items[receipt.item]||0)+1;
    }
    Object.assign(state,draft);
    state.sideSweepReceipt={id,difficulty,count:quota.remaining,coins:paid,items:{...items}};
    return result(true,'一鍵掃蕩 '+quota.remaining+' 次：獲得 '+paid+' 金幣，裝備已入庫。');
  }
  if(type==='sideStart') {
    const spec=Object.hasOwn(expeditions,payload.type) && expeditions[payload.type];
    if(!spec || run)return result(false,'請先結束目前的副本');
    const difficulty=payload.difficulty??'normal';
    if (!DIFFICULTIES.some(option=>option.id===difficulty)) return result(false,'請選擇有效的副本難度。');
    const quota=dungeonDayStatus(state,'side',payload.type,now);
    if (quota.clockBlocked || (payload.day!==undefined && payload.day!==quota.today)) return result(false,'日期已變動，請確認台北日期與今日次數。');
    if (!quota.remaining) return result(false,'此副本目前沒有剩餘次數。');
    // Snapshot the entire combat loadout, including future equipment/hero fields.
    const fight=structuredClone(state);
    delete fight.sideRun;
    for(const key of ['offline','drawHistory','bannerHistory','sideClears','dungeonDaily'])delete fight[key];
    fight.sideBattle=true;
    fight.events=[];
    fight.seq=0;
    for(const h of fight.party) {refreshCombatMember(h);h.attackTimer=.4+h.slot*.2;}
    const nextRun={type:payload.type,difficulty,room:1,status:'battle',fight};
    startFight(nextRun,spec.stage,payload.type==='boss');
    if (!spendDungeonAttempt(state,'side',payload.type,now)) return result(false,'此副本目前沒有剩餘次數。');
    state.sideRun=nextRun;
    return result(true,'已進入'+spec.name);
  }
  if(!run)return result(false,'請先選擇副本');
  if(type==='sideLeave') {delete state.sideRun;return result(true,'已返回原本的野外路段');}
  if(type==='sideRoute') {
    if(run.status!=='choice'||!['spring','vault'].includes(payload.route))return result(false,'目前無法選擇路線');
    run.route=payload.route;run.room=2;
    if(run.route==='spring')for(const h of run.fight.party)h.hp=Math.min(h.maxHp,h.hp+Math.ceil(h.maxHp*.5));
    startFight(run,run.route==='spring'?2:3,run.route==='vault');
    return result(true,run.route==='spring'?'在星泉補給，繼續前行':'推開寶庫，挑戰守衛');
  }
  if(type==='sideCast' || type==='sideHold') {
    if(run.status!=='battle')return result(false,'目前沒有交戰');
    const action=act(run.fight,type==='sideCast'?'cast':'hold',payload);
    if(action.ok)finishRoom(state);
    return action;
  }
  return result(false,'未知的副本動作');
}
