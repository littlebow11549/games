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
  // 音量滑桿：0～100，立即套到 audio bus 並寫入存檔 settings（bgmVolume／sfxVolume，0～1）。
  const slider = (key, label, apply) => {
    const n = document.createElement('label'); n.className = 'set-lab'; n.textContent = t(label);
    const i = document.createElement('input'); i.type = 'range'; i.min = '0'; i.max = '100'; i.step = '5'; i.className = 'set-slider'; i.dataset.set = key;
    i.value = String(Math.round((S[key] ?? 0.8) * 100)); i.id = n.htmlFor = `set-${key}`; i.setAttribute('aria-label', t(label));
    const paintFill = () => i.style.setProperty('--v', `${i.value}%`); paintFill();
    i.addEventListener('input', () => { paintFill(); const v = i.value / 100; if (g.audio) apply(v); else S[key] = v; });
    i.addEventListener('change', save);
    return [n, i];
  };
  box.append(lab, diff, ...check('muted', 'set.mute', (v) => g.audio?.setMuted(v)), ...slider('bgmVolume', 'set.music', (v) => g.audio.setMusicVolume(v)), ...slider('sfxVolume', 'set.sfx', (v) => g.audio.setSfxVolume(v)), ...check('reduceMotion', 'set.reduce'));
  paint();
  return box;
}
