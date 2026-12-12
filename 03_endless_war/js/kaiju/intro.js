// AR-049: the six city storyboard cells are separate, losslessly extracted stills.
import { t } from '../core/i18n.js';
import { keyCodeOf, systemKey } from '../core/input.js';

export function cityIntro(game) {
  const root = game.root;
  const panel = document.createElement('section');
  panel.id = 'story';
  panel.className = 'city-intro';
  panel.tabIndex = -1;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', t('btn.kaijuZhuyan'));
  panel.innerHTML = '<div class="city-back"></div><div class="city-frame"></div><div class="city-progress"></div><button type="button" class="st-skip"></button>';
  const skip = panel.querySelector('button');
  skip.textContent = t('story.skip');
  const frame = panel.querySelector('.city-frame');
  const backdrop = panel.querySelector('.city-back');
  const progress = panel.querySelector('.city-progress');
  const previous = document.activeElement;
  const times = [1100, 1100, 1050, 1050, 1100, 1450];
  const shots = times.map((_, i) => {
    const img = new Image();
    img.alt = ''; img.draggable = false;
    img.src = 'assets/runtime/bg/kaiju01/intro-' + (i+1) + '.webp?v=' + globalThis.EW.VERSION;
    progress.append(document.createElement('i'));
    return img.decode().then(() => img, () => null);
  });
  root.append(panel);
  panel.focus({preventScroll:true});
  return new Promise(resolve => {
    let index = -1, done = false, waiting = false, timer;
    function finish() {
      if (done) return;
      done = true; clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      panel.remove();
      if (previous?.isConnected) previous.focus({preventScroll:true});
      game.input.reset();
      resolve();
    }
    async function advance() {
      if (done || waiting) return;
      clearTimeout(timer);
      if (++index === times.length) return finish();
      waiting = true;
      timer = setTimeout(finish, 4500);
      const image = await shots[index];
      if (done) return;
      clearTimeout(timer);
      waiting = false;
      if (!image) return advance();
      frame.replaceChildren(image);
      backdrop.style.backgroundImage = 'url("' + image.src + '")';
      panel.dataset.frame = index + 1;
      progress.children[index].classList.add('lit');
      function tick() {
        if (document.hidden || root.querySelector('#rotate.on')) timer = setTimeout(tick, 200);
        else advance();
      }
      timer = setTimeout(tick, times[index]);
    }
    function onKey(e) {
      if (systemKey(e)) return;
      const code = keyCodeOf(e);
      if (!['Escape', 'Space', 'Enter', 'KeyJ'].includes(code)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) (code === 'Escape' || e.target === skip ? finish : advance)();
    }
    window.addEventListener('keydown', onKey, true);
    panel.onclick = e => e.target === skip ? finish() : advance();
    advance();
  });
}
