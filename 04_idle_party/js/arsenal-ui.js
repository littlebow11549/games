import {recruitWeek, limitedShare, urShare} from './recruit-week.js?v=weekly1';
import {recruitMilestone} from './recruit-pool-ui.js?v=20261221-13b3';
import {getRecruitMileage} from './recruit-mileage.js?v=20261221-13b3';
import {getHeroSkills} from './hero-skills.js?v=20261221-17b';
import {getBannerInfo, getArmory} from './arsenal.js?v=20261231-R6.8-monsters1';
import {GEAR_SLOTS, getGearStock} from './equipment.js?v=20261231-R6.8-monsters1';
import {canEquipItem, DUTY_LABEL} from './equipment-catalog.js?v=20261221-13b';
import {ROSTER, DRAW_RATES} from './model.js?v=20261231-R6.8-monsters1';
import {BAG_LIMIT, BAG_COST, BAG_STEP, bagCapacity, saleStock, quoteSale, SELL_TIERS, SELL_PRICE, CLASS_LABEL, bagCount, getBagSettings, heroClass} from './bag.js?v=20261231-R6.8-monsters1';
import {cardArt, cardPortrait} from './card-art.js?v=20261221-R5.1';

const byId = new Map(ROSTER.map(hero => [hero.id, hero]));

function safe(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
}

function equipmentImage(item) {
  return '<img class="ars-weapon-image" src="'+safe(item.artPath)+'" alt="">';
}

function dutyName(item) {
  return DUTY_LABEL[item.duty];
}

function fitLabel(hero,item) {
  return canEquipItem(hero.id,item) ? dutyName(item) : dutyName(item)+' · 舊版穿戴';
}

function itemSlot(item) {
  return GEAR_SLOTS.find(slot => slot.id === item.slot)?.label || '主武器';
}

function rateRows(info) {
  return info.rates.map(tier => {
    let label = '';
    if (info.kind === 'featured') {
      const limited = info.targets.filter(hero=>hero.rarity===tier.rarity);
      const heroes = limited.length ? limited : ROSTER.filter(hero => !hero.limitedOnly && hero.rarity === tier.rarity);
      label = limited.length ? heroes.map(h=>h.name+' '+limitedShare(info,h.id)*info.highRate/100+'%').join('、') : heroes.map(hero=>hero.name).join('、') + (heroes.length > 1 ? '（每位 ' + (tier.rate / heroes.length).toLocaleString('zh-TW',{maximumFractionDigits:3}) + '%）' : '');
    }
    if (info.kind === 'weapon') {
      return '<li class="ars-tier"><header><b>'+safe(tier.rarity)+'</b><strong>合計 '+tier.rate+'%</strong></header><ul>'+
        tier.items.map(item=>'<li data-weapon-odds="'+safe(item.id)+'"><img loading="lazy" width="32" height="32" src="'+safe(item.artPath)+'" alt=""><span>'+safe(item.name)+'</span><small>'+safe(dutyName(item))+' · '+itemSlot(item)+'</small><strong>'+Number(item.percent.toFixed(3))+'%</strong></li>').join('')+
        '</ul></li>';
    }
    return '<li><b>' + tier.rarity + '</b><span>' + safe(label) + '</span><strong>' + tier.rate + '%</strong></li>';
  }).join('');
}

function targetSelector(choices,heroId,featured) {
  const purpose=featured?'本次保底目標':'本週雙主打 · 切換只更換展示';
  const attr=featured?'data-featured-target':'data-permanent-showcase';
  return '<fieldset class="ars-targets"><legend>'+purpose+'</legend>'+choices.map(candidate=>{
    const active=candidate.id===heroId;
    const role=byId.get(candidate.id).row==='front' ? '前排' : '後排';
    return '<button type="button" class="recruit-framed" data-rarity="'+safe(candidate.rarity)+'" '+attr+'="'+safe(candidate.id)+'" aria-pressed="'+active+
      '"><img src="'+safe(cardPortrait(candidate.id))+'" alt=""><span><small><b class="recruit-rank">'+safe(candidate.rarity)+'</b> · '+safe(role)+
      '</small><strong>'+safe(candidate.name)+'</strong></span></button>';
  }).join('')+'</fieldset>';
}

function limitedRates(view,info) {
  const target=info.featured;
  const longDue=getRecruitMileage(view,'featured').remaining===1;
  const highRate=longDue ? 100 : info.highRate;
  const rows=info.targets.map(hero=>{
    const base=info.highRate*limitedShare(info,hero.id)/100;
    const next=view.featuredGuaranteed || longDue ? (hero.id===target.id ? highRate : 0) : base;
    return '<li><strong>'+safe(hero.name)+'</strong><span>一般 '+base+'% · 下一抽 '+next+'%</span></li>';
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

export function renderBannerHistory(view,kind) {
  const heroPool=kind==='featured';
  const records = [[view.bannerHistory?.[kind],heroPool?'本池上次結果':'武器池上次結果']];
  if (!heroPool) records.push([view.bannerHistory?.limited,'合併前的武器抽取紀錄']);
  return records.filter(([history])=>Array.isArray(history?.names)).map(([history,label])=>
    '<section class="ars-history"><h4>'+label+'</h4><ul>'+
    history.names.map((name,i)=>lastResult(name,heroPool,history.ids?.[i])).join('')+'</ul></section>').join('');
}

// Both character pools share the same poster and original-art entry.
export function renderCharacterPoolHero({id,name,title,eyebrow,rarity}) {
  return '<div class="summon-banner recruit-framed" data-rarity="'+safe(rarity)+'"><img src="'+safe(cardArt(id))+'" alt="'+safe(name)+'"><div><small>'+
    safe(eyebrow)+'</small><h3><span class="sj-pool-display-title">'+safe(title)+'</span></h3><p><b class="recruit-rank">'+safe(rarity)+'</b>　'+safe(name)+'</p></div>'+
    '<button type="button" aria-haspopup="dialog" class="art-trigger" data-view-art="'+safe(id)+'" aria-label="看'+safe(name)+'大圖"><span>看大圖</span></button></div>';
}

function characterOverview(view,hero,choices,featured,showHero,prize,rate) {
  const kind=featured?'限定':'常駐';
  const pick=choices[0];
  const boosted=!featured || hero.id===pick.id;
  return (showHero?renderCharacterPoolHero({...hero,title:kind+'角色池',eyebrow:boosted?'本週主打':'已選保底目標'}):'')+
    '<div class="weekly-picks"><strong>'+(featured?safe(pick.name):'雙主打 UR 各')+' ↑ '+rate+'%</strong><span>週一 00:00 更新（台灣）</span></div>'+
    recruitMilestone(view,featured?'featured':'permanent',prize)+targetSelector(choices,hero.id,featured)+
    '<p class="recruit-rates-lead"><b>'+kind+' '+safe(hero.rarity)+'</b>　'+safe(hero.name)+'<br><b>'+safe(hero.skill)+'</b>　'+safe(getHeroSkills(hero)[0].description)+'</p>';
}

export function renderPermanentOverview(view,heroId,showHero,top,week=recruitWeek()) {
  const permanentShowcase=week.permanent.map(id=>byId.get(id));
  const baseRate=DRAW_RATES.UR*urShare(week,week.permanent[0])/100;
  const currentRate=getRecruitMileage(view,'permanent').remaining===1 ? 100/top.length : baseRate;
  const hero=permanentShowcase.find(item=>item.id===heroId) || permanentShowcase[0];
  const format=value=>value.toLocaleString('zh-TW',{maximumFractionDigits:3});
  return characterOverview(view,hero,permanentShowcase,false,showHero,'常駐 UR 角色',baseRate)+
    '<ul class="ars-target-rates" aria-label="展示角色個別機率">'+permanentShowcase.map(item=>
      '<li><strong>'+safe(item.name)+'</strong><span>一般 '+format(baseRate)+'% · 下一抽 '+format(currentRate)+'%</span></li>').join('')+
    '</ul><p class="ars-permanent-guarantee">第 100 抽由全部 '+top.length+' 位常駐 UR 均分，每位 '+format(100/top.length)+'%。</p>';
}

export function renderBannerPanel(view, kind, now = Date.now(), targetId, showHero = true) {
  const info = getBannerInfo(kind, now, targetId) || getBannerInfo(kind, now);
  if (!info) return '';
  const target = info.featured;
  const heroPool = kind === 'featured';
  const wallet = view.stones || 0;
  const rules = heroPool ? (info.targets.length === 1 ? '限定高稀有度只有 RAINBOW，本期為'+target.name+'。第 200 抽必得本期限定角色，原累積抽數沿用。' : '一般抽的 RAINBOW 合計 1%，本週主打 '+limitedShare(info,info.targets[0].id)/100+'%、另一位 '+limitedShare(info,info.targets[1].id)/100+'%。選擇保底目標不影響一般機率。抽到另一位後，下一個 RAINBOW 必定為屆時所選角色。每滿 200 抽直接獲得所選角色，換目標或跨期仍會累計。') : '每抽取得一件主武器或裝備。單抽與十連逐抽累計，每滿 200 抽必得四象星儀。一般抽先決定稀有度，同階每件機率相同。下表單件機率四捨五入至小數點後三位。';
  const buttons = [1,10].map(count => '<button type="button" data-banner-kind="' + kind + '" data-banner-count="' + count +
    '" data-banner-id="' + safe(info.id) + '"' + (heroPool ? ' data-target-id="'+safe(target.id)+'"' : '') + (view.readOnly || wallet < info.price*count ? ' disabled' : '') + '><b>' +
    (count === 1 ? '單抽' : '十連') + '</b><span>' + (info.price*count).toLocaleString('zh-TW') + ' 星石</span></button>').join('');
  const historyMarkup = renderBannerHistory(view,kind);
  const actionMarkup='<div class="ars-actions">'+buttons+'</div>';
  if (heroPool) {
    const hero=byId.get(target.id);
    return characterOverview(view,hero,info.targets,true,showHero,'所選的'+safe(target.name),info.highRate*limitedShare(info,info.targets[0].id)/100) +
      limitedRates(view,info) + (info.targets.length>1 && view.featuredGuaranteed ?
        '<p class="ars-guarantee">下次高稀有必得所選目標：'+safe(target.name)+'</p>' : '') +
      '<details class="pool-odds"><summary>全部角色、機率與保底規則</summary><ul>'+rateRows(info)+'</ul><p>'+rules+'</p></details>' +
      actionMarkup + historyMarkup;
  }
  const baseRate = info.rates.find(tier => tier.rarity === target.rarity).rate;
  const nextRate = getRecruitMileage(view,'weapon').remaining === 1 ? 100 : baseRate;
  return '<section class="ars-panel"><header class="ars-poster recruit-framed" data-rarity="'+safe(target.rarity)+'" data-poster="'+kind+'">' +
    equipmentImage(target)+'<div class="ars-caption"><small>武器池</small><h3>'+safe(target.name)+'</h3><p><span class="recruit-rank">'+safe(target.rarity)+
    '</span><span>'+safe(dutyName(target))+'</span></p></div></header><div class="ars-sheet"><div class="ars-ledger"><span>持有星石 <b>'+wallet.toLocaleString('zh-TW')+
    '</b></span></div>'+recruitMilestone(view,'weapon',safe(target.name))+
    '<p class="recruit-rates-lead"><b>'+safe(target.name)+'</b>　一般 '+baseRate+'% · 下一抽 '+nextRate+'%<br>主武器、'+GEAR_SLOTS.map(slot=>slot.label).join('、')+'</p>'+
    '<details class="ars-rates ars-weapon-rates"><summary>全部武器、裝備、機率與保底規則</summary><p>'+rules+'</p><ul>'+
    rateRows(info)+'</ul></details>'+actionMarkup+historyMarkup+'<button type="button" class="source-link" data-open="history">招募紀錄 ↗</button></div></section>';
}

const kitSlots = [{id:'weapon',label:'武器'},...GEAR_SLOTS];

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
      '<div class="hero-detail-gear-art">'+(item?equipmentImage(item):'<span aria-hidden="true">–</span>')+'</div>'+
      '<div><small>'+slot.label+(item?' · '+safe(item.rarity)+' · '+safe(fitLabel(hero,item)):'')+'</small><strong>'+(item?safe(item.name):'未裝備')+'</strong>'+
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
        '<span class="role07-gear-art">'+(item?equipmentImage(item):'<i aria-hidden="true">◇</i>')+
        '<em>'+(item?(canEquipItem(hero.id,item)?'裝備中':'舊版穿戴'):'空槽')+'</em></span><strong>'+safe(item?.name ?? slot.label)+'</strong>'+
        '<small>'+safe(slot.label+(item?' · '+item.rarity+' · '+dutyName(item):''))+'</small>'+(item&&effect(item)?'<small>'+safe(effect(item))+'</small>':'')+'</button>'+
        (item?gearAction({...item,slot:slot.id},copy,'','卸下',blocked):'<small class="role07-empty">未裝備</small>')+'</li>';
    }).join('')+'</ul></section>';
}

// The picker lives outside the armory redraw loop. Never commit the preview itself.
export function openBagSale(view, onConfirm) {
  if (view.readOnly || document.getElementById('bag-sale')) return;
  const stock = saleStock(view);
  if (!stock.length) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'bag-sale';
  dialog.className = 'ds-surface-modal';
  dialog.setAttribute('aria-labelledby','sale-title');
  dialog.innerHTML = `
    <header class="dialog-head"><h2 id="sale-title" tabindex="-1" autofocus>手動販賣</h2>
      <button type="button" class="ds-action ds-action--quiet" data-sale-cancel>取消</button></header>
    <div class="sale-scroll">
      <p>只列出未穿戴的 N～SR 裝備。可賣完備用裝備，請留意數量。</p>
      ${stock.map(item => `<div class="sale-row">
        <label><input type="checkbox" data-sale-id="${safe(item.id)}">
          ${equipmentImage(item)}
          <span><strong>${safe(item.name)}</strong><small>${item.rarity} · ${itemSlot(item)} · 可賣 ${item.free} 件</small></span>
        </label>
        <div><span>單價<br>${item.price} 金幣</span>
          <input type="number" inputmode="numeric" aria-label="${safe(item.name)}販賣數量" min="1" max="${item.free}" value="1" data-sale-count="${safe(item.id)}" disabled>
          <button type="button" class="ds-action" data-sale-max="${safe(item.id)}" aria-label="賣出全部${safe(item.name)}">全部</button>
        </div></div>`).join('')}
    </div>
    <div class="sale-scroll" data-sale-summary hidden></div>
    <footer><strong data-sale-total role="status"></strong>
      <button type="button" class="ds-action ds-action--primary" data-sale-review disabled>核對明細</button>
      <div class="ds-confirm-actions" hidden>
        <button type="button" class="ds-action ds-action--quiet" data-sale-back>返回修改</button>
        <button type="button" class="ds-action ds-action--primary" data-sale-confirm>確認販賣</button>
      </div>
    </footer>`;
  const $ = selector => dialog.querySelector(selector);
  const selection = $('.sale-scroll'), summary = $('[data-sale-summary]');
  const review = $('[data-sale-review]'), actions = $('.ds-confirm-actions');
  const fields = [...dialog.querySelectorAll('.sale-row')].map(row => ({
    check:row.querySelector('[data-sale-id]'), count:row.querySelector('[data-sale-count]'),
    max:row.querySelector('[data-sale-max]')
  }));
  function update() {
    const items = [];
    for (const {check,count} of fields) {
      count.disabled = !check.checked;
      if (check.checked) items.push({id:check.dataset.saleId,count:count.valueAsNumber});
    }
    const quote = quoteSale(view,{items});
    review.disabled = !quote.ok;
    $('[data-sale-total]').textContent = quote.ok
      ? '共 ' + quote.sold + ' 件　＋' + quote.coins.toLocaleString('zh-TW') + ' 金幣'
      : items.length ? '請輸入可賣範圍內的整數。' : '勾選裝備並指定數量';
    return {items,quote};
  }
  selection.addEventListener('input',update);
  for (const {max,count,check} of fields) max.onclick = () => {
    check.checked = true;
    count.value = count.max;
    update();
  };
  function showReview(active) {
    selection.hidden = review.hidden = active;
    summary.hidden = actions.hidden = !active;
    $('#sale-title').textContent = active ? '確認販賣？' : '手動販賣';
    $('#sale-title').focus();
  }
  let pending;
  review.onclick = () => {
    const {items,quote} = update();
    if (!quote.ok) return;
    pending = {items,revision:view.bagRevision ?? 0};
    summary.innerHTML = '<p>售出後無法取回，請確認裝備及數量。</p>' +
      quote.lines.map(line => `<div class="sale-line"><span>${safe(line.name)} × ${line.count}</span><b>＋${line.coins.toLocaleString('zh-TW')} 金幣</b></div>`).join('');
    showReview(true);
    summary.scrollTop = 0;
  };
  $('[data-sale-back]').onclick = () => { pending = null; showReview(false); };
  $('[data-sale-confirm]').onclick = () => {
    if (!pending) return;
    const order = pending;
    pending = null;
    dialog.close();
    onConfirm(order);
  };
  $('[data-sale-cancel]').onclick = () => dialog.close();
  const parent = document.getElementById('panel');
  const dismiss = () => dialog.close();
  parent.addEventListener('close',dismiss);
  dialog.onclose = () => {
    parent.removeEventListener('close',dismiss);
    dialog.remove();
    parent.querySelector('[data-sell-select]')?.focus({preventScroll:true});
  };
  document.body.append(dialog);
  dialog.showModal();
}

function bagPanel(view) {
  const used = bagCount(view), settings = getBagSettings(view), capacity = bagCapacity(view), full = used >= capacity;
  const capped = capacity >= BAG_LIMIT, short = (view.stones ?? 0) < BAG_COST;
  const sellable = saleStock(view).length > 0;
  const price = capped ? '已達上限' : BAG_COST + ' 星石 ＋' + BAG_STEP + ' 格';
  const tip = capped ? '背包已擴充至上限。' : short ? '星石不足，擴充需要 ' + BAG_COST + ' 星石。' : '最多可擴充至 ' + BAG_LIMIT + ' 格。';
  const tiers = SELL_TIERS.map(tier => '<option value="' + tier + '"' + (tier === settings.maxTier ? ' selected' : '') + '>' +
    (tier === 'N' ? '只賣 N' : 'N～' + tier) + '（' + SELL_TIERS.slice(0, SELL_TIERS.indexOf(tier) + 1).map(t => t + ' ' + SELL_PRICE[t]).join('、') + ' 金幣）</option>').join('');
  return '<section class="kit-bag' + (full ? ' kit-bag-full' : '') + '" aria-label="背包與自動販賣"><div class="kit-bag-head"><b>背包</b><strong>' + used + ' / ' + capacity + '</strong></div>' +
    '<progress max="' + capacity + '" value="' + Math.min(used, capacity) + '" aria-label="背包容量"></progress>' +
    (full ? '<p class="kit-bag-warn">背包已滿，行軍已暫停。請整理裝備或擴充背包。</p>' : '') +
    '<div class="bag-trade"><button type="button" data-sell-select aria-haspopup="dialog"' + (!sellable || view.readOnly ? ' disabled' : '') +
    '>手動販賣</button><button type="button" data-expand-bag aria-haspopup="dialog"' + (capped || short || view.readOnly ? ' disabled' : '') +
    '>擴充背包<span>' + price + '</span></button></div>' +
    '<small>' + (!sellable ? '沒有可手動販賣的裝備。' : '') + tip + '</small>' +
    '<label class="kit-bag-toggle"><input type="checkbox" data-auto-sell' + (settings.autoSell ? ' checked' : '') + (view.readOnly ? ' disabled' : '') + '>背包滿 ' + capacity + ' 件時自動販賣</label>' +
    '<label class="kit-bag-tier">販賣範圍<select data-sell-tier' + (view.readOnly ? ' disabled' : '') + '>' + tiers + '</select></label>' +
    '<button type="button" data-sell-now' + (view.readOnly ? ' disabled' : '') + '>立即販賣閒置裝備</button>' +
    '<small>自動與立即販賣每種保留 4 件，手動販賣可自行指定數量。穿戴中與 SSR 以上裝備均受保護。</small></section>';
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
    const emptyIcon = '<span class="kit-empty-symbol" aria-hidden="true">◇</span>';
    const copy = item?.equipped.find(c => c.heroId === hero.id);
    return '<div class="kit-slot' + (!item ? ' kit-empty' : '') + '" data-kit-slot="' + slot.id + '"><small>' + slot.label + '</small>' +
      '<div class="kit-picture">' + (item ? equipmentImage(item) : emptyIcon) + '</div><strong>' + (item ? safe(item.name) : '空位') +
      '</strong>' + (item ? '<small>'+safe(fitLabel(hero,item))+'</small>' : '') + (copy ? gearAction(item,copy.copyId,'','卸下',locked) : '') + '</div>';
  }).join('');
  const inventory = items.map(item => {
    const own = current.get(item.slot)?.id === item.id;
    const source = item.equipped.filter(c => c.heroId !== hero.id);
    const label = current.has(item.slot) ? '替換' : '裝備';
    const compatible = canEquipItem(hero.id,item);
    const buttons = own ? '<small>'+(compatible?'已裝備':'舊版穿戴')+'</small>' : !compatible ? '<small>職業不符</small>' : item.freeId ? gearAction(item,item.freeId,hero.id,label,locked)
      : source.map(c => gearAction(item,c.copyId,hero.id,'從' + (byId.get(c.heroId)?.name || c.heroId) + '轉交',locked)).join('');
    return '<li class="kit-inventory-item" data-kit-item="'+safe(item.id)+'" data-compatible="'+compatible+'"><div class="kit-picture">' + equipmentImage(item) + '</div><div><small>' +
      safe(kitSlots.find(s => s.id === item.slot).label) + ' · ' + item.rarity + ' · ' + safe(dutyName(item)) + '</small><strong>' + safe(item.name) +
      '</strong><span>' + effect(item) + '</span><span>持有 ' + item.count + ' · 可用 ' + item.freeCount +
      '</span></div><div class="kit-item-actions">' + buttons + '</div></li>';
  }).join('');
  return '<section class="ars-armory kit-armory"><div class="kit-header"><button type="button" aria-haspopup="dialog" class="art-trigger kit-art-trigger" data-view-art="' + safe(hero.id) +
    '" aria-label="看' + safe(hero.name) + '大圖"><img src="' + safe(cardPortrait(hero.id)) +
    '" alt=""><span>看大圖</span></button><div><label>配裝隊員<select data-armory-hero>' + options + '</select></label><p>裝備 ' + current.size +
    ' / 6 件 · 職業：' + CLASS_LABEL[heroClass(hero.id)] + '</p></div></div><div class="kit-slots">' + slots + '</div>' +
    '<div class="kit-auto"><button type="button" data-auto-equip="' + safe(hero.id) + '"' + (locked ? ' disabled' : '') + '>自動裝備此隊員</button>' +
    '<button type="button" data-auto-equip="party"' + (locked ? ' disabled' : '') + '>全隊自動裝備</button>' +
    '<small>自動裝備會從背包挑選職業相符或全職的裝備。舊版跨職裝備仍有效，卸下後須依現有職業限制穿戴。</small></div>' +
    (!view.gearKitClaimed ? '<div class="kit-claim"><div><b>旅團行裝</b><p>首次領取一柄短刀與五件守護配備。</p></div><button type="button" data-gear-kit' +
      (view.readOnly ? ' disabled' : '') + '>領取行裝</button></div>' : '') +
    (locked ? '<p class="ars-lock">' + (view.readOnly ? '另一個分頁正在遠征。' : '交戰中，請於行軍或敗退時換裝。') + '</p>' : '') +
    bagPanel(view) + '<h3>共用背包</h3>' + (inventory ? '<ul class="kit-inventory">' + inventory + '</ul>' : '<p>背包尚無裝備。</p>') +
    '<details class="ars-rates"><summary>能力與取得方式</summary><p>普攻加成影響普通攻擊。減傷在護盾結算後扣除，每次受擊至少扣 1 點生命。' +
    '同部位替換後，原裝備回到背包。</p><p>旅團行裝可領一次。主線地圖首領與驛站副本會掉落頭飾、披肩、手套、鞋靴或護符。不同通關輪次可取得不同職業的裝備。' +
    '武器與五個部位的裝備可在武器池抽取。主線第 17、34 關的精英巡獸有 30% 機率掉落武器，掉落時 N 占 70%、R 占 30%。第 50 關首領必掉 R 或 SR 武器。</p></details></section>';
}
