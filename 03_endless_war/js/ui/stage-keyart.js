// 標題選關：每關主視覺當背景，左右滑動換關。主視覺未交付的關卡沿用 1-1（bg_title）。
const FALLBACK = 'bg/bg_title.webp';
export const KEYART = { '1-1': 'bg/bg_title.webp' }; // AR-050 交付後補 'bg/keyart_1-2.webp' 等

export function mountKeyart(menu, { version, reduce = () => false }) {
  const wrap = document.createElement('div'); wrap.className = 'ka-wrap'; wrap.setAttribute('aria-hidden', 'true');
  menu.insertBefore(wrap, menu.firstChild);
  let cur = null, curSrc = '';
  const urlOf = (id) => `assets/runtime/${KEYART[id] ?? FALLBACK}?v=${version}`;
  /** dir：1＝往下一關（新圖從右滑入），-1＝往上一關，0＝不滑動 */
  const show = (id, dir = 0) => {
    const src = urlOf(id); if (src === curSrc && cur) { if (dir) cur.animate?.([{ transform: `translateX(${dir * -14}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); return; }
    const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.src = src; img.className = 'ka';
    wrap.appendChild(img); const old = cur; cur = img; curSrc = src;
    const still = reduce() || !dir;
    img.animate?.(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${dir * 40}%)` }, { opacity: 1, transform: 'none' }], { duration: still ? 220 : 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
    if (old) { const a = old.animate?.(still ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${dir * -25}%)` }], { duration: still ? 220 : 380, easing: 'ease-in', fill: 'forwards' }); a ? a.finished.then(() => old.remove(), () => old.remove()) : old.remove(); }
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
