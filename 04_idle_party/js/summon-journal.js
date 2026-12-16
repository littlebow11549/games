import {GEAR_SLOTS} from './equipment.js?v=20261216-frostbear1';
import {duplicateGoldLabel} from './recruit-capacity.js?v=20261216-next1';
import {cardArt, cardPortrait} from './card-art.js?v=20261215-R3.3';
import {openCardViewer} from './card-viewer.js?v=20261216-artfill1';
import {drawStarLabel} from './breakthrough.js?v=20261215-R3.3';

const sheets = 'assets/runtime/pic/journal/';
const weaponIcons = new Set(['trail-knife','bell-hammer','copper-lance']);
const quantity = value => String(value).padStart(2,'0');
const subject = card => card.hero || card.weapon || card.gear;
const rare = card => ['SSR','UR','RAINBOW'].includes(subject(card).rarity);

const cueFor = card => {
  const rank = subject(card).rarity;
  if(card.weapon) return rare(card)?'steel':'paper';
  return {SSR:'silver',UR:'palace',RAINBOW:'crown'}[rank]??'paper';
};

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
  return svgIcon(rarity === 'RAINBOW' ? 'prism-regalia' : rarity === 'UR' ? 'astral-crown' : rarity === 'SSR' ? 'double-ring' : 'waymark','journal-seal');
}

function artwork(card, fullCard = false) {
  const item = subject(card);
  if (card.gear) {
    const frame = element('span','journal-art journal-gear');
    const sprite = element('span','journal-gear-sprite');
    sprite.style.backgroundPosition = (item.art % 5 * 25) + '% ' + (item.art >= 5 ? 100 : 0) + '%';
    frame.append(sprite);
    return frame;
  }
  if (card.weapon && weaponIcons.has(item.id)) return svgIcon(item.id,'journal-art journal-weapon');
  const image = element('img','journal-art');
  image.alt = '';
  image.src = card.weapon ? 'assets/runtime/pic/atlas/' + item.id + '.webp'
    : fullCard ? cardArt(item.id) : cardPortrait(item.id);
  return image;
}

const gearSlot = gear => GEAR_SLOTS.find(slot => slot.id === gear.slot)?.label || '裝備';

function rewardText(card) {
  if (card.gear) return ['取得' + gearSlot(card.gear), card.gear.attack && '普攻 +' + card.gear.attack, card.gear.guard && '減傷 +' + card.gear.guard].filter(Boolean).join(' · ');
  if (card.weapon) return '取得武器 · 普攻 +' + card.weapon.attack;
  return [card.milestone && '第 '+card.milestone+' 抽保底', card.duplicate ? duplicateGoldLabel(card) : '新夥伴加入', drawStarLabel(card.breakthrough)].filter(Boolean).join(' ｜ ');
}

function artButton(card, at, className, label) {
  const button = element('button',className);
  button.type = 'button';
  button.dataset.journalArt = at;
  button.setAttribute('aria-label','查看' + card.hero.name + '大圖');
  button.setAttribute('aria-haspopup','dialog');
  button.append(element('span','journal-art-label',label));
  return button;
}

function revealTile(tile, at, card, landing = false, single = false) {
  const item = subject(card);
  tile.dataset.rarity = item.rarity;
  tile.classList.add('is-revealed','recruit-framed');
  tile.disabled = false;
  tile.setAttribute('aria-label','第 '+(at+1)+' 張，'+item.rarity+' '+item.name+'，'+rewardText(card));
  const picture = artwork(card, single);
  if (landing && single) picture.classList.add('summon-art');
  tile.replaceChildren(picture,element('span','journal-number',quantity(at+1)));
  const label = element('span','journal-mini');
  label.append(element('b','journal-mini-tier recruit-rank',item.rarity),element('strong','journal-mini-name',item.name),
    element('small','journal-mini-status',(card.milestone ? card.milestone+'抽保底 · ' : '')+(card.weapon ? '普攻 +'+item.attack : card.gear ? gearSlot(card.gear) : card.duplicate ? duplicateGoldLabel(card, '重複') : '新加入')));
  tile.append(label);
  if (card.hero) {
    const art = artButton(card,at,'journal-tile-art','⤢');
    if (landing) {
      art.classList.add('summon-view-art');
      art.dataset.viewArt = item.id;
      if (card.rewardType === 'hero') {
        const wrap = element('span','ars-result-hero');
        wrap.append(art);
        tile.parentElement.append(wrap);
        return;
      }
    }
    tile.parentElement.append(art);
  }
}

function resultGrid(cards, count, landing = false) {
  const grid = element('div','journal-grid');
  if (cards.length === 1) grid.classList.add('journal-single');
  for (const [at,card] of cards.entries()) {
    const tile = element('button','journal-tile');
    tile.type = 'button';
    tile.dataset.journalIndex = at;
    const slot = element('div','journal-slot');
    slot.append(tile);
    if (at < count) revealTile(tile,at,card,landing,cards.length===1);
    else {
      tile.disabled = true;
      tile.append(element('span','journal-number',quantity(at+1)),svgIcon('waymark','journal-seal'));
    }
    grid.append(slot);
  }
  return grid;
}

function repeatBar(context, signal) {
  const bar = element('section','journal-repeat');
  const wallet = element('p','journal-wallet');
  const buttons = element('div','journal-purchases');
  const message = element('span','journal-repeat-message');
  message.setAttribute('role','status');
  for (const count of [1,10]) {
    const button = element('button','journal-buy');
    button.type='button';
    button.dataset.repeatCount=count;
    button.append(element('strong','',count===1?'再抽一次':'再抽十次'),element('small','journal-cost'));
    button.addEventListener('click',event=>{
      if(event.detail>1) return;
      const outcome=context.repeat(count);
      if (outcome && !outcome.ok) { refresh(); message.textContent=outcome.message; }
    });
    buttons.append(button);
  }
  function refresh() {
    const {balance,tickets,ticketDraw,price,readOnly,expired}=context.quote();
    wallet.textContent='持有 '+balance.toLocaleString('zh-TW')+' 星石'+(ticketDraw ? ' · '+tickets+' 張里程券' : '');
    for (const button of buttons.children) {
      const count=Number(button.dataset.repeatCount);
      const ticket=ticketDraw;
      const cost=ticket?count:price*count;
      const missing=(ticket?tickets:balance)<cost;
      const unit=ticket?' 里程券':' 星石';
      button.disabled=readOnly || expired || missing;
      button.lastChild.textContent=cost.toLocaleString('zh-TW')+unit+(missing?' · 不足':'');
    }
    message.textContent=expired?'卡池已輪替，請返回卡池確認。':readOnly?'此分頁為唯讀。':'';
  }
  refresh();
  if (signal) document.addEventListener('recruit-wallet-change',refresh,{signal});
  bar.append(wallet,buttons,message);
  return bar;
}

export function mountSummonResults(container, cards, context) {
  const landing=element('section','result-landing '+(context.pool==='draw'?'summon-results':'ars-history'));
  const heading=element(context.pool==='draw'?'h3':'h4','result-title',cards.length===1?'招募結果':'十連招募結果');
  heading.tabIndex=-1;
  const head=element('header','result-heading');
  const back=element('button','result-pool-link','返回卡池');
  back.type='button';
  back.dataset.open=context.pool;
  const identity=element('div','result-identity');
  identity.append(heading,element('p','result-pool',context.title));
  head.append(identity,back);
  const grid=resultGrid(cards,cards.length,true);
  grid.addEventListener('click',event=>{
    const tile=event.target.closest('[data-journal-index]');
    if(tile) showSummonJournal(cards,container.closest('dialog'),context,Number(tile.dataset.journalIndex));
  });
  landing.append(head,grid,repeatBar(context));
  if (cards.length===1 && cards[0].hero) {
    const guide=element('button','result-guide','查看角色圖鑑');
    guide.type='button';
    guide.dataset.heroGuide=cards[0].hero.id;
    landing.append(guide);
  }
  container.prepend(landing);
}

export function showSummonJournal(cards, parent, context, inspectIndex) {
  const dialog = element('dialog','summon-journal');
  dialog.setAttribute('aria-labelledby','summon-journal-title');
  const header = element('header','journal-mast');
  const title = element('h2','journal-title','星圖旅冊');
  title.id = 'summon-journal-title';
  const skip = element('button','journal-skip','看全部');
  skip.type = 'button';
  const brand = element('div','journal-heading');
  brand.append(title,element('p','journal-pool',context?.title??((cards[0].weapon || cards[0].gear)?'武器招募':'角色招募')));
  header.append(brand,skip);
  const stage = element('div','journal-stage');
  const foot = element('footer','journal-foot');
  const counter = element('span','journal-count');
  const action = element('button','journal-action','揭曉');
  action.type = 'button';
  const next = element('button','journal-next','下一張');
  next.type = 'button';
  next.hidden = true;
  foot.append(counter,next,action);
  const announcer = element('span','journal-speech');
  announcer.setAttribute('role','status');
  const cleanup = new AbortController();
  const repeats = context ? repeatBar(context,cleanup.signal) : element('div','journal-repeat');
  repeats.hidden = true;
  dialog.append(header,stage,repeats,foot,announcer);

  const multi = cards.length > 1;
  const limitedSequence = multi && ['featured','limited'].includes(context?.pool) && cards.some(rare);
  let fastTrack = false;
  const nextRare = () => cards.findIndex((card,at) => at > index && rare(card));
  const cues = Number.isInteger(inspectIndex) ? null : context?.cues;
  const cueOwner = {};
  const stopCue = (immediate=false) => cues?.stop(cueOwner,immediate);
  function playCue(card) { if(!motion.matches)cues?.play(cueFor(card),cueOwner); }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const options = {signal:cleanup.signal};
  let mode = 'cover', index = -1, timer, seenRare = false;
  let tiles = [];
  let pending, due, viewing = false;

  function stopTimer() { clearTimeout(timer); pending = null; }
  function after(delay, fn) {
    stopTimer();
    pending = fn;
    due = performance.now() + delay;
    timer = setTimeout(() => { pending = null; fn(); },delay);
  }
  function announce(text) { announcer.textContent = text; }
  function detail(at, inspecting = false, mandatory = false) {
    const card = cards[at], item = subject(card);
    const hero = element('section','journal-detail recruit-framed');
    hero.dataset.rarity = item.rarity;
    if (card.hero) hero.dataset.hero = item.id;
    if (rare(card)) hero.classList.add('journal-special');
    const imageFrame = element('div','journal-frame');
    imageFrame.append(artwork(card, true),seal(card));
    if (card.hero) imageFrame.append(artButton(card,at,'journal-art-open','看大圖'));
    const caption = element('div','journal-caption');
    const tier = element('span','journal-tier recruit-rank',(item.rarity === 'RAINBOW' ? 'RAINBOW · 虹彩' : item.rarity) + '　' + (card.hero ? card.hero.role : card.gear ? gearSlot(card.gear) : '遠征武器'));
    caption.append(tier,element('h3','journal-name',item.name),element('p','journal-reward',rewardText(card)));
    if (card.hero && !mandatory) {
      const guide=element('button','journal-guide','角色圖鑑');
      guide.type='button';
      guide.dataset.heroGuide=item.id;
      guide.addEventListener('click',()=>dialog.close(),{once:true});
      caption.append(guide);
    }
    hero.append(imageFrame,caption);
    stage.replaceChildren(hero);
    mode = inspecting ? 'detail' : 'reveal';
    repeats.hidden = multi || !context;
    next.hidden = mandatory || !multi || at === cards.length-1;
    counter.textContent = quantity(at + 1) + ' / ' + quantity(cards.length);
    action.textContent = mandatory
      ? (nextRare() >= 0 ? '下一張稀有卡' : '看招募總覽')
      : (multi ? '返回招募總覽' : '完成');
    announce(item.rarity + '，' + item.name + '，' + rewardText(card));
  }

  function grid(count) {
    const grid = resultGrid(cards, count);
    tiles = [...grid.querySelectorAll('.journal-tile')];
    stage.replaceChildren(grid);
  }

  function summary(focusAt = -1) {
    stopCue();
    stopTimer();
    skip.hidden = true;
    next.hidden = true;
    if (!multi) { detail(0); action.focus({preventScroll:true}); return; }
    mode = 'summary';
    repeats.hidden = !context;
    grid(cards.length);
    counter.textContent = cards.length + ' 張招募結果';
    action.textContent = '完成';
    announce('招募結果共 ' + cards.length + ' 張，可選擇隊員或武器查看詳情。');
    (tiles[focusAt] || action).focus({preventScroll:true});
  }

  function advanceLimited() {
    const at = nextRare();
    fastTrack = true;
    stopCue();
    stopTimer();
    if (at < 0) { summary(); return; }
    index = at - 1;
    grid(at);
    action.focus({preventScroll:true});
    nextTile();
  }

  function syncLimitedSkip() {
    skip.hidden = nextRare() < 0;
    skip.textContent = '略過一般卡';
  }

  function nextTile() {
    if (!dialog.open) return;
    index++;
    if (index >= cards.length) { summary(); return; }
    revealTile(tiles[index],index,cards[index]);
    counter.textContent = quantity(index+1)+' / '+quantity(cards.length);
    if ((limitedSequence || !seenRare) && rare(cards[index])) {
      seenRare = true;
      const holdRank = limitedSequence ? subject(cards[index]).rarity : cards[index].hero?.rarity;
      detail(index,false,limitedSequence);
      if (limitedSequence) {
        syncLimitedSkip();
        // A reduced-motion player advances each static card deliberately.
        if (motion.matches) { skip.hidden=true; action.focus({preventScroll:true}); return; }
        if (skip.hidden && document.activeElement===skip) action.focus({preventScroll:true});
      }
      playCue(cards[index]);
      after(holdRank==='RAINBOW' ? 1800 : holdRank==='UR' ? 1550 : 1100,()=>{
        if (limitedSequence && fastTrack) { advanceLimited(); return; }
        mode='sequence'; grid(index+1);
        next.hidden=true;
        action.textContent=limitedSequence ? '略過一般卡' : '看全部';
        nextTile();
      });
    } else after(160,nextTile);
  }

  function openBook() {
    stopTimer();
    if (!multi) {
      skip.hidden = true; detail(0); playCue(cards[0]); action.focus({preventScroll:true}); return;
    }
    mode='sequence'; index=-1;
    grid(0);
    action.textContent=limitedSequence ? '略過一般卡' : '看全部';
    nextTile();
  }

  const close = () => { if (dialog.open) dialog.close(); };
  const trigger = document.activeElement;
  dialog.addEventListener('close',()=>{
    stopCue(); stopTimer(); cleanup.abort(); dialog.remove();
    if (!parent.open || document.querySelector('.summon-journal[open]')) return;
    const heading = cards[0].weapon || cards[0].gear || cards[0].rewardType === 'hero'
      ? parent.querySelector('.ars-history h4') : parent.querySelector('.summon-results h3');
    if (heading) { heading.tabIndex=-1; heading.focus({preventScroll:true}); }
    else if (trigger?.isConnected) trigger.focus({preventScroll:true});
  },{once:true});
  skip.addEventListener('click',()=>limitedSequence ? advanceLimited() : summary(),options);
  next.addEventListener('click',()=>{
    if (index >= cards.length-1) return;
    stopCue(); stopTimer(); skip.hidden = true;
    detail(++index,true);
    (next.hidden ? action : next).focus({preventScroll:true});
  },options);
  action.addEventListener('click',()=>{
    if (mode === 'cover') openBook();
    else if (mode === 'sequence' || (mode==='reveal' && multi)) limitedSequence ? advanceLimited() : summary();
    else if (mode === 'detail' && multi) summary(index);
    else close();
  },options);
  stage.addEventListener('click',event=>{
    const art = event.target.closest('[data-journal-art]');
    if (art) {
      event.stopPropagation();
      if (viewing) return;
      const resume = pending;
      const remaining = due - performance.now();
      stopCue(); stopTimer();
      viewing = true;
      openCardViewer(cards[Number(art.dataset.journalArt)].hero,art,{onClose() {
        viewing = false;
        if (!dialog.open || !parent.open || document.hidden) return;
        if (motion.matches && mode === 'sequence') summary(Number(art.dataset.journalArt));
        else if (resume && !motion.matches) after(Math.max(remaining,450),resume);
      }});
      return;
    }
    const tile = event.target.closest('[data-journal-index]');
    if (!tile || tile.disabled || (limitedSequence && mode==='sequence')) return;
    stopCue(); stopTimer(); skip.hidden=true;
    index=Number(tile.dataset.journalIndex);
    detail(index,true); action.focus({preventScroll:true});
  },options);
  parent.addEventListener('close',close,options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) close();},options);
  window.addEventListener('pagehide',close,options);
  motion.addEventListener('change',event=>{
    if (!event.matches || viewing) return;
    if (!limitedSequence) { summary(); return; }
    if (mode === 'cover' || mode === 'sequence') advanceLimited();
    else if (mode === 'reveal') {
      stopCue();
      stopTimer();
      skip.hidden=true;
      action.focus({preventScroll:true});
    }
  },options);

  document.body.append(dialog);
  dialog.showModal();
  if (Number.isInteger(inspectIndex)) {
    skip.hidden=true;
    index=inspectIndex;
    detail(index,true);
    action.focus({preventScroll:true});
    return;
  }
  if (motion.matches) { limitedSequence ? advanceLimited() : summary(); return; }
  const firstSound = multi ? cards.find(rare) : cards[0];
  if(firstSound)cues?.prepare(cueFor(firstSound));
  counter.textContent = multi ? '十連招募' : '單次招募';
  const cover = element('div','journal-cover');
  const book = element('img','journal-book');
  book.alt = ''; book.src = sheets+'recruit-journal.svg';
  cover.append(book);
  const omen = cards.find(card => subject(card).rarity === 'RAINBOW') || cards.find(card => subject(card).rarity === 'UR') || cards.find(rare);
  if (omen) {
    cover.dataset.omen = subject(omen).rarity;
    cover.append(seal(omen));
  }
  const token = {kuroha:'heart-gem',pot:'camp-pan'}[(omen || cards[0]).hero?.id];
  if (token) cover.append(svgIcon(token,'journal-token'));
  stage.append(cover);
  if (limitedSequence) syncLimitedSkip();
  skip.focus({preventScroll:true});
  after(multi ? 760 : omen ? 1170 : 880,openBook);
}
