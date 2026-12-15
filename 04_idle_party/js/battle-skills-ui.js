import {showCardPortrait} from './card-art.js?v=20261215-R3';
import {getHeroSkills, isSkillAutoUnlocked, skillCooldown} from './hero-skills.js?v=20261215-R3';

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

export function mountBattleSkills(squad, dispatch) {
  const frame = document.createElement('div');
  frame.className = 'battle-skills-frame';
  squad.before(frame);
  const tray = document.createElement('section');
  tray.id = 'battle-skills';
  tray.setAttribute('aria-label','隊員招式');
  tray.hidden = true;
  tray.innerHTML = '<header><img alt=""><div><strong></strong><span></span></div><button type="button" class="back-to-squad">返回隊伍</button></header>' +
    '<div class="battle-skill-choices">' + ['primary','secondary','ultimate'].map(id =>
    '<button type="button" data-cast-skill="'+id+'"></button>').join('') +
    '</div><p class="battle-passive"></p>';
  frame.append(squad, tray);
  const rows = [...squad.children].map(row => ({
    pick:row.querySelector('.skill'), hold:row.querySelector('.hold')
  }));
  const activeButtons = [...tray.querySelectorAll('[data-cast-skill]')];
  const back = tray.querySelector('.back-to-squad');
  const hint = document.getElementById('party-hint');
  let slot = null, showingId = null, latest = null, running = false;

  function close(focus) {
    if (slot === null) return;
    const previous = slot;
    slot = null;
    showingId = null;
    tray.hidden = true;
    squad.inert = false;
    rows[previous].pick.setAttribute('aria-expanded','false');
    if (focus) rows[previous].pick.focus({preventScroll:true});
  }

  rows.forEach(({pick}, index) => {
    delete pick.dataset.action;
    pick.setAttribute('aria-controls', tray.id);
    pick.setAttribute('aria-expanded','false');
    pick.addEventListener('click', () => {
      if (!latest) return;
      slot = index;
      showingId = latest.party[index].id;
      for (const button of activeButtons) {
        const id = button.dataset.castSkill;
        button.innerHTML = renderSkillIcon(showingId,id) + '<small>' + labels[id] + '</small><b></b><span></span>';
      }
      tray.querySelector('.battle-passive').innerHTML = renderSkillIcon(showingId,'passive') + '<span></span>';
      tray.hidden = false;
      squad.inert = true;
      pick.setAttribute('aria-expanded','true');
      update(latest,running);
      back.focus({preventScroll:true});
    });
  });
  back.addEventListener('click',()=>close(true));
  tray.addEventListener('keydown',event=>{
    if (event.key === 'Escape') { event.preventDefault(); close(true); }
  });
  tray.addEventListener('click',event=>{
    const button = event.target.closest('[data-cast-skill]');
    if (button && !button.disabled && slot !== null) dispatch('cast',{slot,skillId:button.dataset.castSkill});
  });

  function update(view, playing) {
    latest = view;
    running = playing;
    const unlocked = isSkillAutoUnlocked(view);
    view.party.forEach((hero,index) => {
      const {hold,pick} = rows[index];
      hold.disabled = view.readOnly || !unlocked;
      hold.setAttribute('aria-pressed',String(unlocked && !hero.hold));
      hold.setAttribute('aria-label',unlocked ? hero.name+'，'+(hero.hold?'開啟自動施放':'改為手動留招') : '首次通過 200 公尺後可開啟自動施放');
      setText(hold, !unlocked ? '手動' : hero.hold ? '留招' : '自動');
      setText(pick,'招式');
      pick.disabled = false;
      pick.setAttribute('aria-label','查看'+hero.name+'的招式');
    });
    const tip = !unlocked ? '點隊員的「招式」手動施放。首通 200 m 解鎖自動。' :
      view.enemy?.windup > 0 ? '敵方正在蓄力，可點「招式」施放預留的技能。' :
      '點隊員頭像切換自動或留招，點「招式」手動施放。';
    setText(hint,tip);
    if (slot === null) return;
    const hero = view.party[slot];
    if (!hero || hero.id !== showingId) { close(false); return; }
    const skills = getHeroSkills(hero);
    const portrait = tray.querySelector('header img');
    showCardPortrait(portrait,hero.id);
    setText(tray.querySelector('header strong'),hero.name);
    setText(tray.querySelector('header span'),!unlocked ? '手動施放' : hero.hold ? '已留招' : '自動施放中');
    for (const button of activeButtons) {
      const data = skills.find(skill=>skill.id===button.dataset.castSkill);
      const cd = Math.ceil(skillCooldown(hero,data.id));
      setText(button.querySelector('b'),data.name);
      const status = hero.hp <= 0 ? '無法行動' : cd > 0 ? cd+' 秒' : '就緒';
      setText(button.querySelector('span'),status);
      button.setAttribute('aria-label',labels[data.id]+'，'+data.name+'，'+status+'。'+data.description);
      button.title = data.description;
      const unavailable = view.readOnly || !playing || view.phase !== 'battle' || hero.hp <= 0 || cd > 0;
      if (unavailable && document.activeElement === button) back.focus({preventScroll:true});
      button.disabled = unavailable;
    }
    setText(tray.querySelector('.battle-passive span'),'天生被動 · '+skills[3].name+'　'+skills[3].description);
  }
  return {update};
}
