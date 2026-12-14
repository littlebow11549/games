// 手機迷宮（含首領戰）只用直式。巨靈決戰交由自己的橫式提示控制。
export function needsPortrait({ handheld, landscape, kaijuOn }) {
  return Boolean(handheld && landscape && !kaijuOn);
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
    const state = this.getState();
    const b = needsPortrait(state);
    // A blocked maze keeps its last frame. The full-page hint belongs to menus only.
    const prompt = b && !state.maze;
    this.blocked = b;
    if (this.prompt !== prompt) {
      this.prompt = prompt;
      this.el.classList.toggle('on', prompt);
      this.el.setAttribute('aria-hidden', String(!prompt));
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
