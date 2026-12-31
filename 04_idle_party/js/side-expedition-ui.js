import {outcomeCard,setOutcome} from './ui-outcome.js?v=20261216-outcomes1';
import {showDungeonStage,showDungeonFinish} from './dungeon-stage.js?v=20261231-R6.8-monsters1';
import {expeditions,sideSweepUnlocked} from './side-expeditions.js?v=20261231-R6.8-monsters1';
import {GEAR} from './equipment.js?v=20261231-R6.8-monsters1';
import {getHeroSkills,skillCooldown} from './hero-skills.js?v=20261221-17b';
import {renderSkillIcon} from './battle-skills-ui.js?v=20261221-R5.1';
import {DUNGEON_DAILY_LIMIT,DUNGEON_RESET_LIMIT,DUNGEON_RESET_PRICE,dungeonDayStatus} from './dungeon-daily.js?v=20261216-dungeon-reset10';
import {difficultyFor} from './combat-difficulty.js?v=20261231-R6.8-monsters1';
import {dungeonDifficultyPicker} from './dungeon-difficulty-ui.js?v=20261231-R6.8-monsters1';
const art=id=>'assets/runtime/pic/services/'+id+'.webp';
const battleArt=id=>new URL('../assets/runtime/pic/expedition-battle/'+id+'.webp',import.meta.url).href;
const zoneNames={boss:'銅角洞窟',supply:'護送礦車',explore:'雙徑井口',spring:'回聲星泉',vault:'守護寶庫'};
const zoneOf=run=>run.type==='explore' && run.route ? run.route : run.type;

function clearCount(view, id) {
  return view.sideClears?.[id] || 0;
}

function renderMember(hero, slot, lock) {
  const skills = getHeroSkills(hero);
  const passive = skills.find(skill=>skill.id==='passive');
  const casts = skills.filter(skill=>skill.id!=='passive').map(skill=>
    '<button type="button" data-side-cast="'+skill.id+'" data-side-slot="'+slot+'"'+lock+'>'+
    renderSkillIcon(hero.id,skill.id)+'<span>'+skill.name+'<small data-side-cooldown></small></span></button>'
  ).join('');
  const trait = passive ? '<p class="side-passive" title="'+passive.description+'">'+
    renderSkillIcon(hero.id,passive.id)+'<span>天生被動 · '+passive.name+'</span></p>' : '';
  return '<div class="side-member"><b>'+hero.name+'</b><small data-side-health></small><div>'+casts+'</div>'+
    trait+'</div>';
}

function previewStage(section, view, id, quota) {
  const stage=expeditions[id];
  const clears=clearCount(view,id);
  const artImage=section.querySelector('.side-key-art');
  artImage.src=art(id);
  artImage.dataset.region=id;
  section.querySelector('.side-region-type').textContent=stage.type;
  section.querySelector('.side-region-title').textContent=stage.name;
  section.querySelector('.side-objective').textContent=stage.note;
  section.querySelector('.side-enter-status').textContent=quota[id].remaining?'已開放 · 免費進入':'本輪次數已用完';
  section.querySelector('.side-progress').textContent=(clears ? '已通關 '+clears+' 次' : '尚未通關')+' · 今日剩餘 '+quota[id].remaining+' / '+DUNGEON_DAILY_LIMIT+' 次';
  section.querySelector('.side-coins').textContent=stage.coins+' 金幣'+(id==='explore'?'（寶庫另加 20）':'');
  // Each area's clear counter advances independently through both rows of the equipment sheet.
  section.querySelector('.side-drop').textContent=GEAR[clears % GEAR.length].name;
  const difficulty=section.querySelector('[data-dungeon-difficulty]').value;
  const sweep=section.querySelector('[data-side-sweep]');
  const unlocked=sideSweepUnlocked(view,id,difficulty);
  sweep.dataset.sideSweep=id;
  sweep.dataset.count=quota[id].remaining;
  sweep.disabled=view.readOnly || !quota[id].remaining || !unlocked;
  sweep.textContent='一鍵掃蕩 · '+quota[id].remaining+' 次';
  const reset=section.querySelector('[data-side-reset]');
  reset.dataset.sideReset=id;
  reset.dataset.resets=quota[id].resetsUsed;
  reset.hidden=quota[id].remaining>0;
  reset.disabled=view.readOnly || !quota[id].resetsRemaining || (view.stones??0)<DUNGEON_RESET_PRICE;
  reset.textContent='重置 5 次 · '+DUNGEON_RESET_PRICE+' 星石';
  section.querySelector('.side-reset-status').textContent='今日剩餘重置 '+quota[id].resetsRemaining+'／'+DUNGEON_RESET_LIMIT+' 次'+
    (!quota[id].remaining && quota[id].resetsRemaining && (view.stones??0)<DUNGEON_RESET_PRICE?' · 星石不足':'');
  section.querySelector('.side-sweep-help').textContent=!quota[id].remaining?(quota[id].resetsRemaining?'本輪次數用完，可重置補回 5 次。':'今日額度用完，台北時間 00:00 恢復。'):
    !unlocked?'先手動通關此難度，才能掃蕩。':'一次使用本關所有剩餘次數。'+(id==='explore'?'不含寶庫額外報酬。':'');
  for(const choice of section.querySelectorAll('[data-side-preview]')) {
    const active=choice.dataset.sidePreview===id;
    choice.setAttribute('aria-pressed',String(active));
    choice.closest('.side-route-row').classList.toggle('side-chosen',active);
  }
}

function renderSelection(view,quota,selectedDifficulty) {
  const rows=Object.entries(expeditions).map(([id,stage])=>{
    const clears=clearCount(view,id);
    const lock=view.readOnly || !quota[id].remaining?' disabled':'';
    return '<li class="side-route-row"><button type="button" class="side-preview" data-side-preview="'+id+
      '" aria-label="預覽'+stage.name+'" aria-controls="side-region-detail" aria-pressed="false"><img src="'+art(id)+
      '" alt=""><span class="side-route-words"><small>'+stage.type+' · '+(clears?'已通關 '+clears+' 次':'尚未通關')+' · 今日 '+quota[id].remaining+' / '+DUNGEON_DAILY_LIMIT+' 次'+
      '</small><strong>'+stage.name+'</strong></span></button><button type="button" class="side-enter" data-side-start="'+id+
      '" aria-label="進入'+stage.name+'"'+lock+'>進入<span aria-hidden="true">›</span></button></li>';
  }).join('');
  return '<section class="side-selection"><header id="side-region-detail" aria-live="polite"><div class="side-showcase">'+
    '<img class="side-key-art" alt=""><div class="side-overlay"><small class="side-region-type"></small><h3 class="side-region-title"></h3>'+
    '<p class="side-objective"></p></div></div><div class="side-facts"><p><span>通關報酬</span> <b class="side-coins"></b> <b class="side-drop"></b></p>'+
    '<p><span>進入條件</span> <b class="side-enter-status"></b> <small class="side-progress"></small></p></div><div class="side-sweep-actions"><button type="button" class="side-sweep" data-side-sweep disabled></button><p class="side-sweep-help"></p><button type="button" class="side-sweep" data-side-reset hidden></button><p class="side-reset-status"></p></div></header>'+
    '<div class="side-route-board"><div class="side-route-label"><h3>選擇副本</h3>'+dungeonDifficultyPicker(selectedDifficulty)+'</div>'+
    '<ul class="side-routes">'+rows+'</ul></div><button type="button" data-open="material" class="material-entry">素材遠征 <span>每關免費 5 次　›</span></button></section>';
}

export function showExpeditions(body,view) {
  const run=view.sideRun;
  if(showDungeonFinish(body.querySelector('.side-field'),run))return;
  const now=Date.now();
  const selectedDifficulty=body.dataset.sideDifficulty || 'normal';
  const quota=Object.fromEntries(Object.keys(expeditions).map(id=>[id,dungeonDayStatus(view,'side',id,now)]));
  body.dataset.sideDay=quota.boss.today;
  const key=JSON.stringify([run?.type,run?.room,run?.status,run?.route,view.readOnly,view.stones,view.sideClears,view.sideManualClears,...Object.values(quota)]);
  if(body.dataset.sideScreen!==key || !body.querySelector('.side-expeditions')) {
    // Anchor new encounters once. Preserve manual scrolling during combat.
    const room=run?.status==='battle' ? [run.type,run.room,run.route].join('/') : '';
    const entering=room && body.querySelector('.side-arena')?.dataset.room!==room;
    body.dataset.sideScreen=key;
    const lock=view.readOnly?' disabled':'';
    let content;
    if(!run) {
      content=renderSelection(view,quota,selectedDifficulty);
    } else {
      const d=expeditions[run.type],f=run.fight;
      const zone=zoneOf(run);
      const heading='<header class="side-run-heading"><small>'+d.type+' · '+difficultyFor(run.difficulty).label+' · 第 '+run.room+' 室</small><h3>'+d.name+'</h3></header>';
      if(run.status==='battle') {
        content='<div class="side-arena"><canvas class="side-field" data-art-zone="'+zone+'" aria-label="'+zoneNames[zone]+'，四人小隊與守衛的交戰及招式預警"></canvas>'+heading+'</div>'+
          '<div class="side-enemy"><strong>'+f.enemy.name+'</strong><progress aria-label="守衛生命" max="'+f.enemy.maxHp+'"></progress><span class="side-warning"></span></div>'+
          '<div class="side-team">'+f.party.map((hero,slot)=>renderMember(hero,slot,lock)).join('')+'</div>';
      } else if(run.status==='choice') {
        content='<div class="side-location"><img src="'+battleArt('explore')+'" alt="">'+heading+'</div>'+
          '<div class="side-choice-heading"><h3>井底出現兩條路</h3><p>選一道門，繼續探索。</p></div><div class="side-route-choices">'+
          '<button data-side-route="spring"'+lock+'><img src="'+battleArt('spring')+'" alt=""><span><strong>星泉</strong><small>回復半數生命</small></span></button>'+
          '<button data-side-route="vault"'+lock+'><img src="'+battleArt('vault')+'" alt=""><span><strong>寶庫</strong><small>挑戰守衛 · 額外 20 金幣</small></span></button></div>';
      } else {
        const won=run.status==='won';
        content='<div class="side-result" data-result="'+(won?'won':'defeat')+'"><div class="side-result-scene"><img src="'+battleArt(zone)+'" alt="">'+
          '<div class="side-result-caption"><small>'+zoneNames[zone]+' · 第 '+run.room+' 室</small><h3>'+(won?'委託完成':'小隊撤退')+'</h3></div></div>';
        if(won) {
          const r=run.receipt;
          content+='<div class="side-payout"><img src="'+battleArt('return')+'" alt="驛站交件桌">'+
            outcomeCard({tone:'success',title:'通關獎勵已入帳',message:r.coins+' 金幣'+(r.item?' · '+r.item:'')+'。本副本已完成 '+r.clear+' 次。',live:true})+'</div>';
        } else {
          content+=outcomeCard({tone:'warning',title:'本次未通關',message:'回到驛站調整隊伍，再挑戰'+d.name+'。',live:true});
        }
        content+='</div>';
      }
      content+='<button class="side-back" data-side-leave'+lock+'>'+(run.status==='won'||run.status==='defeat'?'返回野外':'撤離副本，返回野外')+'</button>';
    }
    // The escort continues in the same mine. Keep the decoded landscape and sprites.
    const mine=room==='supply/2/' && body.querySelector('.side-arena[data-room="supply/1/"] canvas');
    body.innerHTML='<section class="side-expeditions">'+
      (view.readOnly?outcomeCard({tone:'warning',title:'此分頁僅供查看',message:'請回到主分頁操作副本。'}):'')+
      '<div class="side-feedback" role="status" aria-atomic="true"></div>'+content+'</section>';
    if(mine)body.querySelector('.side-field').replaceWith(mine);
    if(!run) {
      const section=body.querySelector('.side-selection');
      const selected=body.dataset.sideSelection;
      previewStage(section,view,Object.hasOwn(expeditions,selected)?selected:'boss',quota);
      section.querySelector('[data-dungeon-difficulty]').addEventListener('change',event=>{body.dataset.sideDifficulty=event.target.value;const stage=body.dataset.sideSelection;previewStage(section,view,Object.hasOwn(expeditions,stage)?stage:'boss',quota);});
      section.addEventListener('click',event=>{
        const choice=event.target.closest('[data-side-preview]');
        if(!choice)return;
        body.dataset.sideSelection=choice.dataset.sidePreview;
        previewStage(section,view,choice.dataset.sidePreview,quota);
      });
    } else {
      body.dataset.sideSelection=run.type;
      if(room)body.querySelector('.side-arena').dataset.room=room;
      if(entering)body.scrollTop=0;
    }
  }
  if(run?.status!=='battle')return;
  const f=run.fight;
  const canvas=body.querySelector('.side-field');
  showDungeonStage(canvas,f,battleArt(canvas.dataset.artZone));
  body.querySelector('.side-enemy progress').value=Math.max(0,f.enemy.hp);
  body.querySelector('.side-enemy').classList.toggle('side-telling',f.enemy.windup>0);
  body.querySelector('.side-warning').textContent=f.enemy.windup>0?f.enemy.tell+' · '+f.enemy.windup.toFixed(1)+' 秒':(f.lastEvent?.text||'交戰中');
  body.querySelectorAll('.side-member').forEach((row,i)=>{
    const h=f.party[i];
    row.querySelector('[data-side-health]').textContent=Math.ceil(h.hp)+' / '+h.maxHp+' HP';
    row.querySelectorAll('[data-side-cast]').forEach(button=>{
      const cd=Math.ceil(skillCooldown(h,button.dataset.sideCast));
      const counter = button.querySelector('[data-side-cooldown]');
      const status = cd > 0 ? ' '+cd+' 秒' : '';
      if (counter.textContent !== status) counter.textContent = status;
      button.disabled=view.readOnly||h.hp<=0||cd>0;
    });
  });
}

export function showSideOutcome(body,response,title) {
  return setOutcome(body.querySelector('.side-feedback'),{
    tone:response?.tone || (response?.ok?'success':'error'),
    title:title || (response?.ok?'副本操作完成':'副本操作未完成'),
    message:response?.message
  });
}
