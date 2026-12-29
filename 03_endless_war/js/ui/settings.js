// 設定面板（選單與暫停畫面共用）：難度、靜音、減少動態。變更立即寫入存檔。
import { t } from '../core/i18n.js';
import { LEVELS } from '../combat/difficulty.js';

export function buildSettings(g) {
  const box = document.createElement('div'); box.className = 'settings';
  const S = g.save.data.settings, D = g.data.difficulty.levels;
  const save = () => g.save.flush();

  const select = (b, current) => {
    b.classList.toggle('on', current);
    b.setAttribute('aria-pressed', String(current));
  };
  const lab = document.createElement('span'); lab.className = 'set-lab'; lab.textContent = t('set.difficulty');
  const diff = document.createElement('div'); diff.className = 'set-row diff';
  const note = document.createElement('small'); note.className = 'rule';
  const paint = () => { for (const b of diff.querySelectorAll('button')) select(b, b.dataset.diff === S.difficulty); note.textContent = D[S.difficulty].wipeRuleZh; };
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
    const meter = document.createElement('div'), value = document.createElement('span');
    meter.className = 'set-meter'; value.setAttribute('aria-hidden','true'); meter.append(i,value);
    const paintFill = () => {
      i.style.setProperty('--v', i.value + '%');
      i.setAttribute('aria-valuetext', i.value + '%');
      value.textContent = i.value;
    };
    paintFill();
    i.addEventListener('input', () => { paintFill(); const v = i.value / 100; if (g.audio) apply(v); else S[key] = v; });
    i.addEventListener('change', save);
    return [n, meter];
  };
  // 語言：名稱用各語言自己的寫法；選單中立即重新載入，戰鬥中回到選單後才套用。
  const LANG_NAMES = ['zh-Hant', 'en', 'ja'].map((id) => [id, t(`lang.${id}`)]); // 各語言名稱在三個字典裡都寫成該語言自己的寫法
  const langLab = document.createElement('span'); langLab.className = 'set-lab'; langLab.textContent = t('set.lang');
  const langRow = document.createElement('div'); langRow.className = 'set-row diff lang';
  const cur = document.documentElement.lang || S.lang || 'zh-Hant';
  const fromHub = new URLSearchParams(location.search).get('from') === 'game-center';
  for (const [id, name] of LANG_NAMES) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.lang = id; b.textContent = name; b.lang = id; select(b, id === cur);
    b.addEventListener('click', () => {
      if (id === cur) return; S.lang = id; save();
      // The first language comes from the Game Center; a choice made here is handed back to it.
      if (fromHub) try { localStorage.setItem('gamehub_language', id); } catch { /* The link still carries it. */ }
      // Review sessions do not persist a save. Keep explicit URL overrides in sync too.
      const pages = window.frameElement?.id === 'ew-h5' ? [window, window.parent] : [window];
      for (const page of pages) {
        const url = new URL(page.location.href);
        if (url.searchParams.has('lang') || g.flags?.quickPass || url.searchParams.has('quickpass')) {
          url.searchParams.set('lang', id);
          page.history.replaceState(page.history.state, '', url);
        }
      }
      for (const x of langRow.querySelectorAll('button')) select(x, x === b);
      if (g.phase === 'menu') { location.reload(); return; }
      g.pendingLangReload = true; g.hud?.toast?.(t('set.langLater'));
    });
    langRow.appendChild(b);
  }
  const choices = document.createElement('div'), controls = document.createElement('div');
  choices.className = 'set-choices'; controls.className = 'set-controls';
  choices.append(langLab, langRow, lab, diff);
  controls.append(...check('muted', 'set.mute', (v) => g.audio?.setMuted(v)), ...slider('bgmVolume', 'set.music', (v) => g.audio.setMusicVolume(v)), ...slider('sfxVolume', 'set.sfx', (v) => g.audio.setSfxVolume(v)), ...check('reduceMotion', 'set.reduce'), ...check('storyAuto', 'set.storyAuto'));
  box.append(choices,controls);
  paint();
  return box;
}
