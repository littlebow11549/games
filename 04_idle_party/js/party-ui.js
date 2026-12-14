import {renderHeroStars} from './hero-stars.js';
import {renderEquipment} from './arsenal-ui.js';
import {getTrainingQuote, ROSTER} from './model.js?v=atlas-1';

import {cardPortrait as portrait} from './card-art.js';
const num = value => value.toLocaleString('zh-TW');
const rank = {N:0,R:1,SR:2,SSR:3,UR:4,RAINBOW:5};
export const skillNotes = {
  bear:'重錘猛擊敵人，傷害隨鋼爐的攻擊與等級成長。',
  yaocen:'突刺對裝甲敵人額外造成 50% 技能傷害。',
  neon:'將霓光集中在單一目標，造成技能傷害。',
  kuroha:'治療生命比例最低的隊友，恢復最大生命 35%。目標剩餘生命在 35% 以下時提高至 45%。',
  medic:'為生命比例最低的存活隊員回復其最大生命的 20%。'
};
const roleGlyph = {pot:'盾',bear:'衛',flag:'援',medic:'救',runner:'攻',nilo:'斷','runner-sr':'攻',neon:'連',yaocen:'破',kuroha:'療',queen:'星'};
function idPlate(hero, extra='') {
  return '<span class="atlas-rarity">'+hero.rarity+'</span><span class="atlas-role">'+roleGlyph[hero.id]+'</span>'+extra;
}
function portraitHeader(hero, q, view) {
  const unlocked=q.ok;
  const art=hero.id==='kuroha'?'assets/runtime/pic/atlas/kuroha-key.webp':portrait(hero.id);
  return '<article class="atlas-lead" data-hero="'+hero.id+'"><div class="atlas-hero-art"><img src="'+art+'" alt="'+hero.name+'"></div>'+
    '<div class="atlas-funds"><span aria-label="星石">✦　'+num(view.stones)+'</span><span aria-label="金幣">◆　'+num(view.coins)+'</span></div>'+
    '<div class="atlas-caption"><small>'+hero.rarity+'　／　'+(hero.row==='front'?'前排':'後排')+'</small><h3>'+hero.name+'</h3><b>'+hero.role+'</b><span>'+(unlocked?'Lv. '+num(q.level):hero.rarity==='RAINBOW'?'設定典藏':'尚未招募')+'</span></div></article>';
}
export function renderRoster(v, slot, recommendation, sort, selectedId, marching = false) {
  const seat=v.party[slot], hero=ROSTER.find(h=>h.id===selectedId) || ROSTER.find(h=>h.id===seat.id);
  const q=getTrainingQuote(v,hero.id);
  const candidates=ROSTER.map(h=>({hero:h,quote:getTrainingQuote(v,h.id)}))
    .sort((a,b)=>Number(b.quote.ok)-Number(a.quote.ok) || (sort==='level'?(b.quote.level||0)-(a.quote.level||0):rank[b.hero.rarity]-rank[a.hero.rarity]));
  const locked=v.readOnly||v.phase==='battle';
  const seats=v.party.map((h,i)=>'<button data-slot-select="'+i+'" aria-label="選擇'+h.name+'的席位" aria-pressed="'+(slot===i)+'"><img src="'+portrait(h.id)+'" alt=""><span>'+(i<2?'前':'後')+(i%2+1) + '</span></button>').join('');
  const cards=candidates.map(({hero:h,quote:t})=>'<div class="atlas-card-wrap"><button class="atlas-card" data-inspect="'+h.id+'" data-owned="'+t.ok+'" data-rank="'+h.rarity+'" aria-pressed="'+(hero.id===h.id)+'" aria-label="查看'+h.name+'，'+h.rarity+'"><div class="atlas-face"><img src="'+portrait(h.id)+'" alt="">'+idPlate(h)+'</div><strong>'+h.name+'</strong><small>'+(t.ok?'Lv.'+t.level+' · '+(t.active?'上陣':'候補'):h.rarity==='RAINBOW'?'典藏':'未招募')+'</small></button>'+(!locked&&t.ok&&!t.active?'<button class="atlas-drag" type="button" aria-label="拖曳或選擇'+h.name+'" data-drag-candidate="'+h.id+'">⠿</button>':'')+'</div>').join('');
  const choices=candidates.filter(item=>item.quote.ok&&!item.quote.active&&item.hero.row===seat.row)
    .map(({hero:h})=>'<button class="atlas-swap" data-swap="'+h.id+'" '+(locked?'disabled':'')+'>換入'+h.name+'</button>').join('');
  const lead = q.ok ? hero : ROSTER.find(h=>h.id===seat.id);
  const head = marching
    ? '<section class="march-preview" aria-label="目前上陣隊伍"><div class="march-kicker">✦　小隊行軍 <span>即時編隊</span></div>' +
      '<canvas aria-hidden="true"></canvas><div class="march-active">'+v.party.map((h,i)=>'<span data-march-hero="'+h.id+'" data-march-slot="'+i+'"'+(slot===i?' class="active"':'')+'><small>'+(i<2?'前排':'後排')+(i%2+1)+'</small><strong>'+h.name+'</strong></span>').join('')+'</div></section>'
    : portraitHeader(lead,getTrainingQuote(v,lead.id),v);
  return '<div class="atlas roster-atlas">'+head+'<div class="atlas-commands roster-actions"><button class="quiet" data-manual-formation>調整編隊</button>'+recommendation+'</div>'+'<div class="atlas-seats" aria-label="選擇編隊席位">'+seats+'</div>'+
    '<section class="atlas-sheet">'+(q.ok?'<section class="atlas-breakthrough" aria-label="角色突破"><b>角色突破</b>'+renderHeroStars(v.heroCopies?.[hero.id])+'<small>只累計同角色招募，10 次點滿六星</small></section>'+renderEquipment(v,hero):'')+'<div class="atlas-title"><h3>✦　隊員卡冊</h3><label class="atlas-sort"><select aria-label="隊員排序" data-party-sort><option value="rarity" '+(sort==='rarity'?'selected':'')+'>持有優先・稀有度</option><option value="level" '+(sort==='level'?'selected':'')+'>持有優先・等級</option></select></label></div><div class="atlas-grid">'+cards+'</div>'+
    '<div class="atlas-commands"><button data-open="training" data-trainee="'+(q.ok?hero.id:seat.id)+'">隊員養成</button><button data-open="armory">道具欄</button></div>'+
    '<div class="atlas-skill"><div><b>'+hero.skill+'</b><small>'+(hero.rarity==='RAINBOW'?'典藏':'冷卻 '+hero.cd+' 秒')+'</small></div><p>'+(skillNotes[hero.id] || hero.role)+'</p>'+
    (hero.sourceId?'<button class="source-link" data-source="'+hero.sourceId+'">查看原設定 ↗</button>':'')+'</div>'+
    '<div class="atlas-swap-list">'+(locked?'<small>交戰或唯讀期間無法換人</small>':'')+choices+'</div></section></div>';
}

export function mountTraining(root, view, preferredId, session) {
  let selected=view.owned.includes(preferredId)?preferredId:view.party[0].id;
  let pending=null, last='', receipt='';
  root.innerHTML='<div class="atlas trainer"><div class="train-hero"></div><section class="atlas-sheet"><label class="train-select">培養隊員<select aria-label="選擇培養隊員"></select></label><div class="training-detail"></div><p class="train-receipt" role="status"></p></section></div>';
  const select=root.querySelector('select'), detail=root.querySelector('.training-detail'), summary=root.querySelector('.train-receipt');
  let optionKey='';
  function update(v) {
    const ids=v.owned.filter(id=>ROSTER.some(h=>h.id===id&&h.rarity!=='RAINBOW'));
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
    const signature=[selected,q.level,q.xp,q.attack,q.maxHp,q.canTrain,q.message,v.coins,v.rates.xpPerHour,pending?.id].join('|');
    if(signature===last)return;
    last=signature;
    root.querySelector('.train-hero').innerHTML=portraitHeader(hero,q,v);
    const goal=[10,30,60,100,150,180,200].find(l=>l>q.level) || (Math.floor(q.level/50)+1)*50;
    const rate=v.rates.xpPerHour;
    detail.innerHTML='<div class="atlas-title"><h3>升級進度</h3><b>Lv. '+num(q.level)+' → '+num(q.level+1)+'</b></div>'+
      '<progress aria-label="角色升級經驗" max="'+q.xpNext+'" value="'+q.xp+'"></progress><div class="train-progress"><span>'+num(q.xp)+' / '+num(q.xpNext)+' 經驗</span><span>里程目標 Lv.'+num(goal)+'</span></div>'+
      '<div class="train-stats"><div><small>普攻</small><b>'+num(q.attack)+' → '+num(q.nextAttack)+'</b></div><div><small>最大生命</small><b>'+num(q.maxHp)+' → '+num(q.nextMaxHp)+'</b></div></div>'+
      '<p class="train-info">'+(!q.active?'候補可用金幣訓練，上陣後開始累積熟路經驗。':rate?'上陣歷練每小時 +'+num(rate)+' 經驗。離線最多累積 12 小時。':'通過第一座 100 m 路碑，解鎖掛網與離線歷練。')+'</p>'+
      '<div class="train-wallet">持有金幣 <b>'+num(v.coins)+'</b></div>'+
      (pending?'<div class="train-confirm"><p>花費 '+num(pending.cost)+' 金幣，讓'+hero.name+'升到 Lv.'+(pending.level+1)+'？</p><button data-train-approve>確認升級</button><button data-train-cancel>取消</button></div>':
      '<button class="train-buy" data-train-request '+(q.canTrain?'':'disabled')+'>訓練升一級　◆ '+num(q.cost)+'</button>'+(q.message?'<small class="train-reason">'+q.message+'</small>':''));
    summary.textContent=receipt;
  }
  select.onchange=()=>{selected=select.value;pending=null;receipt='';update(session.snapshot());};
  detail.onclick=event=>{
    const b=event.target.closest('button');
    if(!b||b.disabled)return;
    if(b.hasAttribute('data-train-request')){
      const q=getTrainingQuote(session.snapshot(),selected);
      if(q.canTrain){pending=q;receipt='';}
    }else if(b.hasAttribute('data-train-approve')&&pending){
      const {id,level,xp}=pending;
      pending=null;
      receipt=session.command('train',{id,level,xp}).message;
    }else if(b.hasAttribute('data-train-cancel')){pending=null;}
    update(session.snapshot());
    detail.querySelector(pending?'[data-train-approve]':'[data-train-request]')?.focus({preventScroll:true});
  };
  update(view);
  return {update,get confirming(){return Boolean(pending);}};
}
