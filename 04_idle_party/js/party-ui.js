import {renderSkillBook} from './battle-skills-ui.js?v=20261215-R3.3';
import {renderBreakthrough, starPassives} from './breakthrough.js?v=20261215-R3.3';
import {getTrainingQuote, getMaxTrainingQuote, canPlaceMember, placeMemberBlock, ROSTER} from './model.js?v=20261215-R3.5';

import {cardArt, cardPortrait as portrait} from './card-art.js?v=20261215-R3.3';
const num = value => value.toLocaleString('zh-TW');
const rank = {N:0,R:1,SR:2,SSR:3,UR:4,RAINBOW:5};
const roleGlyph = {pot:'盾',bear:'衛',flag:'援',medic:'救',runner:'攻',nilo:'斷','runner-sr':'攻',neon:'連',yaocen:'破',kuroha:'療',queen:'星',selevna:'癒'};
function idPlate(hero, extra='') {
  return '<span class="atlas-rarity recruit-rank">'+hero.rarity+'</span><span class="atlas-role">'+roleGlyph[hero.id]+'</span>'+extra;
}
function portraitHeader(hero, q, view) {
  const unlocked=q.ok;
  return '<article class="atlas-lead recruit-framed" data-rarity="'+hero.rarity+'" data-hero="'+hero.id+'"><div class="atlas-hero-art"><img src="'+cardArt(hero.id)+'" alt="'+hero.name+'"></div>'+
    '<div class="atlas-funds"><span aria-label="星石">✦　'+num(view.stones)+'</span><span aria-label="金幣">◆　'+num(view.coins)+'</span></div>'+
    '<div class="atlas-caption"><small><b class="recruit-rank">'+hero.rarity+'</b>　／　'+(hero.row==='front'?'前排':'後排')+'</small><h3>'+hero.name+'</h3><b>'+hero.role+'</b><span>'+(unlocked?'Lv. '+num(q.level):hero.limitedOnly?'限定角色 · 尚未招募':'尚未招募')+'</span></div><button type="button" aria-haspopup="dialog" class="art-trigger" data-view-art="'+hero.id+'" aria-label="看'+hero.name+'大圖"><span>看大圖</span></button></article>';
}
export function renderRoster(v, slot, recommendation, sort, selectedId, showUnowned) {
  const seat=v.party[slot];
  const candidates=ROSTER.map(h=>({hero:h,quote:getTrainingQuote(v,h.id)}))
    .filter(({hero,quote})=>showUnowned || quote.ok || v.party.some(member=>member.id===hero.id))
    .sort((a,b)=>Number(b.quote.ok)-Number(a.quote.ok) || (sort==='level'?(b.quote.level||0)-(a.quote.level||0):rank[b.hero.rarity]-rank[a.hero.rarity]));
  const hero=candidates.find(item=>item.hero.id===selectedId)?.hero || seat;
  const q=getTrainingQuote(v,hero.id);
  const locked=v.readOnly||v.sideRun?.status==='battle';
  const seats=v.party.map((h,i)=>'<button data-slot-select="'+i+'" data-member="'+h.id+'" aria-label="選擇'+h.name+'的席位" aria-pressed="'+(slot===i)+'"><img src="'+portrait(h.id)+'" alt=""><span>'+(i<2?'前':'後')+(i%2+1)+(slot===i?' · 選定':'')+'</span></button>').join('');
  const cards=candidates.map(({hero:h,quote:t})=>'<button class="atlas-card recruit-framed" data-rarity="'+h.rarity+'" data-member="'+h.id+'" data-inspect="'+h.id+'" data-owned="'+t.ok+'" data-rank="'+h.rarity+'" aria-pressed="'+(hero.id===h.id)+'" aria-label="查看'+h.name+'，'+h.rarity+'"><div class="atlas-face"><img src="'+portrait(h.id)+'" alt="">'+idPlate(h)+'</div><strong>'+h.name+'</strong><small>'+(t.ok?'Lv.'+t.level+' · '+(t.active?'上陣':'候補'):h.limitedOnly?'限定 · 未招募':'未招募')+'</small></button>').join('');
  const dupName=h=>ROSTER.filter(x=>x.name===h.name).length>1;
  const label=h=>h.name+(dupName(h)?'（'+h.rarity+'）':'');
  const seatName=i=>(i<2?'前':'後')+(i%2+1);
  const choices=candidates.filter(item=>canPlaceMember(v,item.hero.id,slot))
    .map(({hero:h,quote:t})=>'<button class="atlas-swap" data-swap="'+h.id+'" data-swap-slot="'+slot+'">'+ (t.active?'對調':'換入')+label(h)+'</button>').join('');
  const inParty=v.party.findIndex(m=>m.id===hero.id);
  const targets=v.party.map((m,i)=>({m,i})).filter(({m})=>m.row===hero.row && m.id!==hero.id);
  const allowed=targets.filter(({i})=>canPlaceMember(v,hero.id,i));
  let place;
  if(v.readOnly) place='<p class="party-place-note">唯讀分頁無法換人。</p>';
  else if(allowed.length) place='<p class="party-place-note"><b>'+label(hero)+'</b>　'+(hero.row==='front'?'前排':'後排')+(v.phase==='battle'?' · 交戰中換人會承接該席血量，技能重新冷卻':'')+'</p><div class="party-place-actions">'+
    allowed.map(({m,i})=>'<button data-swap="'+hero.id+'" data-swap-slot="'+i+'">'+(inParty>=0?'與 '+seatName(i)+' '+m.name+' 對調':'換入 '+seatName(i)+'・換下 '+m.name)+'</button>').join('')+'</div>';
  else if(inParty>=0 && !targets.length) place='<p class="party-place-note">點下方卡冊選擇要換入「'+seatName(slot)+'」的隊員。</p>';
  else place='<p class="party-place-note">'+(placeMemberBlock(v,hero.id,targets[0]?.i ?? slot) || '點下方卡冊選擇要換入「'+seatName(slot)+'」的隊員。')+'</p>';
  return '<div class="atlas">'+portraitHeader(hero,q,v)+'<div class="atlas-seats" aria-label="選擇編隊席位">'+seats+'</div><section class="party-place" aria-label="換人操作" aria-live="polite">'+place+'</section>'+
    '<section class="atlas-sheet"><div class="atlas-title"><h3>✦　隊員卡冊</h3><label class="atlas-sort"><select aria-label="隊員排序" data-party-sort><option value="rarity" '+(sort==='rarity'?'selected':'')+'>持有優先・稀有度</option><option value="level" '+(sort==='level'?'selected':'')+'>持有優先・等級</option></select></label></div><label class="roster-filter"><input type="checkbox" data-party-unowned '+(showUnowned?'checked':'')+'>顯示未招募隊員</label><p class="party-drag-help">'+(locked?'目前無法換人':'點隊員卡，再按上方「換入」按鈕；也可長按隊員拖到同排席位。')+'</p><div class="atlas-grid">'+cards+'</div>'+
    '<div class="atlas-commands">'+recommendation+'<button data-open="training" data-trainee="'+(q.ok?hero.id:seat.id)+'">隊員養成</button><button data-open="armory">隊員裝備</button></div>'+
    '<div class="atlas-skill">'+renderSkillBook(hero,starPassives(v,hero.id).cooldown)+
    '<button class="source-link" data-hero-guide="'+hero.id+'">角色圖鑑 ↗</button></div>'+
    renderBreakthrough(v,hero) + '<div class="atlas-swap-list">'+choices+'</div></section></div>';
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
    const signature=[selected,q.level,q.xp,q.attack,q.maxHp,q.canTrain,q.message,v.coins,v.rates.xpPerHour,pending?.id,receipt].join('|');
    if(signature===last)return;
    last=signature;
    root.querySelector('.train-hero').innerHTML=portraitHeader(hero,q,v);
    const goal=[10,30,60,100,150,180,200].find(l=>l>q.level) || (Math.floor(q.level/50)+1)*50;
    const rate=v.rates.xpPerHour * (1 + starPassives(v,hero.id).idleXp);
    const target = pending?.targetLevel ?? q.level + 1;
    const confirmation = pending?.levels
      ? '連升 ' + num(pending.levels) + ' 級至 Lv.' + num(target) + '，花費 ' + num(pending.cost) +
        ' 金幣（餘額 ' + num(pending.balance - pending.cost) + '）。'
      : pending ? '花費 ' + num(pending.cost) + ' 金幣，讓' + hero.name + '升到 Lv.' + target + '？' : '';
    const bulkButton = '<button class="train-buy" data-train-max ' +
      (q.canTrain ? '' : 'disabled') + '>一鍵升級</button>';
    detail.innerHTML='<div class="atlas-title"><h3>升級進度</h3><b>Lv. '+num(q.level)+' → '+num(target)+'</b></div>'+
      '<progress aria-label="角色升級經驗" max="'+q.xpNext+'" value="'+q.xp+'"></progress><div class="train-progress"><span>'+num(q.xp)+' / '+num(q.xpNext)+' 經驗</span><span>里程目標 Lv.'+num(goal)+'</span></div>'+
      '<div class="train-stats"><div><small>普攻</small><b>'+num(q.attack)+' → '+num(pending?.targetAttack ?? q.nextAttack)+'</b></div><div><small>最大生命</small><b>'+num(q.maxHp)+' → '+num(pending?.targetMaxHp ?? q.nextMaxHp)+'</b></div></div>'+
      '<p class="train-info">'+(!q.active?'候補可用金幣訓練，上陣後開始累積熟路經驗。':rate?'上陣歷練每小時 +'+num(rate)+' 經驗。離線最多累積 12 小時。':'通過第一座 100 m 路碑，解鎖掛網與離線歷練。')+'</p>'+
      '<div class="train-wallet">持有金幣 <b>'+num(v.coins)+'</b></div>'+
      (pending?'<div class="train-confirm"><p>'+confirmation+'</p><button data-train-approve>確認升級</button><button data-train-cancel>取消</button></div>':
      '<button class="train-buy" data-train-request '+(q.canTrain?'':'disabled')+'>訓練升一級　◆ '+num(q.cost)+'</button>'+bulkButton+(q.message?'<small class="train-reason">'+q.message+'</small>':''));
    summary.textContent=receipt;
  }
  select.onchange=()=>{selected=select.value;pending=null;receipt='';update(session.snapshot());};
  detail.onclick=event=>{
    const b=event.target.closest('button');
    if(!b||b.disabled)return;
    if(b.hasAttribute('data-train-request') || b.hasAttribute('data-train-max')){
      const q=b.hasAttribute('data-train-max') ? getMaxTrainingQuote(session.snapshot(),selected) : getTrainingQuote(session.snapshot(),selected);
      if(q.canTrain){pending=q;receipt='';}
    }else if(b.hasAttribute('data-train-approve')&&pending){
      const quote=pending;
      pending=null;
      receipt=session.command(quote.levels ? 'trainMax' : 'train',quote).message;
    }else if(b.hasAttribute('data-train-cancel')){pending=null;}
    update(session.snapshot());
    detail.querySelector(pending?'[data-train-approve]':'[data-train-request]')?.focus({preventScroll:true});
  };
  update(view);
  return {update,get confirming(){return Boolean(pending);}};
}
