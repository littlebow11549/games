import {createPartyWipeCue} from './party-wipe.js?v=star-wipe1';
import {createRevealCues} from './reveal-cues.js?v=20261216-next1';
// Start one loop at a time; allow blocked autoplay to retry on an actual gesture.
const tracks = {
  title: 'star-journey-title-piano.mp3',
  march: 'star-journey-march.mp3',
  battle: 'star-journey-battle.mp3',
  boss: 'star-journey-boss.mp3',
  station: 'star-gate-score/lantern-station-v2.mp3',
  codex: 'star-gate-score/star-gate-codex-v2.mp3',
  summon: 'star-gate-score/starchart-summon-loop-a.mp3',
};
const key = 'idle_party.music.v1';
// Main-route skirmishes are only a few seconds apart. Keep the route loop
// playing across them; the district boss is the only musical transition.
export function expeditionTrack(view, playing) {
  if (!playing || view.readOnly) return null;
  if (view.phase === 'march') return 'march';
  if (view.phase !== 'battle') return null;
  if (view.sideRun || view.sideBattle || view.sideSceneStage) {
    return view.stage % 3 === 0 && view.enemy?.elite ? 'boss' : 'battle';
  }
  return view.enemy?.elite ? 'boss' : 'march';
}

export function mountMusic() {
  const screen = document.getElementById('entry-screen');
  const codex = document.getElementById('gate-codex');
  const panel = document.getElementById('panel');
  const controls = [...document.querySelectorAll('[data-music-toggle]')];
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  const positions = new Map();
  let resume = null, blocked = false;
  let allowed = true, desired = null, field = null, loaded = null, pending = false, failed = false, revision = 0;
  try { allowed = localStorage.getItem(key) !== 'off'; } catch {}
  const cues = createRevealCues(()=>allowed);
  function labels() {
    for (const control of controls) {
      control.setAttribute('aria-pressed', String(allowed));
      control.textContent = !allowed ? '♪ 音樂關' : failed ? '♪ 重試音樂' :
        blocked ? '♪ 播放音樂' : '♪ 音樂開';
    }
  }
  const wipe = createPartyWipeCue({allowed:()=>allowed, blocked:()=>document.hidden ||
    document.documentElement.hasAttribute('data-portrait-locked'), onChange:()=>sync()});
  function sync(force=false) {
    const next = wipe.playing || document.hidden || !allowed || document.documentElement.hasAttribute('data-portrait-locked') ? null :
      codex?.open ? 'codex' : screen.open ? (screen.dataset.mode === 'title' ? 'title' : null) :
      panel?.open && ['draw','weapon','limited','featured'].includes(panel.dataset.screen) ? 'summon' :
      panel?.open && panel.dataset.screen==='station' ? 'station' : field;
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
      audio.volume = target === 'summon' ? 0.68 : 1;
    }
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
    if (!allowed) { cues.stop(undefined,true); wipe.stop(); }
    try { localStorage.setItem(key, allowed ? 'on' : 'off'); } catch {}
    sync(true);
  });
  // A gesture on the title screen can unlock the configured preference without
  // making a tap on the mute/play control trigger two opposing intents.
  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-music-toggle]') && desired && allowed && audio.paused && !pending && !failed) sync(true);
  });
  screen.addEventListener('close', () => sync());
  const viewChanges=new MutationObserver(()=>sync());
  for(const el of [codex,panel]) if(el) viewChanges.observe(el,{attributes:true,attributeFilter:['open','data-screen']});
  document.addEventListener('portraitlockchange',()=>{
    if(document.documentElement.hasAttribute('data-portrait-locked')) { cues.stop(undefined,true); wipe.stop(); }
    sync();
  });
  document.addEventListener('visibilitychange', () => {
    if(document.hidden) { cues.stop(undefined,true); wipe.stop(); }
    sync();
  });
  window.addEventListener('pagehide', () => { cues.stop(undefined,true); wipe.stop(); ++revision; desired = null; pending = false; audio.pause(); labels(); });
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
    sync, cues,
    field(next, view) { field = next; if (view) wipe.update(view); sync(); },
  };
}
