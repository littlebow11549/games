import {currentMainNode,mainCampaignStatus,mainNode,ELITE_PATROL_LEVELS} from './main-route.js?v=20261231-R6.8-monsters1';
import {mountRealmAtlas} from './realm-atlas.js?v=20261221-R6';
import {DUNGEONS,getWorldDungeon} from './dungeons.js?v=20261215-R3.3';

const number = n=>String(n).padStart(2,'0');
const pageSize = 10;
const maps = new WeakMap();

function field(tag,text='',className='') {
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  if (className) node.className=className;
  return node;
}

function regionEntry(region, total, practice) {
  const row=field('li');
  const entry=field('details'), summary=field('summary');
  const badge=field('span','','world-route-state');
  summary.append(field('span',number(region.index+1),'world-route-number'),field('strong',region.name),badge);
  const body=field('div','','world-route-detail');
  const label=field('label','關卡範圍 ','route-page-label');
  const range=field('select');
  range.setAttribute('aria-label',region.name+'關卡範圍');
  for (let first=1;first<=total;first+=pageSize) {
    const option=field('option',number(first)+'–'+number(Math.min(first+pageSize-1,total))+' 關');
    option.value=first;
    range.append(option);
  }
  label.append(range);
  const levels=field('div','','route-levels');
  levels.setAttribute('role','group');
  levels.setAttribute('aria-label',region.name+'戰鬥關卡');
  const description=field('p','','route-level-detail');
  description.setAttribute('aria-live','polite');
  const boss=field('h4','第 '+total+' 關首領　'+region.bossName);
  const patrols=field('p','第 '+ELITE_PATROL_LEVELS.join('、')+' 關精英巡獸 · 蓄力時可打斷，30% 機率掉落武器');
  body.append(label,levels,description,patrols,boss,field('p',region.hint));
  let jump;
  if (practice) {
    jump=field('button','試打首領');
    jump.type='button';
    jump.dataset.visit=region.index;
    body.append(jump);
  }
  entry.append(summary,body);
  row.append(entry);

  let selected=1, cleared=new Set(), here=0, modeId='', browsing=false;
  const buttons=new Map();
  function describe() {
    const node=mainNode(region.index*total+selected,'fixed-district');
    const status=selected===here?'行軍中':cleared.has(selected)?'已通關':'未通關';
    description.textContent='第 '+number(selected)+' 關 · '+(node.elitePatrol?'精英 ':'')+node.name+' · '+status;
  }
  function refresh() {
    if (!entry.open) return;
    const start=Number(range.value);
    if (!buttons.has(start)) {
      levels.replaceChildren();
      buttons.clear();
      for (let n=start;n<start+pageSize&&n<=total;n++) {
        const button=field('button',number(n));
        button.type='button';
        button.dataset.routeLevel=n;
        levels.append(button);
        buttons.set(n,button);
      }
    }
    for (const [n,button] of buttons) {
      const status=n===here?'行軍中':cleared.has(n)?'已通關':'未通關';
      button.dataset.status=n===here?'current':cleared.has(n)?'cleared':'pending';
      button.setAttribute('aria-pressed',String(n===selected));
      button.setAttribute('aria-label','第 '+n+' 關，'+status+(n===total?'，首領':ELITE_PATROL_LEVELS.includes(n)?'，精英巡獸':''));
    }
    describe();
  }
  function moveSelection(n) {
    selected=n;
    range.value=1+pageSize*Math.floor((selected-1)/pageSize);
    refresh();
  }
  range.addEventListener('change',()=>{browsing=true;moveSelection(Number(range.value));});
  levels.addEventListener('click',event=>{
    const button=event.target.closest('[data-route-level]');
    if (button) {browsing=true;moveSelection(Number(button.dataset.routeLevel));}
  });
  entry.addEventListener('toggle',refresh);
  return {row,update(part,current,mode,readOnly,entering) {
    const changed=modeId!==mode;
    modeId=mode;
    cleared=new Set(part.clearedLevels);
    here=current;
    if (changed) browsing=false;
    if (here) row.setAttribute('aria-current','location');
    else row.removeAttribute('aria-current');
    badge.textContent=(here?'行軍中 · ':'')+(part.complete?'已通關':part.cleared+' / '+total);
    if (jump) jump.disabled=readOnly;
    if (entering && here) entry.open=true;
    if (!browsing) moveSelection(here || 1);
    else refresh();
  }};
}

function mountMap(container,status,practice) {
  const route=field('section','','world-route'), heading=field('header','','world-route-heading');
  const place=field('small'),title=field('h3'),progress=field('p');
  const label=field('label','主線難度 ','main-route-difficulty');
  const difficulty=field('select');
  difficulty.dataset.mainDifficulty='';
  difficulty.setAttribute('aria-label','主線難度');
  label.append(difficulty);
  const help=field('p','','main-route-difficulty-help');
  const standings=field('dl','','route-standings');
  standings.setAttribute('aria-label','各難度通關數');
  const completion=field('p','','route-world-complete');
  completion.hidden=true;
  const switcher=field('button','世界地圖','route-universe-link');
  switcher.type='button';
  switcher.dataset.openRealms='';
  heading.append(switcher,place,title,completion,progress,label,standings,help);
  const list=field('ol','','world-route-list');
  list.setAttribute('aria-label','十部主線地圖');
  const entries=DUNGEONS.map(region=>regionEntry(region,status.perPart,practice));
  list.append(...entries.map(entry=>entry.row));
  const panel=container.closest('dialog');
  function restoreRoad() {
    atlas.root.hidden=true;
    heading.hidden=false;
    list.hidden=false;
    panel?.removeEventListener('close',restoreRoad);
  }
  const atlas=mountRealmAtlas(()=>{
    restoreRoad();
    container.scrollTop=0;
    switcher.focus({preventScroll:true});
  });
  switcher.onclick=()=>{
    heading.hidden=true;
    list.hidden=true;
    container.scrollTop=0;
    panel?.addEventListener('close',restoreRoad,{once:true});
    atlas.open();
  };
  route.append(heading,list,atlas.root);
  container.replaceChildren(route);

  let signature='';
  return {route,update(state,campaign) {
    const node=currentMainNode(state);
    const region=getWorldDungeon(state);
    const mode=campaign.modes.find(item=>item.id===campaign.active);
    const visible=campaign.modes.filter(item=>item.unlocked);
    const selected=campaign.pending ?? campaign.active;
    const key=[node?.index,region.index,region.cycle,mode.id,selected,visible.length,campaign.worldCompleted,state.readOnly,...visible.map(item=>item.cleared),...mode.parts.map(part=>part.cleared)].join('|');
    if (signature===key) return;
    const entering=!signature;
    signature=key;
    atlas.update(campaign,region,node);
    place.textContent='第 '+region.cycle+' 輪 · 主線第 '+(region.index+1)+' / '+entries.length+' 部';
    title.textContent=region.name;
    completion.hidden=!campaign.worldCompleted;
    completion.textContent=campaign.worldCompleted?'已經環繞世界一週':'';
    progress.textContent=mode.label+'　'+mode.cleared+' / '+mode.total+' 關已通關'+(node?' · 目前 '+node.code:'');
    if (difficulty.options.length!==visible.length) {
      difficulty.replaceChildren(...visible.map(item=>{
        const option=field('option',item.label);
        option.value=item.id;
        return option;
      }));
    }
    standings.replaceChildren(...visible.map(item=>{
      const score=field('div');
      score.append(field('dt',item.label),field('dd',item.cleared+' / '+item.total));
      return score;
    }));
    difficulty.value=selected;
    difficulty.disabled=Boolean(state.readOnly || state.sideBattle);
    const waiting=visible.find(item=>item.id===campaign.pending);
    help.textContent=waiting?'本場以'+mode.label+'結算，下一場接續'+waiting.label+'進度。':'各難度分別記錄關卡進度。';
    const encounters={hard:'路上每場隨機 1～3 隻。',hell:'路上每場 4 隻。',nightmare:'路上每場 1 隻精英帶 3 隻小怪。'};
    if (encounters[selected]) help.textContent+=encounters[selected]+'首領單獨出戰。';
    for (const [i,entry] of entries.entries()) {
      entry.update(mode.parts[i],node?.district===i+1?node.sublevel:0,mode.id,difficulty.disabled,entering);
    }
  }};
}

export function showWorldRoute(container,state,practice=false) {
  const status=mainCampaignStatus(state);
  let view=maps.get(container);
  if (view?.route!==container.firstElementChild || !view) {
    view=mountMap(container,status,practice);
    maps.set(container,view);
  }
  view.update(state,status);
}
