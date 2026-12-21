import {recruitMilestone} from './recruit-pool-ui.js?v=20261215-R3.3';
import {getRecruitMileage} from './recruit-mileage.js?v=20261215-R3.3';
import {getHeroSkills} from './hero-skills.js?v=20261221-17b';
import {getBannerInfo, getArmory} from './arsenal.js?v=20261221-17b';
import {GEAR_SLOTS, getGearStock} from './equipment.js?v=20261221-17b';
import {ROSTER} from './model.js?v=20261221-17b';
import {BAG_MAX, SELL_TIERS, SELL_PRICE, CLASS_LABEL, bagCount, getBagSettings, heroClass} from './bag.js?v=20261221-17b';
import {cardArt, cardPortrait} from './card-art.js?v=20261221-17b';

const byId = new Map(ROSTER.map(hero => [hero.id, hero]));
const day = new Intl.DateTimeFormat('zh-TW', {timeZone:'Asia/Taipei', year:'numeric', month:'numeric', day:'numeric'});

function safe(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
}

const illustratedWeapons = new Set(['astral-bow','tide-glaive','well-scepter']);

function weaponArt(id) {
  if (illustratedWeapons.has(id)) {
    return '<img class="ars-weapon-image" src="assets/runtime/pic/atlas/' + id + '.webp" alt="">';
  }
  return '<span class="ars-weapon" data-weapon-art="' + safe(id) + '" aria-hidden="true"><i></i><b></b></span>';
}

function rateRows(info) {
  return info.rates.map(tier => {
    let label = tier.gearNames?.length
      ? tier.weaponName + ' ' + (tier.rate/2) + '%；' + tier.gearNames.join('、') + '（各 ' + (tier.rate/2/tier.gearNames.length) + '%）'
      : tier.weaponName;
    if (info.kind === 'featured') {
      const limited = info.targets.filter(hero=>hero.rarity===tier.rarity);
      const heroes = limited.length ? limited : ROSTER.filter(hero => !hero.limitedOnly && hero.rarity === tier.rarity);
      label = heroes.map(hero=>hero.name).join('、') + (heroes.length > 1 ? '（每位 ' + (tier.rate / heroes.length).toLocaleString('zh-TW',{maximumFractionDigits:3}) + '%）' : '');
    }
    return '<li><b>' + tier.rarity + '</b><span>' + safe(label) + '</span><strong>' + tier.rate + '%</strong></li>';
  }).join('');
}

function targetSelector(info) {
  return '<fieldset class="ars-targets"><legend>本次保底目標</legend>'+info.targets.map(candidate=>{
    const active=candidate.id===info.featured.id;
    const role=byId.get(candidate.id).row==='front' ? '前排' : '後排';
    return '<button type="button" class="recruit-framed" data-rarity="'+safe(candidate.rarity)+'" data-featured-target="'+safe(candidate.id)+'" aria-pressed="'+active+
      '"><img src="'+safe(cardPortrait(candidate.id))+'" alt=""><span><small><b class="recruit-rank">'+safe(candidate.rarity)+'</b> · '+safe(role)+
      '</small><strong>'+safe(candidate.name)+'</strong></span></button>';
  }).join('')+'</fieldset>';
}

function limitedRates(view,info) {
  const target=info.featured;
  const longDue=getRecruitMileage(view,'featured').remaining===1;
  const highRate=longDue ? 100 : info.highRate;
  const rows=info.targets.map(hero=>{
    const base=info.highRate/info.targets.length;
    const share=view.featuredGuaranteed || longDue ? (hero.id===target.id ? 1 : 0) : base/info.highRate;
    return '<li><strong>'+safe(hero.name)+'</strong><span>一般 '+base+'% · 下一抽 '+(highRate*share)+'%</span></li>';
  }).join('');
  return '<ul class="ars-target-rates" aria-label="限定角色個別機率">'+rows+'</ul>';
}

function lastResult(name, heroPool, id) {
  if (!heroPool) return '<li>' + safe(name) + '</li>';
  // Older records only stored names; two rarities of 林澈 share a name.
  const matches = id ? [byId.get(id)] : ROSTER.filter(hero => hero.name === name.replace(/（重複 \+20 金幣）$/, ''));
  const hero = matches.length === 1 && matches[0];
  if (!hero) return '<li>' + safe(name) + '</li>';
  return '<li class="ars-result-hero"><button type="button" data-view-art="' + safe(hero.id) +
    '" aria-haspopup="dialog" aria-label="查看' + safe(hero.name) + '大圖"><img src="' + safe(cardPortrait(hero.id)) +
    '" alt=""><span>' + safe(hero.rarity) + ' · ' + safe(name) + '</span><small>看大圖</small></button></li>';
}

// The approved permanent character poster is the template for both character pools.
export function renderCharacterPoolHero({id,name,title,eyebrow,rarity}) {
  return '<div class="summon-banner recruit-framed" data-rarity="'+safe(rarity)+'"><img src="'+safe(cardArt(id))+'" alt="'+safe(name)+'"><div><small>'+
    safe(eyebrow)+'</small><h3><span class="sj-pool-display-title">'+safe(title)+'</span></h3><p><b class="recruit-rank">'+safe(rarity)+'</b>　'+safe(name)+'</p></div>'+
    '<button type="button" aria-haspopup="dialog" class="art-trigger" data-view-art="'+safe(id)+'" aria-label="看'+safe(name)+'大圖"><span>看大圖</span></button></div>';
}

export function renderBannerPanel(view, kind, now = Date.now(), targetId = 'queen', showHero = true) {
  const info = getBannerInfo(kind, now, targetId) || getBannerInfo(kind, now);
  if (!info) return '';
  const target = info.featured;
  const heroPool = kind === 'featured';
  const perma = kind === 'weapon';
  const wallet = view.stones || 0;
  const dates = heroPool ? '限定高稀有度：RAINBOW' : perma ? '常設招募' : day.format(info.start) + ' – ' + day.format(info.end - 1) + '（台北時間）';
  const rules = heroPool ? (info.targets.length === 1 ? '限定高稀有度只有 RAINBOW，本期為'+target.name+'。第 200 抽必得本期限定角色，原累積抽數沿用。' : '一般抽的 RAINBOW 合計 1%，兩位各 0.5%。抽到另一位後，下一個 RAINBOW 必定為屆時所選角色。每滿 200 抽直接獲得所選角色，換目標或跨期仍會累計。')
    : (perma ? '本池沒有保底，每抽都依上列機率。' : '當期 SSR 武器只在本期限定武器池出現。頭飾、披肩、手套、鞋靴與護符皆可抽到，各部位合計 8.5%（N 裝 5%＋R 裝 3.5%）。本池沒有保底。');
  const history = view.bannerHistory?.[kind];
  const buttons = [1,10].map(count => '<button type="button" data-banner-kind="' + kind + '" data-banner-count="' + count +
    '" data-banner-id="' + safe(info.id) + '"' + (heroPool ? ' data-target-id="'+safe(target.id)+'"' : '') + (view.readOnly || wallet < info.price*count ? ' disabled' : '') + '><b>' +
    (count === 1 ? '單抽' : '十連') + '</b><span>' + (info.price*count).toLocaleString('zh-TW') + ' 星石</span></button>').join('');
  const historyMarkup = history ? '<div class="ars-history" aria-live="polite"><h4>本池上次結果</h4><ul>' +
    history.names.map((name,i) => lastResult(name,heroPool,history.ids?.[i])).join('')+'</ul></div>' : '';
  const actionMarkup='<div class="ars-actions">'+buttons+'</div>';
  if (heroPool) {
    const hero=byId.get(target.id);
    return (showHero ? renderCharacterPoolHero({id:target.id,name:target.name,title:info.name,eyebrow:'限定角色招募',rarity:target.rarity}) : '') +
      recruitMilestone(view,'featured','所選的'+safe(target.name)) +
      targetSelector(info) +
      '<p class="recruit-rates-lead"><b>限定 '+safe(target.rarity)+'</b>　'+safe(target.name)+'<br><b>'+safe(hero.skill)+'</b>　'+safe(getHeroSkills(hero)[0].description)+'</p>' +
      limitedRates(view,info) + (info.targets.length>1 && view.featuredGuaranteed ?
        '<p class="ars-guarantee">下次高稀有必得所選目標：'+safe(target.name)+'</p>' : '') +
      '<details class="pool-odds"><summary>全部角色、機率與保底規則</summary><ul>'+rateRows(info)+'</ul><p>'+rules+'</p></details>' +
      actionMarkup + historyMarkup;
  }
  return '<section class="ars-panel"><header class="ars-poster recruit-framed" data-rarity="'+safe(target.rarity)+'" data-poster="'+kind+'">' +
    weaponArt(target.id)+'<div class="ars-caption"><small>'+info.name+'</small><h3>'+safe(target.name)+'</h3><p><span class="recruit-rank">'+safe(target.rarity)+
    '</span><span>普通攻擊 +'+safe(target.attack)+'</span></p></div></header><div class="ars-sheet"><p class="ars-dates">'+dates+
    '</p><div class="ars-ledger"><span>持有星石 <b>'+wallet.toLocaleString('zh-TW')+'</b></span></div><p class="recruit-rates-lead">'+
    safe(target.rarity)+' '+safe(target.name)+' · 一般抽 '+info.rates.find(t=>t.rarity===target.rarity).rate+
    '%，每抽相同。</p><details class="ars-rates"><summary>全部名單、抽取機率與保底說明</summary><ul>'+
    rateRows(info)+'</ul><p>'+rules+'</p></details>'+actionMarkup+historyMarkup+'</div></section>';
}

const kitSlots = [{id:'weapon',label:'武器'},...GEAR_SLOTS];

const fieldWeapons = new Set(['trail-knife','bell-hammer','copper-lance']);

function gearArt(item) {
  if (item.slot === 'weapon') {
    if (!fieldWeapons.has(item.id)) return weaponArt(item.id);
    return '<svg class="kit-weapon" viewBox="0 0 64 64" aria-hidden="true"><use href="assets/runtime/pic/journal/star-seals.svg#' +
      item.id + '"></use></svg>';
  }
  return '<span class="kit-icon" aria-hidden="true" style="background-position:' +
    (item.art % 5 * 25) + '% ' + (item.art >= 5 ? 100 : 0) + '%"></span>';
}

function effect(item) {
  return [item.attack && '普攻 +' + item.attack,item.guard && '減傷 +' + item.guard].filter(Boolean).join(' · ');
}

// Read-only exact loadout for the card inspector. Do not include spare gear.
function equippedRows(view,hero) {
  const weapons=getArmory(view);
  const gear=getGearStock(view);
  return kitSlots.map(slot=>{
    const weapon=slot.id==='weapon';
    const copy=weapon?view.equippedWeapons?.[hero.id]:view.equippedGear?.[slot.id]?.[hero.id];
    const items=weapon?weapons:gear.filter(item=>item.slot===slot.id);
    const item=items.find(item=>{
      const prefix=item.id+':';
      if(typeof copy!=='string'||!copy.startsWith(prefix))return false;
      const n=Number(copy.slice(prefix.length));
      return Number.isSafeInteger(n)&&n>0&&n<=item.count&&copy===prefix+n;
    });
    return {slot,item,copy};
  });
}
export function renderEquippedSummary(view,hero) {
  const rows=equippedRows(view,hero);
  const count=rows.filter(row=>row.item).length;
  return '<section class="hero-detail-gear" aria-label="目前裝備"><header><h4>目前裝備</h4><span>'+count+'／6 件</span></header><ul>'+
    rows.map(({slot,item})=>'<li data-detail-slot="'+slot.id+'" data-equipped="'+Boolean(item)+'">'+
      '<div class="hero-detail-gear-art">'+(item?gearArt({...item,slot:slot.id}):'<span aria-hidden="true">–</span>')+'</div>'+
      '<div><small>'+slot.label+(item?' · '+safe(item.rarity):'')+'</small><strong>'+(item?safe(item.name):'未裝備')+'</strong>'+
      (item&&effect(item)?'<span>'+safe(effect(item))+'</span>':'')+'</div></li>').join('')+'</ul></section>';
}

function gearAction(item, copyId, target, label, locked) {
  return '<span data-armory-row><input type="hidden" data-equip-hero value="' + safe(target) + '"><button type="button" data-equip-' +
    (item.slot === 'weapon' ? 'weapon' : 'gear') + '="' + safe(copyId) + '"' + (locked ? ' disabled' : '') +
    ' aria-label="' + safe(label + ' ' + item.name) + '">' + safe(label) + '</button></span>';
}

export function renderRoleEquipmentRail(view,hero,blocked) {
  const rows=equippedRows(view,hero);
  const count=rows.filter(({item})=>item).length;
  const selected=rows.find(({item})=>item)?.slot.id ?? rows[0].slot.id;
  return '<section class="role07-loadout" aria-label="目前裝備"><header><h4>目前裝備　'+count+'／6</h4><span data-role-gear-hint>左滑看更多　›</span></header>'+
    '<ul class="role07-gear" data-role-gear-row tabindex="0" aria-label="武器、頭飾、披肩、手套、鞋靴、護符">'+rows.map(({slot,item,copy})=>{
      const active=slot.id===selected;
      return '<li data-role-slot="'+safe(slot.id)+'" data-equipped="'+Boolean(item)+'" class="'+(active?'is-selected':'')+'">'+
        '<button type="button" class="role07-gear-pick" data-role-gear-pick="'+safe(slot.id)+'" aria-pressed="'+active+'" aria-label="'+safe(slot.label+'・'+(item?item.name:'未裝備'))+'">'+
        '<span class="role07-gear-art">'+(item?gearArt({...item,slot:slot.id}):'<i aria-hidden="true">◇</i>')+
        '<em>'+(item?'裝備中':'空槽')+'</em></span><strong>'+safe(item?.name ?? slot.label)+'</strong>'+
        '<small>'+safe(slot.label+(item?' · '+item.rarity:''))+'</small>'+(item&&effect(item)?'<small>'+safe(effect(item))+'</small>':'')+'</button>'+
        (item?gearAction({...item,slot:slot.id},copy,'','卸下',blocked):'<small class="role07-empty">未裝備</small>')+'</li>';
    }).join('')+'</ul></section>';
}

function bagPanel(view) {
  const used = bagCount(view), settings = getBagSettings(view), full = used >= BAG_MAX;
  const tiers = SELL_TIERS.map(tier => '<option value="' + tier + '"' + (tier === settings.maxTier ? ' selected' : '') + '>' +
    (tier === 'N' ? '只賣 N' : 'N～' + tier) + '（' + SELL_TIERS.slice(0, SELL_TIERS.indexOf(tier) + 1).map(t => t + ' ' + SELL_PRICE[t]).join('、') + ' 金幣）</option>').join('');
  return '<section class="kit-bag' + (full ? ' kit-bag-full' : '') + '" aria-label="背包與自動販賣"><div class="kit-bag-head"><b>背包</b><strong>' + used + ' / ' + BAG_MAX + '</strong></div>' +
    '<progress max="' + BAG_MAX + '" value="' + Math.min(used, BAG_MAX) + '" aria-label="背包容量"></progress>' +
    (full ? '<p class="kit-bag-warn">背包已滿，行軍已暫停。請販賣裝備或開啟自動販賣。</p>' : '') +
    '<label class="kit-bag-toggle"><input type="checkbox" data-auto-sell' + (settings.autoSell ? ' checked' : '') + (view.readOnly ? ' disabled' : '') + '>背包滿 ' + BAG_MAX + ' 件時自動販賣</label>' +
    '<label class="kit-bag-tier">販賣範圍<select data-sell-tier' + (view.readOnly ? ' disabled' : '') + '>' + tiers + '</select></label>' +
    '<button type="button" data-sell-now' + (view.readOnly ? ' disabled' : '') + '>立即販賣閒置裝備</button>' +
    '<small>只賣背包裡未裝備的；每種保留 4 件備用，SSR 永不販賣。</small></section>';
}

export function renderArmory(view, selectedHero) {
  const heroes = view.owned.map(id => byId.get(id)).filter(Boolean);
  const hero = heroes.find(hero => hero.id === selectedHero) || heroes.find(hero => hero.id === view.party[0]?.id) || heroes[0];
  if (!hero) return '<p>尚無可配裝的隊員。</p>';
  const options = heroes.map(h => '<option value="' + h.id + '"' + (h.id === hero.id ? ' selected' : '') + '>' +
    safe(h.name) + ' · ' + h.rarity + '</option>').join('');
  const locked = view.readOnly || view.phase === 'battle';
  const weapons = getArmory(view).map(w => ({...w, slot:'weapon', freeId:w.freeWeaponId, equipped:w.equipped.map(c => ({copyId:c.weaponId,heroId:c.heroId}))}));
  const items = [...weapons,...getGearStock(view)];
  const current = new Map(items.filter(item => item.equipped.some(copy => copy.heroId === hero.id)).map(item => [item.slot,item]));
  const slots = kitSlots.map(slot => {
    const item = current.get(slot.id);
    const emptyIcon = slot.id === 'weapon' ? gearArt({slot:'weapon',id:'trail-knife'}) : gearArt({slot:slot.id,art:GEAR_SLOTS.findIndex(s => s.id === slot.id)});
    const copy = item?.equipped.find(c => c.heroId === hero.id);
    return '<div class="kit-slot' + (!item ? ' kit-empty' : '') + '" data-kit-slot="' + slot.id + '"><small>' + slot.label + '</small>' +
      '<div class="kit-picture">' + (item ? gearArt(item) : emptyIcon) + '</div><strong>' + (item ? safe(item.name) : '空位') +
      '</strong>' + (copy ? gearAction(item,copy.copyId,'','卸下',locked) : '') + '</div>';
  }).join('');
  const inventory = items.map(item => {
    const own = current.get(item.slot)?.id === item.id;
    const source = item.equipped.filter(c => c.heroId !== hero.id);
    const label = current.has(item.slot) ? '替換' : '裝備';
    const buttons = own ? '<small>已裝備</small>' : item.freeId ? gearAction(item,item.freeId,hero.id,label,locked)
      : source.map(c => gearAction(item,c.copyId,hero.id,'從' + (byId.get(c.heroId)?.name || c.heroId) + '轉交',locked)).join('');
    return '<li class="kit-inventory-item"><div class="kit-picture">' + gearArt(item) + '</div><div><small>' +
      safe(kitSlots.find(s => s.id === item.slot).label) + ' · ' + item.rarity + '</small><strong>' + safe(item.name) +
      '</strong><span>' + effect(item) + '</span><span>持有 ' + item.count + ' · 可用 ' + item.freeCount +
      '</span></div><div class="kit-item-actions">' + buttons + '</div></li>';
  }).join('');
  return '<section class="ars-armory kit-armory"><div class="kit-header"><button type="button" aria-haspopup="dialog" class="art-trigger kit-art-trigger" data-view-art="' + safe(hero.id) +
    '" aria-label="看' + safe(hero.name) + '大圖"><img src="' + safe(cardPortrait(hero.id)) +
    '" alt=""><span>看大圖</span></button><div><label>配裝隊員<select data-armory-hero>' + options + '</select></label><p>裝備 ' + current.size +
    ' / 6 件 · 職業：' + CLASS_LABEL[heroClass(hero.id)] + '</p></div></div><div class="kit-slots">' + slots + '</div>' +
    '<div class="kit-auto"><button type="button" data-auto-equip="' + safe(hero.id) + '"' + (locked ? ' disabled' : '') + '>自動裝備此隊員</button>' +
    '<button type="button" data-auto-equip="party"' + (locked ? ' disabled' : '') + '>全隊自動裝備</button>' +
    '<small>依職業挑最合適的：守護重減傷、輸出重攻擊、治療與輔助兼顧生存。不會拿走其他隊員身上的裝備。</small></div>' +
    (!view.gearKitClaimed ? '<div class="kit-claim"><div><b>旅團行裝</b><p>首次領取一柄短刀與五件配備。</p></div><button type="button" data-gear-kit' +
      (view.readOnly ? ' disabled' : '') + '>領取行裝</button></div>' : '') +
    (locked ? '<p class="ars-lock">' + (view.readOnly ? '另一個分頁正在遠征。' : '交戰中，請於行軍或敗退時換裝。') + '</p>' : '') +
    bagPanel(view) + '<h3>共用背包</h3>' + (inventory ? '<ul class="kit-inventory">' + inventory + '</ul>' : '<p>背包尚無裝備。</p>') +
    '<details class="ars-rates"><summary>能力與取得方式</summary><p>普攻加成影響普通攻擊。減傷在護盾結算後扣除，每次受擊至少扣 1 點生命。' +
    '同部位替換後，原裝備回到背包。</p><p>旅團行裝可領一次。五張主線地圖的首領依序掉落頭飾、披肩、手套、鞋靴與護符。' +
    '奇數輪取得驛路款，偶數輪取得星紋款。驛站副本每次通關也會依序發放裝備。武器可從武器池或行軍敵人取得，普通敵掉落率 20%，首領必掉。</p></details></section>';
}
