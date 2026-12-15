import {DIFFICULTIES,difficultyFor} from './combat-difficulty.js?v=20261215-main100-dungeon5a';
import {currentMainNode} from './main-route.js?v=20261215-main100-dungeon5a';
import {DUNGEONS, getWorldDungeon} from './dungeons.js?v=20261215-R3.3';

const meter = new Intl.NumberFormat('zh-TW');
function field(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function buildRoute(practice) {
  const route = field('section', '', 'world-route');
  const heading = field('header', '', 'world-route-heading');
  heading.append(field('small'), field('h3'), field('p'));
  const difficultyLabel=field('label','主線難度 ', 'main-route-difficulty');
  const difficulty=field('select');
  difficulty.dataset.mainDifficulty='';
  difficulty.setAttribute('aria-label','主線難度');
  for (const item of DIFFICULTIES) {
    const option=field('option',item.label);
    option.value=item.id;
    difficulty.append(option);
  }
  difficultyLabel.append(difficulty);
  heading.append(difficultyLabel,field('p','難度於下一場新戰鬥生效，不影響里程、次數或獎勵。','main-route-difficulty-help'));
  const list = field('ol', '', 'world-route-list');
  list.setAttribute('aria-label','十個主線地區');
  for (const region of DUNGEONS) {
    const item = field('li');
    const details = field('details');
    const summary = field('summary');
    summary.append(field('span', String(region.index+1).padStart(2,'0'), 'world-route-number'),
      field('strong', region.name), field('span', '', 'world-route-state'));
    const detail = field('div', '', 'world-route-detail');
    detail.append(field('small', '首輪路線 ' + meter.format(region.index*300) + '–' + meter.format((region.index+1)*300) + ' m'),
      field('p', '小關 01–99　' + region.mobs.join('、')), field('h4', '第 100 小關首領　' + region.bossName), field('p', region.hint));
    if (practice) {
      const button = field('button', '試打首領');
      button.type='button';
      button.dataset.visit=region.index;
      detail.append(button);
    }
    details.append(summary, detail);
    item.append(details);
    list.append(item);
  }
  route.append(heading, list);
  return route;
}

export function showWorldRoute(container, state, practice) {
  const current = getWorldDungeon(state);
  const node = currentMainNode(state);
  const cleared = new Set(state.worldRoute?.cleared);
  const signature = [current.index, current.cycle, node?.sublevel, state.mainDifficulty, ...cleared, state.readOnly].join('|');
  let route = container.firstElementChild;
  const entering = !route?.classList.contains('world-route');
  if (entering) {
    route = buildRoute(practice);
    container.replaceChildren(route);
  } else if (route.dataset.worldRoute === signature) return;
  route.dataset.worldRoute = signature;
  const heading = route.firstElementChild;
  heading.querySelector('small').textContent = '第 ' + current.cycle + ' 輪 · 地區首通 ' + cleared.size + ' / ' + DUNGEONS.length;
  heading.querySelector('h3').textContent = current.name;
  const difficulty=heading.querySelector('[data-main-difficulty]');
  difficulty.value=difficultyFor(state.mainDifficulty).id;
  difficulty.disabled=Boolean(state.readOnly);
  heading.querySelector('p').textContent = '目前行經本區第 ' + (node?.sublevel ?? '—') +
    ' / 100 小關。每 100 m 首通里程碑可得一張里程券，擊敗地區首領可得行裝。';

  // Field progress can change while the player reads a different district.
  // Keep the original summaries, keyboard focus and expanded details in place.
  const rows = route.lastElementChild.children;
  for (const region of DUNGEONS) {
    const row = rows[region.index], active = region.index === current.index;
    if (active) row.setAttribute('aria-current', 'location');
    else row.removeAttribute('aria-current');
    if (active && entering) row.querySelector('details').open = true;
    const firstClear = cleared.has(region.id);
    row.querySelector('.world-route-state').textContent = active
      ? (firstClear ? '行軍中 · 已首通' : '行軍中') : firstClear ? '已首通' : '未首通';
    if (practice) row.querySelector('[data-visit]').disabled = Boolean(state.readOnly);
  }
}
