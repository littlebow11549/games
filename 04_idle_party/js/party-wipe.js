// Scope is selected before phase so a dormant main loss can't silence an active side run.
function activeWipe(view) {
  if (view.sideRun) return view.sideRun.status === 'defeat' ? 'side' : null;
  if (view.materialRun && ['battle','turn','defeat'].includes(view.materialRun.status))
    return view.materialRun.status === 'defeat' ? 'material' : null;
  return view.phase === 'defeat' ? 'main' : null;
}

export function createPartyWipeCue({allowed, blocked, onChange, makeAudio = () => new Audio()}) {
  const player = makeAudio();
  player.preload = 'none';
  player.loop = false;
  player.volume = 0.82;
  player.src = new URL('../assets/runtime/audio/star-journey-party-wipe.mp3', import.meta.url).href;
  let haveView = false, previous = null, playing = false, generation = 0;
  function stop() {
    ++generation;
    player.pause();
    if (!playing) return;
    playing = false;
    onChange();
  }
  player.addEventListener('ended', stop);
  player.addEventListener('error', stop);
  return {
    get playing() { return playing; },
    stop,
    update(view) {
      const current = activeWipe(view);
      const newDefeat = haveView && current !== null && previous !== current;
      const changed = previous !== current;
      previous = current;
      haveView = true;
      if (changed) stop();
      if (!newDefeat || view.readOnly || !allowed() || blocked()) return;
      const attempt = ++generation;
      player.currentTime = 0;
      playing = true;
      onChange();
      player.play().catch(() => { if (attempt === generation) stop(); });
    },
  };
}
