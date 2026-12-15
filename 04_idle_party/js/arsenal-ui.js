import {recruitMilestone} from './recruit-pool-ui.js?v=20261215-22d';
import {getRecruitMileage} from './recruit-mileage.js?v=20261215-22d';
import {getHeroSkills} from './hero-skills.js?v=20261215-R3.3';
import {getBannerInfo, getArmory} from './arsenal.js?v=20261215-22d';
import {GEAR_SLOTS, getGearStock} from './equipment.js?v=20261215-R3.3';
import {ROSTER} from './model.js?v=20261215-22d';
import {cardArt, cardPortrait} from './card-art.js?v=20261215-R3.3';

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
    let label = tier.weaponName;
    if (info.kind === 'featured') {
      const limited = info.targets.filter(hero=>hero.rarity===tier.rarity);
      const heroes = limited.length ? limited : ROSTER.filter(hero => !hero.limitedOnly && hero.rarity === tier.rarity);
      label = heroes.map(hero=>hero.name).join('、') + (heroes.length > 1 ? '（每位 ' + tier.rate / heroes.length + '%）' : '');
    }
    return '<li><b>' + tier.rarity + '</b><span>' + safe(label) + '</span><strong>' + tier.rate + '%</strong></li>';
  }).join('');
}

function targetSelector(info) {
  return '<fieldset class="ars-targets"><legend>本次保底目標</legend>'+info.targets.map(candidate=>{
    const active=candidate.id===info.featured.id;
    const role=byId.get(candidate.id).role;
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

export function renderBannerPanel(view, kind, now = Date.now(), targetId = 'queen') {
  const info = getBannerInfo(kind, now, targetId) || getBannerInfo(kind, now);
  if (!info) return '';
  const target = info.featured;
  const heroPool = kind === 'featured';
  const perma = kind === 'weapon';
  const wallet = view.stones || 0;
  const remaining = heroPool ? null : info.pityMax - (view.bannerPity?.[kind] || 0);
  const dates = heroPool ? '本期限時角色 · 雙角色同步開放' : perma ? '常設招募' : day.format(info.start) + ' – ' + day.format(info.end - 1) + '（台北時間）';
  const art = heroPool ? '<img class="ars-hero-art" src="' + safe(cardArt(target.id)) + '" alt="">'
    : weaponArt(target.id);
  const viewArt = heroPool ? '<button type="button" class="ars-view-hero" data-view-art="' + safe(target.id) +
    '" aria-haspopup="dialog" aria-label="查看' + safe(target.name) + '大圖"><span>看大圖</span></button>' : '';
  const captionDetails = heroPool ? [target.rarity, byId.get(target.id).role, byId.get(target.id).skill]
    : [target.rarity, '普通攻擊 +' + target.attack];
  const rules = heroPool ? '一般抽取得限定角色的機率合計 ' + info.highRate + '%。抽中另一名限定角色後，下次取得限定角色時必為屆時所選目標。每累計 200 抽，當抽直接取得所選角色。'
    : (perma ? '每次取得 SSR 後，本池保底重新計數。' : '當期 SSR 武器僅於本期限定武器池供應。保底計數隨限定武器池跨期承接。');
  const history = view.bannerHistory?.[kind];
  const buttons = [1,10].map(count => '<button type="button" data-banner-kind="' + kind + '" data-banner-count="' + count +
    '" data-banner-id="' + safe(info.id) + '"' + (heroPool ? ' data-target-id="'+safe(target.id)+'"' : '') + (view.readOnly || wallet < info.price*count ? ' disabled' : '') + '><b>' +
    (count === 1 ? '單抽' : '十連') + '</b><span>' + (info.price*count).toLocaleString('zh-TW') + ' 星石</span></button>').join('');
  return '<section class="ars-panel"><header class="ars-poster recruit-framed" data-rarity="'+safe(target.rarity)+'" data-poster="' + kind + '">' + art +
    '<div class="ars-caption"><small>' + info.name + '</small><h3>' + safe(target.name) + '</h3><p>' +
    captionDetails.map((detail,i) => (i===0?'<span class="recruit-rank">':'<span>') + safe(detail) + '</span>').join('') + '</p></div>' + viewArt + '</header><div class="ars-sheet"><p class="ars-dates">' + dates +
    '</p>' + (heroPool ? targetSelector(info) + '<p class="recruit-rates-lead"><b>'+safe(byId.get(target.id).skill)+'</b>　'+safe(getHeroSkills(byId.get(target.id))[0].description)+'</p>' + recruitMilestone(view,'featured','所選的'+safe(target.name)) : '') +
    '<div class="ars-ledger"><span>持有星石 <b>' + wallet.toLocaleString('zh-TW') + '</b></span>' +
    (heroPool ? '<span>限定角色一般機率 <b>'+info.highRate+'%</b></span>' :
      '<span>高稀有保底 <b>'+(info.pityMax-remaining)+' / '+info.pityMax+' · 再 '+remaining+' 抽</b></span>') + '</div>' +
    (heroPool ? limitedRates(view,info) + (view.featuredGuaranteed ? '<p class="ars-guarantee">下次取得限定角色時必為所選目標：'+safe(target.name)+'</p>' : '') :
      '<p class="recruit-rates-lead">'+safe(target.rarity)+' '+safe(target.name)+' · 一般抽 '+info.rates.find(t=>t.rarity===target.rarity).rate+
      '%，下一抽 '+(remaining===1 ? 100 : info.rates.find(t=>t.rarity===target.rarity).rate)+'%。</p>') +
    '<details class="ars-rates"><summary>全部名單、抽取機率與保底說明</summary><ul>' +
    rateRows(info) + '</ul><p>' + (heroPool ? '' : '連續 ' + (info.pityMax - 1) + ' 抽未取得高稀有，第 ' + info.pityMax +
      ' 抽必出'+target.rarity+'。每池獨立計數。') + rules+'</p></details><div class="ars-actions">'+buttons+'</div>' +
    (history ? '<div class="ars-history" aria-live="polite"><h4>本池上次結果</h4><ul>' + history.names.map((name,i) => lastResult(name,heroPool,history.ids?.[i])).join('') + '</ul></div>' : '') +
    '</div></section>';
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

function gearAction(item, copyId, target, label, locked) {
  return '<span data-armory-row><input type="hidden" data-equip-hero value="' + safe(target) + '"><button type="button" data-equip-' +
    (item.slot === 'weapon' ? 'weapon' : 'gear') + '="' + safe(copyId) + '"' + (locked ? ' disabled' : '') +
    ' aria-label="' + safe(label + ' ' + item.name) + '">' + safe(label) + '</button></span>';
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
    ' / 6 件</p></div></div><div class="kit-slots">' + slots + '</div>' +
    (!view.gearKitClaimed ? '<div class="kit-claim"><div><b>旅團行裝</b><p>首次領取一柄短刀與五件配備。</p></div><button type="button" data-gear-kit' +
      (view.readOnly ? ' disabled' : '') + '>領取行裝</button></div>' : '') +
    (locked ? '<p class="ars-lock">' + (view.readOnly ? '另一個分頁正在遠征。' : '交戰中，請於行軍或敗退時換裝。') + '</p>' : '') +
    '<h3>共用背包</h3>' + (inventory ? '<ul class="kit-inventory">' + inventory + '</ul>' : '<p>背包尚無裝備。</p>') +
    '<details class="ars-rates"><summary>能力與取得方式</summary><p>普攻加成影響普通攻擊。減傷在護盾結算後扣除，每次受擊至少扣 1 點生命。' +
    '同部位替換後，原裝備回到背包。</p><p>旅團行裝可領一次。五張主線地圖的首領依序掉落頭飾、披肩、手套、鞋靴與護符。' +
    '奇數輪取得驛路款，偶數輪取得星紋款。驛站副本每次通關也會依序發放裝備。武器可從武器池或行軍敵人取得，普通敵掉落率 20%，首領必掉。</p></details></section>';
}
