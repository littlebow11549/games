// 世界地圖（AR-040）：開始遊戲後的選區畫面。底圖 1080×1920，節點以圖釘底部中央對位（座標見
// assets/records/ar040_worldmap_review/layout.json），顯示 44 CSS px。可進的區（區內有已解鎖且已製作的關卡）可點；
// 其他區顯示鎖頭與「未解鎖」，點了給輕提示。鏡淵（隱藏區）未解鎖時不顯示名稱、圖示，底圖也用霧層版。
import { t } from '../core/i18n.js';

export const MAP_W = 1080, MAP_H = 1920;
export const ZONES = [
  { zone: 1, node: 'city', x: 234, y: 1590 },
  { zone: 2, node: 'deepsea', x: 848, y: 1250 },
  { zone: 3, node: 'storm', x: 281, y: 931 },
  { zone: 4, node: 'earth', x: 860, y: 816 },
  { zone: 5, node: 'kunlun', x: 274, y: 447 },
  { zone: 6, node: 'mirror', x: 853, y: 440, hidden: true },
];

/** el：#worldmap。isOpen(zone)→bool；onZone(zone) 進入作戰簡報；onLocked(zone) 點到鎖住的區（音效等）。 */
export function mountWorldMap(el, { version, isOpen, onZone, shards = () => null, onLocked = () => {}, markerState = () => null }) {
  const url = (p) => `assets/runtime/pic/ui/worldmap/${p}?v=${version}`;
  const scroll = el.querySelector('.wm-scroll'), stage = el.querySelector('.wm-stage'), bg = stage.querySelector('.wm-bg');
  const nodes = stage.querySelector('.wm-nodes'), hint = el.querySelector('.wm-hint'), count = el.querySelector('.wm-count'), shardInfo = el.querySelector('.wm-shards');
  let hintT = 0;
  const say = (text) => {
    hint.textContent = text; hint.classList.add('on'); clearTimeout(hintT);
    hintT = setTimeout(() => hint.classList.remove('on'), 1800);
  };
  const render = () => {
    const mirror = isOpen(6);
    bg.src = url(`worldmap_${mirror ? 'unlocked' : 'locked'}.webp`);
    nodes.replaceChildren();
    let open = 0, shown = 0;
    for (const z of ZONES) {
      const ok = isOpen(z.zone);
      if (z.hidden && !ok) continue;
      shown++; if (ok) open++;
      const b = document.createElement('button'); b.type = 'button'; b.className = `wm-node${ok ? ' open' : ' locked'}`; b.dataset.zone = String(z.zone);
      if (document.documentElement.dataset.guiAr079 === '1') {
        b.dataset.guiMarker = markerState(z.zone) || (ok ? 'available' : 'locked');
      }
      b.style.left = `${(z.x / MAP_W) * 100}%`; b.style.top = `${(z.y / MAP_H) * 100}%`;
      if (!ok) b.setAttribute('aria-disabled', 'true');
      const name = t(`menu.area.${z.zone}`);
      b.setAttribute('aria-label', ok ? name : `${name} ${t('menu.locked')}`);
      b.innerHTML = `<span class="wm-pin"><img alt="" draggable="false" src="${url(`node_${z.node}.png`)}">${ok ? '' : '<i class="wm-lock" aria-hidden="true"></i>'}</span>`
        + `<span class="wm-label"><b></b>${ok ? '' : '<small></small>'}</span>`;
      b.querySelector('b').textContent = name;
      if (!ok) b.querySelector('small').textContent = t('menu.locked');
      b.addEventListener('click', () => { if (ok) onZone(z.zone); else { onLocked(z.zone); say(t('map.lockedHint')); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } });
      nodes.appendChild(b);
    }
    const s = shards();
    shardInfo.hidden = !s;
    if (s) {
      const line = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
      const done = s.have >= s.total;
      shardInfo.replaceChildren(line('b', t('map.shards', { n: s.have, total: s.total })),
        ...(done ? [] : [line('small', t('map.shardsUse'))]),
        ...(!done && s.missing.length ? [line('span', t('map.shardsMissing', { stages: s.missing.join('・') }))] : []));
    }
    count.textContent = `${String(open).padStart(2, '0')} / ${String(shown).padStart(2, '0')}`;
  };
  // 第 1 區在地圖下方：直式欄高度不足（例如寬螢幕矮視窗）時先捲到底，看得到可進的區
  const show = () => { render(); el.hidden = false; requestAnimationFrame(() => { scroll.scrollTop = scroll.scrollHeight; }); };
  const hide = () => { el.hidden = true; hint.classList.remove('on'); };
  return { show, hide, render };
}
