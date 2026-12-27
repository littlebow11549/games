// Keep the approved title copy, independent of the rasterized lettering.
import { CHARACTER_ART as art } from './character-art-data.js?v=20261226duo';
import { palmLabelFor } from './palm-art.js?v=20261226duo';
import { lang, t } from './i18n.js?v=20261227rush1';

export function renderSkillCallout(el) {
  const {action, line, character} = el.dataset;
  const grid = art.title_grid;
  const row = grid.rowsByAction.indexOf(action);
  const col = Math.max(0, grid.columnsByLanguage.indexOf(lang));
  const copy = line ? t(line) : action === 'pushPalm' ? palmLabelFor(lang)
    : art.characters[character]?.titles.labels[row]?.[col];
  if (!copy) return false;
  el.classList.add('skill-callout');
  el.lang = lang;
  const face = document.createElement('span');
  face.className = 'cast-eyes';
  face.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'cast-line';
  label.textContent = copy;
  el.replaceChildren(face, label);
  return true;
}

// Measure only when a cast, the HUD or the language changes. Long dialogue can take two
// lines. Short cries use all the space left by the diagonal portrait crop.
export function placeSkillCallouts(layer) {
  if (!layer.querySelector('.skill-callout')) return;
  const casts = [...layer.querySelectorAll('.skill-cast-name')];
  // Reserve a lane for each side, even when the other caster uses atlas art.
  casts.sort((a,b) => Number(a.dataset.caster === 'player') - Number(b.dataset.caster === 'player'));
  const hud = [...document.querySelectorAll('#boss-bar:not([hidden]), #minimap, .quest, #coach:not([hidden]), .hud-top-left, .hud-top-right')];
  const controls = [...document.querySelectorAll('.actions .act:not([hidden])')];
  const h = layer.clientHeight;
  for (const el of casts) {
    if (!el.classList.contains('skill-callout')) el.style.removeProperty('--cast-width');
  }
  // Include the slide-in and subpixel rounding at the radar's left edge.
  const bounds = casts.map(el => {
    const half = el.offsetWidth/2 + 20;
    return [el.offsetLeft-half, el.offsetLeft+half];
  });
  const obstacles = nodes => nodes.map(node => node.getBoundingClientRect()).filter(r =>
    r.height && bounds.some(([l,rgt]) => l < r.right && rgt > r.left));
  const topBars = h>layer.clientWidth ? hud.map(node=>node.getBoundingClientRect()) : obstacles(hud);
  let floor = Math.max(0, ...topBars.map(r=>r.bottom)) + 4;
  const ceiling = Math.min(h*(casts.length>1 ? .42 : .46), ...obstacles(controls).map(r=>r.top-5));
  const available = (ceiling - floor - 4*(casts.length-1)) / casts.length;
  for (const el of casts) {
    const label = el.querySelector('.cast-line');
    if (label) {
      const height = Math.round(Math.min(el.offsetWidth/4, Math.max(44,available)));
      el.style.setProperty('--panel-height',height+'px');
      el.classList.toggle('compact',height<60);
      fitLine(label,height,!!el.dataset.line);
    } else if (el.offsetHeight > available) {
      el.style.setProperty('--cast-width',Math.max(114, Math.floor(el.offsetWidth*available/el.offsetHeight))+'px');
    }
  }
  const heights = casts.map(el => el.offsetHeight);
  for (const [index,el] of casts.entries()) {
    const target = parseFloat(el.style.getPropertyValue('--cast-y')) || h*.4;
    const reserve = index===0 && heights.length===2 ? heights[1]+4 : 0;
    const bottom = Math.max(floor+heights[index], Math.min(target,ceiling-reserve));
    el.style.top = bottom+'px';
    floor = bottom+4;
  }
}

function fitLine(label,height,speech) {
  const size = Math.round(Math.max(13,height*(speech ? .26 : .41)));
  label.style.fontSize = size+'px';
  // Estimate a single-line fit before fine tuning punctuation and line wraps.
  let px = Math.max(11, Math.floor(size * label.clientWidth / Math.max(label.clientWidth,label.scrollWidth)));
  label.style.fontSize = px+'px';
  while (px>11 && (label.scrollWidth>label.clientWidth || label.scrollHeight>label.clientHeight)) {
    label.style.fontSize = --px+'px';
  }
}
