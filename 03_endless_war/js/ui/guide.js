import { t } from '../core/i18n.js';

// Reuse HUD icons so the illustrated instructions match the in-game actions.
const pages = {
  basics: [
    ['move', 'portraits/avatar_weiyan.webp', 'WASD / ↑ ↓ ← →'],
    ['strike', 'icons/icon_skill_weiyan_atk.png', 'J   ·   K / R'],
    ['dodge', 'icons/icon_skill_dodge.png', 'Space / Shift'],
    ['use', 'icons/icon_skill_switch.png', 'E   ·   H / T / Y   ·   Esc / P'],
  ],
  resonance: [
    ['cast', 'icons/icon_skill_weiyan_ult.png', 'L / F / O'],
    ['swap', 'icons/icon_skill_switch.png', 'U / Tab / 1–3'],
    ['bond', 'icons/icon_skill_bond_weiyan_shenting.png', 'U  →  L'],
    ['soul', 'icons/icon_soul_zhuyan.png', 'I / Q'],
  ],
  giant: [
    ['help', 'portraits/avatar_baizhi.webp', 'Space  →  1–5'],
    ['clash', 'ui/kaiju_orb.webp', 'F   ·   J'],
    ['act', 'bg/kaiju01/intro-4.webp', '1 / 2 / 3'],
    ['block', 'bg/kaiju01/intro-5.webp', 'WASD / ↑ ↓ ← →'],
  ],
};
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
    for (const [id, file, keys] of pages[key]) {
      const row = document.createElement('article'), img = new Image();
      img.alt = ''; img.src = 'assets/runtime/' + file + '?v=' + globalThis.EW.VERSION;
      const text = document.createElement('div'), kbd = document.createElement('kbd');
      text.textContent = t('guide.' + id);
      kbd.textContent = keys;
      text.append(kbd); row.append(img, text); panel.append(row);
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
