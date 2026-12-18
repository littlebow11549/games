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
// Fetch while round one is playable. A local blob avoids WebKit's mid-clip range stalls.
export function prepareBoat(game, signal) {
  if (game.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  game.audio?.preload?.([cues.boat]);
  return fetch('assets/runtime/video/harbour-boat-battle.mp4?v=' + globalThis.EW.VERSION, { signal })
    .then(response => response.ok ? response.blob() : null).catch(() => null);
}

export async function harbourFilm(game, name, { root = game.root, signal, battle = false, boat = null } = {}) {

  if (!Object.hasOwn(cues,name) || game.reduceMotion || signal?.aborted || typeof document === 'undefined' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const video = document.createElement('video');
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.preload = 'auto';
  video.dataset.moveId = 'port-' + name;
  video.dataset.sound = cues[name];
  // Keep the complete battle master in its own letterbox with the original Suno cue.
  const boatBattle = battle && name === 'boat';
  video.style.cssText = boatBattle
    ? 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;display:block'
    : 'width:100%;height:100%;object-fit:contain;display:block';
  let objectUrl;
  if (boatBattle) {
    if (!boat) return false;
    let timer;
    const blob = await Promise.race([boat, new Promise(resolve => { timer = setTimeout(resolve, 2200); })]);
    clearTimeout(timer);
    if (!blob?.size || signal?.aborted) return false;
    objectUrl = URL.createObjectURL(blob);
    video.src = objectUrl;
  } else {
    video.src = 'assets/runtime/video/harbour-' + name + '.mp4?v=' + globalThis.EW.VERSION;
  }
  const audio = game.audio;
  let restore;
  try {
    return await playMoveFilm(video, root, {
      label:t('story.skip'), intro:true, requireLandscape:battle, signal, guardFrames:boatBattle,
      muted:true,
      volume:audio?.settings?.sfxVolume ?? .9, bindSound:audio?.bindFilmSound?.bind(audio),
      onPlaying(){ restore = audio?.duckMusic?.(.36); },
    });
  } finally {
    restore?.();
    disposeMoveFilm(video);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
