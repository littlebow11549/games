import {dutyLabel} from './roster-expansion.js?v=20261221-17b';
import {ROSTER} from './model.js?v=20261221-R5-review';
import {getHeroSkills} from './hero-skills.js?v=20261221-17b';
import {cardArt,cardPortrait} from './card-art.js?v=20261221-17b';

const root = document.querySelector('#gate-codex');
const sheet = root.querySelector('#codex-sheet');
const frame = root.querySelector('.codex-image');
const body = root.querySelector('.codex-body');
const caption = root.querySelector('#codex-caption');
const status = root.querySelector('.codex-status');
const zoom = root.querySelector('[data-codex-zoom]');
const select = root.querySelector('#codex-roster-select');
const index = root.querySelector('.codex-choices');
const byId = new Map(ROSTER.map(hero => [hero.id,hero]));
const skillLabels = {primary:'主招式',secondary:'次招式',ultimate:'大招',passive:'被動'};
const choices = new Map();
let selected = ROSTER[0]?.id;
let opener, request = 0;

function node(tag, text = '', className = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}
function heroLabel(hero) {return hero.name+' · '+hero.rarity;}
function mountChoices() {
  for (const hero of ROSTER) {
    select.add(new Option(heroLabel(hero),hero.id));
    const button = node('button');
    button.type = 'button';
    button.dataset.codexCharacter = hero.id;
    button.setAttribute('aria-label',heroLabel(hero));
    const icon = node('img');
    icon.alt = '';
    icon.decoding = 'async';
    icon.loading = 'lazy';
    icon.onerror = () => {icon.hidden = true;};
    icon.src = cardPortrait(hero.id);
    const label = node('span','','codex-option-copy');
    label.append(node('span',hero.name,'codex-option-name'),node('small',hero.rarity,'codex-option-rank'));
    button.append(icon,label);
    button.addEventListener('click',() => showCharacter(hero.id,true));
    choices.set(hero.id,button);
    index.append(button);
  }
}
root.querySelector('#codex-roster-count').textContent = '共 '+ROSTER.length+' 筆';
function setZoom(on) {
  root.dataset.zoom = String(on);
  zoom.setAttribute('aria-pressed',String(on));
  zoom.textContent = on ? '顯示全圖' : '放大立繪';
  frame.scrollTo(0,0);
}
function loadArt(hero, marker) {
  if (marker !== request) return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (marker !== request) return;
    sheet.src = img.src;
    sheet.alt = hero.name + '角色立繪';
    sheet.hidden = false;
    zoom.disabled = false;
    status.textContent = '';
  };
  img.onerror = () => {
    if (marker === request) status.textContent = '立繪暫時無法載入，仍可閱讀完整介紹與招式。';
  };
  img.src = cardArt(hero.id);
}
function showCharacter(id, revealChoice = false) {
  const hero = byId.get(id);
  if (!hero) return;
  if (selected !== id) body.scrollTo(0,0);
  selected = id;
  select.value = id;
  for (const [key,button] of choices) button.setAttribute('aria-pressed',String(key===id));
  if (revealChoice) choices.get(id)?.scrollIntoView({block:'nearest',inline:'nearest'});
  setZoom(false);
  sheet.hidden = true;
  sheet.removeAttribute('src');
  zoom.disabled = true;
  status.textContent = '正在載入'+hero.name+'的立繪…';

  const rank = root.querySelector('#codex-rank');
  rank.textContent = hero.rarity;
  rank.dataset.rarity = hero.rarity;
  root.querySelector('#codex-role').textContent = (hero.row==='front'?'前排':'後排')+' · '+dutyLabel[hero.duty]+' · '+hero.role+(hero.upcoming?' · 尚未開放招募':hero.limitedOnly?' · 限定角色':'');
  root.querySelector('#codex-name').textContent = hero.name;
  const skills = getHeroSkills(hero);
  caption.textContent = '主招式「'+hero.skill+'」'+(skills[0]?.description ? '：'+skills[0].description : '');
  const details = root.querySelector('#codex-skills');
  details.replaceChildren(...skills.map(skill => {
    const pair = node('div');
    const title = node('dt');
    title.append(node('span',skillLabels[skill.id]),node('b',skill.name));
    pair.append(title,node('dd',skill.description));
    return pair;
  }));
  loadArt(hero,++request);
}
select.addEventListener('change',() => showCharacter(select.value,true));
index.addEventListener('keydown',event=>{
  const current = event.target.closest('[data-codex-character]');
  if (!current || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  const at=ROSTER.findIndex(hero=>hero.id===current.dataset.codexCharacter);
  const last=ROSTER.length-1;
  const next=event.key==='Home'?0:event.key==='End'?last:Math.max(0,Math.min(last,at+(event.key==='ArrowLeft'?-1:1)));
  event.preventDefault();
  showCharacter(ROSTER[next].id,true);
  choices.get(ROSTER[next].id)?.focus({preventScroll:true});
});
for (const button of document.querySelectorAll('[data-codex-open]')) button.addEventListener('click',() => {
  opener = button;
  if (!choices.size) mountChoices();
  root.showModal();
  showCharacter(selected,true);
  root.querySelector('#codex-title').focus({preventScroll:true});
});
root.querySelector('[data-codex-close]').addEventListener('click',() => root.close());
root.addEventListener('close',() => {++request;setZoom(false);if(opener?.isConnected) opener.focus({preventScroll:true});});
zoom.addEventListener('click',() => {
  const enlarged = root.dataset.zoom !== 'true';
  setZoom(enlarged);
  if (enlarged) frame.focus({preventScroll:true});
});
