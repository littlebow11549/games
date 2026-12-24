import { t } from '../core/i18n.js';
import { SKILL_SIGIL } from './hex.js';

// Reuse HUD icons so the illustrated instructions match the in-game actions.
const pages = {
  basics: [
    ['move', 'portraits/avatar_weiyan.webp', 'WASD / ↑ ↓ ← →'],
    ['strike', '@attack', 'J'],
    ['skillKey', '@skill', 'K / R'],
    ['dodge', '@dodge', 'Space / Shift'],
    ['lock', '@cycleTarget', 'H / T / Y'],
    ['use', '@interact', 'E   ·   Esc / P'],
  ],
  resonance: [
    ['cast', '@ult', 'L / F / O'],
    ['swap', '@switch', 'U / Tab / 1–3'],
    ['bond', '@bond', 'U / Tab / 1–3  →  G'],
  ],
  giant: [
    ['help', 'portraits/avatar_baizhi.webp', 'Space  →  1–5'],
    ['clash', 'ui/kaiju_orb.webp', 'F   ·   J'],
    ['act', 'bg/kaiju01/intro-4.webp', '1 / 2 / 3'],
    ['block', 'bg/kaiju01/intro-5.webp', 'WASD / ↑ ↓ ← →'],
  ],
};

function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function guideHex(key, heroId) {
  const frame = node('span', 'guide-action guide-hex');
  frame.dataset.control = key;
  frame.setAttribute('aria-hidden', 'true');
  const live = document.querySelector('#pad [data-act="' + key + '"]');
  for (const cls of ['cell', 'sigil']) {
    const art = live?.querySelector('svg.' + cls)?.cloneNode(true);
    if (!art) continue;
    if (cls === 'sigil' && key === 'skill') {
      const chosen = 's-' + (SKILL_SIGIL[heroId] ?? SKILL_SIGIL.weiyan);
      for (const path of art.querySelectorAll('path')) {
        if (!path.classList.contains(chosen)) path.remove();
      }
    }
    frame.append(art);
  }
  return frame;
}

export function guide(game, back) {
  const box = document.createElement('section');
  box.className = 'ew-guide';
  const nav = document.createElement('nav'), panel = document.createElement('div');
  nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', t('pause.helpBtn'));
  panel.id = 'guide-content'; panel.setAttribute('role', 'tabpanel');
  box.append(nav, panel);
  function display(key) {
    for (const tab of nav.children) {
      const on = tab.id === 'guide-' + key;
      tab.tabIndex = on ? 0 : -1;
      tab.setAttribute('aria-selected', String(on));
    }
    panel.setAttribute('aria-labelledby', 'guide-' + key);
    panel.replaceChildren();
    const scroll = box.closest('#ov-extra');
    if (scroll) scroll.scrollTop = 0;
    for (const [id, source, keys] of pages[key]) {
      const row = node('article');
      let img;
      if (source === '@interact') {
        img = node('span', 'guide-action guide-symbol', 'E');
        img.setAttribute('aria-hidden', 'true');
      } else if (source.startsWith('@')) {
        img = guideHex(source.slice(1), game.party.active.id);
      } else {
        img = new Image(); img.alt = '';
        img.src = 'assets/runtime/pic/' + source + '?v=' + globalThis.EW.VERSION;
      }
      const text = document.createElement('div'), kbd = document.createElement('kbd');
      const { meterCost: meter, windowAfterTagInSec: sec } = game.data.resonance.bonds.trigger;
      text.textContent = t('guide.' + id, { meter, sec });
      kbd.textContent = keys;
      text.append(kbd); row.append(img, text); panel.append(row);
    }
    if (key === 'giant') {
      const summary = node('section','guide-giant-rules');
      const heading = node('h3','',t('guide.giantRules'));
      summary.append(heading);
      const list = node('dl');
      for (const rule of ['orbs','charge','power','counter','finale','audio']) {
        list.append(node('dt','',t('guide.giantRule.' + rule + '.title')),node('dd','',t('guide.giantRule.' + rule + '.body')));
      }
      summary.append(list);
      panel.append(summary);
    }
    if (key === 'basics') {
      const full = node('details','guide-keys');
      full.append(node('summary','',t('guide.keys')),node('p','',t('pause.help')));
      panel.append(full);
    }
  }
  for (const key of Object.keys(pages)) {
    const tab = document.createElement('button');
    tab.type = 'button'; tab.textContent = t('guide.' + key); tab.id = 'guide-' + key;
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', panel.id);
    tab.addEventListener('click', () => display(key));
    nav.append(tab);
  }
  nav.addEventListener('keydown', event => {
    const tabs = [...nav.children], i = tabs.indexOf(event.target);
    const index = { ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:tabs.length-1 }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    const next = tabs[(index + tabs.length) % tabs.length];
    next.focus(); next.click();
  });
  display('basics');
  game.hud.overlay(t('pause.helpBtn'), '', [[t('btn.back'), back]], box, {close:true, onClose:back, kind:'guide'});
  nav.firstChild.focus({preventScroll:true});
}
