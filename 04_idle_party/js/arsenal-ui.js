import {getBannerInfo, getArmory, EXPEDITION_WEAPON_DROPS} from './arsenal.js';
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

export function renderBannerPanel(view, kind, now = Date.now(), split = false) {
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
  const page = {poster:'<header class="ars-poster" data-poster="' + kind + '">' + art +
    '<div class="ars-caption"><small>' + info.name + '</small><h3>' + safe(target.name) + '</h3><p>' +
    captionDetails.map(detail => '<span>' + safe(detail) + '</span>').join('') + '</p></div></header>',body:'<section class="ars-panel pool-sheet"><div class="ars-sheet"><p class="ars-dates">' + dates +
    '</p><div class="ars-ledger"><span>本池保底</span><span>距 ' + target.rarity +
    ' 保底 <b>' + remaining + ' 抽</b></span></div>' + (heroPool && view.featuredGuaranteed ? '<p class="ars-guarantee">下次高稀有必得當期精選角色</p>' : '') +
    '<div class="ars-actions pool-actions">' + buttons + '</div>' + (!view.readOnly && wallet < info.price ? '<p class="pool-note">星石不足，單抽還差 '+(info.price-wallet).toLocaleString('zh-TW')+'。</p>' : '') + '<details class="ars-rates"><summary>抽取機率與保底說明</summary><ul>' +
    rateRows(info) + '</ul><p>基礎機率如上。連續 ' + (info.pityMax - 1) + ' 抽未取得高稀有，第 ' + info.pityMax + ' 抽必出 ' +
    target.rarity + '。每池獨立計數。' + rules + '</p></details>' +
    (history ? '<div class="ars-history" aria-live="polite"><h4>本池上次結果</h4><ul>' + history.names.map(name => '<li>' + safe(name) + '</li>').join('') + '</ul></div>' : '') +
    '</div></section>'};
  return split ? page : page.poster + page.body;
}

function armoryRow(view, item, weaponId, heroId) {
  const disabled = (view.readOnly || view.phase === 'battle') ? ' disabled' : '';
  const options = view.owned.map(id => byId.get(id)).filter(hero => hero && hero.rarity !== 'RAINBOW').map(hero =>
    '<option value="' + safe(hero.id) + '"' + (hero.id === heroId ? ' selected' : '') + '>' + hero.rarity + ' · ' + safe(hero.name) + '</option>').join('');
  return '<div class="ars-equip" data-armory-row><label><small>' + (heroId ? '已裝備 · ' + safe(byId.get(heroId)?.name ?? '') : '可分配 × ' + item.freeCount) +
    '</small><select data-equip-hero aria-label="' + safe(item.name) + '裝備對象"' + disabled + '>' + (heroId ? '<option value="">卸下武器</option>' : '') +
    options + '</select></label><button type="button" data-equip-weapon="' + safe(weaponId) + '"' + disabled + '>套用</button></div>';
}

const dropRarity = {'trail-knife':'N','bell-hammer':'R','copper-lance':'SR','astral-bow':'SSR'};
const dropCaption = kind => EXPEDITION_WEAPON_DROPS[kind].map(([id,weight]) => dropRarity[id]+' '+(weight/10)+'%').join('、');

export function renderEquipment(view, hero) {
  const locked = view.readOnly || view.phase === 'battle';
  const rows = getArmory(view);
  const current = rows.find(item => item.equipped.some(copy => copy.heroId === hero.id));
  const available = rows.filter(item => item.freeWeaponId && item.id !== current?.id);
  const options = available.map(item => '<option value="'+safe(item.freeWeaponId)+'">'+item.rarity+' · '+safe(item.name)+'（普攻 +'+item.attack+'）</option>').join('');
  return '<section class="member-kit" aria-label="'+safe(hero.name)+'的裝備欄" data-member-kit="'+safe(hero.id)+'"><header><h4>裝備欄</h4><button type="button" data-open="armory">道具欄</button></header>'+
    '<div class="member-weapon">'+(current?weaponArt(current.id):'<span class="member-empty-icon" aria-hidden="true">＋</span>')+
    '<div><small>武器</small><strong>'+(current?safe(current.name):'空武器欄')+'</strong><small>'+(current?current.rarity+' · 普攻 +'+current.attack:'遠征掉落會自動收進道具欄')+'</small></div></div>'+
    (options?'<div class="member-equip-actions"><select aria-label="選擇武器"'+(locked?' disabled':'')+'>'+options+'</select><button type="button" data-member-equip'+(locked?' disabled':'')+'>裝備</button></div>':'')+
    (current?'<button class="member-remove" type="button" data-member-remove="'+safe(view.equippedWeapons[hero.id])+'"'+(locked?' disabled':'')+'>卸下武器</button>':'')+
    (locked?'<small class="member-kit-help">交戰或唯讀期間不能更換武器</small>':'')+'</section>';
}

export function renderArmory(view) {
  const items = getArmory(view);
  const rows = items.map(item => '<article class="ars-item"><header>' + weaponArt(item.id) + '<div><small>' + item.rarity + ' · 持有 ' + item.count +
    '</small><h3>' + safe(item.name) + '</h3><span>普通攻擊 +' + item.attack + '</span></div></header>' +
    item.equipped.map(copy => armoryRow(view, item, copy.weaponId, copy.heroId)).join('') +
    (item.freeWeaponId ? armoryRow(view, item, item.freeWeaponId, null) : '') + '</article>').join('');
  return '<section class="ars-armory"><div class="ars-instructions"><h3>遠征道具</h3><p>戰利品會自動收進這裡。每位隊員可裝備一件武器。武器提高普通攻擊，技能沿用角色自身數值。行軍或敗退時可轉交、替換與卸下。</p>' +
    '<details class="ars-rates"><summary>遠征掉落機率</summary><p>一般路段每勝有 20% 掉落一件：' + dropCaption('ordinary') + '。<br>關底首領每勝必掉一件：' + dropCaption('boss') + '。</p></details></div>' +
    (view.phase === 'battle' ? '<p class="ars-lock">交戰中，戰鬥結束後可調整裝備。</p>' : '') +
    '<button type="button" class="quiet" data-open="roster">返回隊伍</button>' + (rows || '<p class="ars-empty">尚未取得武器。擊敗敵人或從武器池抽取後，可在這裡裝備。</p>') + '</section>';
}
