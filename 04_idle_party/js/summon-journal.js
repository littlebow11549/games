import {cardArt, cardPortrait} from './card-art.js?v=20261215-r2';
import {drawStarLabel} from './breakthrough.js?v=20261215-r2';

const sheets = 'assets/runtime/pic/journal/';
const weaponIcons = new Set(['trail-knife','bell-hammer','copper-lance']);
const quantity = value => String(value).padStart(2,'0');
const subject = card => card.hero || card.weapon;
const rare = card => ['SSR','UR'].includes(subject(card).rarity);

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgIcon(id, className) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace,'svg');
  svg.setAttribute('class',className);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 64 64');
  const use = document.createElementNS(namespace,'use');
  use.setAttribute('href',sheets+'star-seals.svg#'+id);
  svg.append(use);
  return svg;
}

function seal(card) {
  const rarity = subject(card).rarity;
  return svgIcon(rarity === 'UR' ? 'astral-crown' : rarity === 'SSR' ? 'double-ring' : 'waymark','journal-seal');
}

function artwork(card, fullCard = false) {
  const item = subject(card);
  if (card.weapon && weaponIcons.has(item.id)) return svgIcon(item.id,'journal-art journal-weapon');
  const image = element('img','journal-art');
  image.alt = '';
  image.src = card.weapon ? 'assets/runtime/pic/atlas/' + item.id + '.webp'
    : fullCard ? cardArt(item.id) : cardPortrait(item.id);
  return image;
}

function rewardText(card) {
  if (card.weapon) return '取得武器 · 普攻 +' + card.weapon.attack;
  return [card.duplicate ? '重複招募 · +20 金幣' : '新夥伴加入', drawStarLabel(card.breakthrough)].filter(Boolean).join(' ｜ ');
}

export function showSummonJournal(cards, parent) {
  const dialog = element('dialog','summon-journal');
  dialog.setAttribute('aria-labelledby','summon-journal-title');
  const header = element('header','journal-mast');
  const title = element('h2','journal-title','星圖旅冊');
  title.id = 'summon-journal-title';
  const skip = element('button','journal-skip','看全部');
  skip.type = 'button';
  header.append(title,skip);
  const stage = element('div','journal-stage');
  const foot = element('footer','journal-foot');
  const counter = element('span','journal-count');
  const action = element('button','journal-action','揭曉');
  action.type = 'button';
  foot.append(counter,action);
  const announcer = element('span','journal-speech');
  announcer.setAttribute('role','status');
  dialog.append(header,stage,foot,announcer);

  const multi = cards.length > 1;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const cleanup = new AbortController();
  const options = {signal:cleanup.signal};
  let mode = 'cover', index = -1, timer, seenRare = false;
  let tiles = [];

  function stopTimer() { clearTimeout(timer); }
  function announce(text) { announcer.textContent = text; }
  function detail(at, inspecting = false) {
    const card = cards[at], item = subject(card);
    const hero = element('section','journal-detail');
    hero.dataset.rarity = item.rarity;
    if (card.hero) hero.dataset.hero = item.id;
    if (rare(card)) hero.classList.add('journal-special');
    const imageFrame = element('div','journal-frame');
    imageFrame.append(artwork(card, true),seal(card));
    const caption = element('div','journal-caption');
    const tier = element('span','journal-tier',item.rarity + '　' + (card.hero ? card.hero.role : '遠征武器'));
    caption.append(tier,element('h3','journal-name',item.name),element('p','journal-reward',rewardText(card)));
    hero.append(imageFrame,caption);
    stage.replaceChildren(hero);
    mode = inspecting ? 'detail' : 'reveal';
    counter.textContent = quantity(at + 1) + ' / ' + quantity(cards.length);
    action.textContent = multi ? '返回招募總覽' : '完成';
    announce(item.rarity + '，' + item.name + '，' + rewardText(card));
  }

  function revealTile(tile, at) {
    const card = cards[at], item = subject(card);
    tile.dataset.rarity = item.rarity;
    tile.classList.add('is-revealed');
    tile.disabled = false;
    tile.setAttribute('aria-label','第 '+(at+1)+' 張，'+item.rarity+' '+item.name+'，'+rewardText(card));
    tile.replaceChildren(artwork(card),element('span','journal-number',quantity(at+1)));
    const label = element('span','journal-mini');
    label.append(element('b','journal-mini-tier',item.rarity),element('strong','journal-mini-name',item.name),
      element('small','journal-mini-status',card.weapon ? '取得武器' : card.duplicate ? '重複 +20' : '新加入'));
    tile.append(label);
  }

  function grid(count) {
    const container = element('div','journal-grid');
    tiles = cards.map((_,at)=>{
      const tile = element('button','journal-tile');
      tile.type = 'button';
      tile.dataset.journalIndex = at;
      if (at < count) revealTile(tile,at);
      else {
        tile.disabled = true;
        tile.append(element('span','journal-number',quantity(at+1)),svgIcon('waymark','journal-seal'));
      }
      container.append(tile);
      return tile;
    });
    stage.replaceChildren(container);
  }

  function summary(focusAt = -1) {
    stopTimer();
    skip.hidden = true;
    if (!multi) { detail(0); action.focus({preventScroll:true}); return; }
    mode = 'summary';
    grid(cards.length);
    counter.textContent = cards.length + ' 張招募結果';
    action.textContent = '完成';
    announce('招募結果共 ' + cards.length + ' 張，可選擇隊員或武器查看詳情。');
    (tiles[focusAt] || action).focus({preventScroll:true});
  }

  function nextTile() {
    if (!dialog.open) return;
    index++;
    if (index >= cards.length) { summary(); return; }
    revealTile(tiles[index],index);
    counter.textContent = quantity(index+1)+' / '+quantity(cards.length);
    if (!seenRare && rare(cards[index])) {
      seenRare = true;
      detail(index);
      timer = setTimeout(()=>{
        mode='sequence'; grid(index+1);
        action.textContent='看全部';
        nextTile();
      },cards[index].hero?.rarity==='UR' ? 1550 : 1100);
    } else timer = setTimeout(nextTile,160);
  }

  function openBook() {
    stopTimer();
    if (!multi) {
      skip.hidden = true; detail(0); action.focus({preventScroll:true}); return;
    }
    mode='sequence'; index=-1;
    grid(0);
    action.textContent='看全部';
    nextTile();
  }

  const close = () => { if (dialog.open) dialog.close(); };
  const trigger = document.activeElement;
  dialog.addEventListener('close',()=>{
    stopTimer(); cleanup.abort(); dialog.remove();
    if (!parent.open) return;
    const heading = cards[0].weapon || cards[0].rewardType === 'hero'
      ? parent.querySelector('.ars-history h4') : parent.querySelector('.summon-results h3');
    if (heading) { heading.tabIndex=-1; heading.focus({preventScroll:true}); }
    else if (trigger?.isConnected) trigger.focus({preventScroll:true});
  },{once:true});
  skip.addEventListener('click',()=>summary(),options);
  action.addEventListener('click',()=>{
    if (mode === 'cover') openBook();
    else if (mode === 'sequence' || (mode==='reveal' && multi)) summary();
    else if (mode === 'detail' && multi) summary(index);
    else close();
  },options);
  stage.addEventListener('click',event=>{
    const tile = event.target.closest('[data-journal-index]');
    if (!tile || tile.disabled) return;
    stopTimer(); skip.hidden=true;
    index=Number(tile.dataset.journalIndex);
    detail(index,true); action.focus({preventScroll:true});
  },options);
  parent.addEventListener('close',close,options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) close();},options);
  window.addEventListener('pagehide',close,options);
  motion.addEventListener('change',event=>{if(event.matches)summary();},options);

  document.body.append(dialog);
  dialog.showModal();
  if (motion.matches) { summary(); return; }
  counter.textContent = multi ? '十連招募' : '單次招募';
  const cover = element('div','journal-cover');
  const book = element('img','journal-book');
  book.alt = ''; book.src = sheets+'recruit-journal.svg';
  cover.append(book);
  const omen = cards.find(card => subject(card).rarity === 'UR') || cards.find(rare);
  if (omen) {
    cover.dataset.omen = subject(omen).rarity;
    cover.append(seal(omen));
  }
  const token = {kuroha:'heart-gem',pot:'camp-pan'}[(omen || cards[0]).hero?.id];
  if (token) cover.append(svgIcon(token,'journal-token'));
  stage.append(cover);
  skip.focus({preventScroll:true});
  timer = setTimeout(openBook,multi ? 760 : omen ? 1170 : 880);
}
