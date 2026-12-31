import {outcomeCard} from './ui-outcome.js?v=20261216-outcomes1';
import {duplicateGoldLabel} from './recruit-capacity.js?v=20261221-17b';
import {drawStarLabel} from './breakthrough.js?v=20261215-R3.3';
import {cardArt} from './card-art.js?v=20261221-R5.1';
import {STONE_PACKS, STONES_PER_DRAW, COINS_PER_STONE, coinExchangeQuote} from './shop.js?v=20261231-R6.8-monsters1';
import {confirmSpend} from './transaction-confirm.js?v=20261231-R6.8-monsters1';

const number = value => value.toLocaleString('zh-TW');
const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);

export function renderShop(view, selectedId, receipt = '') {
  const balance = view.stones ?? 0;
  const wallet = '<div class="stone-wallet"><span>持有星石</span><strong>' + number(balance) + '</strong></div>';
  const message=typeof receipt==='string'?receipt:receipt?.message;
  const ok=typeof receipt==='string'?null:receipt?.ok;
  const title=receipt?.type==='exchangeCoins' ? (ok?'兌換成功':'未能兌換')
    : ok===true?'評測星石已入帳':ok===false?'未能領取星石':'領取結果';
  const status=message?outcomeCard({tone:ok===true?'success':ok===false?'error':'info',
    title,
    message,className:'shop-receipt',live:true,focus:true}):'';
  const exchange = '<form class="coin-exchange" aria-labelledby="exchange-title">' +
    '<header><h3 id="exchange-title">星石換金幣</h3><span>1 星石換 ' + COINS_PER_STONE + ' 金幣</span></header>' +
    '<p>持有金幣 <strong data-coin-balance>' + number(view.coins) + '</strong></p>' +
    '<label>使用星石<input name="amount" inputmode="numeric" autocomplete="off" value="' +
    (balance > 0 ? Math.min(balance,10) : 10) + '" aria-describedby="exchange-note"></label>' +
    '<div class="coin-presets">' + [10,100,1000].map(n =>
      '<button type="button" class="ds-action" data-coin-preset="' + n + '" aria-label="使用 ' + number(n) + ' 星石">' + number(n) + '</button>').join('') +
    '</div><p id="exchange-note" role="status"></p><button type="submit" class="ds-action ds-action--primary" disabled>兌換金幣</button></form>';
  if (view.shopSandbox !== true) {
    return wallet + status + exchange + outcomeCard({title:'星石取得',
      message:'目前不開放自行領取或購買星石。已有星石可兌換金幣或用於招募。GM 派發紀錄可到驛站查看。'}) +
      '<div class="drawer-controls" data-commerce-actions><button data-open="station">查看驛站入帳</button>' +
      '<button class="gold" data-open="return-pool">前往星圖招募</button></div>';
  }
  const selected = STONE_PACKS.find(pack => pack.id === selectedId);
  if (selected) {
    return '<section class="shop-confirm pack-confirm"><header class="pack-confirm-hero">' +
      '<img class="pack-confirm-art" src="assets/runtime/pic/atlas/stone-' + selected.id + '.webp" alt="">' +
      '<div><small>確認領取</small><h3 tabindex="-1">' + selected.name + '</h3><strong>' + number(selected.stones) +
      ' <span>星石</span></strong></div></header><dl class="pack-confirm-totals">' +
      '<div><dt>持有星石</dt><dd>' + number(balance) + ' 星石</dd></div>' +
      '<div><dt>領取後餘額</dt><dd>' + number(balance + selected.stones) + ' 星石</dd></div>' +
      '<div class="pack-confirm-charge"><dt>實際扣款</dt><dd>NT$0（不需付款）</dd></div></dl></section>' +
      '<div class="drawer-controls" data-commerce-actions><button data-cancel-pack>返回方案</button>' +
      '<button class="selected" data-confirm-pack="' + selected.id + '"' +
      (view.readOnly ? ' disabled' : '') + '>確認領取</button></div>'+
      (view.readOnly?outcomeCard({tone:'warning',title:'此分頁僅供查看',message:'請回到可操作的分頁再領取。'}):'');
  }
  return wallet + status + exchange + '<p class="rates">評測專用：免費領取只會增加評測存檔的星石，不會扣款，也不會轉入正式版。</p>' +
    '<div class="shop-packs">' + STONE_PACKS.map(pack => '<button class="stone-pack" data-pack="' +
      pack.id + '"' + (view.readOnly ? ' disabled' : '') + '>' + '<img class="pack-art" src="assets/runtime/pic/atlas/stone-'+pack.id+'.webp" alt="">' +
      '<span class="pack-contents"><small>' + pack.name + '</small><strong>' +
      number(pack.stones) + ' <span>星石</span></strong></span>' +
      '<span class="pack-price"><small>免費領取</small><b>NT$0</b><span class="pack-pick">查看方案　›</span></span></button>').join('') +
    '</div><button class="gold wide" data-open="return-pool">前往星圖招募</button>';
}

export function renderStoneDraw(view) {
  const balance = view.stones ?? 0;
  return '<div class="copy"><p>星石餘額 <strong>' + number(balance) + '</strong>。星石與里程券共用 100 抽保底進度。</p></div>' +
    '<div class="drawer-controls">' + [1,10].map(count => {
      const cost = count * STONES_PER_DRAW;
      return '<button data-stone-draw="' + count + '"' + (balance < cost || view.readOnly ? ' disabled' : '') +
        '>' + (count === 1 ? '單抽' : '十連') + ' · ' + number(cost) + ' 星石</button>';
    }).join('') + '<button data-open="shop">前往星石商城</button></div>';
}

export function renderDrawResults(result) {
  if (!result?.ok) return '';
  const items = result.results ?? (result.hero ? [result] : []);
  if (!items.length) return '';
  const multiple = items.length > 1;
  const title = multiple ? '十連招募結果' : '招募結果';
  return '<section class="summon-results"><h3>' + title + '</h3><ol class="summon-grid' +
    (multiple ? '' : ' single-recruit') + '">' + items.map(({hero,duplicate,gold,converted,breakthrough,milestone}, index) => {
      const guideLink = '<button class="summon-source" data-hero-guide="' +
        escape(hero.id) + '" aria-label="查看' + escape(hero.name) + '的角色圖鑑">圖鑑</button>';
      return '<li class="summon-card" data-rarity="' + escape(hero.rarity) +
        '" style="--sequence:' + index + '"><button type="button" class="summon-view-art" data-view-art="' +
        escape(hero.id) + '" aria-haspopup="dialog" aria-label="查看' + escape(hero.name) + '大圖"><img class="summon-art" src="' +
        escape(cardArt(hero.id)) + '" alt=""><span>看大圖</span></button><span class="summon-rarity">' +
        escape(hero.rarity) + '</span><div class="summon-caption"><strong>' + escape(hero.name) +
        '</strong><small>' + (milestone ? milestone+' 抽保底 · ' : '') + (duplicate ? duplicateGoldLabel({duplicate,gold,converted},'重複') : '新加入') +
        (breakthrough ? ' · ' + drawStarLabel(breakthrough) : '') + '</small></div>' + guideLink + '</li>';
    }).join('') + '</ol></section>';
}

// Refresh the wallet in place so expedition rewards never interrupt quantity entry.
export function mountCoinExchange(body, session, redeem) {
  const form = body.querySelector('.coin-exchange');
  if (!form) return null;
  const input = form.elements.amount;
  const submit = form.querySelector('[type="submit"]');
  const note = form.querySelector('#exchange-note');
  const amount = () => /^\d+$/.test(input.value) ? Number(input.value) : NaN;
  function refresh(view) {
    const quote = coinExchangeQuote(view, amount());
    form.querySelector('[data-coin-balance]').textContent = number(view.coins);
    input.disabled = view.readOnly;
    for (const button of form.querySelectorAll('[data-coin-preset]')) {
      button.disabled = view.readOnly || Number(button.dataset.coinPreset) > view.stones;
    }
    submit.disabled = !quote.ok;
    submit.textContent = quote.ok ? '兌換 ' + number(quote.gain) + ' 金幣' : '兌換金幣';
    note.textContent = quote.ok ? '' : quote.message;
    return quote;
  }
  input.oninput = () => refresh(session.snapshot());
  form.onclick = event => {
    const value = event.target.closest('[data-coin-preset]')?.dataset.coinPreset;
    if (value) {
      input.value = value;
      refresh(session.snapshot());
    }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const quote = refresh(session.snapshot());
    if (!quote.ok) return;
    const accepted = await confirmSpend({title:'確認兌換金幣？', subject:'獲得 ' + number(quote.gain) + ' 金幣',
      outcome:'金幣餘額 ' + number(quote.coins) + ' → ' + number(quote.coins + quote.gain),
      cost:quote.amount, balance:quote.stones, currency:'星石', action:'確認兌換', trigger:submit});
    if (accepted && form.closest('dialog[open]')) redeem(quote);
  };
  refresh(session.snapshot());
  return refresh;
}
