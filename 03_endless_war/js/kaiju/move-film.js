// Films belong to a form and move, not a particular opponent.
const FILMS = {
  xiangliu: { big: ['xiangliu-big', 'xiangliu-big'], small: ['xiangliu-small', 'xiangliu-small'] },
  bifang: { big: ["k01", "bifang-big"], small: ["k06", "bifang-small"] },
  zhuyan: { big: ["k02", "zhuyan-big"], small: ["k07", "zhuyan-small"] },
};
export function prepareMoveFilm(kind = "big", actor = "bifang") {
  const film = Object.hasOwn(FILMS, actor) && Object.hasOwn(FILMS[actor], kind) ? FILMS[actor][kind] : null;
  if (!film) return null;
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = actor === 'xiangliu' ? 'auto' : 'metadata';
  video.dataset.moveId = film[0];
  video.dataset.sound = 'sfx_duel_' + film[1].replace('-', '_');
  video.disablePictureInPicture = true;
  video.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  // The supplied encounter faces right. Hostile Xiangliu occupies the right flank.
  if (actor === 'xiangliu') video.style.transform = 'scaleX(-1)';
  video.src = 'assets/runtime/video/kaiju/' + film[1] + '.mp4?v=' + globalThis.EW.VERSION;
  return video;
}

export function disposeMoveFilm(video) {
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

export function playMoveFilm(video, root, { signal, label, muted, volume, bindSound, gate = null, pauseGate = null, requireLandscape = true, intro = false, onPlaying }) {
  if (signal?.aborted || video.error) return Promise.resolve(false);
  return new Promise(resolve => {
    const layer = document.createElement('div'), skip = document.createElement('button');
    layer.dataset.moveFilm = video.dataset.moveId;
    layer.dataset.buffering = 'true';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', label);
    layer.style.cssText = 'position:absolute;inset:0;z-index:12;background:transparent;display:grid;place-items:center';
    // Keep the arena on screen while loading or rewinding a reused clip.
    video.style.opacity = '0';
    if (intro) layer.className = 'ew-encounter-film';
    skip.type = 'button'; skip.textContent = label;
    skip.className = 'ew-film-skip';
    const oldFocus = document.activeElement;
    let settled = false, started = false, timer = 0, unbindSound, frame;
    const finish = played => {
      if (settled) return;
      settled = true;
      if (frame != null) video.cancelVideoFrameCallback?.(frame);
      clearTimeout(timer);
      for (const [name,fn] of events) video.removeEventListener(name, fn);
      document.removeEventListener('visibilitychange', sync);
      removeEventListener('resize', sync);
      signal?.removeEventListener('abort', abort);
      observer?.disconnect();
      unbindSound?.();
      video.pause(); video.remove(); layer.remove();
      if (oldFocus?.isConnected) oldFocus.focus({ preventScroll: true });
      resolve(played);
    };
    const abort = () => finish(true);
    const filmWait = video.dataset.moveId?.startsWith('xiangliu-');
    const watchdog = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(intro ? false : started), started ? 8000 : intro || filmWait ? 8000 : 1800);
    };
    const allowedNow = () => (!requireLandscape || innerWidth >= innerHeight) && !document.hidden && !gate?.classList.contains('on');
    const sync = () => {
      if (settled) return;
      const allowed = allowedNow();
      layer.hidden = !allowed;
      layer.style.display = allowed ? 'grid' : 'none';
      if (!allowed || pauseGate?.classList.contains('is-user-paused')) {
        clearTimeout(timer);
        video.pause();
        return;
      }
      watchdog();
      if (video.paused) video.play().catch(err => {
        if (err.name !== 'AbortError' && allowedNow()) finish(false);
      });
    };
    const reveal = () => {
      if (settled || video.paused || video.seeking || video.readyState < 2 || !allowedNow()) return;
      video.style.opacity = '1';
      delete layer.dataset.buffering;
      layer.style.background = '#050913';
    };
    const playing = () => {
      if (pauseGate?.classList.contains('is-user-paused')) return;
      if (!started) {
        onPlaying?.();
        if (video.requestVideoFrameCallback) frame = video.requestVideoFrameCallback(reveal);
        else reveal();
      }
      started = true;
      watchdog();
    };
    const events = [
      ['playing', playing],
      ['timeupdate', () => {
        if (!started || video.paused || !allowedNow()) return;
        if (video.currentTime > 0 && video.style.opacity === '0') reveal();
        watchdog();
      }],
      ['ended', () => finish(true)],
      ['error', () => finish(false)],
    ];
    for (const [name,fn] of events) video.addEventListener(name, fn);
    const observer = (gate || pauseGate) && new MutationObserver(sync);
    if (gate) observer.observe(gate, {attributes:true,attributeFilter:['class']});
    if (pauseGate && gate !== pauseGate) observer.observe(pauseGate, {attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange', sync);
    addEventListener('resize', sync);
    signal?.addEventListener('abort', abort, { once: true });
    skip.onclick = abort;
    layer.append(video, skip); root.append(layer);
    skip.focus({ preventScroll: true });
    if (video.currentTime !== 0) video.currentTime = 0;
    const requestedVolume = Math.min(1, Math.max(0, Number(volume) || 0));
    video.volume = requestedVolume;
    video.muted = !!bindSound || muted || requestedVolume === 0;
    if (bindSound) unbindSound = bindSound(video, video.dataset.sound);
    sync();
  });
}
