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
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', t('btn.kaijuZhuyan'));
  panel.innerHTML = '<div class="city-back"></div><div class="city-frame"></div><div class="city-progress" aria-hidden="true"></div><button type="button" class="st-skip"></button><button type="button" class="st-mode ew-cinematic-action"></button>';
  const skip = panel.querySelector('button');
  const mode = panel.querySelector('.st-mode');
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
    let index = -1, done = false, waiting = false, timer, decodeDeadline;
    let auto = game.save?.settings.storyAuto === true;
    const gate = document.getElementById('rotate');
    const blocked = () => document.hidden || gate?.classList.contains('on');
    const gateObserver = gate && new MutationObserver(queueAuto);
    function paintMode() {
      mode.textContent = t(auto ? 'story.mode.auto' : 'story.mode.manual');
      mode.setAttribute('aria-label', t(auto ? 'story.mode.toManual' : 'story.mode.toAuto'));
    }
    function queueAuto() {
      clearTimeout(timer);
      if (!auto || done || waiting || index < 0 || blocked()) return;
      timer = setTimeout(() => { if (!blocked()) void advance(); }, times[index]);
    }
    function finish() {
      if (done) return;
      done = true; clearTimeout(timer); clearTimeout(decodeDeadline);
      gateObserver?.disconnect();
      document.removeEventListener('visibilitychange', queueAuto);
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
      decodeDeadline = setTimeout(finish, 4500);
      const image = await shots[index];
      if (done) return;
      clearTimeout(decodeDeadline);
      waiting = false;
      if (!image) return advance();
      frame.replaceChildren(image);
      backdrop.style.backgroundImage = 'url("' + image.src + '")';
      panel.dataset.frame = index + 1;
      progress.children[index].classList.add('lit');
      queueAuto();
    }
    function onKey(e) {
      if (systemKey(e)) return;
      const code = keyCodeOf(e);
      if (blocked()) return;
      if (code === 'Tab') {
        e.preventDefault(); e.stopImmediatePropagation();
        (document.activeElement === mode || (document.activeElement !== skip && !e.shiftKey) ? skip : mode).focus();
        return;
      }
      if (!['Escape', 'Space', 'Enter', 'KeyJ'].includes(code) ||
          (code !== 'Escape' && [skip, mode].includes(e.target))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) (code === 'Escape' ? finish : advance)();
    }
    window.addEventListener('keydown', onKey, true);
    panel.addEventListener('click', e => { if (!blocked() && !e.target.closest('button')) void advance(); });
    skip.addEventListener('click', finish);
    mode.addEventListener('click', () => {
      if (blocked()) return;
      auto = !auto;
      if (game.save) { game.save.settings.storyAuto = auto; game.save.flush(); }
      paintMode();
      queueAuto();
    });
    paintMode();
    document.addEventListener('visibilitychange', queueAuto);
    gateObserver?.observe(gate, { attributes: true, attributeFilter: ['class'] });
    advance();
  });
}
