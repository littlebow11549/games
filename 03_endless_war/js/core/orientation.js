// 直式為主：開場說明、操作說明、全滅與結算畫面在手持裝置橫拿時擋下；戰鬥中直式、橫式都能玩。
// 做法參考勇氣超人 02_brave_guy/js/orientation-gate.js（不依賴系統的方向鎖定 API）。
export const COMBAT_PHASES = new Set(['start', 'toCombat', 'combat', 'clear', 'toBoss', 'boss', 'awaken', 'awakening', 'ambush']);

export function needsPortrait({ handheld, landscape, phase, helpOpen }) {
  return Boolean(handheld && landscape && (helpOpen || !COMBAT_PHASES.has(phase)));
}

/** 手機與平板（含 iPadOS 回報成 Mac 的情況）；?handheld=1／0 可強制指定，方便桌機測試 */
export function isHandheld(win = window, nav = navigator) {
  const force = new URLSearchParams(win.location.search).get('handheld');
  if (force === '1') return true;
  if (force === '0') return false;
  return nav.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(nav.userAgent ?? '') ||
    (nav.maxTouchPoints > 0 && (/Macintosh/.test(nav.userAgent ?? '') ||
      win.matchMedia('(any-pointer: coarse) and (max-width: 1366px)').matches));
}

export class OrientationGate {
  constructor(el, getState) {
    this.el = el;
    this.getState = getState;
    this.blocked = false;
    // 擋下時吞掉鍵盤輸入，避免在看不到的畫面上誤觸
    window.addEventListener('keydown', (e) => {
      if (!this.blocked) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }

  sync() {
    const b = needsPortrait(this.getState());
    if (b !== this.blocked) {
      this.blocked = b;
      this.el.classList.toggle('on', b);
      this.el.setAttribute('aria-hidden', String(!b));
    }
    return b;
  }
}
