// Native 24 fps master. Keep the seven shots on their original timeline.
import { t } from '../core/i18n.js';
import { playMoveFilm, disposeMoveFilm } from '../kaiju/move-film.js';

const cues = {
  dock:'sfx_duel_harbour_dock',
  beacon:'sfx_duel_harbour_beacon',
  rescue:'sfx_duel_harbour_rescue',
  net:'sfx_duel_harbour_net',
  rise:'sfx_duel_harbour_rise',
  boat:'sfx_duel_harbour_boat',
  coat:'sfx_duel_harbour_coat',
};
export async function harbourFilm(game, name, { root = game.root, signal, battle = false } = {}) {

  if (!Object.hasOwn(cues,name) || game.reduceMotion || signal?.aborted || typeof document === 'undefined' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const video = document.createElement('video');
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.preload = 'auto';
  video.dataset.moveId = 'port-' + name;
  video.dataset.sound = cues[name];
  video.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block';
  video.src = 'assets/runtime/video/harbour-' + name + '.mp4?v=' + globalThis.EW.VERSION;
  const audio = game.audio;
  let restore;
  try {
    return await playMoveFilm(video, root, {
      label:t('story.skip'), intro:true, requireLandscape:battle, signal,
      muted:true,
      volume:audio?.settings?.sfxVolume ?? .9, bindSound:audio?.bindFilmSound?.bind(audio),
      onPlaying(){ restore = audio?.duckMusic?.(.36); },
    });
  } finally {
    restore?.();
    disposeMoveFilm(video);
  }
}
