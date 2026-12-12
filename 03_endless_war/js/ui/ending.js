// Hidden review only. The last train stays on screen as credits give way to thanks.
import { t } from '../core/i18n.js';

export const cueSeconds = [0,4,8,12,16,20,25.2,28.8];

export async function showEnding(game, preview = false) {
  const box = document.createElement('section');
  box.id = 'story'; box.className = 'mirror-ending';
  box.innerHTML = '<figure></figure><p aria-live="polite"></p><div><small>STAFF</small><strong>LilinS</strong><span></span><em></em></div><button class="st-skip"></button>';
  const figure = box.querySelector('figure'), caption = box.querySelector('p'), skip = box.querySelector('button');
  const images = Array.from({length:6}, (_,i) => {
    const image = new Image();
    image.src = 'assets/review/mirror/ed'+(i+1)+'.png?v='+globalThis.EW.VERSION;
    image.alt = '';
    return image;
  });
  box.querySelector('span').textContent = t('ed.staff');
  box.querySelector('em').textContent = t('ed.music');
  skip.textContent = t('story.skip');
  box.classList.toggle('still', !!game.reduceMotion);
  game.root.append(box);
  game.input.reset();
  const track = 'bgm_credits_short';
  const audio = game.audio;
  audio?.musicDefs.set(track, {id:track,runtime:'assets/review/mirror/last-train.mp3?v='+globalThis.EW.VERSION,hard:true,loop:{mode:'none'}});
  function play() {
    game.menuTrack = track;
    audio?.music(track);
  }
  let raf, cancel;
  try {
    await new Promise(resolve => {
      let shot = -1, elapsed = 0, prev, started = false, stalled = 0;
      const tick = now => {
        const dt = prev && !document.hidden && !document.querySelector('#rotate.on') ? Math.min((now-prev)/1000,.15) : 0;
        prev = now;
        const current = audio?.curMusic;
        const el = current?.want === track && audio.canSound && !current.done ? current.deck.el : null;
        if (el && el.currentTime > elapsed) { elapsed = el.currentTime; stalled = 0; }
        else if (!el || el.ended || (stalled += dt) > 2) elapsed += dt;
        if (elapsed >= cueSeconds.at(-1)) return resolve();
        if (elapsed >= cueSeconds[shot+1]) {
          shot++;
          if (images[shot]) figure.replaceChildren(images[shot]);
          box.dataset.shot = shot;
          caption.textContent = shot === 5 ? '' : t(shot === 6 ? 'ed.thanks' : 'ed.line'+shot);
        }
        box.style.opacity = Math.min(1,(28.8-elapsed)/.7);
        raf = requestAnimationFrame(tick);
      };
      const start = () => {
        if (started) return;
        started = true; box.querySelector('.ed-start')?.remove();
        play(); raf = requestAnimationFrame(tick);
      };
      const key = e => {
        if (!started && ['Enter',' '].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); start(); }
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); resolve(); }
      };
      addEventListener('keydown',key,true);
      cancel = () => removeEventListener('keydown',key,true);
      skip.onclick = resolve;
      if (preview) {
        figure.append(images[0]);
        const button = document.createElement('button');
        button.className = 'ed-start'; button.textContent = t('ed.start');
        button.onclick = start; box.append(button); button.focus({preventScroll:true});
      } else start();
    });
  } finally {
    cancelAnimationFrame(raf); cancel?.(); box.remove(); game.input.reset();
  }
}
