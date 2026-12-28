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

// The physical orientation belongs to the host. The game's viewport stays
// portrait even when a phone is turned sideways in the middle of a maze.
export function deviceLandscape(win = window) {
  const host = win.frameElement?.id === 'ew-h5' ? win.parent : win;
  return host.innerWidth > host.innerHeight;
}

export function h5Bounds(width, height, duel, handheld = false) {
  // On phones let the native portrait media query pause the duel and show
  // its rotate cue until the device is actually held sideways.
  // Restore the pre-F4 responsive width on phones in portrait. Landscape
  // still uses the whole safe viewport only for a live giant duel.
  if (handheld && (width <= height || duel)) return {width, height, scale:1};
  const wide = duel && (!handheld || width > height);
  const x = wide ? 16 : 9, y = wide ? 9 : 16;
  const fit = wide && !handheld
    ? Math.min(54, height * .82 / y, width * .88 / x)
    : Math.min(height / y, width / x);
  const unit = Math.max(40, Math.ceil(fit));
  return {width: x * unit, height: y * unit, scale: fit / unit};
}

export function mountH5() {
  if (window.frameElement?.id === 'ew-h5') {
    const frame = window.frameElement;
    document.documentElement.classList.add('game-h5');
    if (isHandheld(window.parent, window.parent.navigator)) document.documentElement.classList.add('game-h5-handheld');
    // Only the live battle root owns landscape, including its pause overlay.
    // A synchronous teardown/retry is observed as a single change.
    const sync = () => frame.toggleAttribute('data-duel', !!document.querySelector('body > #kj'));
    new MutationObserver(sync).observe(document.body, {childList:true});
    sync();
    return false;
  }
  const handheld = isHandheld();
  const slot = document.createElement('div');
  slot.id = 'ew-safe-area';
  const frame = document.createElement('iframe');
  frame.id = 'ew-h5';
  frame.title = 'Endless War';
  frame.allow = 'autoplay; fullscreen';
  const url = new URL(location.href);
  url.searchParams.set('h5', url.searchParams.get('h5') === '1' ? 'frame' : '1');
  frame.src = url.href;
  const fit = () => {
    const duel = frame.hasAttribute('data-duel');
    const bleed = handheld && duel && window.innerWidth > window.innerHeight;
    slot.toggleAttribute('data-duel-bleed', bleed);
    // Keep artwork edge to edge; pass physical insets to the controls only.
    const style = getComputedStyle(slot);
    const inner = frame.contentDocument?.documentElement;
    for (const edge of ['top','right','bottom','left']) {
      inner?.style.setProperty('--kj-safe-' + edge, bleed ? style.getPropertyValue('padding-' + edge) : '0px');
    }
    const w = slot.clientWidth, h = slot.clientHeight;
    if (!w || !h) return;
    const size = h5Bounds(w, h, duel, handheld);
    frame.style.width = size.width + 'px';
    frame.style.height = size.height + 'px';
    frame.style.transform = 'translate(-50%, -50%) scale(' + size.scale + ')';
  };
  frame.addEventListener('load', () => {
    const inner = frame.contentDocument;
    const syncTab = () => {
      frame.title = document.title = inner.title;
      document.documentElement.lang = inner.documentElement.lang;
    };
    syncTab();
    // The game sets its language after its texts have loaded, and again when the player switches it.
    new MutationObserver(syncTab).observe(inner.querySelector('title'), { childList: true });
    fit();
    frame.contentWindow.focus();
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  slot.addEventListener('click', e => { if (e.target === slot) frame.contentWindow.focus(); });
  new MutationObserver(fit).observe(frame, {attributes:true, attributeFilter:['data-duel']});
  window.addEventListener('resize', fit);
  document.body.replaceChildren(slot);
  fit();
  slot.append(frame);
  new ResizeObserver(fit).observe(slot);
  return true;
}
