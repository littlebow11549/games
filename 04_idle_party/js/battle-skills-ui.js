import {showCardPortrait} from './card-art.js?v=20261215-R3.3';
import {getHeroSkills, isSkillAutoUnlocked, skillCooldown} from './hero-skills.js?v=20261215-R3.3';

const labels = {primary:'小招一', secondary:'小招二', ultimate:'大招', passive:'天生被動'};
// Only request heroes with all four approved emblems in the runtime asset pack.
const illustratedHeroes = new Set([
  'pot','bear','flag','medic','runner','nilo','runner-sr','neon','yaocen','kuroha','queen','selevna'
]);

export function renderSkillIcon(heroId, skillId) {
  if (!illustratedHeroes.has(heroId)) return '';
  return '<img class="hero-skill-icon" src="assets/runtime/pic/skill-icons/' +
    heroId + '-' + skillId + '.webp" alt="" width="32" height="32">';
}

export function renderSkillBook(hero, cooldownAdjustment = 0) {
  return '<dl class="hero-skill-book">' + getHeroSkills(hero).map(skill =>
    '<div><dt>' + renderSkillIcon(hero.id,skill.id) + '<small>' + labels[skill.id] + '</small><b>' + skill.name + '</b>' +
    (skill.cooldown > 0 ? '<span>' + Math.max(1,skill.cooldown + cooldownAdjustment) + ' 秒</span>' : '') +
    '</dt><dd>' + skill.description + '</dd></div>').join('') + '</dl>';
}

function setText(node, value) {
  if (node.textContent !== value) node.textContent = value;
}

function modeFor(hero, unlocked) {
  return unlocked ? (hero.hold ? '留招' : '自動') : '手動';
}

function updateMode(button, hero, unlocked, readOnly) {
  const mode = modeFor(hero, unlocked);
  setText(button.querySelector('span'), mode);
  button.dataset.mode = mode;
  button.disabled = readOnly || !unlocked;
  button.setAttribute('aria-pressed',String(unlocked && !hero.hold));
  const instruction = unlocked ? (hero.hold ? '開啟自動施放' : '改為手動留招') : '首通 200 m 解鎖自動施放';
  button.setAttribute('aria-label',hero.name+'，'+mode+'，'+instruction);
  button.title = instruction;
}

export function mountBattleSkills(squad, dispatch) {
  const frame = document.createElement('div');
  frame.className = 'battle-skills-frame';
  squad.before(frame);
  const tray = document.createElement('section');
  tray.id = 'battle-skills';
  tray.setAttribute('aria-label','隊員招式');
  tray.hidden = true;
  tray.innerHTML = '<header class="field-skills-head"><img class="field-portrait" alt=""><div class="field-selected"><strong></strong><small></small></div>' +
    '<button type="button" class="field-mode-toggle"><span></span></button>' +
    '<button type="button" class="back-to-squad">返回隊伍</button></header>' +
    '<div class="battle-skill-choices">'+['primary','secondary','ultimate'].map(id =>
      '<button type="button" data-cast-skill="'+id+'"></button>').join('')+'</div>' +
    '<div class="field-passive-line"><div class="battle-passive"></div><button type="button" class="field-notes-toggle" aria-controls="field-skill-notes" aria-expanded="false">招式說明</button></div>' +
    '<section id="field-skill-notes" aria-label="招式說明" hidden><dl></dl><button type="button" class="field-notes-close">返回招式</button></section>';
  frame.append(squad, tray);
  const rows = [...squad.children].map(row => {
    const pick = row.querySelector('.skill');
    const hold = row.querySelector('.hold');
    delete pick.dataset.action;
    delete hold.dataset.action;
    hold.classList.add('portrait-cast');
    pick.setAttribute('aria-controls',tray.id);
    pick.setAttribute('aria-expanded','false');
    hold.innerHTML = '<span></span>';
    return {pick, hold, heroId:null};
  });
  const activeButtons = [...tray.querySelectorAll('[data-cast-skill]')];
  const back = tray.querySelector('.back-to-squad');
  const selectedMode = tray.querySelector('.field-mode-toggle');
  const passive = tray.querySelector('.battle-passive');
  const notes = tray.querySelector('#field-skill-notes');
  const notesToggle = tray.querySelector('.field-notes-toggle');
  const notesClose = notes.querySelector('button');
  const hint = document.getElementById('party-hint');
  const quickSkill = new Map();
  const canCast = (view, hero, id) => !!hero && hero.hp > 0 && !view.readOnly &&
    running && view.phase === 'battle' && skillCooldown(hero,id) <= 0;
  let slot = null, showingId = null, latest = null, running = false;

  function toggleNotes(open, focus) {
    notes.hidden = !open;
    frame.classList.toggle('field-notes-open',open);
    notesToggle.setAttribute('aria-expanded',String(open));
    if (focus) (open ? notesClose : notesToggle).focus({preventScroll:true});
  }
  function close(focus) {
    if (slot === null) return;
    const previous = slot;
    slot = null;
    showingId = null;
    toggleNotes(false,false);
    tray.hidden = true;
    squad.inert = false;
    frame.classList.remove('field-skills-open');
    rows[previous].pick.setAttribute('aria-expanded','false');
    if (focus) rows[previous].pick.focus({preventScroll:true});
  }

  rows.forEach(({pick,hold}, index) => {
    hold.addEventListener('click', () => {
      const hero=latest?.party[index];
      const id=quickSkill.get(hero?.id) ?? 'primary';
      if (latest && canCast(latest,hero,id)) dispatch('cast',{slot:index,skillId:id});
    });
    pick.addEventListener('click', () => {
      if (!latest) return;
      slot = index;
      const hero = latest.party[index];
      showingId = hero.id;
      const skills = getHeroSkills(hero);
      for (const button of activeButtons) {
        const id = button.dataset.castSkill;
        button.innerHTML = '<small>'+labels[id]+'</small>'+renderSkillIcon(showingId,id)+'<b></b><span></span>';
      }
      passive.innerHTML = renderSkillIcon(showingId,'passive')+'<div><small>天生被動</small><b></b><p></p></div>';
      setText(passive.querySelector('b'),skills[3].name);
      setText(passive.querySelector('p'),skills[3].description);
      notes.querySelector('dl').innerHTML = skills.map(skill =>
        '<div><dt><small>'+labels[skill.id]+'</small>'+skill.name+'</dt><dd>'+skill.description+'</dd></div>').join('');
      tray.hidden = false;
      frame.classList.add('field-skills-open');
      squad.inert = true;
      pick.setAttribute('aria-expanded','true');
      update(latest,running);
      back.focus({preventScroll:true});
    });
  });
  back.addEventListener('click',()=>close(true));
  notesToggle.addEventListener('click',()=>toggleNotes(true,true));
  notesClose.addEventListener('click',()=>toggleNotes(false,true));
  selectedMode.addEventListener('click',()=>{
    if (slot !== null && !selectedMode.disabled) dispatch('hold',{slot});
  });
  tray.addEventListener('keydown',event=>{
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (!notes.hidden) toggleNotes(false,true);
    else close(true);
  });
  tray.addEventListener('click',event=>{
    const button = event.target.closest('[data-cast-skill]');
    if (button && !button.disabled && slot !== null) {
      const id=button.dataset.castSkill;
      quickSkill.set(latest.party[slot].id,id);
      dispatch('cast',{slot,skillId:id});
    }
  });

  function update(view, playing) {
    latest = view;
    running = playing;
    const unlocked = isSkillAutoUnlocked(view);
    view.party.forEach((hero,index) => {
      const row = rows[index];
      const id=quickSkill.get(hero.id) ?? 'primary';
      const skill=getHeroSkills(hero).find(s=>s.id===id);
      const ready=canCast(view,hero,id);
      const cooldown=skillCooldown(hero,id);
      const status=hero.hp<=0?'倒下':view.readOnly?'唯讀':!playing||view.phase!=='battle'?'待命':ready?'可施放':Math.ceil(cooldown)+' 秒';
      row.hold.disabled=!ready;
      row.hold.dataset.ready=String(ready);
      row.hold.style.setProperty('--portrait-charge',Math.round(100*Math.max(0,Math.min(1,1-cooldown/Math.max(1,skill.cooldown))))+'%');
      const label=hero.name+' · '+skill.name+' · '+status;
      row.hold.setAttribute('aria-label',label);
      row.hold.title=label;
      setText(row.hold.querySelector('span'),status);
      if (row.heroId !== hero.id) {
        row.heroId = hero.id;
        row.pick.innerHTML = renderSkillIcon(hero.id,'ultimate')+'<span>招式</span>';
        row.pick.setAttribute('aria-label','查看'+hero.name+'的招式');
      }
      row.pick.disabled = false;
    });
    const tip = !unlocked ? '點招式手動施放，首通 200 m 解鎖自動。' :
      view.enemy?.windup > 0 ? '敵方正在蓄力，可施放預留招式。' : '技能解鎖後就緒會自動施放；要保留招式時，在「招式」內切換留招。';
    setText(hint,tip);
    if (slot === null) return;
    const hero = view.party[slot];
    if (!hero || hero.id !== showingId) { close(false); return; }
    const skills = getHeroSkills(hero);
    showCardPortrait(tray.querySelector('.field-portrait'),hero.id);
    setText(tray.querySelector('.field-selected strong'),hero.name);
    setText(tray.querySelector('.field-selected small'),(slot<2?'前排':'後排')+' · '+hero.rarity+' · Lv.'+hero.level);
    updateMode(selectedMode,hero,unlocked,view.readOnly);
    for (const button of activeButtons) {
      const data = skills.find(skill=>skill.id===button.dataset.castSkill);
      const cd = Math.ceil(skillCooldown(hero,data.id));
      const state = hero.hp <= 0 ? 'down' : view.readOnly ? 'readonly' : !playing ? 'paused' :
        view.phase !== 'battle' ? 'waiting' : cd > 0 ? 'cooldown' : 'ready';
      const status = {down:'無法行動',readonly:'唯讀',paused:'未出戰',waiting:'待遇敵',cooldown:'冷卻 '+cd+' 秒',ready:'可施放'}[state];
      setText(button.querySelector('b'),data.name);
      setText(button.querySelector('span'),status);
      button.dataset.state = state;
      button.setAttribute('aria-label',labels[data.id]+'，'+data.name+'，'+status+'。'+data.description);
      button.title = data.description;
      if (state !== 'ready' && document.activeElement === button) back.focus({preventScroll:true});
      button.disabled = state !== 'ready';
    }
  }
  return {update};
}
