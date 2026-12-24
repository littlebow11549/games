// 標題選關：每關主視覺當背景，左右滑動換關。未交付的關卡沿用通用標題圖。
const FALLBACK = 'bg/bg_title.webp';
export const KEYART = { '1-1': 'bg/keyart_1-1.webp', '3-2': 'bg/keyart_3-2_brief.webp',
  '5-2': 'bg/keyart_5-2_brief.webp', '6-1': 'bg/keyart_6-1_brief.webp',
  ...Object.fromEntries('1-2 2-1 2-2 3-1 4-1 4-2 5-1'.split(' ').map((id) => [id, `bg/keyart_${id}.webp`])) };

export function mountKeyart(menu, { version, reduce = () => false }) {
  const wrap = document.createElement('div'); wrap.className = 'ka-wrap'; wrap.setAttribute('aria-hidden', 'true');
  menu.insertBefore(wrap, menu.firstChild);
  let cur = null, curSrc = '', shown = '', seq = 0;
  const urlOf = (id) => `assets/runtime/pic/${KEYART[id] ?? FALLBACK}?v=${version}`;
  // 新圖解碼完成才開始轉場，舊圖留在底下直到新圖蓋滿；慢網路下不會出現沒有背景的空檔。
  // seq 丟棄過期的載入（快速連滑時只顯示最後一張）；載入失敗保留舊圖，沒有舊圖時用標題圖。
  /** dir：1＝往下一關（新圖從右滑入），-1＝往上一關，0＝不滑動 */
  const show = (id, dir = 0) => {
    const src = urlOf(id); if (src === curSrc && cur) { if (dir) cur.animate?.([{ transform: `translateX(${dir * -14}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); return; }
    const my = ++seq; curSrc = src;
    const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.className = 'ka'; img.dataset.stage = id; img.src = src;
    const ready = img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; });
    ready.then(() => {
      if (my !== seq) return;
      wrap.appendChild(img); const old = cur; cur = img; shown = src;
      const still = reduce() || !dir;
      const a = img.animate?.(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${dir * 40}%)` }, { opacity: 1, transform: 'none' }], { duration: still ? 220 : 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
      if (old) (a ? a.finished : Promise.resolve()).then(() => old.remove(), () => old.remove());
    }, () => { if (my !== seq) return; curSrc = shown; if (!cur && src !== urlOf('1-1')) show('1-1'); });
  };
  return { show };
}

/** 在 el 上偵測水平滑動；按鈕上的點擊不攔。onSwipe(dir)：左滑 1（下一關）、右滑 -1（上一關）。 */
export function onHorizontalSwipe(el, onSwipe, { min = 48 } = {}) {
  let x0 = 0, y0 = 0, id = null;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return; id = null;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) >= min && Math.abs(dx) > Math.abs(dy) * 1.4) onSwipe(dx < 0 ? 1 : -1);
  });
  el.addEventListener('pointercancel', () => { id = null; });
}
