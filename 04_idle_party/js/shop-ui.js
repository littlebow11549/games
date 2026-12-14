import {renderHeroStars} from './hero-stars.js';
import {STONE_PACKS, STONES_PER_DRAW} from './shop.js?v=star-pack-2';

const number = value => value.toLocaleString('zh-TW');
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);

export function renderShop(view, selectedId, receipt = '') {
  const balance = view.stones ?? 0;
  const wallet = '<div class="stone-wallet"><span>持有星石</span><strong>' + number(balance) + '</strong></div>';
  const status = receipt ? '<p class="shop-receipt" role="status">' + escape(receipt) + '</p>' : '';
  const selected = STONE_PACKS.find(pack => pack.id === selectedId);
  if (selected) {
    return wallet + '<div class="shop-confirm"><h3>購買星石</h3><p>' + selected.name +
      '含 <strong>' + number(selected.stones) + ' 星石</strong>，模擬售價 NT$' + selected.twd +
      '。此次實際扣款為 NT$0。</p><p>儲值後餘額 <strong>' + number(balance + selected.stones) +
      ' 星石</strong></p></div><div class="drawer-controls"><button data-cancel-pack>返回選購</button>' +
      '<button class="selected" data-confirm-pack="' + selected.id + '"' +
      (view.readOnly ? ' disabled' : '') + '>購買</button></div>';
  }
  return wallet + status + '<p class="rates">本商城採模擬儲值，所有方案實際扣款皆為 NT$0。星石可用於角色與武器招募。</p>' +
    '<div class="shop-packs">' + STONE_PACKS.map(pack => '<button class="stone-pack" data-pack="' +
      pack.id + '"' + (view.readOnly ? ' disabled' : '') + '>' + '<img class="pack-art" src="assets/runtime/pic/atlas/'+(pack.art || 'stone-'+pack.id+'.webp')+'" alt="">' +
      '<span class="pack-contents"><small>' + pack.name + '</small><strong>' +
      number(pack.stones) + ' <span>星石</span></strong></span>' +
      '<span class="pack-price"><b>NT$' + pack.twd + '</b><span class="pack-pick">選購　›</span></span></button>').join('') +
    '</div><button class="gold wide" data-open="return-pool">前往星圖招募</button>';
}

export function renderStoneDraw(view) {
  const balance = view.stones ?? 0;
  return '<div class="pool-actions">' + [1,10].map(count => {
      const cost = count * STONES_PER_DRAW;
      return '<button data-stone-draw="' + count + '"' + (balance < cost || view.readOnly ? ' disabled' : '') +
        '><b>' + (count === 1 ? '單抽' : '十連') + '</b><span>✦ ' + number(cost) + ' 星石</span></button>';
    }).join('') + '</div><p class="pool-note">' + (!view.readOnly && balance < STONES_PER_DRAW ? '星石不足，單抽還差 '+number(STONES_PER_DRAW-balance)+'。' : '星石與里程券共用常駐保底。') + '</p>';
}

export function renderDrawResults(result) {
  if (!result?.ok) return '';
  const items = result.results ?? (result.hero ? [result] : []);
  if (!items.length) return '';
  const multiple = items.length > 1;
  const title = multiple ? '十連招募結果' : '招募結果';
  return '<section class="summon-results"><h3>' + title + '</h3><ol class="summon-grid' +
    (multiple ? '' : ' single-recruit') + '">' + items.map(({hero,duplicate,breakthrough}, index) => {
      const sourceLink = hero.sourceId ? '<button class="summon-source" data-source="' +
        escape(hero.sourceId) + '" aria-label="查看' + escape(hero.name) + '原設定">原設</button>' : '';
      return '<li class="summon-card" data-rarity="' + escape(hero.rarity) +
        '" style="--sequence:' + index + '"><img class="summon-art" src="assets/runtime/pic/atlas/' +
        encodeURIComponent(hero.id) + '.webp" alt=""><span class="summon-rarity">' +
        escape(hero.rarity) + '</span><div class="summon-caption"><strong>' + escape(hero.name) +
        '</strong><small>' + (duplicate ? '重複 · +20 金幣' : '新加入') +
        '</small>' + (breakthrough ? renderHeroStars(breakthrough.copies) : '') + '</div>' + sourceLink + '</li>';
    }).join('') + '</ol></section>';
}
