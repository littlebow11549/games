import { auditArt } from './art-audit.js';
// Hidden review only. The last train stays on screen as credits give way to thanks.
import { t } from '../core/i18n.js';

export const endingPlates = ['ed1.webp','ed2.webp','ed3.webp','ed4.webp','ed5.png','ed6.webp'];
export const cueSeconds = [0,4,8,12,16,20,25.2,28.8];

export async function showEnding(game, preview = false) {
  const box = document.createElement('section');
  box.id = 'story'; box.className = 'mirror-ending';
  box.innerHTML = '<figure></figure><p aria-live="polite"></p><div><small></small><strong>LilinS</strong><span></span><em></em></div><button class="st-skip"></button>';
  box.querySelector('small').textContent = t('ed.staffLabel');
  const figure = box.querySelector('figure'), caption = box.querySelector('p'), skip = box.querySelector('button');
  const images = endingPlates.map(file => {
    const image = new Image();
    const original = 'assets/runtime/pic/mirror/'+file+'?v='+globalThis.EW.VERSION;
    const alt = auditArt(file.split('.')[0]);
    if (alt) image.addEventListener('error', () => { image.src = original; }, {once:true});
    image.src = alt || original;
    image.alt = '';
    return image;
  });
  // The approved two-line lettering is Traditional Chinese only.
  const thanksArt = /^zh-Hant(?:-|$)/i.test(document.documentElement.lang) ? new Image() : null;
  if (thanksArt) {
    thanksArt.className = 'ed-thanks-art';
    thanksArt.alt = t('ed.thanks');
    thanksArt.width = 940; thanksArt.height = 310;
    thanksArt.src = 'assets/runtime/pic/mirror/ed-thanks-zh-Hant.svg?v=' + globalThis.EW.VERSION;
  }
  box.querySelector('span').textContent = t('ed.staff');
  box.querySelector('em').textContent = t('ed.music');
  skip.textContent = t('story.skip');
  box.classList.toggle('still', !!game.reduceMotion);
  game.root.append(box);
  game.input.reset();
  const track = 'bgm_credits_short';
  const audio = game.audio;
  audio?.musicDefs.set(track, {id:track,runtime:'assets/runtime/audio/music/last-train.mp3?v='+globalThis.EW.VERSION,hard:true,loop:{mode:'none'}});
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
          if (shot === 6 && thanksArt?.complete && thanksArt.naturalWidth > 0) {
            caption.classList.add('ed-thanks-illustrated');
            caption.replaceChildren(thanksArt);
          } else {
            caption.textContent = shot === 5 ? '' : t(shot === 6 ? 'ed.thanks' : 'ed.line'+shot);
          }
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

/** Main ending after 5-2. The separate Mirror Abyss ending retains its own track. */
export function showLanternEnding(game, preview = false) {
  return playFilm(game, preview, 'assets/runtime/video/ending-lanterns', 'ed.start');
}

// Loaded exclusively by the true victory path or its explicit review link.
export function showRestoration(game, preview = false) {
  return playFilm(game, preview || game.reduceMotion, 'assets/runtime/video/mirror/restoration', 'ed.restore');
}

async function playFilm(game, preview, path, title) {
  if (game.openingActive) return false;
  const box = document.createElement('section');
  box.id = 'story'; box.className = 'lantern-ending';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', t(title));
  box.innerHTML = '<video playsinline preload="metadata"><track kind="subtitles"></video><button class="ed-play" type="button"></button><button class="st-skip" type="button"></button>';
  const video = box.querySelector('video'), play = box.querySelector('.ed-play'), skip = box.querySelector('.st-skip');
  play.textContent = t(title); skip.textContent = t('story.skip');
  const old = { paused: game.paused, storyOn: game.storyOn };
  const previousFocus = document.activeElement;
  game.openingActive = true; game.paused = true; game.storyOn = true;
  game.input.reset();
  game.audio?.stopMusicForVideo();
  video.volume = game.save.data.settings.bgmVolume ?? 0.8;
  video.muted = !!game.audio?.muted || video.volume === 0;
  game.root.append(box);
  let timer, key, visibility, finish;
  try {
    return await new Promise(resolve => {
      let wanted = !preview, settled = false;
      finish = (ok = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(ok);
      };
      const start = () => {
        wanted = true;
        if (settled || document.hidden) return;
        play.hidden = true;
        clearTimeout(timer);
        timer = setTimeout(() => finish(false), 12000);
        video.play().then(() => clearTimeout(timer)).catch(err => {
          if (settled || document.hidden) return;
          clearTimeout(timer);
          if (err.name === 'NotAllowedError') { play.hidden = false; play.focus({preventScroll:true}); }
          else if (err.name !== 'AbortError') finish(false);
        });
      };
      video.addEventListener('ended', () => finish(true), {once:true});
      video.addEventListener('error', () => finish(false), {once:true});
      video.addEventListener('waiting', () => {
        if (wanted && !document.hidden) { clearTimeout(timer); timer = setTimeout(() => finish(false), 12000); }
      });
      video.addEventListener('playing', () => clearTimeout(timer));
      play.onclick = start;
      skip.onclick = () => finish('skip');
      key = ev => {
        if (ev.key !== 'Escape') return;
        ev.preventDefault(); ev.stopImmediatePropagation(); finish('skip');
      };
      visibility = () => {
        if (document.hidden) { clearTimeout(timer); video.pause(); }
        else if (wanted && play.hidden && !video.ended) start();
      };
      addEventListener('keydown',key,true);
      document.addEventListener('visibilitychange',visibility);
      const lang = (['zh-Hant', 'en', 'ja'].includes(document.documentElement.lang) ? document.documentElement.lang : 'zh-Hant');
      const lyrics = video.querySelector('track');
      lyrics.srclang = lang;
      lyrics.label = t('lang.' + lang);
      lyrics.src = path + '.' + lang + '.vtt?v=' + globalThis.EW.VERSION;
      lyrics.track.mode = 'showing';
      video.src = path + '.mp4?v=' + globalThis.EW.VERSION;
      if (preview) play.focus({preventScroll:true});
      else { skip.focus({preventScroll:true}); start(); }
    });
  } finally {
    clearTimeout(timer);
    if (key) removeEventListener('keydown',key,true);
    if (visibility) document.removeEventListener('visibilitychange',visibility);
    video.pause(); video.removeAttribute('src'); video.load();
    box.remove(); game.openingActive = false;
    game.paused = old.paused; game.storyOn = old.storyOn;
    game.last = 0; game.input.reset();
    if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
  }
}
