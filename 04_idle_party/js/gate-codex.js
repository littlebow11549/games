import {limitedStatus} from './recruit-week.js?v=weekly1';
import {openCardViewer} from './card-viewer.js?v=20261221-R5.1';
import {dutyLabel} from './roster-expansion.js?v=20261221-weekly1';
import {ROSTER} from './model.js?v=20261221-weekly1';
import {getHeroSkills} from './hero-skills.js?v=20261221-17b';
import {cardArt,cardPortrait} from './card-art.js?v=20261221-R5.1';

const root = document.querySelector('#gate-codex');
const sheet = root.querySelector('#codex-sheet');
const artButton = root.querySelector('.codex-open-art');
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
// Eye positions in each full illustration, measured from the top-left as percentages.
const focalPoints = {
  pot:[42,23], bear:[58,26], flag:[32,20], medic:[60,23], runner:[54,28],
  'runner-sr':[53,27], nilo:[48,24], neon:[52,21], yaocen:[60,25],
  kuroha:[50,30], queen:[51,29], frostbear:[63,21], selevna:[51,16],
  'reed-shield':[46,14], 'bell-port':[37,15], 'kite-shot':[41,18], 'moss-herb':[43,23],
  'rope-knot':[51,18], 'chalk-route':[38,16], 'tide-buckler':[49,11], 'kiln-gate':[55,16],
  'swift-shuttle':[38,17], 'wax-mender':[51,13], 'tea-steam':[57,14], 'hook-pilot':[30,12],
  'glass-chime':[39,16], 'forge-tortoise':[42,15], 'loom-guard':[54,16], 'flare-skater':[59,15],
  'rain-cantor':[52,13], 'moth-signal':[53,13], 'dawn-suture':[50,10], 'prism-trap':[44,12],
  'sky-bastion':[39,12], 'spring-crown':[44,17], 'eclipse-bell':[60,14]
};

function framePreview(sourceWidth = sheet.naturalWidth, sourceHeight = sheet.naturalHeight) {
  const width = artButton.clientWidth, height = artButton.clientHeight;
  if (sheet.hidden || !width || !height || !sourceWidth || !sourceHeight) return;
  const [eyeX,eyeY] = focalPoints[selected] ?? [50,24];
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const scaledWidth = sourceWidth * scale, scaledHeight = sourceHeight * scale;
  // Keep the usual upper-third eyeline, leaving enough room for crowns and ears
  // in a short, wide frame. Neither offset may expose the background.
  const eyeLine = Math.max(height/3, Math.min(height*.48, scaledHeight*.18));
  const left = Math.min(0, Math.max(width-scaledWidth, width/2-scaledWidth*eyeX/100));
  const top = Math.min(0, Math.max(height-scaledHeight, eyeLine-scaledHeight*eyeY/100));
  sheet.style.objectPosition = left+'px '+top+'px';
}
new ResizeObserver(() => framePreview()).observe(artButton);

function loadArt(hero, marker) {
  if (marker !== request) return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (marker !== request) return;
    sheet.src = img.src;
    sheet.alt = hero.name + '角色立繪';
    sheet.hidden = false;
    framePreview(img.naturalWidth,img.naturalHeight);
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
  sheet.hidden = true;
  sheet.removeAttribute('src');
  zoom.disabled = true;
  status.textContent = '正在載入'+hero.name+'的立繪…';

  const rank = root.querySelector('#codex-rank');
  rank.textContent = hero.rarity;
  rank.dataset.rarity = hero.rarity;
  root.querySelector('#codex-role').textContent = (hero.row==='front'?'前排':'後排')+' · '+dutyLabel[hero.duty]+' · '+hero.role+(hero.limitedOnly?' · '+limitedStatus(hero.id):'');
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
root.addEventListener('close',() => {++request;if(opener?.isConnected) opener.focus({preventScroll:true});});
function showFullArt(trigger) {
  const hero = byId.get(selected);
  if (hero && !zoom.disabled) openCardViewer(hero,trigger);
}
zoom.addEventListener('click',() => showFullArt(zoom));
artButton.addEventListener('click',() => showFullArt(artButton));
