import {ROSTER} from './model.js?v=20261216-dungeon-reset10';
import {cardArt, cardPortrait} from './card-art.js?v=20261215-R3.3';
import {renderSkillBook} from './battle-skills-ui.js?v=20261216-skill-mode1';

export function mountHeroGuide(container, selectedId) {
  const section = document.createElement('section');
  section.className = 'archive-library';
  const grid = document.createElement('div');
  grid.className = 'archive-grid';
  grid.setAttribute('aria-label', '角色列表');
  const details = document.createElement('article');
  details.className = 'archive-details';
  section.append(grid, details);
  container.replaceChildren(section);
  const buttons = new Map();

  function showHero(hero) {
    grid.hidden = true;
    details.hidden = false;
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = '‹ 返回角色列表';
    back.onclick = () => {
      details.hidden = true;
      grid.hidden = false;
      buttons.get(hero.id).focus();
    };
    const heading = document.createElement('h3');
    heading.textContent = hero.name;
    heading.tabIndex = -1;
    const role = document.createElement('small');
    role.textContent = hero.rarity + '　' + hero.role + '　' +
      (hero.row === 'front' ? '前排' : '後排') + (hero.limitedOnly ? ' · 限定角色' : '');
    const image = document.createElement('img');
    image.className = 'archive-detail-image';
    image.alt = hero.name + '角色卡面';
    image.src = cardArt(hero.id);
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'art-trigger archive-art-trigger';
    open.dataset.viewArt = hero.id;
    open.setAttribute('aria-haspopup', 'dialog');
    open.setAttribute('aria-label', '看' + hero.name + '大圖');
    const label = document.createElement('span');
    label.textContent = '看大圖';
    open.append(image, label);
    const skills = document.createElement('div');
    skills.innerHTML = renderSkillBook(hero);
    details.replaceChildren(back, heading, role, open, skills);
    heading.focus();
  }

  for (const hero of ROSTER) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.guideId = hero.id;
    const image = document.createElement('img');
    image.alt = '';
    image.src = cardPortrait(hero.id);
    const role = document.createElement('small');
    role.textContent = hero.rarity + '　' + hero.role;
    const name = document.createElement('strong');
    name.textContent = hero.name;
    button.append(image, role, name);
    button.onclick = () => showHero(hero);
    buttons.set(hero.id, button);
    grid.append(button);
  }
  details.hidden = true;
  const initial = ROSTER.find(hero => hero.id === selectedId);
  if (initial) showHero(initial);
}
