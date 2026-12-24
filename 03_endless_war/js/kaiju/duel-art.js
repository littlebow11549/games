// Presentation only. Judge real orbs over the whole fight, independent of victory,
// CPU score, attacks, progression and saved rewards. Decoys never enter the denominator.
import { t } from '../core/i18n.js';
import { qiAttackPower } from './rules.js';

export function playerReflections(log) {
  return log.filter(e => e.type === 'reflect' && e.by === 'p').length;
}

export function orbGrade(hits, total, partial = .7) {
  if (!total) return null;
  return hits === total ? 'S' : hits / total >= partial ? 'A' : hits * 2 >= total ? 'B' : 'C';
}

export function moveHint(m, cost) {
  if (cost > m.p.energy) return t('duel.missing', { n: cost - m.p.energy });
  if (cost) {
    const bonus = Math.round((qiAttackPower(m,m.p.energy)-1)*100);
    return [t('duel.cost', { n:cost }), bonus > 0 ? t('duel.qiPower', { n:bonus }) : ''].filter(Boolean).join(' · ');
  }
  const gain = Math.min(m.sh.charge.waitBonus, m.sh.energy.max - m.p.energy);
  return gain ? t('duel.gain', { n: gain }) : t('duel.atMax');
}

function label(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

export function drawMove(button, m, cost) {
  const hint = label('small',moveHint(m,cost),'move-note');
  const gem = label('i','','move-gem');
  gem.setAttribute('aria-hidden','true');
  const title = label('strong',button.firstChild.textContent,'move-title');
  button.firstChild.replaceWith(gem,title);
  button.append(hint);
}

export function renderScore(end, battle, foe) {
  const { m, stats, kaijuIndex } = battle;
  const won = m.over === 'win';
  const art = won ? 'ui/ult-gallery/' + (m.divine ? 'cutin_divine_composition' : 'spirit_weiyan') :
    kaijuIndex < 5 ? 'bg/keyart_' + (kaijuIndex+1) + '-2' : null;
  const path = art ? 'assets/runtime/pic/' + art + '.webp' : 'assets/runtime/pic/mirror/true.png';
  end.style.setProperty('--battle-illustration', 'url("'+new URL(path,document.baseURI).href+'?v='+globalThis.EW.VERSION+'")');
  end.dataset.result = m.over;
  const score = document.createElement('section');
  score.className = 'duel-score';
  const grade = orbGrade(stats.hits,stats.total,m.sh.charge.partialRatio);
  const badge = label('b', grade ?? '–', 'duel-rank');
  badge.dataset.rank = grade ?? '';
  badge.dataset.label = t('duel.rating');
  badge.setAttribute('aria-label', badge.dataset.label + ' ' + badge.textContent);
  score.append(badge);
  const detail = document.createElement('dl');
  for (const [name, number] of [
    ['accuracy', stats.hits+' / '+stats.total],
    ['first', stats.first+' / '+m.round],
    ['reflected', playerReflections(m.log)]
  ]) detail.append(label('dt',t('duel.'+name),'metric'),label('dd',number,'value'));
  score.append(detail);
  end.querySelector('.ew-modal-head').after(label('small',foe+'  /  '+t('dev.kaiju.round',{n:m.round}),'stage-name'));
  end.querySelector('div').before(score);
  if (won) end.querySelector('[data-a=exit]').textContent = t('duel.follow');
}
