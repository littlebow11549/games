// 直式為主：標題、劇情、選關、結算與戰鬥中的暫停／全滅畫面，在手持裝置橫拿時擋下；戰鬥本身直式、橫式都能玩。
// 做法照勇氣超人 02_brave_guy/js/orientation-gate.js（不依賴系統的方向鎖定 API），加上灰模的 ?handheld=1／0。
export const COMBAT_SCREEN = 'combat';

export function needsPortrait({ handheld, landscape, screen, overlay }) {
  return Boolean(handheld && landscape && (screen !== COMBAT_SCREEN || overlay));
}

/** 手機與平板（含 iPadOS 回報成 Mac 的情況）；force 為 true／false 時直接採用（?handheld=1／0） */
export function isHandheld(win, nav, force = null) {
  if (force === true || force === false) return force;
  return nav.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(nav.userAgent ?? '') ||
    (nav.maxTouchPoints > 0 && (/Macintosh/.test(nav.userAgent ?? '') ||
      win.matchMedia('(any-pointer: coarse) and (max-width: 1366px)').matches));
}

/** root 是 <dialog>：擋下時 showModal()，其他畫面變成 inert，鍵盤輸入也一起吞掉 */
export function createOrientationGate({ root, input, getState, onChange }) {
  const blocked = () => needsPortrait(getState());
  input.addEventListener('keydown', (event) => {
    if (!blocked()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  root.addEventListener('cancel', (event) => event.preventDefault());
  let last = false;
  return {
    get blocked() { return blocked(); },
    sync() {
      const b = blocked();
      if (b && !root.open) root.showModal();
      else if (!b && root.open) root.close();
      if (b !== last) { last = b; onChange?.(b); }
      return b;
    },
  };
}
