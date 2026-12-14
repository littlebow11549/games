// Start one loop at a time; allow blocked autoplay to retry on an actual gesture.
const tracks = {
  title: 'star-journey-title-piano.mp3',
  march: 'star-journey-march.mp3',
  battle: 'star-journey-battle.mp3',
  boss: 'star-journey-boss.mp3',
  summon: 'star-journey-summon-piano.mp3?v=piano-a',
};
const key = 'idle_party.music.v1';
export function mountMusic() {
  const screen = document.getElementById('entry-screen');
  const controls = [...document.querySelectorAll('[data-music-toggle]')];
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  const positions = new Map();
  let resume = null, blocked = false;
  let allowed = true, desired = null, field = null, loaded = null, pending = false, failed = false, revision = 0;
  try { allowed = localStorage.getItem(key) !== 'off'; } catch {}
  function labels() {
    for (const control of controls) {
      control.setAttribute('aria-pressed', String(allowed));
      control.textContent = !allowed ? '♪ 音樂關' : failed ? '♪ 重試音樂' :
        blocked ? '♪ 播放音樂' : '♪ 音樂開';
    }
  }
  function sync(force=false) {
    const next = document.hidden || !allowed ? null :
      screen.open ? (screen.dataset.mode === 'title' ? 'title' : null) : field;
    const target = tracks[next] ? next : null;
    if (desired === target && !force) return;
    desired = target;
    const attempt = ++revision;
    if (!target) { pending = false; audio.pause(); labels(); return; }
    if (loaded !== target || failed) {
      if (loaded && audio.readyState >= 1 && Number.isFinite(audio.currentTime)) {
        positions.set(loaded, audio.currentTime);
      }
      loaded = target;
      failed = false;
      resume = positions.get(target) ?? null;
      audio.pause();
      audio.src = new URL('../assets/runtime/audio/'+tracks[target], import.meta.url).href;
    }
    audio.volume = target === 'summon' ? .72 : 1;
    blocked = false;
    pending = true;
    audio.play().then(() => {
      if (attempt !== revision) return;
      pending = false;
      labels();
    }).catch(error => {
      if (attempt !== revision) return;
      pending = false;
      blocked = error.name === 'NotAllowedError';
      failed = error.name !== 'NotAllowedError' && error.name !== 'AbortError';
      labels();
    });
    labels();
  }
  for (const control of controls) control.addEventListener('click', () => {
    allowed = !allowed || blocked || failed;
    try { localStorage.setItem(key, allowed ? 'on' : 'off'); } catch {}
    sync(true);
  });
  // A gesture on the title screen can unlock the configured preference without
  // making a tap on the mute/play control trigger two opposing intents.
  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-music-toggle]') && desired && allowed && audio.paused && !pending && !failed) sync(true);
  });
  screen.addEventListener('close', () => sync());
  document.addEventListener('visibilitychange', () => sync());
  window.addEventListener('pagehide', () => { ++revision; desired = null; pending = false; audio.pause(); labels(); });
  window.addEventListener('pageshow', () => sync());
  audio.addEventListener('loadedmetadata', () => {
    if (resume !== null && loaded && audio.currentSrc.endsWith('/' + tracks[loaded])) {
      audio.currentTime = Math.min(resume, Math.max(0, audio.duration - 0.1));
      resume = null;
    }
  });
  audio.addEventListener('playing', labels);
  audio.addEventListener('pause', labels);
  labels();
  return {
    sync,
    field(next) { field = next; sync(); },
  };
}
