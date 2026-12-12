// Films belong to a form and move, not a particular opponent.
const FILMS = {
  bifang: { big: ["k01", "bifang-big"], small: ["k06", "bifang-small"] },
  zhuyan: { big: ["k02", "zhuyan-big"], small: ["k07", "zhuyan-small"] },
};
export function prepareMoveFilm(kind = "big", actor = "bifang") {
  const film = Object.hasOwn(FILMS, actor) && Object.hasOwn(FILMS[actor], kind) ? FILMS[actor][kind] : null;
  if (!film) return null;
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'metadata';
  video.dataset.moveId = film[0];
  video.dataset.sound = 'sfx_duel_' + film[1].replace('-', '_');
  video.disablePictureInPicture = true;
  video.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  video.src = 'assets/runtime/video/kaiju/' + film[1] + '.mp4?v=' + globalThis.EW.VERSION;
  return video;
}

export function disposeMoveFilm(video) {
  if (!video) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

export function playMoveFilm(video, root, { signal, label, muted, volume, bindSound }) {
  if (signal?.aborted || video.error) return Promise.resolve(false);
  return new Promise(resolve => {
    const layer = document.createElement('div'), skip = document.createElement('button');
    layer.dataset.moveFilm = video.dataset.moveId;
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', label);
    layer.style.cssText = 'position:absolute;inset:0;z-index:12;background:#050913;display:grid;place-items:center';
    skip.type = 'button'; skip.textContent = label;
    skip.style.cssText = 'position:absolute;right:12px;top:12px;padding:8px 16px;color:white;background:#12212c;border:1px solid #ceab70';
    const oldFocus = document.activeElement;
    let settled = false, started = false, timer = 0, unbindSound;
    const finish = played => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      for (const [name,fn] of events) video.removeEventListener(name, fn);
      document.removeEventListener('visibilitychange', sync);
      removeEventListener('resize', sync);
      signal?.removeEventListener('abort', abort);
      unbindSound?.();
      video.pause(); video.remove(); layer.remove();
      if (oldFocus?.isConnected) oldFocus.focus({ preventScroll: true });
      resolve(played);
    };
    const abort = () => finish(true);
    const watchdog = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(started), started ? 8000 : 1800);
    };
    const sync = () => {
      if (settled) return;
      const allowed = innerWidth >= innerHeight && !document.hidden;
      layer.hidden = !allowed;
      layer.style.display = allowed ? 'grid' : 'none';
      if (!allowed) {
        clearTimeout(timer);
        video.pause();
        return;
      }
      watchdog();
      if (video.paused) video.play().catch(err => {
        if (err.name !== 'AbortError' && !document.hidden && innerWidth >= innerHeight) finish(false);
      });
    };
    const events = [
      ['playing', () => { started = true; watchdog(); }],
      ['ended', () => finish(true)],
      ['error', () => finish(false)],
    ];
    for (const [name,fn] of events) video.addEventListener(name, fn);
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
