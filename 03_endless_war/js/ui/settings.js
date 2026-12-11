// 設定面板（選單與暫停畫面共用）：難度、靜音、減少動態。變更立即寫入存檔。
import { t } from '../core/i18n.js';
import { LEVELS } from '../combat/difficulty.js';

export function buildSettings(g) {
  const box = document.createElement('div'); box.className = 'settings';
  const S = g.save.data.settings, D = g.data.difficulty.levels;
  const save = () => g.save.flush();

  // 條列式：左欄標籤、右欄控制項。
  const lab = document.createElement('span'); lab.className = 'set-lab'; lab.textContent = t('set.difficulty');
  const diff = document.createElement('div'); diff.className = 'set-row diff';
  const note = document.createElement('small'); note.className = 'rule';
  const paint = () => { for (const b of diff.querySelectorAll('button')) b.classList.toggle('on', b.dataset.diff === S.difficulty); note.textContent = D[S.difficulty].wipeRuleZh; };
  for (const id of LEVELS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.diff = id; b.textContent = t(`diff.${id}`);
    b.addEventListener('click', () => { S.difficulty = id; save(); paint(); });
    diff.appendChild(b);
  }
  diff.appendChild(note);

  const check = (key, label, onChange) => {
    const n = document.createElement('label'); n.className = 'set-lab'; n.textContent = t(label);
    const l = document.createElement('label'); l.className = 'opt';
    const i = document.createElement('input'); i.type = 'checkbox'; i.dataset.set = key; i.checked = !!S[key];
    i.addEventListener('change', () => { S[key] = i.checked; save(); onChange?.(i.checked); });
    i.id = n.htmlFor = `set-${key}`; i.setAttribute('aria-label', t(label));
    l.append(i); return [n, l];
  };
  box.append(lab, diff, ...check('muted', 'set.mute', (v) => g.audio?.setMuted(v)), ...check('reduceMotion', 'set.reduce'));
  paint();
  return box;
}
