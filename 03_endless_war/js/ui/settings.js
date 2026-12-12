// 設定面板（選單與暫停畫面共用）：難度、靜音、減少動態。變更立即寫入存檔。
import { hasKey, t } from '../core/i18n.js';
import { LEVELS } from '../combat/difficulty.js';

// 設定可看核准的完整演出圖；其餘仍保留各自的技能圖示，不用概念稿冒充定案。
const STARTER_ULT = ['weiyan', 'shenting', 'baizhi'];
export function buildUltimateGallery(defs = []) {
  const heroes = STARTER_ULT.map(id => defs.find(h => h.id === id)).filter(h => h?.ult);
  if (!heroes.length) return null;
  const gallery = document.createElement('details'); gallery.className = 'set-ult-gallery';
  const title = document.createElement('summary'); title.textContent = t('set.ultGallery');
  const items = document.createElement('ul'); items.className = 'set-ult-list';
  for (const { id, nameZh, nameKey, ult } of heroes) {
    const item = document.createElement('li');
    const icon = document.createElement('img'); icon.width = 48; icon.height = 48;
    icon.alt = ''; icon.loading = 'lazy'; icon.decoding = 'async';
    const art = new URL(`../../assets/runtime/icons/icon_skill_${id}_ult.png`, import.meta.url);
    art.search = new URL(import.meta.url).search;
    icon.src = art.href;
    const names = document.createElement('span');
    const hero = document.createElement('small'); hero.textContent = nameKey && hasKey(nameKey) ? t(nameKey) : nameZh;
    const skill = document.createElement('b'); skill.textContent = ult.nameKey && hasKey(ult.nameKey) ? t(ult.nameKey) : ult.nameZh;
    names.append(hero, skill);
    item.append(icon, names);
    if (id === 'weiyan') {
      const cutin = document.createElement('div');
      cutin.className = 'set-ult-approved';
      const files = ['weiyan_bg','weiyan','weiyan_fx'];
      if (document.documentElement.lang === 'zh-Hant') files.push('title_weiyan_zh-Hant');
      for (const file of files) {
        const layer = new Image();
        layer.alt = ''; layer.loading = 'lazy'; layer.decoding = 'async';
        const url = new URL('../../assets/runtime/ui/ult-gallery/'+file+(file === 'weiyan_bg' ? '.webp' : '.png'), import.meta.url);
        url.search = art.search; layer.src = url.href; cutin.append(layer);
      }
      item.append(cutin);
    }
    items.appendChild(item);
  }
  gallery.append(title, items);
  return gallery;
}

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
  // 語言：名稱用各語言自己的寫法；選單中立即重新載入，戰鬥中回到選單後才套用。
  const LANG_NAMES = ['zh-Hant', 'en', 'ja'].map((id) => [id, t(`lang.${id}`)]); // 各語言名稱在三個字典裡都寫成該語言自己的寫法
  const langLab = document.createElement('span'); langLab.className = 'set-lab'; langLab.textContent = t('set.lang');
  const langRow = document.createElement('div'); langRow.className = 'set-row diff lang';
  const cur = document.documentElement.lang || S.lang || 'zh-Hant';
  for (const [id, name] of LANG_NAMES) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.lang = id; b.textContent = name; b.lang = id; b.classList.toggle('on', id === cur);
    b.addEventListener('click', () => {
      if (id === cur) return; S.lang = id; save();
      for (const x of langRow.querySelectorAll('button')) x.classList.toggle('on', x === b);
      if (g.phase === 'menu') { location.reload(); return; }
      g.pendingLangReload = true; g.hud?.toast?.(t('set.langLater'));
    });
    langRow.appendChild(b);
  }
  box.append(langLab, langRow, lab, diff, ...check('muted', 'set.mute', (v) => g.audio?.setMuted(v)), ...slider('bgmVolume', 'set.music', (v) => g.audio.setMusicVolume(v)), ...slider('sfxVolume', 'set.sfx', (v) => g.audio.setSfxVolume(v)), ...check('reduceMotion', 'set.reduce'));
  const ultGallery = buildUltimateGallery(g.data.heroes?.heroes);
  if (ultGallery) box.appendChild(ultGallery);
  paint();
  return box;
}
