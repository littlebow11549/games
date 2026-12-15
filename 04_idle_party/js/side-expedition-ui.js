import {createScene} from './scene.js?v=atlas-1';
import {expeditions} from './side-expeditions.js';
import {GEAR} from './equipment.js';
import {getHeroSkills,skillCooldown} from './hero-skills.js';
const scenes=new WeakMap();
const art=id=>'assets/runtime/pic/services/'+id+'.webp';

function clearCount(view, id) {
  return view.sideClears?.[id] || 0;
}

function previewStage(section, view, id) {
  const stage=expeditions[id];
  const clears=clearCount(view,id);
  const artImage=section.querySelector('.side-key-art');
  artImage.src=art(id);
  artImage.dataset.region=id;
  section.querySelector('.side-region-type').textContent=stage.type;
  section.querySelector('.side-region-title').textContent=stage.name;
  section.querySelector('.side-objective').textContent=stage.note;
  section.querySelector('.side-progress').textContent=clears ? '已通關 '+clears+' 次' : '尚未通關';
  section.querySelector('.side-coins').textContent=stage.coins+' 金幣'+(id==='explore'?'（寶庫另加 20）':'');
  // Each area's clear counter advances independently through both rows of the equipment sheet.
  section.querySelector('.side-drop').textContent=GEAR[clears % GEAR.length].name;
  for(const choice of section.querySelectorAll('[data-side-preview]')) {
    const active=choice.dataset.sidePreview===id;
    choice.setAttribute('aria-pressed',String(active));
    choice.closest('.side-route-row').classList.toggle('side-chosen',active);
  }
}

function renderSelection(view) {
  const lock=view.readOnly?' disabled':'';
  const rows=Object.entries(expeditions).map(([id,stage])=>{
    const clears=clearCount(view,id);
    return '<li class="side-route-row"><button type="button" class="side-preview" data-side-preview="'+id+
      '" aria-label="預覽'+stage.name+'" aria-controls="side-region-detail" aria-pressed="false"><img src="'+art(id)+
      '" alt=""><span class="side-route-words"><small>'+stage.type+' · '+(clears?'已通關 '+clears+' 次':'尚未通關')+
      '</small><strong>'+stage.name+'</strong></span></button><button type="button" class="side-enter" data-side-start="'+id+
      '" aria-label="進入'+stage.name+'"'+lock+'>進入<span aria-hidden="true">›</span></button></li>';
  }).join('');
  return '<section class="side-selection"><header id="side-region-detail" aria-live="polite"><div class="side-showcase">'+
    '<img class="side-key-art" alt=""><div class="side-overlay"><small class="side-region-type"></small><h3 class="side-region-title"></h3>'+
    '<p class="side-objective"></p></div></div><div class="side-facts"><p><span>通關報酬</span> <b class="side-coins"></b> <b class="side-drop"></b></p>'+
    '<p><span>進入條件</span> 已開放 · 免費進入 <small class="side-progress"></small></p></div></header>'+
    '<div class="side-route-board"><div class="side-route-label"><h3>選擇副本</h3></div>'+
    '<ul class="side-routes">'+rows+'</ul></div></section>';
}

export function showExpeditions(body,view) {
  const run=view.sideRun;
  const key=JSON.stringify([run?.type,run?.room,run?.status,run?.route,view.readOnly,view.sideClears]);
  if(body.dataset.sideScreen!==key || !body.querySelector('.side-expeditions')) {
    body.dataset.sideScreen=key;
    const lock=view.readOnly?' disabled':'';
    let content;
    if(!run) {
      content=renderSelection(view);
    } else {
      const d=expeditions[run.type],f=run.fight;
      content='<div class="side-mast"><img src="'+art(run.type)+'" alt=""><div><small>'+d.type+' · 第 '+run.room+' 室</small><h3>'+d.name+'</h3></div></div>';
      if(run.status==='battle') {
        content+='<canvas class="side-field" aria-label="副本中四人小隊與守衛的位置及招式預警"></canvas><div class="side-enemy"><strong>'+f.enemy.name+'</strong><progress aria-label="守衛生命" max="'+f.enemy.maxHp+'"></progress><span class="side-warning"></span></div>'+
          '<div class="side-team">'+f.party.map((h,i)=>'<div class="side-member"><b>'+h.name+'</b><small data-side-health></small><div>'+
          getHeroSkills(h).filter(s=>s.id!=='passive').map(s=>'<button data-side-cast="'+s.id+'" data-side-slot="'+i+'"'+lock+'>'+s.name+'</button>').join('')+'</div></div>').join('')+'</div>';
      } else if(run.status==='choice') {
        content+='<h3>井底出現兩條路</h3><p>星泉能修整隊伍。寶庫的守衛較強，通過可額外帶回 20 金幣。</p><button data-side-route="spring"'+lock+'>星泉 · 回復半數生命</button> <button data-side-route="vault"'+lock+'>寶庫 · 迎戰守衛</button>';
      } else if(run.status==='won') {
        const r=run.receipt;
        content+='<h3>委託完成</h3><p>已入帳 '+r.coins+' 金幣'+(r.item?'、'+r.item:'')+'。本副本已完成 '+r.clear+' 次。</p>';
      } else {content+='<h3>小隊撤退</h3><p>帶回這次的經驗，回驛站重新整備。</p>';}
      content+='<button class="side-back" data-side-leave'+lock+'>'+(run.status==='won'||run.status==='defeat'?'返回野外':'撤離副本，返回野外')+'</button>';
    }
    body.innerHTML='<section class="side-expeditions">'+content+'</section>';
    if(!run) {
      const section=body.querySelector('.side-selection');
      const selected=body.dataset.sideSelection;
      previewStage(section,view,Object.hasOwn(expeditions,selected)?selected:'boss');
      section.addEventListener('click',event=>{
        const choice=event.target.closest('[data-side-preview]');
        if(!choice)return;
        body.dataset.sideSelection=choice.dataset.sidePreview;
        previewStage(section,view,choice.dataset.sidePreview);
      });
    } else {
      body.dataset.sideSelection=run.type;
    }
  }
  if(run?.status!=='battle')return;
  const f=run.fight;
  const canvas=body.querySelector('.side-field');
  if(!scenes.has(canvas))scenes.set(canvas,createScene(canvas));
  scenes.get(canvas).render(f,performance.now()/1000);
  body.querySelector('.side-enemy progress').value=Math.max(0,f.enemy.hp);
  body.querySelector('.side-warning').textContent=f.enemy.windup>0?f.enemy.tell+' · '+f.enemy.windup.toFixed(1)+' 秒':(f.lastEvent?.text||'交戰中');
  body.querySelectorAll('.side-member').forEach((row,i)=>{
    const h=f.party[i];
    row.querySelector('[data-side-health]').textContent=Math.ceil(h.hp)+' / '+h.maxHp+' HP';
    row.querySelectorAll('[data-side-cast]').forEach(button=>{
      const skill=getHeroSkills(h).find(s=>s.id===button.dataset.sideCast);
      const cd=Math.ceil(skillCooldown(h,skill.id));
      button.textContent=skill.name+(cd>0?' '+cd+'s':'');
      button.disabled=view.readOnly||h.hp<=0||cd>0;
    });
  });
}
