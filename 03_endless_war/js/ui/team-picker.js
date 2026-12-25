// 出擊編成的選人視窗：點人加入或移出，順序就是戰鬥中的 1／2／3 號位。
import { t } from '../core/i18n.js';
import { TEAM_SIZE, defaultTeam, hasHealer, absent, pickable, validTeam } from '../core/team.js';

export function openTeamPicker({ root, heroes, save, levels, stage, team, audio, onDone }) {
  const V = globalThis.EW?.VERSION ?? '0', locked = absent(levels, stage);
  const allowed = pickable(save, heroes, locked), shown = pickable(save, heroes);
  const box = document.createElement('dialog');
  box.className = 'team-pick'; box.setAttribute('aria-labelledby', 'team-pick-title');
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (cls, text, onClick) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { audio?.play('sfx_ui_tap'); onClick(); }); return b; };
  const title = make('h2', '', t('team.title')); title.id = 'team-pick-title';
  const hint = make('p', 'tp-hint'); hint.setAttribute('role', 'status');
  const warn = make('p', 'tp-warn'); warn.setAttribute('role', 'status');
  const grid = make('div', 'tp-grid');
  let chosen = [...team];
  const cards = shown.map(id => {
    const h = heroes.find(x => x.id === id);
    const b = button('tp-card', '', () => {
      if (chosen.includes(id)) chosen = chosen.filter(x => x !== id);
      else if (chosen.length < TEAM_SIZE) chosen.push(id);
      paint();
    });
    b.dataset.hero = id; b.style.setProperty('--c', h.idColor);
    const face = new Image(); face.alt = ''; face.draggable = false; face.src = `assets/runtime/pic/portraits/avatar_${id}.webp?v=${V}`;
    b.append(face, make('b', '', t(h.nameKey)), make('small', '', t(`team.role.${id}`)), make('i', 'tp-no'));
    if (locked.includes(id)) { b.disabled = true; b.classList.add('locked'); }
    grid.append(b);
    return b;
  });
  const go = button('tp-go', t('team.confirm'), () => { save.data.team = [...chosen]; save.flush(); box.close(); });
  const reset = button('tp-reset', t('team.default'), () => { chosen = [...defaultTeam(levels, stage)].filter(id => allowed.includes(id)); paint(); });
  const paint = () => {
    const full = chosen.length === TEAM_SIZE;
    cards.forEach(b => {
      const at = chosen.indexOf(b.dataset.hero);
      b.setAttribute('aria-pressed', String(at >= 0));
      b.classList.toggle('full', full && at < 0);
      b.querySelector('.tp-no').textContent = at < 0 ? '' : String(at + 1);
    });
    hint.textContent = full ? t('team.ready') : t('team.need', { n: TEAM_SIZE - chosen.length });
    const notes = [];
    for (const id of locked.filter(x => shown.includes(x))) notes.push(t(levels?.[stage]?.away?.includes(id) ? 'team.away' : 'team.locked', { name: t(heroes.find(h => h.id === id).nameKey), stage }));
    if (full && !hasHealer(heroes, chosen)) notes.push(t('team.noHealer'));
    warn.replaceChildren(...notes.map(text => make('span', '', text))); warn.hidden = !notes.length;
    go.disabled = !validTeam(chosen, allowed);
  };
  const close = button('tp-close', '', () => box.close()); close.setAttribute('aria-label', t('btn.cancel'));
  const foot = make('div', 'tp-foot'); foot.append(reset, go);
  box.append(title, close, hint, grid, warn, foot);
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => { box.remove(); onDone(); });
  root.append(box); paint(); box.showModal();
}
