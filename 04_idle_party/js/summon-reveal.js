import {renderHeroStars} from './hero-stars.js';
// Only a successful command opens this view. The paid result belongs to the game session.
const shown = new WeakSet();

export function showSummonReveal(result, parent) {
  if (!result?.ok || !parent?.open || shown.has(result)) return;
  const cards = result.results ?? (result.hero ? [result] : []);
  if (!cards.length || cards.some(card => !card.hero?.id)) return;
  shown.add(result);

  const dialog = document.createElement('dialog');
  dialog.className = 'wish-reveal';
  dialog.setAttribute('aria-labelledby', 'wish-reveal-title');
  dialog.innerHTML = `
    <header class="wish-top"><h2 id="wish-reveal-title">星圖相會</h2><button type="button" class="wish-skip">跳過演出</button></header>
    <div class="wish-stage">
      <div class="wish-orbit" aria-hidden="true"></div>
      <div class="wish-back" aria-hidden="true"><span>✧</span></div>
      <article class="wish-face" hidden>
        <img alt="">
        <div class="wish-caption"><b></b><h3></h3><small></small><div class="wish-breakthrough"></div></div>
      </article>
    </div>
    <footer class="wish-foot"><span class="wish-count"></span><button class="wish-next" type="button">揭曉星圖</button></footer>
    <span class="wish-announcement" role="status"></span>`;
  const select = key => dialog.querySelector(key);
  const front = select('.wish-face');
  const next = select('.wish-next');
  const count = select('.wish-count');
  const announce = select('.wish-announcement');
  let index = -1;
  let timer;
  const cleanup = new AbortController();
  const options = { signal: cleanup.signal };
  const exit = () => { if (dialog.open) dialog.close(); };

  function advance() {
    clearTimeout(timer);
    if (index + 1 === cards.length) { exit(); return; }
    index++;
    const { hero, duplicate, breakthrough, starUp } = cards[index];
    dialog.dataset.rarity = hero.rarity;
    select('.wish-back').hidden = true;
    front.hidden = false;
    front.querySelector('img').src = 'assets/runtime/pic/atlas/' + encodeURIComponent(hero.id) + '.webp';
    front.querySelector('b').textContent = hero.rarity;
    front.querySelector('h3').textContent = hero.name;
    front.querySelector('small').textContent = duplicate ? '重複招募　+20 金幣' : '新夥伴加入';
    select('.wish-breakthrough').innerHTML = breakthrough ? renderHeroStars(breakthrough.copies) : '';
    count.textContent = (index + 1) + ' / ' + cards.length;
    next.textContent = index + 1 < cards.length ? '揭曉下一張' : '查看招募結果';
    announce.textContent = '第 ' + (index + 1) + ' 張，' + hero.rarity + '，' + hero.name + (starUp ? '，突破 '+breakthrough.stars+' 星' : '');
  }
  dialog.addEventListener('close', () => {
    clearTimeout(timer);
    cleanup.abort();
    dialog.remove();
    const heading = parent.open && parent.dataset.screen === 'draw' && parent.querySelector('.summon-results h3');
    if (heading) {
      const details = heading.closest('details');
      if (details) details.open = true;
      heading.tabIndex = -1;
      heading.focus();
    } else if (parent.open) parent.querySelector('.pool-rail [aria-pressed=true]')?.focus({preventScroll:true});
  }, { once: true });
  select('.wish-skip').addEventListener('click', exit, options);
  next.addEventListener('click', advance, options);
  parent.addEventListener('close', exit, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) exit(); }, options);
  window.addEventListener('pagehide', exit, options);
  count.textContent = cards.length === 1 ? '單次招募' : '十連招募';
  document.body.append(dialog);
  dialog.showModal();
  next.focus({ preventScroll: true });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) advance();
  else timer = setTimeout(advance, 700);
}
