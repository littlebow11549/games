import {drawStarLabel} from './breakthrough.js?v=20261215-R3.3';
import {cardArt} from './card-art.js?v=20261215-R3.3';
import {STONE_PACKS, STONES_PER_DRAW} from './shop.js?v=20261215-R3.3';

const number = value => value.toLocaleString('zh-TW');
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);

export function renderShop(view, selectedId, receipt = '', formal = false) {
  const label = formal ? '方案價格' : '模擬售價';
  const busy = formal && !!view.purchaseLedger?.outbox;
  const balance = view.stones ?? 0;
  const wallet = '<div class="stone-wallet"><span>持有星石</span><strong>' + number(balance) + '</strong></div>';
  const status = receipt ? '<p class="shop-receipt" role="status" tabindex="-1">' + escape(receipt) + '</p>' : '';
  const selected = STONE_PACKS.find(pack => pack.id === selectedId);
  if (selected) {
    return '<section class="shop-confirm pack-confirm"><header class="pack-confirm-hero">' +
      '<img class="pack-confirm-art" src="assets/runtime/pic/atlas/stone-' + selected.id + '.webp" alt="">' +
      '<div><small>確認購買</small><h3 tabindex="-1">' + selected.name + '</h3><strong>' + number(selected.stones) +
      ' <span>星石</span></strong></div></header><dl class="pack-confirm-totals">' +
      '<div><dt>'+label+'</dt><dd>NT$' + number(selected.twd) + '</dd></div>' +
      '<div><dt>持有星石</dt><dd>' + number(balance) + ' 星石</dd></div>' +
      '<div><dt>'+(formal ? '核准後預計餘額' : '儲值後餘額')+'</dt><dd>' + number(balance + selected.stones) + ' 星石</dd></div>' +
      (formal ? '<div><dt>交付方式</dt><dd>管理員核准後入帳</dd></div>' : '<div class="pack-confirm-charge"><dt>實際扣款</dt><dd>NT$0</dd></div>')+'</dl></section>' +
      '<div class="drawer-controls"><button data-cancel-pack>返回選購</button>' +
      '<button class="selected" data-confirm-pack="' + selected.id + '"' +
      (view.readOnly || busy ? ' disabled' : '') + '>'+(formal?'送出購買申請':'確認購買')+'</button></div>';
  }
  const submitted = view.purchaseLedger?.submitted ?? [];
  const tracking = formal ? (busy ? '<p class="rates">申請已暫存，連線後會自動傳送。</p>' :
    submitted.length ? '<p class="rates">已送出 '+submitted.length+' 筆申請，核准後會通知您。</p>' : '') : '';
  return wallet + status + tracking + '<p class="rates">'+(formal ? '選擇方案送交管理員審核。核准後星石自動入帳，申請本身不會扣款。' : '本商城採模擬儲值，所有方案實際扣款皆為 NT$0。星石可用於角色與武器招募。')+'</p>' +
    '<div class="shop-packs">' + STONE_PACKS.map(pack => '<button class="stone-pack" data-pack="' +
      pack.id + '"' + (view.readOnly || busy ? ' disabled' : '') + '>' + '<img class="pack-art" src="assets/runtime/pic/atlas/stone-'+pack.id+'.webp" alt="">' +
      '<span class="pack-contents"><small>' + pack.name + '</small><strong>' +
      number(pack.stones) + ' <span>星石</span></strong></span>' +
      '<span class="pack-price"><small>'+label+'</small><b>NT$' + number(pack.twd) + '</b><span class="pack-pick">選購　›</span></span></button>').join('') +
    '</div><button class="gold wide" data-open="return-pool">前往星圖招募</button>';
}

export function renderStoneDraw(view, formal = false) {
  const balance = view.stones ?? 0;
  return '<div class="copy"><p>星石餘額 <strong>' + number(balance) + '</strong>。星石與里程券共用保底進度。</p></div>' +
    '<div class="drawer-controls">' + [1,10].map(count => {
      const cost = count * STONES_PER_DRAW;
      return '<button data-stone-draw="' + count + '"' + (balance < cost || view.readOnly ? ' disabled' : '') +
        '>' + (count === 1 ? '單抽' : '十連') + ' · ' + number(cost) + ' 星石</button>';
    }).join('') + '<button data-open="shop">'+(formal?'申請購買星石':'模擬儲值')+'</button></div>';
}

export function renderDrawResults(result) {
  if (!result?.ok) return '';
  const items = result.results ?? (result.hero ? [result] : []);
  if (!items.length) return '';
  const multiple = items.length > 1;
  const title = multiple ? '十連招募結果' : '招募結果';
  return '<section class="summon-results"><h3>' + title + '</h3><ol class="summon-grid' +
    (multiple ? '' : ' single-recruit') + '">' + items.map(({hero,duplicate,breakthrough,milestone}, index) => {
      const guideLink = '<button class="summon-source" data-hero-guide="' +
        escape(hero.id) + '" aria-label="查看' + escape(hero.name) + '的角色圖鑑">圖鑑</button>';
      return '<li class="summon-card" data-rarity="' + escape(hero.rarity) +
        '" style="--sequence:' + index + '"><button type="button" class="summon-view-art" data-view-art="' +
        escape(hero.id) + '" aria-haspopup="dialog" aria-label="查看' + escape(hero.name) + '大圖"><img class="summon-art" src="' +
        escape(cardArt(hero.id)) + '" alt=""><span>看大圖</span></button><span class="summon-rarity">' +
        escape(hero.rarity) + '</span><div class="summon-caption"><strong>' + escape(hero.name) +
        '</strong><small>' + (milestone ? milestone+' 抽保底 · ' : '') + (duplicate ? '重複 · +20 金幣' : '新加入') +
        (breakthrough ? ' · ' + drawStarLabel(breakthrough) : '') + '</small></div>' + guideLink + '</li>';
    }).join('') + '</ol></section>';
}
