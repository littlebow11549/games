// A film and its illustrated fallback share the same strike lettering and palette.
import { t } from '../core/i18n.js';
import { titleURL, ultimateTitle } from '../ui/ultimate.js';

const colors = {
  weiyan: ['#ff6b16','#ad1300','#ffcc27','#fff5c3'],
  bifang: ['#ff4400','#b11300','#ffca1a','#fff6b4'],
  divine: ['#ff9417','#bf2800','#ffe448','#ffffe0'],
  zhuyan: ['#ff5030','#a71108','#ffb04a','#ffedcd'],
  xiangliu: ['#12cbc8','#04529e','#54fff0','#ecffff'],
  kui: ['#9453ff','#401196','#d1acff','#fff8ff'],
  paoxiao: ['#ff2885','#98003a','#ff90cb','#fff3ec'],
  zhulong: ['#ff4522','#9a0b01','#ffcb3e','#fff9cc'],
  sijing: ['#887aff','#311c89','#b6eaff','#ffffff'],
  dijiang: ['#b334ff','#5512ae','#75ecff','#ffffff'],
};

export function moveActor(slug, form, who) {
  if (slug === 'dijiang' && form === 'mirror') return who === 'p' ? 'weiyan' : 'sijing';
  if (who === 'p') return slug === 'dijiang' && form !== 'inverse' ? 'divine' : 'bifang';
  return slug;
}

export function movePath(actor) {
  if (actor === 'zhuyan' || actor === 'xiangliu') return 'bg/keyart_' + (actor === 'zhuyan' ? 1 : 2) + '-2';
  return 'ui/ult-gallery/cutin_duel_' + actor + '_composition';
}

export function moveTitle(actor,kind,lang='zh-Hant') {
  if (kind === 'wait') return 'ui/ult-gallery/title_duel_' + actor + '_wait_' + lang + '.webp';
  if (actor === 'bifang' && kind === 'big') return ultimateTitle('weiyan',lang);
  if (lang === 'en' || lang === 'ja') return '../../../i18n/lettering/duel_' + actor + '.svg#' + kind + '-' + lang;
  return 'ui/ult-gallery/title_duel_' + actor + '_' + kind + '_zh-Hant.webp';
}

function moveName(actor,kind) {
  return t(kind === 'wait' ? 'dev.kaiju.wait' : 'duel.move.' + actor + '.' + kind);
}

function titleImage(actor,kind) {
  const img = new Image();
  img.alt = moveName(actor,kind);
  img.draggable = false;
  img.className = 'selected';
  const lang = document.documentElement?.lang || 'zh-Hant';
  img.src = titleURL(moveTitle(actor,kind,lang));
  return img;
}

export function moveSource(actor, kind) {
  const path = kind === 'wait' ? 'runtime/pic/' + movePath(actor) : 'runtime/pic/strikes/' + actor + '-' + kind;
  return 'assets/' + path + '.webp';
}

export function prepareMoveArt(actor) {
  const shots = {};
  for (const kind of ['small','big','wait']) {
    titleImage(actor,kind).decode().catch(() => {});
    const img = new Image();
    img.alt = ''; img.draggable = false;
    if (kind !== 'wait') img.className = 'duel-strike';
    img.src = moveSource(actor,kind) + '?v=' + globalThis.EW.VERSION;
    shots[kind] = img.decode().then(() => img, () => null);
  }
  return shots;
}

export function markMove(layer, actor, kind) {
  const name = moveName(actor,kind);
  layer.dataset.moveActor = actor;
  layer.dataset.power = kind;
  layer.setAttribute('aria-label',name);
  for (const [i,key] of ['--hero','--shade','--glint','--white-hot'].entries()) {
    layer.style.setProperty(key,colors[actor][i]);
  }
  layer.dataset.side = ['weiyan','bifang','divine'].includes(actor) ? 'ally' : 'foe';
  const mark = document.createElement('div');
  const img = titleImage(actor,kind);
  mark.className = 'ult-mark painted';
  // Keep the move readable on a cold cache or a failed image request.
  mark.textContent = name;
  const show = () => mark.replaceChildren(img);
  if (img.complete && img.naturalWidth) show();
  else img.onload = show;
  layer.append(mark);
}

// Advance on the combat clock. Pausing, rotating and tab switching preserve the shot.
export async function playMoveArt(battle, action, actor, beforeFilm = false) {
  const { v, moveArt } = battle;
  const img = await Promise.race([moveArt[action.who][action.kind],battle.wait(beforeFilm ? 150 : 3500)]);
  // On a slow connection go straight to the film. Never substitute another move.
  if (!battle.alive || (!img && (beforeFilm || action.kind === 'wait'))) return;
  const big = action.kind === 'big';
  const layer = document.createElement('div'), frame = document.createElement('div');
  layer.className = 'duel-splash';
  layer.dataset.moveFilm = 'art-' + actor;
  frame.className = 'ult-window';
  if (img) frame.append(img);
  else frame.classList.add('unavailable');
  const skip = document.createElement('button');
  skip.type = 'button'; skip.className = 'ew-film-skip'; skip.textContent = t('story.skip');
  layer.append(frame,skip);
  markMove(layer,actor,action.kind);
  v.el.append(layer);
  battle.audio?.play('sfx_wing_pass',{ vol:big ? 1 : .72, pitch:big ? 0 : 3 });
  try {
    const duration = beforeFilm ? (big ? 950 : 750) : big ? 1550 : action.kind === 'wait' ? 1200 : 880;
    const skipped = await battle.waitInput(duration, finish => {
      battle.dismissMove = skip.onclick = () => finish(true);
      return {};
    });
    return skipped ? 'skipped' : 'shown';
  } finally {
    battle.dismissMove = null;
    layer.remove();
  }
}
