import {outcomeCard,setOutcome} from './ui-outcome.js?v=20261216-outcomes1';
import {confirmSpend} from './transaction-confirm.js?v=20261216-audit-v1';
import {DUNGEON_RESET_LIMIT,DUNGEON_RESET_PRICE} from './dungeon-daily.js?v=20261216-dungeon-reset10';
import {MATERIAL_LIMIT,MATERIAL_STAGES,materialStatus} from './material-expeditions.js?v=20261231-R6.8-monsters1';
import {showDungeonStage,showDungeonFinish} from './dungeon-stage.js?v=20261231-R6.8-monsters1';
import {cardPortrait} from './card-art.js?v=20261221-R5.1';

import {difficultyFor} from './combat-difficulty.js?v=20261231-R6.8-monsters1';
import {dungeonDifficultyPicker} from './dungeon-difficulty-ui.js?v=20261231-R6.8-monsters1';
const mounts=new WeakMap();
const stageArt=id=>'assets/runtime/pic/expedition-battle/'+MATERIAL_STAGES[id].art+'.webp';
const disabled=lock=>lock?' disabled':'';

function selection(view,status,difficulty) {
  const record=view.materialLedger;
  const rows=Object.entries(MATERIAL_STAGES).map(([id,stage])=>{
    const quota=status.byStage[id],remaining=quota.remaining;
    const noEntry=view.readOnly || status.clockBlocked || remaining===0;
    const cleared=Boolean(record?.manualClears[id]);
    const sweep=status.roadReady && cleared;
    const requirements=[!status.roadReady?'主線赤銅礦廊首通（900 m）':'',!cleared?'本關手動首勝':''].filter(Boolean);
    return '<article class="mat-route"><div class="mat-poster"><img src="'+stageArt(id)+'" alt=""><div><small>通關獎勵</small><h3>'+stage.name+'</h3><b>'+stage.material+' ×1</b></div></div>'+
      '<div class="mat-order"><p><strong>今日剩餘 '+remaining+' / '+MATERIAL_LIMIT+' 次</strong> · '+ (sweep?'已開放掃蕩': '開放掃蕩還需'+requirements.join('、'))+'</p><div>'+
      '<button type="button" data-mat="materialStart" data-mat-stage="'+id+'"'+disabled(noEntry)+'>手動出戰 · 1 次</button>'+
      '<button type="button" data-mat="materialSweep" data-mat-stage="'+id+'"'+disabled(noEntry || !sweep)+'>掃蕩一次 · 1 次</button>'+
      '<button type="button" data-mat="materialSweepAll" data-mat-stage="'+id+'" data-mat-count="'+remaining+'"'+disabled(noEntry || !sweep)+'>一鍵掃蕩 · '+remaining+' 次</button></div>'+
      (remaining===0?'<button type="button" class="mat-reset" data-mat="materialReset" data-mat-stage="'+id+'" data-mat-resets="'+quota.resetsUsed+'"'+
      disabled(view.readOnly || !quota.resetsRemaining || (view.stones??0)<DUNGEON_RESET_PRICE)+'>重置 5 次 · '+DUNGEON_RESET_PRICE+' 星石</button>':'')+
      '<p>今日剩餘重置 '+quota.resetsRemaining+'／'+DUNGEON_RESET_LIMIT+' 次'+(remaining===0?(quota.resetsRemaining?
      ((view.stones??0)<DUNGEON_RESET_PRICE?' · 星石不足':' · 用完可重置'):' · 台北 00:00 恢復'):'')+'</p></div></article>';
  }).join('');
  const stock=Object.entries(MATERIAL_STAGES).map(([id,stage])=>{
    const count=record?.stock[id]??0;
    return '<li><div><b>'+stage.material+' ×'+count+'</b><small>'+stage.use+'</small></div><button type="button" data-mat="materialExchange" data-mat-stage="'+id+'"'+
      disabled(view.readOnly || count<1)+'>換'+stage.exchange+'<small>消耗 1 份</small></button></li>';
  }).join('');
  return '<p class="mat-intro">各關額度獨立、不分難度。手動與單次掃蕩各用 1 次；一鍵掃蕩使用本關今日剩餘次數。撤退、戰敗不退還。</p>'+dungeonDifficultyPicker(difficulty)+
    '<div class="mat-routes">'+rows+'</div><section class="mat-stock"><h3>素材兌換</h3><ul>'+stock+'</ul></section>'+
    '<nav class="mat-links"><button type="button" data-open="training">隊員養成</button><button type="button" data-open="armory">隊員裝備</button><button type="button" data-open="expeditions">其他副本</button></nav>';
}

function fightPanel(view) {
  const run=view.materialRun, stage=MATERIAL_STAGES[run.stageId];
  const lock=view.readOnly;
  if (run.status!=='battle') {
    const won=run.status==='won';
    return '<div class="mat-terminal"><img src="'+stageArt(run.stageId)+'" alt=""><h3>'+stage.name+' · '+difficultyFor(run.difficulty).label+'</h3>'+
      outcomeCard({tone:won?'success':'warning',title:won?'手動通關':'戰敗',live:true,
        message:won?stage.material+' ×1 已入素材庫。':'本次機會已使用，可返回選關重新出戰。'})+
      '<button type="button" data-mat="materialLeave"'+disabled(lock)+'>返回素材選關</button></div>';
  }
  const members=run.fight.party.map((hero,slot)=>'<button type="button" data-mat="materialTurn" data-mat-slot="'+slot+'"><img src="'+cardPortrait(hero.id)+
    '" alt=""><span><b>'+hero.skill+'</b><small>'+hero.name+'</small><small data-mat-hero-status></small></span></button>').join('');
  return '<section class="mat-fight"><div class="mat-field"><canvas aria-label="'+stage.name+'的四人戰鬥"></canvas><h3>'+stage.name+' · '+difficultyFor(run.difficulty).label+'</h3></div>'+
    '<div class="mat-foe"><b>'+run.fight.enemy.name+'</b><span data-mat-hp></span><progress max="'+run.fight.enemy.maxHp+'" aria-label="守衛生命"></progress></div>'+
    '<p data-mat-round></p><div class="mat-members">'+members+'</div><div class="mat-battle-orders">'+
    '<button type="button" data-mat="materialTurn" data-mat-basic>全隊普攻一回合</button><button type="button" data-mat="materialLeave"'+disabled(lock)+'>撤退 · 次數不退還</button></div></section>';
}

export function showMaterialExpeditions(body,view,perform) {
  let host=body.querySelector(':scope > .material-expeditions');
  if (!host) {
    host=document.createElement('section');host.className='material-expeditions';
    body.replaceChildren(host);
    const mount={key:'',perform,lastSpend:-Infinity,difficulty:'normal'};
    mounts.set(host,mount);
    host.addEventListener('change',event=>{if(event.target.matches('[data-dungeon-difficulty]')) mount.difficulty=event.target.value;});
    host.addEventListener('click',async event=>{
      const button=event.target.closest('[data-mat]');
      if (!button || button.disabled || event.detail>1) return;
      const type=button.dataset.mat;
      if (type==='materialStart' || type==='materialSweep' || type==='materialSweepAll' || type==='materialReset' || type==='materialExchange') {
        if (performance.now()-mount.lastSpend<400) return;
        mount.lastSpend=performance.now();
      }
      const payload={revision:Number(host.dataset.revision),day:Number(host.dataset.day),difficulty:mount.difficulty};
      if (button.dataset.matStage) payload.stageId=button.dataset.matStage;
      if (type==='materialSweepAll') payload.count=Number(button.dataset.matCount);
      if (host.dataset.runId) payload.runId=Number(host.dataset.runId);
      if (button.dataset.matSlot!==undefined) {payload.slot=Number(button.dataset.matSlot);payload.skillId='primary';}
      if(type==='materialReset'){
        payload.resets=Number(button.dataset.matResets);
        const balance=mount.balance;
        const accepted=await confirmSpend({title:'重置副本次數？',subject:MATERIAL_STAGES[payload.stageId]?.name || '目前素材副本',
          outcome:'補回本關 5 次挑戰。',cost:DUNGEON_RESET_PRICE,balance,
          currency:'星石',action:'確認重置',trigger:button});
        if(!accepted || !host.isConnected || !host.closest('dialog')?.open)return;
        if(mount.balance!==balance){setOutcome(host.querySelector('.mat-feedback'),{tone:'warning',title:'星石餘額已變動',message:'請重新確認後再重置。'});return;}
      }
      const response=mount.perform(type,payload);
      if (response?.message && (!response.ok || ['materialSweep','materialSweepAll','materialReset','materialExchange'].includes(type))) {
        if(response.ok && ['materialSweep','materialSweepAll'].includes(type)) host.querySelector('.mat-recent-reward')?.remove();
        const labels={materialSweep:'掃蕩完成',materialSweepAll:'掃蕩完成',materialReset:'重置完成',materialExchange:'兌換完成'};
        setOutcome(host.querySelector('.mat-feedback'),{tone:response.ok?'success':'error',
          title:response.ok?labels[type]:'素材副本操作未完成',message:response.message});
      }
    });
  }
  const mount=mounts.get(host),status=materialStatus(view),run=view.materialRun;
  if(showDungeonFinish(host.querySelector('.mat-field canvas'),run))return;
  mount.perform=perform;mount.balance=view.stones;
  host.dataset.revision=status.revision;host.dataset.day=status.today;host.dataset.runId=run?.id??'';
  const key=JSON.stringify([status.today,run?.status==='battle'?null:status.revision,status.roadReady,status.clockBlocked,view.readOnly,view.stones,run?.id,run?.status,Object.values(status.byStage).map(stage=>[stage.remaining,stage.resetsUsed])]);
  if (key!==mount.key) {
    const receipt=view.materialLedger?.lastReward, received=receipt && MATERIAL_STAGES[receipt.stageId];
    const receiptCard=received && run?.status!=='won' ? outcomeCard({tone:'success',title:'最近入庫 · '+received.name,className:'mat-recent-reward',
      message:(receipt.kind==='sweep'?'掃蕩':'手動')+'取得 '+received.material+' ×'+(receipt.amount??1)+'。'}) : '';
    host.innerHTML='<header class="mat-head"><div><small>與野外分開作戰</small><h2>素材遠征</h2></div><div><b>每關免費 '+MATERIAL_LIMIT+' 次</b><small>台北時間 00:00 更新</small></div></header>'+
      (status.carried?'<p class="mat-intro">舊版今日的共用次數暫自各關扣抵，台北零時後恢復每關 '+MATERIAL_LIMIT+' 次。</p>':'')+
      (view.readOnly?outcomeCard({tone:'warning',title:'此分頁僅供查看',message:'請回到主分頁下令。'}):'')+
      (status.clockBlocked?outcomeCard({tone:'warning',title:'裝置日期需要校準',message:'裝置時間早於已使用紀錄，請校準日期。'}):'')+
      '<div class="mat-feedback" role="status" aria-atomic="true"></div>'+ (receiptCard || '') +
      (run?fightPanel(view):selection(view,status,mount.difficulty));
    if(run?.status==='battle' && mount.room!==run.id)body.scrollTop=0;
    mount.room=run?.id;
    mount.key=key;
  }
  if (run?.status!=='battle') return;
  const fight=run.fight, waiting=run.remaining<=0,locked=view.readOnly || !waiting;
  const canvas=host.querySelector('canvas');
  showDungeonStage(canvas,fight,stageArt(run.stageId));
  host.querySelector('[data-mat-hp]').textContent=Math.max(0,Math.ceil(fight.enemy.hp))+' / '+fight.enemy.maxHp;
  host.querySelector('progress').value=Math.max(0,fight.enemy.hp);
  host.querySelector('[data-mat-round]').textContent=waiting?'第 '+(run.turn+1)+' 回合 · 選擇一名隊員施技，或指揮全隊普攻。':'第 '+run.turn+' 回合交戰中 · '+run.remaining.toFixed(1)+' 秒';
  host.querySelector('[data-mat-basic]').disabled=locked;
  host.querySelectorAll('[data-mat-slot]').forEach((b,slot)=>{
    const hero=fight.party[slot];
    b.disabled=locked || hero.hp<=0 || hero.cd>0;
    b.querySelector('[data-mat-hero-status]').textContent=hero.hp<=0?'倒下':Math.ceil(hero.hp)+' HP'+(hero.cd>0?' · '+Math.ceil(hero.cd)+' 秒':'');
  });
}
