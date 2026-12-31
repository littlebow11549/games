import {limitedStatus} from './recruit-week.js?v=weekly1';
import {dutyLabel} from './roster-expansion.js?v=20261221-weekly1';
import {characters, guideGroups} from './guide-roster.js?v=20261231-R6.8-monsters1';
import {cardArt, cardPortrait} from './card-art.js?v=20261221-R5.1';
import {renderSkillBook} from './battle-skills-ui.js?v=20261221-R5.1';

import {openCardViewer} from './card-viewer.js?v=20261221-17d2';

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
    role.textContent = hero.rarity + '　' + dutyLabel[hero.duty] + '　' + hero.role + '　' +
      (hero.row === 'front' ? '前排' : '後排') + (hero.limitedOnly ? ' · '+limitedStatus(hero.id) : '');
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
    if (hero.id === 'frostbear') {
      const entry = document.createElement('section');
      entry.className = 'frostbear-archive';
      const intro = document.createElement('p');
      intro.textContent = '北境商隊的極光守護者。雪夜裡，最後一輛車看不到燈塔，卻總能跟著他的橘圍巾回家。';
      const plate = document.createElement('button');
      plate.type = 'button';
      plate.textContent = '查看角色設定頁';
      plate.setAttribute('aria-haspopup', 'dialog');
      plate.onclick = () => openCardViewer(hero, plate, {
        artwork:'assets/runtime/pic/archive/frostbear-archive.webp',
        label:'繁中角色設定頁'
      });
      entry.append(intro,plate);
      details.insertBefore(entry,skills);
    }
    heading.focus();
  }

  for (const [rarity, heroes] of guideGroups) {
    if (!heroes.length) continue;
    const heading = document.createElement('h3');
    heading.className = 'archive-tier';
    heading.textContent = rarity;
    const count = document.createElement('span');
    count.textContent = heroes.length + ' 位';
    heading.append(count);
    grid.append(heading);
    for (const hero of heroes) {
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
  }
  details.hidden = true;
  const initial = characters.find(hero => hero.id === selectedId);
  if (initial) showHero(initial);
}
