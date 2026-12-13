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

// Keep viewport units, orientation media queries and pointer coordinates in a
// single H5 coordinate system. Only the outer desktop page owns the letterbox.
export function h5Bounds(width, height, duel) {
  const aspect = duel ? 16 / 9 : 9 / 16;
  const fit = duel ? Math.min(486, height * .82, width * .88 / aspect) : Math.min(height, width / aspect);
  const h = Math.max(duel ? 360 : 640, fit);
  return { width: Math.round(h * aspect), height: Math.round(h), scale: fit / h };
}

export function mountDesktopH5() {
  if (window.frameElement?.id === 'ew-h5') {
    document.documentElement.classList.add('desktop-h5');
    const frame = window.frameElement;
    // The duel root is a direct child of body. Set the landscape viewport
    // before the first animation frame, without restarting the game or audio.
    const sync = () => frame.toggleAttribute('data-duel', !!document.getElementById('kj'));
    new MutationObserver(sync).observe(document.body, { childList: true });
    sync();
    return false;
  }
  if (isHandheld()) return false;
  const frame = document.createElement('iframe');
  frame.id = 'ew-h5';
  frame.title = 'Endless War';
  frame.allow = 'autoplay; fullscreen';
  const url = new URL(location.href);
  url.searchParams.set('h5', url.searchParams.get('h5') === '1' ? 'frame' : '1');
  frame.src = url.href;
  const fit = () => {
    const size = h5Bounds(innerWidth, innerHeight, frame.hasAttribute('data-duel'));
    frame.style.width = size.width + 'px';
    frame.style.height = size.height + 'px';
    frame.style.transform = 'translate(-50%, -50%) scale(' + size.scale + ')';
  };
  frame.addEventListener('load', () => {
    frame.title = document.title = frame.contentDocument.title;
    document.documentElement.lang = frame.contentDocument.documentElement.lang;
    frame.contentWindow.focus();
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.body.addEventListener('click', e => { if (e.target === document.body) frame.contentWindow.focus(); });
  new MutationObserver(fit).observe(frame, { attributes:true, attributeFilter:['data-duel'] });
  window.addEventListener('resize', fit);
  fit();
  document.body.replaceChildren(frame);
  return true;
}
