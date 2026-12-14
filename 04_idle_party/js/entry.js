import {getDungeon} from './dungeons.js';

const byId = id => document.getElementById(id);
const number = value => Math.floor(value).toLocaleString('zh-TW');
import {cardPortrait} from './card-art.js';
const portrait = hero => cardPortrait(hero.id);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Each half of the transparent sheet contains one optically spaced Traditional Chinese inscription.
function setExpeditionLabel(button, label) {
  if (button.textContent === label) return;
  const text = element('span', label, 'pass-label');
  button.replaceChildren(text);
  const row = {'繼續遠征':'continue', '開始旅途':'start'}[label];
  if (!row) return;
  const sticker = element('span', undefined, 'pass-sticker');
  sticker.dataset.inscription = row;
  sticker.setAttribute('aria-hidden', 'true');
  const print = new Image();
  print.alt = '';
  print.addEventListener('load', () => sticker.classList.add('ink-ready'), {once:true});
  print.src = new URL('../assets/runtime/pic/atlas/expedition-lettering.webp', import.meta.url).href;
  sticker.append(print);
  button.prepend(sticker);
}

export function createEntry({dev, music, compact=false, start}) {
  const dialog = byId('entry-screen');
  const content = byId('entry-content');
  const proceed = byId('entry-go');
  const guideKey = dev ? 'idle_party.guide.dev.v1' : 'idle_party.guide.v1';
  let view, receipt, entered = false, guideSeen = false, mode = 'loading';
  try { guideSeen = localStorage.getItem(guideKey) === 'yes'; } catch {}
  byId('entry-mode').hidden = !dev;
  dialog.dataset.mode = mode;
  if (compact) dialog.dataset.layout = 'compact';
  // The open markup covers the game while modules load. Native modality traps focus.
  dialog.close();
  dialog.showModal();
  music.sync();
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    const expanded = content.querySelector('details[open]');
    if (expanded) {
      expanded.open = false;
      expanded.querySelector('summary').focus();
    } else if (mode === 'guide' && !view?.readOnly) enter();
  });

  function enter() {
    if (!view || view.readOnly) return;
    if (!guideSeen) {
      guideSeen = true;
      try { localStorage.setItem(guideKey, 'yes'); } catch {}
    }
    entered = true;
    mode = 'game';
    dialog.dataset.mode = mode;
    dialog.close();
    music.sync();
    document.body.classList.remove('entry-active');
    document.body.classList.add('entry-admitted');
    start();
    const focus = byId('pause');
    if (focus && !focus.disabled) focus.focus({preventScroll:true});
  }

  function button(label, action, className) {
    const node = element('button', label, className);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function card(kind, category, title) {
    mode = kind;
    dialog.dataset.mode = kind;
    music.sync();
    const section = element('section', undefined, 'entry-card');
    const heading = element('h2', title);
    heading.tabIndex = -1;
    section.append(element('small', category), heading);
    content.replaceChildren(section);
    heading.focus({preventScroll:true});
    return section;
  }

  function fold(label) {
    const details = element('details', undefined, 'entry-fold');
    const summary = element('summary', label);
    const body = element('div', undefined, 'entry-detail-body');
    details.append(summary, body);
    return {details, body};
  }

  function showGuide() {
    const section = card('guide','第一章 · 霧嶺古道 · ' + number(view.distance) + ' m','找回失聯的車隊');
    section.append(element('p','前往 100 m 路碑，尋找斷橋邊的車轍。','entry-summary'));
    const {details, body} = fold('隊員與教學');
    const troop = element('div', undefined, 'entry-troop');
    for (const hero of view.party) {
      const figure = element('figure');
      const img = element('img');
      img.src = portrait(hero);
      img.alt = '';
      const caption = element('figcaption');
      caption.append(element('strong',hero.name),element('span',hero.row === 'front' ? '前排' : '後排'));
      figure.append(img,caption);
      troop.append(figure);
    }
    body.append(element('p','最後一盞星燈熄滅了。岑向野發現車轍在斷橋前消失了。'),troop,element('p','四人會自動行軍、遇敵出招。將隊員切到「留招」，等敵人蓄力時點技能，就能親自掌握出手時機。'));
    section.append(details,button('帶隊出發',enter,'entry-primary entry-ink-action'));
  }

  function showReturn(data) {
    if (!dialog.open) {
      if (byId('panel').open) byId('panel').close();
      document.body.classList.add('entry-active');
      dialog.showModal();
    }
    const section = card('return', getDungeon(view.stage).name + ' · ' + number(view.distance) + ' m','遠征小隊歸隊');
    const minutes = Math.floor(data.seconds / 60);
    const hours = Math.floor(minutes / 60);
    const duration = minutes < 1 ? '不到 1 分鐘' : !hours ? minutes + ' 分鐘'
      : hours + ' 小時' + (minutes % 60 ? ' ' + minutes % 60 + ' 分鐘' : '');
    const total = data.uniformXp === false;
    const xp = total ? data.heroes.reduce((sum, hero) => sum + hero.xpGained, 0) : data.xpPerHero;
    section.append(element('p',compact ? '離線 ' + duration + '，訓練收益已入帳' : duration + ' · 熟路訓練已入帳','entry-summary'));
    const rewards = element('dl',undefined,'entry-rewards');
    for (const [label,value] of [['金幣',data.coins],[total ? '全隊經驗' : '每人經驗',xp]]) {
      const item = element('div');
      item.append(element('dt',label),element('dd','+' + number(value)));
      rewards.append(item);
    }
    const {details, body} = fold(compact ? '隊員明細' : '隊員收益');
    const party = element('ul', undefined, 'entry-return-party');
    for (const member of data.heroes) {
      const line = element('li');
      line.append(element('span',member.name+'　+'+(member.xpGained??data.xpPerHero)+' 經驗'),element('span',member.from===member.to ?
        'Lv.'+member.to : 'Lv.'+member.from+' → '+member.to));
      party.append(line);
    }
    const resume = button(undefined,enter,'entry-primary expedition-pass');
    setExpeditionLabel(resume, '繼續遠征');
    body.append(party);
    section.append(rewards,details,resume);
  }

  function isReturning(state) {
    return dev || guideSeen || state.distance > 0 || state.bestDistance > 0 || state.phase !== 'march' ||
      state.seq > 1 || state.tickets > 0 || state.stones > 0 || state.coins > 0 || state.party.some(hero => hero.hold);
  }
  proceed.addEventListener('click', () => {
    if (!view || view.readOnly) return;
    if (isReturning(view)) enter();
    else showGuide();
  });
  const skip = button('跳過引導，直接出發',enter,'entry-dismiss');
  skip.hidden = true;
  proceed.after(skip);

  return {
    get open() { return dialog.open; },
    previewPanel() {
      if (mode !== 'title') return false;
      entered=true;
      mode='game';
      dialog.dataset.mode = mode;
      dialog.close();
      music.sync();
      document.body.classList.remove('entry-active');
      document.body.classList.add('entry-admitted');
      return true;
    },
    update(state) {
      const previous = view;
      view = state;
      if (!state.readOnly && state.offline && state.offline !== receipt && !document.hidden) {
        receipt = state.offline;
        if (receipt.coins > 0 || receipt.xpPerHero > 0 || receipt.heroes.some(h=>h.xpGained>0)) showReturn(receipt);
      }
      if (mode === 'loading') {
        mode = 'title';
        dialog.dataset.mode = mode;
        music.sync();
      }
      if (previous && previous.readOnly === state.readOnly && previous.stage === state.stage &&
          previous.distance === state.distance && previous.phase === state.phase) return;
      if (mode === 'title') {
        proceed.disabled = state.readOnly;
        const returning = isReturning(state);
        dialog.dataset.returning = String(returning && !state.readOnly);
        setExpeditionLabel(proceed, state.readOnly ? '另一分頁正在遠征' : returning ? '繼續遠征' : '開始旅途');
        skip.hidden = returning || state.readOnly;
        if (!previous && !state.readOnly) proceed.focus({preventScroll:true});
        byId('entry-location').textContent = getDungeon(state.stage).name+' · '+number(state.distance)+' m';
      } else if (!entered || mode === 'return') {
        const primary = content.querySelector('.entry-primary');
        if (primary) {
          primary.disabled = state.readOnly;
          if (state.readOnly) {
            primary.textContent = '另一分頁正在遠征';
          } else if (mode === 'return') {
            setExpeditionLabel(primary,'繼續遠征');
          } else if (mode === 'guide') {
            primary.textContent = '帶隊出發';
          }
        }
      }
    },
    fail(message) {
      const section = card('error','遠征存檔','暫時無法出發');
      section.append(element('p',message),button('重試',()=>location.reload(),'entry-primary'));
    }
  };
}
