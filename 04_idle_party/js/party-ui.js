import {planTraining,teamTrainingButton} from './training-plan-ui.js?v=20261231-R6.8-monsters1';
import {limitedStatus} from './recruit-week.js?v=weekly1';
import {dutyLabel} from './roster-expansion.js?v=20261221-weekly1';
import {renderEquippedSummary, renderRoleEquipmentRail} from './arsenal-ui.js?v=20261231-R6.8-monsters1';
import {rosterCapacity} from './recruit-capacity.js?v=20261221-17b';
import {renderSkillBook, renderSkillIcon} from './battle-skills-ui.js?v=20261221-R5.1';
import {getBreakthrough, renderBreakthrough, starPassives} from './breakthrough.js?v=20261215-R3.3';
import {canPlaceMember, trainingBlocked, getTrainingQuote, getMaxTrainingQuote, MAX_HERO_LEVEL, ROSTER} from './model.js?v=20261231-R6.8-monsters1';

import {getHeroSkills} from './hero-skills.js?v=20261221-17b';
import {healingSkills, characterPower, squadPower} from './party-power.js?v=20261231-R6.8-monsters1';
import {cardArt, cardPortrait as portrait} from './card-art.js?v=20261221-R5.1';
const num = value => value.toLocaleString('zh-TW');
const rank = {N:0,R:1,SR:2,SSR:3,UR:4,RAINBOW:5};
const orderBadge=i=>'<span class="ds-seat-order" aria-hidden="true"><b>'+(i+1)+'</b></span>';
function idPlate(hero, extra='') {
  return '<span class="atlas-rarity recruit-rank">'+hero.rarity+'</span><span class="atlas-role">'+dutyLabel[hero.duty].slice(0,1)+'</span>'+extra;
}
function portraitHeader(hero, q, view, rosterOverlay = '') {
  const unlocked=q.ok;
  return '<article class="atlas-lead recruit-framed" data-rarity="'+hero.rarity+'" data-hero="'+hero.id+'"><div class="atlas-hero-art"><img src="'+cardArt(hero.id)+'" alt="'+hero.name+'"></div>'+
    '<div class="atlas-funds"><span aria-label="星石">✦　'+num(view.stones)+'</span><span aria-label="金幣">◆　'+num(view.coins)+'</span></div>'+
    (rosterOverlay || '<div class="atlas-caption"><small><b class="recruit-rank">'+hero.rarity+'</b>　／　'+(hero.row==='front'?'前排':'後排')+'</small><h3>'+hero.name+'</h3><b>'+hero.role+'</b><span>'+(unlocked?'Lv. '+num(q.level):hero.limitedOnly?limitedStatus(hero.id)+' · 尚未招募':'尚未招募')+'</span></div><button type="button" aria-haspopup="dialog" class="art-trigger" data-view-art="'+hero.id+'" aria-label="看'+hero.name+'大圖"><span>看大圖</span></button>')+'</article>';
}
function rosterIdentity(hero, q, recommendation) {
  const status=q.ok?'Lv. '+num(q.level):hero.limitedOnly?limitedStatus(hero.id)+' · 尚未招募':'尚未招募';
  return '<header class="roster-identity"><h3 class="roster-name">'+hero.name+'</h3>'+
    '<p class="roster-meta recruit-framed" data-rarity="'+hero.rarity+'"><b class="recruit-rank">'+hero.rarity+'</b><span>'+(hero.row==='front'?'前排':'後排')+
    '</span><span>'+hero.role+'</span><span>'+status+'</span></p>'+
    '<div class="atlas-commands roster-auto">'+recommendation+'</div></header>';
}
function orderBadgeFor(v,id){const i=v.party.findIndex(h=>h.id===id);return i<0?'':orderBadge(i);}
function renderHealingValue(hero,v) {
  const skills=healingSkills(hero);
  if(!skills.length)return '';
  const adjust=starPassives(v,hero.id).cooldown;
  const passive=getHeroSkills(hero).find(skill=>skill.id==='passive');
  return '<section class="hero-detail-healing" aria-labelledby="healing-title"><header><h4 id="healing-title">治療支援</h4><span>不計入戰力分數</span></header>'+
    '<ul>'+skills.map(skill=>'<li><b>'+skill.name+'<span>冷卻 '+Math.max(1,skill.cooldown+adjust)+' 秒</span></b><small>'+skill.description+'</small></li>').join('')+'</ul>'+
    '<p><b>'+passive.name+'</b>　'+passive.description+'</p></section>';
}
function trainingButtons(id, blocked, q) {
  const state = blocked || !q.canTrain ? ' disabled' : '';
  return '<button type="button" data-quick-single="'+id+'"'+(blocked||q.atCap?' disabled':'')+'>指定升級</button>'+
    '<button type="button" data-quick-train="'+id+'"'+state+'>一鍵升級</button>';
}
function renderHeroDetail(v,hero,q,expanded,overlay=false) {
  const owned=q.ok;
  const blocked=v.readOnly || v.phase==='battle' || v.sideRun?.status==='battle' || v.materialRun?.status==='battle';
  const quickReason=blocked?(v.readOnly?'目前為唯讀，無法變更。':'戰鬥中，請於整備時調整。'):q.message;
  const {stars,nextCopies,copies}=getBreakthrough(v,hero);
  const starsArt=Array.from({length:7},(_,i)=>'<i class="star-node'+(i<stars?' lit':'')+'"></i>').join('');
  const collection=q.active?'上陣':'候補';
  const rankLabel=hero.rarity;
  const rating=overlay?characterPower(v,hero.id,q):null;
  const power=rating?'<section class="hero-detail-power" aria-label="角色戰力"><header><h4>角色戰力</h4><strong data-character-power="'+rating.score+'">'+num(rating.score)+'</strong></header>'+
    '<dl><div><dt>普攻</dt><dd>'+num(rating.attack)+'</dd></div><div><dt>生命</dt><dd>'+num(rating.maxHp)+'</dd></div><div><dt>守備</dt><dd>'+num(rating.guard)+'</dd></div></dl>'+
    '<small>依養成、突破、配裝與稀有度估算；不計治療或臨時增益。</small></section>':'';
  const open=name=>expanded.includes(name)?' open':'';
  return '<section class="hero-detail" id="hero-detail" data-inspected="'+hero.id+'" aria-labelledby="hero-detail-title">'+
    '<header class="hero-detail-head recruit-framed" data-rarity="'+rankLabel+'"><img src="'+portrait(hero.id)+'" alt="" width="54" height="62">'+
    '<div>'+(overlay?'<span class="hero-detail-kicker">隊員卡冊 ／ 角色詳情</span>':'')+'<p><b class="recruit-rank">'+rankLabel+'</b><span>'+(hero.row==='front'?'前排':'後排')+' · '+hero.role+'</span></p>'+
    '<h3 id="hero-detail-title" tabindex="-1">'+hero.name+'</h3><small>'+(owned?'Lv.'+q.level+' · '+collection:'尚未招募')+'</small></div>'+
    '<button type="button" data-close-hero-detail aria-label="關閉角色詳情">×</button></header>'+
    (owned?'<div class="hero-detail-quick atlas-commands" aria-label="角色快捷操作">'+
      trainingButtons(hero.id,trainingBlocked(v),q)+
      '<button type="button" data-quick-gear="'+hero.id+'"'+(blocked?' disabled':'')+'>一鍵裝備</button></div>'+
      '<p class="hero-detail-quick-note" data-quick-receipt role="status">'+quickReason+'</p>':'')+
    power+(overlay?renderHealingValue(hero,v):'')+(owned?'<section class="hero-detail-stars" aria-label="突破 '+stars+' 星"><header><h4>目前突破</h4><strong>'+stars+
      ' 星'+(stars===7?' · 滿突':'')+'</strong></header><div class="star-track" aria-hidden="true">'+starsArt+'</div><small>'+
      (nextCopies?'距 '+(stars+1)+' 星還差 '+Math.max(0,nextCopies-copies)+' 張':'同角色累計招募 '+copies+' 張')+'</small></section>'+
      renderEquippedSummary(v,hero):'<p class="hero-detail-locked">尚未招募，沒有突破進度或穿戴裝備。</p>')+
    '<details class="hero-detail-extra" data-detail-fold="skills"'+open('skills')+'><summary>角色招式</summary><div class="atlas-skill">'+
    renderSkillBook(hero,starPassives(v,hero.id).cooldown)+'</div></details>'+
    (owned?'<details class="hero-detail-extra" data-detail-fold="stars"'+open('stars')+'><summary>突破效果</summary>'+renderBreakthrough(v,hero)+'</details>':'')+
    (overlay?'':'<button type="button" class="hero-detail-guide" data-hero-guide="'+hero.id+'">角色圖鑑 ↗</button>')+'</section>';
}
const role07Safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const role07Mark={primary:'一',secondary:'二',ultimate:'奧',passive:'被'};
function renderRole07(v,hero,q,expanded,slot) {
  const e=role07Safe, owned=q.ok;
  const blocked=v.readOnly||v.phase==='battle'||v.sideRun?.status==='battle'||v.materialRun?.status==='battle';
  const reason=blocked?(v.readOnly?'目前為唯讀，無法變更。':'戰鬥中，請於整備時調整。'):q.message;
  const rating=characterPower(v,hero.id,q);
  const {stars,nextCopies,copies}=getBreakthrough(v,hero);
  const open=key=>expanded.includes(key)?' open':'';
  const talent=getHeroSkills(hero);
  const stats=rating?'<dl class="role07-stats"><div><dt>角色戰力</dt><dd data-character-power="'+rating.score+'">'+num(rating.score)+'</dd></div>'+
    [['普攻',rating.attack],['生命',rating.maxHp],['守備',rating.guard]].map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+num(value)+'</dd></div>').join('')+'</dl>':'';
  return '<section class="hero-detail role07" data-inspected="'+e(hero.id)+'" aria-labelledby="hero-detail-title">'+
    '<div class="role07-stage"><button type="button" class="role07-art" data-view-art="'+e(hero.id)+'" aria-haspopup="dialog" aria-label="看'+e(hero.name)+'大圖"><img src="'+cardArt(hero.id)+'" alt=""></button>'+
    '<span class="role07-caption">角色詳情</span><button type="button" class="role07-x" data-close-hero-detail aria-label="關閉角色詳情">×</button>'+
    '<div class="role07-side"><header class="role07-id"><div><b class="recruit-rank">'+e(hero.rarity)+'</b><span>'+(hero.row==='front'?'前排':'後排')+' · '+dutyLabel[hero.duty]+' · '+e(hero.role)+'</span></div>'+
      '<h3 id="hero-detail-title" tabindex="-1">'+e(hero.name)+'</h3><div class="role07-level"><b>'+(owned?'Lv.'+num(q.level):'尚未招募')+'</b>'+
      (owned?'<span aria-label="突破 '+stars+' 星">'+('✦'.repeat(stars)+'◇'.repeat(7-stars))+'</span>':'')+'</div></header>'+
    '<div class="role07-board"><div class="role07-tabs" role="group" aria-label="角色資料分頁"><button type="button" data-role-tab="info" aria-pressed="true">資訊</button><button type="button" data-role-tab="pet" aria-pressed="false">靈寵</button></div>'+
    '<div data-role-tab-panel="info">'+stats+
      '<section class="role07-skills" aria-label="角色招式"><h4>角色技能</h4><div class="role07-skill-row">'+talent.map(skill=>'<button type="button" aria-label="'+e(skill.name)+'" aria-pressed="false" data-role-skill="'+e(skill.id)+'" data-role-skill-name="'+e(skill.name)+'">'+
      (renderSkillIcon(hero.id,skill.id)||'<span aria-hidden="true">'+role07Mark[skill.id]+'</span>')+'</button>').join('')+
      '</div><p data-role-skill-name-readout aria-live="polite"></p></section></div><p data-role-tab-panel="pet" hidden class="role07-pet">靈寵位置預留</p></div>'+
    (owned?'<div class="role07-actions">'+trainingButtons(e(hero.id),trainingBlocked(v),q)+'<button type="button" data-quick-gear="'+e(hero.id)+'"'+(blocked?' disabled':'')+'>一鍵裝備</button></div>':'')+
    '</div></div>'+
    (owned?renderRoleEquipmentRail(v,hero,blocked)+'<p class="role07-receipt" data-quick-receipt role="status">'+e(reason ?? '')+'</p>':'<p class="role07-receipt">尚未招募，沒有突破進度或穿戴裝備。</p>')+
    (canPlaceMember(v,hero.id,slot)?'<button type="button" class="ds-action ds-action--quiet" data-swap="'+e(hero.id)+'">'+
      (q.active?'對調':'換入')+(slot<2?'前排':'後排')+(slot%2+1)+' · '+e(v.party[slot].name)+'</button>':'')+
    renderHealingValue(hero,v)+
    '<details class="hero-detail-extra" data-detail-fold="skills"'+open('skills')+'><summary>招式說明</summary><div class="atlas-skill">'+renderSkillBook(hero,starPassives(v,hero.id).cooldown)+'</div></details>'+
    (owned?'<details class="hero-detail-extra" data-detail-fold="stars"'+open('stars')+'><summary>突破效果 · '+stars+' 星</summary><p>'+(nextCopies?'距 '+(stars+1)+' 星還差 '+Math.max(0,nextCopies-copies)+' 張':'同角色累計招募 '+copies+' 張')+'</p>'+renderBreakthrough(v,hero)+'</details>':'')+'</section>';
}
export function renderHeroOverlay(v,id,expanded=[],role07=false,slot) {
  const hero=ROSTER.find(h=>h.id===id);
  if(!hero)return '';
  const quote=getTrainingQuote(v,id);
  return role07?renderRole07(v,hero,quote,expanded,slot):renderHeroDetail(v,hero,quote,expanded,true);
}
export function renderRoster(v, slot, recommendation, sort, selectedId, showUnowned, detailOpen=false, expanded=[],overlay=false) {
  const seat=v.party[slot];
  const capacity=rosterCapacity(v.owned);
  const total=overlay?squadPower(v):null;
  const healers=overlay?v.party.filter(hero=>healingSkills(hero).length>0).length:0;
  const candidates=ROSTER.map(h=>({hero:h,quote:getTrainingQuote(v,h.id)}))
    .filter(({hero,quote})=>showUnowned || quote.ok || v.party.some(member=>member.id===hero.id))
    .sort((a,b)=>Number(b.quote.ok)-Number(a.quote.ok) || (sort==='level'?(b.quote.level||0)-(a.quote.level||0):rank[b.hero.rarity]-rank[a.hero.rarity]));
  const hero=candidates.find(item=>item.hero.id===selectedId)?.hero || seat;
  const q=getTrainingQuote(v,hero.id);
  const locked=v.readOnly||v.sideRun?.status==='battle';
  const seats=v.party.map((h,i)=>'<button data-slot-select="'+i+'" data-member="'+h.id+'" aria-label="選擇'+h.name+'的席位" aria-pressed="'+(slot===i)+'"><img src="'+portrait(h.id)+'" alt="">'+orderBadge(i)+'<span class="ds-seat-caption">'+(i<2?'前':'後')+(i%2+1)+(slot===i?' · 選定':'')+'</span></button>').join('');
  const cards=candidates.map(({hero:h,quote:t})=>'<button class="atlas-card recruit-framed" data-rarity="'+h.rarity+'" data-member="'+h.id+'" data-inspect="'+h.id+'" aria-controls="'+(overlay?'hero-detail-modal':'hero-detail')+'"'+(overlay?' aria-haspopup="dialog"':' aria-expanded="'+(detailOpen&&hero.id===h.id)+'"')+' data-owned="'+t.ok+'" data-rank="'+h.rarity+'" aria-pressed="'+(hero.id===h.id)+'" aria-label="查看'+h.name+'，'+h.rarity+'"><div class="atlas-face"><img src="'+portrait(h.id)+'" alt="">'+idPlate(h)+orderBadgeFor(v,h.id)+'</div><strong>'+h.name+'</strong><small>'+(t.ok?'Lv.'+t.level+' · '+(t.active?'上陣':'候補'):h.limitedOnly?'限定 · 未招募':'未招募')+'</small></button>').join('');
  return '<div class="atlas sj-roster">'+portraitHeader(hero,q,v,rosterIdentity(hero,q,recommendation))+'<div class="atlas-seats" aria-label="選擇編隊席位">'+seats+'</div>'+
    '<section class="atlas-sheet">'+
    (overlay?'<div class="squad-power"><span>隊伍戰力</span><strong data-squad-power="'+total+'">'+num(total)+'</strong><small>上陣合計・治療 '+healers+' 位</small></div>':'')+
    teamTrainingButton(v)+'<p role="status" data-team-receipt></p>'+
    '<div class="ds-roster-tools"><label class="roster-filter"><input type="checkbox" data-party-unowned '+(showUnowned?'checked':'')+'><span class="ds-filter-mark" aria-hidden="true"></span><span>顯示未招募隊員</span></label><label class="atlas-sort"><select aria-label="隊員排序" data-party-sort><option value="rarity" '+(sort==='rarity'?'selected':'')+'>持有優先・稀有度</option><option value="level" '+(sort==='level'?'selected':'')+'>持有優先・等級</option></select></label></div><div class="atlas-title"><h3>✦　隊員卡冊</h3><small>持有 '+capacity.used+'／'+capacity.limit+' 人</small></div><p class="party-drag-help">'+(locked?'目前無法換人':'手機長按已招募的隊員卡，或用滑鼠拖曳，放到上方同排席位。')+'</p><div class="atlas-grid">'+cards+'</div>'+
    (overlay?'':detailOpen?renderHeroDetail(v,hero,q,expanded):'<div id="hero-detail" hidden></div>')+'</section></div>';
}

export function mountTraining(root, view, preferredId, session) {
  let selected=view.owned.includes(preferredId)?preferredId:view.party[0].id;
  let pending=null, last='', receipt='';
  root.innerHTML='<div class="atlas trainer"><div class="train-hero"></div><section class="atlas-sheet"><label class="train-select">培養隊員<select aria-label="選擇培養隊員"></select></label><div class="training-detail"></div><p class="train-receipt" role="status"></p></section></div>';
  const select=root.querySelector('select'), detail=root.querySelector('.training-detail'), summary=root.querySelector('.train-receipt');
  let optionKey='';
  function update(v) {
    const ids=v.owned.filter(id=>ROSTER.some(h=>h.id===id));
    const key=ids.join('|')+';'+v.party.map(h=>h.id).join('|');
    if(key!==optionKey) {
      optionKey=key;
      select.replaceChildren(...ids.map(id=>{
        const h=ROSTER.find(h=>h.id===id);
        return new Option(h.rarity+'　'+h.name+' · '+(v.party.some(x=>x.id===id)?'上陣':'候補'),id);
      }));
      select.value=selected;
    }
    const q=getTrainingQuote(v,selected);
    if(!q.ok)return;
    const hero=ROSTER.find(h=>h.id===selected);
    if(q.atCap) pending=null;
    const signature=[selected,q.level,q.xp,q.attack,q.maxHp,q.canTrain,q.message,v.coins,v.readOnly,v.phase,v.sideRun?.status,v.materialRun?.status,v.rates.xpPerHour,pending?.id,receipt].join('|');
    if(signature===last)return;
    last=signature;
    root.querySelector('.train-hero').innerHTML=portraitHeader(hero,q,v);
    const goal=[10,30,60,100,150,180,200,250,MAX_HERO_LEVEL].find(l=>l>q.level);
    const rate=v.rates.xpPerHour * (1 + starPassives(v,hero.id).idleXp);
    const target = pending?.targetLevel ?? Math.min(q.level + 1, MAX_HERO_LEVEL);
    const confirmation = pending
      ? '連升 ' + num(pending.levels) + ' 級至 Lv.' + num(target) + '，花費 ' + num(pending.cost) +
        ' 金幣（餘額 ' + num(pending.balance - pending.cost) + '）。'
      : '';
    const locked=trainingBlocked(v);
    const bulkButton = '<button class="train-buy" data-train-max ' +
      (q.canTrain ? '' : 'disabled') + '>一鍵升級</button>';
    const stat = (value,next) => q.atCap ? num(value) : num(value)+' → '+num(next);
    detail.innerHTML='<div class="atlas-title"><h3>'+(q.atCap?'升級進度':pending?'一鍵升級':'下一級預覽')+'</h3><b>Lv. '+(q.atCap?num(q.level)+' · 滿級':stat(q.level,target))+'</b></div>'+
      (q.atCap?'':'<progress aria-label="角色升級經驗" max="'+q.xpNext+'" value="'+q.xp+'"></progress><div class="train-progress"><span>'+num(q.xp)+' / '+num(q.xpNext)+' 經驗</span><span>里程目標 Lv.'+num(goal)+'</span></div>')+
      '<div class="train-stats"><div><small>普攻</small><b>'+stat(q.attack,pending?.targetAttack ?? q.nextAttack)+'</b></div><div><small>最大生命</small><b>'+stat(q.maxHp,pending?.targetMaxHp ?? q.nextMaxHp)+'</b></div></div>'+
      '<p class="train-info">'+(q.atCap?'已達本期等級上限，仍可透過突破或裝備提升戰力。':!q.active?'候補可用金幣訓練，上陣後開始累積熟路經驗。':rate?'上陣歷練每小時 +'+num(rate)+' 經驗。離線最多累積 12 小時。':'通過第一座 100 m 路碑，解鎖掛網與離線歷練。')+'</p>'+
      '<div class="train-wallet">持有金幣 <b>'+num(v.coins)+'</b></div>'+
      (pending?'<div class="train-confirm"><p>'+confirmation+'</p><button data-train-approve>確認升級</button><button data-train-cancel>取消</button></div>':
      '<button class="train-buy" data-train-request '+(locked||q.atCap?'disabled':'')+'>指定升級</button>'+bulkButton+teamTrainingButton(v)+(q.message?'<small class="train-reason">'+q.message+'</small>':''));
    summary.textContent=receipt;
  }
  select.onchange=()=>{selected=select.value;pending=null;receipt='';update(session.snapshot());};
  detail.onclick=async event=>{
    const b=event.target.closest('button');
    if(!b||b.disabled)return;
    const team=b.hasAttribute('data-train-team');
    if(team||b.hasAttribute('data-train-request')){
      const quote=await planTraining(session.snapshot(),team?null:selected,b);
      if(!quote||!detail.isConnected)return;
      receipt=session.command(team?'trainTeam':'trainTarget',quote).message;
    }else if(b.hasAttribute('data-train-max')){
      const q=getMaxTrainingQuote(session.snapshot(),selected);
      if(q.canTrain){pending=q;receipt='';}
    }else if(b.hasAttribute('data-train-approve')&&pending){
      const quote=pending;
      pending=null;
      receipt=session.command('trainMax',quote).message;
    }else if(b.hasAttribute('data-train-cancel')){pending=null;}
    update(session.snapshot());
    detail.querySelector(pending?'[data-train-approve]':team?'[data-train-team]':'[data-train-request]')?.focus({preventScroll:true});
  };
  update(view);
  return {update,get confirming(){return Boolean(pending);}};
}
