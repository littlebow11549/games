import {getBannerInfo, getArmory} from './arsenal.js';
import {GEAR_SLOTS, gearEnabled, getGearStock} from './equipment.js';
import {ROSTER} from './model.js';
import {cardPortrait} from './card-art.js';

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
  const heroPool = info.kind === 'featured';
  return info.rates.map(tier => {
    let label = tier.weaponName;
    if (heroPool && tier.rarity === info.featured.rarity) {
      label = info.featured.name + '、' + byId.get(info.featured.alternate).name + ' 各佔高稀有結果的 50%';
    } else if (heroPool) {
      const names = ROSTER.filter(hero => hero.rarity === tier.rarity).map(hero => hero.name);
      label = names.join('、') + (names.length > 1 ? '（每名 ' + tier.rate / names.length + '%）' : '');
    }
    return '<li><b>' + tier.rarity + '</b><span>' + safe(label) + '</span><strong>' + tier.rate + '%</strong></li>';
  }).join('');
}

export function renderBannerPanel(view, kind, now = Date.now()) {
  const info = getBannerInfo(kind, now);
  if (!info) return '';
  const target = info.featured;
  const heroPool = kind === 'featured';
  const perma = kind === 'weapon';
  const wallet = view.stones || 0;
  const remaining = info.pityMax - (view.bannerPity?.[kind] || 0);
  const dates = perma ? '常設招募' : day.format(info.start) + ' – ' + day.format(info.end - 1) + '（台北時間）';
  const art = heroPool ? '<img class="ars-hero-art" src="' + safe(cardPortrait(target.id)) + '" alt="">'
    : weaponArt(target.id);
  const captionDetails = heroPool ? [target.rarity, byId.get(target.id).role, byId.get(target.id).skill]
    : [target.rarity, '普通攻擊 +' + target.attack];
  const rules = heroPool ? '精選角色也可從常駐角色池取得。本池當期高稀有結果有 50% 為精選，若抽到另一名，下次高稀有必為屆時精選。計數與保證隨角色精選池跨期承接。'
    : (perma ? '每次取得 SSR 後，本池保底重新計數。' : '當期 SSR 武器僅於本期限定武器池供應。保底計數隨限定武器池跨期承接。');
  const history = view.bannerHistory?.[kind];
  const buttons = [1,10].map(count => '<button type="button" data-banner-kind="' + kind + '" data-banner-count="' + count +
    '" data-banner-id="' + safe(info.id) + '"' + (view.readOnly || wallet < info.price*count ? ' disabled' : '') + '><b>' +
    (count === 1 ? '單抽' : '十連') + '</b><span>' + (info.price*count).toLocaleString('zh-TW') + ' 星石</span></button>').join('');
  return '<section class="ars-panel"><header class="ars-poster" data-poster="' + kind + '">' + art +
    '<div class="ars-caption"><small>' + info.name + '</small><h3>' + safe(target.name) + '</h3><p>' +
    captionDetails.map(detail => '<span>' + safe(detail) + '</span>').join('') + '</p></div></header><div class="ars-sheet"><p class="ars-dates">' + dates +
    '</p><div class="ars-ledger"><span>持有星石 <b>' + wallet.toLocaleString('zh-TW') + '</b></span><span>距 ' + target.rarity +
    ' 保底 <b>' + remaining + ' 抽</b></span></div>' + (heroPool && view.featuredGuaranteed ? '<p class="ars-guarantee">下次高稀有必得當期精選角色</p>' : '') +
    '<div class="ars-actions">' + buttons + '</div><details class="ars-rates"><summary>抽取機率與保底說明</summary><ul>' +
    rateRows(info) + '</ul><p>基礎機率如上。連續 ' + (info.pityMax - 1) + ' 抽未取得高稀有，第 ' + info.pityMax + ' 抽必出 ' +
    target.rarity + '。每池獨立計數。' + rules + '</p></details>' +
    (history ? '<div class="ars-history" aria-live="polite"><h4>本池上次結果</h4><ul>' + history.names.map(name => '<li>' + safe(name) + '</li>').join('') + '</ul></div>' : '') +
    '</div></section>';
}

function armoryRow(view, item, weaponId, heroId) {
  const disabled = (view.readOnly || view.phase === 'battle') ? ' disabled' : '';
  const options = view.owned.map(id => byId.get(id)).filter(hero => hero && hero.rarity !== 'RAINBOW').map(hero =>
    '<option value="' + safe(hero.id) + '"' + (hero.id === heroId ? ' selected' : '') + '>' + hero.rarity + ' · ' + safe(hero.name) + '</option>').join('');
  return '<div class="ars-equip" data-armory-row><label><small>' + (heroId ? '已裝備 · ' + safe(byId.get(heroId)?.name ?? '') : '可分配 × ' + item.freeCount) +
    '</small><select data-equip-hero aria-label="' + safe(item.name) + '裝備對象"' + disabled + '>' + (heroId ? '<option value="">卸下武器</option>' : '') +
    options + '</select></label><button type="button" data-equip-weapon="' + safe(weaponId) + '"' + disabled + '>套用</button></div>';
}

export function renderArmory(view, selectedHero) {
  if (gearEnabled(view)) return renderEquipment(view, selectedHero);
  const items = getArmory(view);
  const rows = items.map(item => '<article class="ars-item"><header>' + weaponArt(item.id) + '<div><small>' + item.rarity + ' · 持有 ' + item.count +
    '</small><h3>' + safe(item.name) + '</h3><span>普通攻擊 +' + item.attack + '</span></div></header>' +
    item.equipped.map(copy => armoryRow(view, item, copy.weaponId, copy.heroId)).join('') +
    (item.freeWeaponId ? armoryRow(view, item, item.freeWeaponId, null) : '') + '</article>').join('');
  return '<section class="ars-armory"><div class="ars-instructions"><h3>遠征武器庫</h3><p>每位隊員可裝備一件武器。武器提高普通攻擊，技能沿用角色自身數值。行軍或敗退時可轉交、替換與卸下。</p>' +
    '<details class="ars-rates"><summary>遠征掉落機率</summary><p>普通敵每勝有 20% 掉落一件（N 16%、R 4%）。首領每勝必掉一件（R 70%、SR 30%）。</p></details></div>' +
    (view.phase === 'battle' ? '<p class="ars-lock">交戰中，戰鬥結束後可調整裝備。</p>' : '') +
    (rows || '<p class="ars-empty">尚未取得武器。擊敗敵人或從武器池抽取後，可在這裡裝備。</p>') + '</section>';
}

const kitSlots = [{id:'weapon',label:'武器'},...GEAR_SLOTS];

function gearArt(item) {
  if (item.slot === 'weapon') return weaponArt(item.id);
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

function renderEquipment(view, selectedHero) {
  const heroes = view.owned.map(id => byId.get(id)).filter(hero => hero && hero.rarity !== 'RAINBOW');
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
    const emptyIcon = slot.id === 'weapon' ? weaponArt('trail-knife') : gearArt({slot:slot.id,art:GEAR_SLOTS.findIndex(s => s.id === slot.id)});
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
  return '<section class="ars-armory kit-armory"><div class="kit-header"><img src="' + safe(cardPortrait(hero.id)) +
    '" alt=""><div><label>配裝隊員<select data-armory-hero>' + options + '</select></label><p>裝備 ' + current.size +
    ' / 6 件</p></div></div><div class="kit-slots">' + slots + '</div>' +
    (!view.gearKitClaimed ? '<div class="kit-claim"><div><b>旅團行裝</b><p>首次領取一柄短刀與五件配備。</p></div><button type="button" data-gear-kit' +
      (view.readOnly ? ' disabled' : '') + '>領取行裝</button></div>' : '') +
    (locked ? '<p class="ars-lock">' + (view.readOnly ? '另一個分頁正在遠征。' : '交戰中，請於行軍或敗退時換裝。') + '</p>' : '') +
    '<h3>共用背包</h3>' + (inventory ? '<ul class="kit-inventory">' + inventory + '</ul>' : '<p>背包尚無裝備。</p>') +
    '<details class="ars-rates"><summary>能力與取得方式</summary><p>普攻加成影響普通攻擊。減傷在護盾結算後扣除，每次受擊至少扣 1 點生命。' +
    '同部位替換後，原裝備回到背包。</p><p>旅團行裝可領一次。五張主線地圖的首領依序掉落頭飾、披肩、手套、鞋靴與護符。' +
    '奇數輪取得驛路款，偶數輪取得星紋款。驛站副本每次通關也會依序發放裝備。武器可從武器池或行軍敵人取得，普通敵掉落率 20%，首領必掉。</p></details></section>';
}
