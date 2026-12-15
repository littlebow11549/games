import {act, encounter, refreshCombatMember, simulate} from './model.js?v=20261216-dungeon-reset10';
import {grantDungeonGear} from './equipment.js?v=20261216-rainbow-pool1';
import {addWeapon} from './arsenal.js?v=20261216-rainbow-pool1';
import {DIFFICULTIES} from './combat-difficulty.js?v=20261215-main100-dungeon5a';
import {DUNGEON_DAILY_LIMIT,dungeonDayStatus,spendDungeonAttempt,payDungeonReset} from './dungeon-daily.js?v=20261216-dungeon-reset10';

export const MATERIAL_LIMIT=DUNGEON_DAILY_LIMIT;
export const MATERIAL_SWEEP_DISTANCE=900;
export const MATERIAL_STAGES=Object.freeze({
  treasury:{name:'霧嶺軍需庫', material:'訓練金印', exchange:'60 金幣', use:'交給養成教官，提升隊員等級。', stage:1, scene:1, art:'vault'},
  foundry:{name:'斷帆鍛爐', material:'鳴鐵胚', exchange:'渡鐘短鎚', use:'鍛造 R 武器，普通攻擊 +3。', stage:2, scene:5, art:'supply'},
  workshop:{name:'赤銅工坊', material:'赤銅機芯', exchange:'銅扣護手', use:'製作手套，普攻 +1、承傷 −1。', stage:3, scene:9, art:'boss'}
});

const roundSeconds=2.4;
const fail=message=>({ok:false,message});
const success=message=>({ok:true,message});

export function materialStatus(state, now=Date.now()) {
  const record=state.materialLedger;
  const byStage=Object.fromEntries(Object.keys(MATERIAL_STAGES).map(id=>[id,dungeonDayStatus(state,'material',id,now)]));
  const {today,clockBlocked,carried}=byStage.treasury;
  return {today,revision:record?.revision??0,byStage,clockBlocked,carried,
    roadReady:(state.bestDistance??0)>=MATERIAL_SWEEP_DISTANCE};
}

function freshRecord(day) {
  return {day,spent:0,revision:0,manualClears:{},stock:{},lastReward:null};
}

function reward(record,id,kind) {
  record.stock[id]=(record.stock[id]??0)+1;
  if (kind==='manual') record.manualClears[id]=(record.manualClears[id]??0)+1;
  record.revision++;
  record.lastReward={stageId:id,kind,amount:1,serial:record.revision};
}

function startFight(state,stage,difficulty) {
  const fight=structuredClone({
    party:state.party,owned:state.owned,recruitCopies:state.recruitCopies,
    weaponCounts:state.weaponCounts,equippedWeapons:state.equippedWeapons,
    gearCounts:state.gearCounts,equippedGear:state.equippedGear,
    difficulty,stage:stage.stage,sideSceneStage:stage.scene,sideBattle:true,seq:0,events:[],
    shield:0,mark:0,bestDistance:state.bestDistance
  });
  for (const hero of fight.party) {
    refreshCombatMember(hero);
    hero.attackTimer=.4+.2*hero.slot;
    hero.hold=true;
  }
  encounter(fight);
  return fight;
}

function resolveFight(state) {
  const run=state.materialRun;
  if (run.status!=='battle') return;
  if (run.fight.phase==='sideWon') {
    reward(state.materialLedger,run.stageId,'manual');
    run.status='won';
    run.remaining=0;
  } else if (run.fight.phase==='defeat') {
    run.status='defeat';
    run.remaining=0;
    state.materialLedger.revision++;
  }
}

// A player orders one round. No wall-clock catch-up happens on reload or after a hidden tab returns.
export function tickMaterial(state,seconds) {
  const run=state.materialRun;
  if (state.readOnly || run?.status!=='battle' || run.remaining<=0 || !Number.isFinite(seconds) || seconds<=0) return;
  let elapsed=Math.min(2,seconds,run.remaining);
  while (elapsed>1e-7 && run.status==='battle') {
    const step=Math.min(.05,elapsed);
    simulate(run.fight,step);
    run.remaining=Math.max(0,run.remaining-step);
    elapsed-=step;
    resolveFight(state);
  }
  if (run.remaining<1e-6) run.remaining=0;
}

export function materialCommand(state,type,payload={},now=Date.now()) {
  if (state.readOnly) return fail('請回到主分頁操作素材遠征。');
  const status=materialStatus(state,now);
  if (payload.revision!==status.revision) return fail('素材紀錄已更新，請確認後再操作。');
  const record=state.materialLedger??freshRecord(status.today);
  const run=state.materialRun;
  const id=payload.stageId;
  const stage=Object.hasOwn(MATERIAL_STAGES,id)?MATERIAL_STAGES[id]:null;

  if(type==='materialReset') {
    if(!stage || run || state.sideRun)return fail('請先結束目前的副本。');
    return payDungeonReset(state,'material',id,payload,now);
  }

  const batch=type==='materialSweepAll';
  const sweep=type==='materialSweep' || batch;
  if (type==='materialStart' || sweep) {
    const difficulty=payload.difficulty??'normal';
    if (!DIFFICULTIES.some(option=>option.id===difficulty)) return fail('請選擇有效的副本難度。');
    if (!stage || run) return fail('請先結束目前的素材遠征。');
    if (payload.day!==status.today || status.clockBlocked) return fail('日期已變動，請確認台北日期與今日次數。');
    if (!status.byStage[id].remaining) return fail('此關目前沒有剩餘次數。');
    if (sweep && (!status.roadReady || !record.manualClears[id]))
      return fail('掃蕩需首通赤銅礦廊（900 m），並手動通關這一關。');
    if (batch) {
      const count=status.byStage[id].remaining;
      if (payload.count!==count) return fail('今日剩餘次數已變動，請重新確認。');
      const nextRecord=structuredClone(record);
      const draft={materialLedger:nextRecord,dungeonDaily:structuredClone(state.dungeonDaily)};
      for (let i=0;i<count;i++) {
        if (!spendDungeonAttempt(draft,'material',id,now)) return fail('無法使用掃蕩次數，未扣次數。');
        reward(nextRecord,id,'sweep');
      }
      nextRecord.lastReward.amount=count;
      state.dungeonDaily=draft.dungeonDaily;
      state.materialLedger=nextRecord;
      return success('一鍵掃蕩完成，使用 '+count+' 次，已取得'+stage.material+' ×'+count+'。');
    }
    if (sweep) {
      if (!spendDungeonAttempt(state,'material',id,now)) return fail('此關目前沒有剩餘次數。');
      state.materialLedger=record;
      reward(record,id,'sweep');
      return success('掃蕩成功，已取得'+stage.material+' ×1。');
    }
    const fight=startFight(state,stage,difficulty);
    if (!spendDungeonAttempt(state,'material',id,now)) return fail('此關目前沒有剩餘次數。');
    state.materialLedger=record;
    record.revision++;
    state.materialRun={id:record.revision,stageId:id,difficulty,status:'battle',remaining:0,turn:0,fight};
    return success('已使用 1 次進入'+stage.name+'。');
  }
  if (type==='materialExchange') {
    if (!stage || !(record.stock[id]>0)) return fail('目前沒有可兌換的素材。');
    if (id==='treasury') state.coins+=60;
    else if (id==='foundry') addWeapon(state,'bell-hammer');
    else grantDungeonGear(state,2,1);
    record.stock[id]--;
    record.revision++;
    return success('已用 1 份'+stage.material+'換得'+stage.exchange+'。');
  }
  if (!run || payload.runId!==run.id) return fail('這次遠征已結束或更新。');
  if (type==='materialLeave') {
    delete state.materialRun;
    record.revision++;
    return success(run.status==='battle'?'已撤退，本次機會已使用。':'已返回素材選關。');
  }
  if (type!=='materialTurn' || run.status!=='battle' || run.remaining>0) return fail('目前無法發出回合指令。');
  if (payload.slot!==undefined) {
    if (!Number.isInteger(payload.slot) || !run.fight.party[payload.slot] || payload.skillId!=='primary') return fail('請選擇可用的隊員技能。');
    const action=act(run.fight,'cast',{slot:payload.slot,skillId:payload.skillId});
    if (!action.ok) return action;
  }
  run.turn++;
  run.remaining=roundSeconds;
  record.revision++;
  resolveFight(state);
  return success(run.status==='won'?'手動通關，已取得'+MATERIAL_STAGES[run.stageId].material+' ×1。':'第 '+run.turn+' 回合已下達。');
}
