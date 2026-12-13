import { t } from '../core/i18n.js';

const speeds = [1, 1.5, 2];

// Only time spent reading the current still is scaled. Image decoding, sound,
// music, video playback and input deadlines keep their original clocks.
export function storyTimer(mode, save, blocked, advance) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'st-speed';
  mode.before(button);
  let speed = speeds.includes(save?.settings.storySpeed) ? save.settings.storySpeed : 1;
  let handle, started, remaining;
  function paint() {
    button.textContent = speed + '×';
    button.setAttribute('aria-label', t('story.speed', { speed }));
  }
  function clear() {
    clearTimeout(handle);
    handle = undefined;
  }
  function start(ms) {
    clear();
    remaining = ms;
    started = performance.now();
    handle = setTimeout(() => {
      handle = undefined;
      if (!blocked()) advance();
    }, ms / speed);
  }
  button.addEventListener('click', () => {
    if (blocked()) return;
    const running = handle !== undefined;
    if (running) remaining = Math.max(0, remaining - (performance.now() - started) * speed);
    speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    if (running) start(remaining);
    paint();
    if (save) { save.settings.storySpeed = speed; save.flush(); }
  });
  paint();
  return { button, start, clear };
}
