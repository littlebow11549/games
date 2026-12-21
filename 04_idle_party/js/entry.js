import {seasonKeys} from './season.js?v=20261221-R6';
import {getWorldDungeon} from './dungeons.js?v=20261215-R3.3';

const byId = id => document.getElementById(id);
const number = value => Math.floor(value).toLocaleString('zh-TW');
import {cardPortrait} from './card-art.js?v=20261221-R5.1';
const portrait = hero => cardPortrait(hero.id);
const RETURN_REPORT_MIN_SECONDS = 60;

export function timeAway(seconds) {
  if (seconds < 60) return '不到 1 分鐘';
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? hours+' 小時'+(minutes % 60 ? ' '+minutes % 60+' 分鐘' : '') : minutes+' 分鐘';
}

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

export function createEntry({dev, preview, music, start}) {
  const dialog = byId('entry-screen');
  const content = byId('entry-content');
  const proceed = byId('entry-go');
  const returnProfile = byId('entry-return-profile');
  let guideKey = seasonKeys({dev,preview}).guide;
  let view, receipt, pendingReturn, entered = false, guideSeen = false, mode = 'title';
  try { guideSeen = localStorage.getItem(guideKey) === 'yes'; } catch {}
  byId('entry-mode').hidden = !dev;
  dialog.dataset.mode = 'title';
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
    if (!view || (view.readOnly && view.controlBlock!=='device')) return;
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
    start(view.controlBlock === 'device');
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
    body.append(element('p','霧裡最後一盞星燈熄滅了。車轍在斷橋前消失，小隊必須步行追蹤。'),troop,element('p','小隊會自動普攻。點「招式」選小招或大招，首通 200 m 後開放自動施放，也可以點頭像留招。'));
    section.append(details,button('帶隊出發',enter,'entry-primary entry-ink-action'));
  }

  function showReturn(data) {
    if (!dialog.open) {
      document.body.classList.add('entry-active');
      dialog.showModal();
    }
    const section = card('return', getWorldDungeon(view).name + ' · ' + number(view.distance) + ' m','遠征小隊歸隊');
    const profile = returnProfile.cloneNode(true);
    profile.removeAttribute('id');
    // Insert after the main title and before the receipt. Fold and CTA keep their shared row.
    const heading = section.querySelector('h2');
    const banner = element('div',undefined,'entry-return-heading');
    heading.replaceWith(banner);
    banner.append(heading,profile);
    section.append(element('p',timeAway(data.awaySeconds ?? data.seconds)+' · 熟路訓練已入帳','entry-summary'));
    const capped = data.capped ?? data.seconds >= 43200;
    const cap = element('p',(capped ? '已達 12 小時上限' : '單次上限 12 小時')+' · 本次計入 '+timeAway(data.seconds),'return-cap');
    const total = data.uniformXp === false;
    const xp = total ? data.heroes.reduce((sum, hero) => sum + (hero.xpGained ?? data.xpPerHero), 0) : data.xpPerHero;
    const rewards = element('dl',undefined,'entry-rewards');
    for (const [label,value] of [['金幣',data.coins],[total ? '全隊經驗' : '每人經驗',xp]]) {
      const item = element('div');
      item.append(element('dt',label),element('dd','+' + number(value)));
      rewards.append(item);
    }
    const {details, body} = fold('隊員收益');
    const party = element('ul', undefined, 'entry-return-party');
    for (const member of data.heroes) {
      const line = element('li');
      const face = element('img');
      face.alt = '';
      face.src = portrait(member);
      face.width = 28;
      face.height = 28;
      line.append(face);
      line.append(element('span',member.name+'　+'+number(member.xpGained ?? data.xpPerHero)+' 經驗'),element('span',member.from===member.to ?
        'Lv.'+member.to : 'Lv.'+member.from+' → Lv.'+member.to));
      party.append(line);
    }
    const resume = button(undefined,enter,'entry-primary expedition-pass');
    resume.setAttribute('aria-label','繼續遠征');
    setExpeditionLabel(resume,'繼續遠征');
    body.append(cap,party);
    section.append(rewards,details,resume);
  }

  function isReturning(state) {
    return dev || guideSeen || state.distance > 0 || state.bestDistance > 0 || state.phase !== 'march' ||
      state.seq > 1 || state.tickets > 0 || state.stones > 0 || state.coins > 0 || state.party.some(hero => hero.hold);
  }
  proceed.addEventListener('click', () => {
    if (!view || (view.readOnly && view.controlBlock!=='device')) return;
    if (view.controlBlock==='device' || isReturning(view)) enter();
    else showGuide();
  });
  const skip = button('跳過引導，直接出發',enter,'entry-dismiss');
  skip.hidden = true;
  proceed.after(skip);

  return {
    get open() { return dialog.open; },
    bindAccount(keys) {
      guideKey=keys.guide;
      guideSeen=localStorage.getItem(guideKey)==='yes';
    },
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
      const current = state.offline;
      const canReport = !state.readOnly && !state.storageFailure && !document.hidden;
      if (current && canReport) {
        // Commands clone this receipt. Only a newly settled absence can open a report.
        const key = current.settledAt ?? JSON.stringify(current);
        if (key !== receipt) {
          receipt = key;
          if ((current.awaySeconds ?? current.seconds) >= RETURN_REPORT_MIN_SECONDS &&
              (current.coins || current.heroes.some(h => (h.xpGained ?? current.xpPerHero) > 0))) {
            pendingReturn = current;
          }
        }
      }
      // Wallet settlement is already durable. Let the player finish the open screen first.
      if (pendingReturn && canReport && !document.querySelector('dialog[open]:not(#entry-screen)')) {
        showReturn(pendingReturn);
        pendingReturn = null;
      }
      if (previous && previous.readOnly === state.readOnly && previous.controlBlock===state.controlBlock && previous.storageFailure === state.storageFailure && previous.stage === state.stage &&
          previous.distance === state.distance && previous.phase === state.phase) return;
      if (mode === 'title') {
        const remote = state.controlBlock === 'device';
        proceed.disabled = (state.readOnly && !remote) || state.storageFailure;
        const returning = isReturning(state);
        // Presentation only: keep title admission, music and the existing save gate.
        dialog.toggleAttribute('data-resume', returning);
        setExpeditionLabel(proceed, state.storageFailure ? '無法寫入存檔，請重開' : remote ? '繼續遠征' : state.controlBlock==='checking' ? '同步存檔中' : state.readOnly ? '另一分頁正在遠征' : returning ? '繼續遠征' : '開始旅途');
        skip.hidden = returning || state.readOnly;
        if (!previous && !state.readOnly) proceed.focus({preventScroll:true});
        byId('entry-location').textContent = remote ? '在這台繼續，另一台會暫停並保持登入' : getWorldDungeon(state).name+' · '+number(state.distance)+' m';
      } else if (!entered || mode === 'return') {
        const primary = content.querySelector('.entry-primary');
        if (primary) {
          primary.disabled = state.readOnly && state.controlBlock !== 'device';
          if (state.controlBlock === 'device') {
            primary.textContent = '在這台繼續遠征';
            primary.setAttribute('aria-label',primary.textContent);
          } else if (state.readOnly) {
            primary.textContent = '另一分頁正在遠征';
            if (mode === 'return') primary.setAttribute('aria-label','另一分頁正在遠征');
          } else if (mode === 'return') {
            primary.setAttribute('aria-label','繼續遠征');
            setExpeditionLabel(primary,'繼續遠征');
          } else if (mode === 'guide') {
            primary.removeAttribute('aria-label');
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
