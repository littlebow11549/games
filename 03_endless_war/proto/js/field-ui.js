// Installs the opt-in visual edition before the existing HUD binds its controls.
import { HEROES } from './config.js';

const art = 'assets/field/';
const spirits = ['畢方', '夔', '九尾狐'];
const sprite = art + 'actions.svg#';

function glyph(id) {
  return '<svg class="field-glyph" aria-hidden="true"><use href="' + sprite + id + '"/></svg>';
}

function installMenu() {
  const intro = document.querySelector('#intro');
  intro.innerHTML = `<main class="field-menu">
    <img class="menu-mark" src="${art}logo.webp" alt="無盡之戰">
    <section class="dispatch">
      <div class="mission-line"><span>作戰區域</span><b>01 ─ 01</b></div>
      <h1>末世都市</h1>
      <p>率領破曉小隊穿越廢墟，摧毀異化核心。</p>
      <div class="squad-label">出擊編成</div>
      <div class="squad">${HEROES.map((hero,i) => `<div><img src="${art}${hero.id}.webp" alt=""><span><b>${hero.name}</b><small>${spirits[i]}</small></span></div>`).join('')}</div>
      <button class="deploy" data-cmd="begin">開始行動 <span aria-hidden="true">⟶</span></button>
    </section></main>`;
  for (const [i,badge] of document.querySelectorAll('.pm-badge').entries()) {
    badge.replaceChildren();
    const img = new Image(); img.src = art + HEROES[i].id + '.webp'; img.alt = '';
    badge.append(img);
  }
  for (const [action, icon] of Object.entries({attack:'attack', skill:'fire', dodge:'dodge', ult:'ult', switch:'swap', summon:'summon'})) {
    document.querySelector('#pad [data-act="' + action + '"]').insertAdjacentHTML('afterbegin', glyph(icon));
  }
  document.querySelector('#help h2').textContent = '戰鬥操作';
  document.querySelector('#btn-help').textContent = 'Ⅱ';
}

export async function launchField() {
  const loading = document.querySelector('#field-load');
  loading.hidden = false;
  const status = loading.querySelector('[role="status"]');
  const meter = loading.querySelector('progress');
  const value = loading.querySelector('output');
  const artFiles = ['loading.webp','logo.webp','menu.webp', ...HEROES.map(hero => hero.id + '.webp')];
  meter.max = artFiles.length + 2;
  function complete() {
    meter.value += 1;
    value.textContent = Math.round(100 * meter.value / meter.max) + '%';
  }
  try {
    await Promise.all(artFiles.map(async name => {
      const img = new Image(); img.src = art + name; await img.decode(); complete();
    }));
    const response = await fetch(art + 'actions.svg');
    if (!response.ok) throw Error('icons');
    complete();
    installMenu();
    status.textContent = '正在建立戰鬥場景';
    await import('./main.js');
    complete();
    loading.hidden = true;
  } catch (error) {
    status.textContent = '載入失敗，請檢查連線與瀏覽器的圖形支援。';
    loading.querySelector('button').hidden = false;
    loading.querySelector('button').onclick = () => location.reload();
    console.error(error);
  }
}
