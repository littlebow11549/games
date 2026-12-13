// AR-049: the six city storyboard cells are separate, losslessly extracted stills.
import { storyTimer } from '../ui/story-speed.js';
import { t } from '../core/i18n.js';
import { keyCodeOf, systemKey } from '../core/input.js';
import { playMoveFilm, disposeMoveFilm } from './move-film.js';

const ENCOUNTER_SOUND = 'sfx_duel_first_encounter';
// The sting belongs to the transformation, never to a battle track or a retry.
const introduced = new WeakSet();
export function encounterMusic(audio, bgm) {
  if (!audio) return;
  const first = !introduced.has(audio);
  introduced.add(audio);
  audio.music(bgm, first ? { introId:'bgm_boss-intro' } : undefined);
}

/** First encounter only. The supplied portrait MP4 is never cropped or re-encoded. */
export async function firstEncounterIntro(game, bgm, canStart) {
  if (game.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  video.dataset.moveId = 'first-encounter';
  video.dataset.sound = ENCOUNTER_SOUND;
  video.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  video.src = 'assets/runtime/video/kaiju/first-encounter.mp4?v=' + globalThis.EW.VERSION;
  const { audio } = game;
  let unDuck, warmup;
  try {
    await Promise.race([audio?.prepareFilmSound?.(ENCOUNTER_SOUND),
      new Promise(resolve => { warmup = setTimeout(() => resolve(false), 1000); })]);
    if (canStart && !canStart()) return true; // Calling entry rechecks and exits; no stale overlay.
    return await playMoveFilm(video, game.root, {
      label: t('story.skip'), intro:true, requireLandscape:false,
      gate:document.getElementById('rotate'),
      muted:true, volume:audio?.settings?.sfxVolume ?? 0.9,
      bindSound: audio?.bindFilmSound?.bind(audio),
      onPlaying() { unDuck = audio?.duckMusic?.(0.28); encounterMusic(audio, bgm); },
    });
  } finally {
    clearTimeout(warmup);
    unDuck?.();
    disposeMoveFilm(video);
  }
}

export function cityIntro(game, bgm) {
  encounterMusic(game.audio, bgm);
  const root = game.root;
  const panel = document.createElement('section');
  panel.id = 'story';
  panel.className = 'city-intro';
  panel.tabIndex = -1;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', t('btn.kaijuZhuyan'));
  panel.innerHTML = '<div class="city-back"></div><div class="city-frame"></div><div class="city-progress" aria-hidden="true"></div><div class="st-actions"><button type="button" class="st-mode ew-cinematic-action"><span aria-hidden="true"></span></button><button type="button" class="st-skip"></button></div>';
  const skip = panel.querySelector('.st-skip');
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
  game.audio?.preload?.(['sfx_page_key']);
  root.append(panel);
  panel.focus({preventScroll:true});
  return new Promise(resolve => {
    let index = -1, done = false, waiting = false, decodeDeadline;
    let auto = game.save?.settings.storyAuto === true;
    const gate = document.getElementById('rotate');
    const blocked = () => document.hidden || gate?.classList.contains('on');
    const timer = storyTimer(mode, game.save, blocked, advance);
    const controls = [timer.button, mode, skip];
    const gateObserver = gate && new MutationObserver(queueAuto);
    function paintMode() {
      mode.dataset.playing = String(auto);
      mode.setAttribute('aria-label', t(auto ? 'story.mode.pause' : 'story.mode.play'));
    }
    function queueAuto() {
      timer.clear();
      if (!auto || done || waiting || index < 0 || blocked()) return;
      timer.start(times[index]);
    }
    function finish() {
      if (done) return;
      done = true; timer.clear(); clearTimeout(decodeDeadline);
      gateObserver?.disconnect();
      document.removeEventListener('visibilitychange', queueAuto);
      window.removeEventListener('keydown', onKey, true);
      panel.remove();
      if (previous?.isConnected) previous.focus({preventScroll:true});
      game.input.reset();
      resolve();
    }
    async function advance(manual = false) {
      if (done || waiting) return;
      if (manual) game.audio?.play?.('sfx_page_key');
      timer.clear();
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
        const i = controls.indexOf(document.activeElement);
        const step = e.shiftKey ? -1 : 1;
        controls[(i < 0 ? (e.shiftKey ? controls.length-1 : 0) : (i + step + controls.length) % controls.length)].focus();
        return;
      }
      if (!['Escape', 'Space', 'Enter', 'KeyJ'].includes(code) ||
          (code !== 'Escape' && controls.includes(e.target))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) code === 'Escape' ? finish() : advance(true);
    }
    window.addEventListener('keydown', onKey, true);
    panel.addEventListener('click', e => { if (!blocked() && !e.target.closest('button')) void advance(true); });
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
