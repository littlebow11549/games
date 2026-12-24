import { t } from '../core/i18n.js';

// 核准手機畫幅 184:128。原稿保留，依各張眼睛位置設定近景取景範圍。
// width, left, top (%), 主色／深色／亮面／反光。預覽與實戰共用。
export const ULT_STYLE = {
  'weiyan-bifang': [124, -13, 0, '#E88826', '#c01900', '#ffcf36', '#fff2bd'],
  shenting: [176, -54, -2, '#6F6CFF', '#4113b8', '#b594ff', '#f2eaff'],
  baizhi:   [173, -53, -5, '#3FD0A8', '#00735c', '#66ffd0', '#e0fff2'],
  yueli:    [169, -48, -7, '#cf98ff', '#8546cc', '#ffdf97', '#fff6dc'],
  hailan:   [157, -50, -9, '#12baff', '#0759c9', '#70faff', '#e3ffff'],
  shipo:    [171, -32, 0, '#ec9f39', '#924200', '#ffcf59', '#fff6c6'],
  summon_zhuyan: [100, 0, -16, '#eca652', '#7e2723', '#ffc772', '#fff1c9'],
  divine:   [158, -34, 0, '#ff5230', '#bf0023', '#ffb322', '#fffed3'],
};

// Paths are relative to assets/runtime/pic, including the localized SVG sheets.
// Keep the cache key before the fragment so the browser selects the right card.
export function titleURL(file) {
  const [path, fragment] = file.split('#');
  return 'assets/runtime/pic/' + path + '?v=' + (globalThis.EW?.VERSION ?? '0') + (fragment ? '#' + fragment : '');
}

export function ultimateTitle(key, lang) {
  if (lang === 'en' || lang === 'ja') {
    const actor = key.startsWith('bond_') ? key.split('_')[1] : key;
    return '../../../i18n/lettering/title_' + actor + '.svg#' + key + '-' + lang;
  }
  return 'ui/ult-gallery/title_' + key + '_zh-Hant.png';
}

// Never pair a title with another skill or translation.
export function warmTitle(root, key, requestedName) {
  const lang = document.documentElement.lang;
  if (key === 'summon_zhuyan' || !['zh-Hant','en','ja'].includes(lang)) return;
  if (key === 'weiyan-bifang') key = 'weiyan';
  const name = key.startsWith('bond_') ? t('combat.bond.' + key + '.name') : t(key === 'divine' ? 'quick.divineName' : 'combat.ult.' + key + '_ult.name');
  if (requestedName !== undefined && requestedName !== name) return;
  const mark = root.querySelector('.ult-mark');
  if (!mark) return;
  let img = mark.querySelector('[data-title="' + key + '"][lang="' + lang + '"]');
  if (img) return img;
  img = new Image();
  img.dataset.title = key;
  img.lang = lang;
  img.alt = name;
  img.draggable = false;
  img.src = titleURL(ultimateTitle(key,lang));
  mark.append(img);
  return img;
}

// Live, localised fallback for failed downloads and custom skill names.
function lettering() {
  const el = document.createElement('div');
  el.className = 'ult-mark';
  el.innerHTML = `<svg viewBox="0 0 400 132" aria-hidden="true">
    <defs>
      <linearGradient id="ult-metal" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-56" y2="6">
        <stop stop-color="var(--white-hot)"/><stop offset=".08" stop-color="var(--hero)"/>
        <stop offset=".43" stop-color="var(--shade)"/><stop offset=".47" stop-color="var(--hero)"/>
        <stop offset=".51" stop-color="var(--hero)"/><stop offset=".55" stop-color="var(--glint)"/>
        <stop offset=".8" stop-color="var(--glint)"/><stop offset="1" stop-color="var(--hero)"/>
      </linearGradient>
      <linearGradient id="ult-streak">
        <stop stop-color="var(--hero)" stop-opacity=".1"/><stop offset=".35" stop-color="var(--glint)"/>
        <stop offset=".67" stop-color="var(--white-hot)"/><stop offset="1" stop-color="var(--hero)"/>
      </linearGradient>
      <text id="ult-label" x="0" y="0" textLength="326" lengthAdjust="spacingAndGlyphs"></text>
    </defs>
    <path fill="#0c0616" d="M2 119L45 83 10 87 88 50 57 49 376 17 356 44 398 32 350 74 378 70 309 105 322 89 161 114 179 102 21 129 54 109Z"/>
    <path fill="url(#ult-streak)" d="M3 106L145 75 12 93 125 62 42 74 236 37 47 58 373 20 369 25 396 19 336 42 361 31 64 105 322 91 226 109 250 101 12 123 77 104Z"/>
    <path fill="#090610" d="M58 69L340 28L306 82L34 107Z"/>
    <g transform="translate(22 91) skewX(-27)" stroke-linejoin="miter" stroke-miterlimit="2.2" paint-order="stroke fill">
      <use href="#ult-label" y="8" stroke="#0b0715" stroke-width="14" fill="#0b0715"/>
      <use href="#ult-label" y="5" stroke="var(--shade)" stroke-width="6" fill="var(--shade)"/>
      <use href="#ult-label" stroke="#0c0711" stroke-width="10" fill="#0c0711"/>
      <use href="#ult-label" y="-.5" stroke="var(--white-hot)" stroke-width="0.8" fill="var(--white-hot)"/>
      <use href="#ult-label" stroke="url(#ult-metal)" stroke-width="1.15" fill="url(#ult-metal)"/>
    </g>
    <path d="M0 124L194 107 53 124 99 114ZM232 113L367 89 306 106 329 98Z" fill="url(#ult-streak)"/>
  </svg>`;
  return el;
}

export function mountUltimate(root) {
  const stage = document.createElement('div');
  stage.className = 'ult-stage';
  const windowEl = document.createElement('div');
  windowEl.className = 'ult-window';
  stage.append(windowEl, lettering());
  root.append(stage);
  return windowEl;
}

export function presentUltimate(root, key, name, reduce, sec, titleKey = key) {
  const [w, x, y, main, shade, light, hot] = ULT_STYLE[key];
  for (const [prop, value] of Object.entries({
    '--w': w+'%', '--x': x+'%', '--y': y+'%', '--hero': main, '--shade': shade,
    '--glint': light, '--white-hot': hot, '--life': sec + 's',
  })) root.style.setProperty(prop, value);
  root.dataset.ult = key;
  const title = warmTitle(root, titleKey, name);
  const painted = title?.complete && title.naturalWidth > 0;
  for (const img of root.querySelectorAll('.ult-mark img')) {
    img.classList.toggle('selected', !!painted && img === title);
  }
  root.querySelector('.ult-mark')?.classList.toggle('painted', !!painted);
  const label = root.querySelector('#ult-label');
  if (label) {
    const latin = /^[A-Za-z]/.test(name);
    label.textContent = latin ? name.toUpperCase() : name;
    label.setAttribute('font-size', latin ? '64' : name.length > 4 ? '60' : '63');
  }
  root.classList.toggle('ult-motion', !reduce);
}
