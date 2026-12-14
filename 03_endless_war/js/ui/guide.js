import { t } from '../core/i18n.js';
import { heroImage, setHudIcon } from './hud.js';

// Reuse HUD icons so the illustrated instructions match the in-game actions.
const pages = {
  basics: [
    ['move', 'portraits/avatar_weiyan.webp', 'WASD / ↑ ↓ ← →'],
    ['strike', 'icon_skill_weiyan_atk', 'J   ·   K / R'],
    ['dodge', 'icon_skill_dodge', 'Space / Shift'],
    ['use', 'icon_skill_switch', 'E   ·   H / T / Y   ·   Esc / P'],
  ],
  resonance: [
    ['cast', 'icon_skill_weiyan_ult', 'L / F / O'],
    ['swap', 'icon_skill_switch', 'U / Tab / 1–3'],
    ['bond', 'icon_skill_bond_weiyan_shenting', 'U  →  G'],
  ],
  giant: [
    ['help', 'portraits/avatar_baizhi.webp', 'Space  →  1–5'],
    ['clash', 'ui/kaiju_orb.webp', 'F   ·   J'],
    ['act', 'bg/kaiju01/intro-4.webp', '1 / 2 / 3'],
    ['block', 'bg/kaiju01/intro-5.webp', 'WASD / ↑ ↓ ← →'],
  ],
  skills: [],
};

function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function actionIcon(id) {
  const frame = node('span', 'guide-action');
  frame.setAttribute('aria-hidden', 'true');
  const icon = node('i', 'ico');
  frame.append(icon);
  setHudIcon(icon, id, true);
  return frame;
}

// Browsing the field guide never changes the player's active party.
function showSkills(game, panel) {
  const card = node('section','hero-guide'), roster = node('div','hero-roster');
  roster.setAttribute('role','group');
  roster.setAttribute('aria-label', t('guide.skills'));
  card.setAttribute('aria-live','polite');
  card.setAttribute('aria-atomic','true');
  const party = game.party.heroes.map(h => h.def);
  const heroes = [...party, ...game.data.heroes.heroes.filter(h => !party.some(p => p.id === h.id))];
  const draw = hero => {
    card.dataset.hero = hero.id;
    const image = heroImage(hero.id, true);
    const art = node('div','hero-portrait');
    art.append(image, node('b', '', hero.nameZh));
    const list = node('div','hero-actions');
    const skill = slot => hero.skills.find(s => s.slot === slot);
    for (const [label, move, keys] of [
      ['guide.attack',hero.attack,'J'], ['guide.tap',skill('tap'),'K / R'], ['act.resonance',hero.ult,'L / F / O'],
    ]) {
      const entry = node('div','hero-entry'), text = node('div');
      text.append(node('small', '', t(label)), node('b','',move.nameZh), node('kbd','',keys));
      entry.append(actionIcon('icon_skill_'+move.id), text);
      list.append(entry);
    }
    const extra = node('dl','hero-follow');
    for (const [label, move] of [['act.dodge',hero.dodge], ['guide.afterDodge',skill('dodge')], ['guide.tag',skill('tagIn')]]) {
      if (move?.nameZh) extra.append(node('dt','',t(label)),node('dd','',move.nameZh));
    }
    card.replaceChildren(art, list, extra);
    for (const btn of roster.children) btn.setAttribute('aria-pressed', String(btn.dataset.hero === hero.id));
  };
  for (const hero of heroes) {
    const btn = node('button');
    btn.type = 'button';
    btn.dataset.hero = hero.id;
    btn.setAttribute('aria-label', hero.nameZh);
    btn.append(heroImage(hero.id), node('span','',hero.nameZh));
    btn.addEventListener('click', () => draw(hero));
    roster.append(btn);
  }
  panel.append(roster, card);
  draw(game.party.active.def);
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
    if (key === 'skills') return showSkills(game, panel);
    for (const [id, file, keys] of pages[key]) {
      const row = node('article');
      const icon = file.startsWith('icon_skill_');
      const img = icon ? actionIcon(file) : new Image();
      if (!icon) { img.alt = ''; img.src = 'assets/runtime/' + file + '?v=' + globalThis.EW.VERSION; }
      const text = document.createElement('div'), kbd = document.createElement('kbd');
      text.textContent = t('guide.' + id);
      kbd.textContent = keys;
      text.append(kbd); row.append(img, text); panel.append(row);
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
