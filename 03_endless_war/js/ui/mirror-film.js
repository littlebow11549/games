// Frame numbers are on the approved 24 fps edits, not on a wall clock.
// Allow reading time before an impact. Each tuple is [subtitle, key, effect] in frames.
import { playMoveFilm, disposeMoveFilm } from '../kaiju/move-film.js';
import { t } from '../core/i18n.js';

export const mirrorCues = {
  dijiang: [[0,'mirror.unmask',57], [92,'mirror.wings',115], [160,'mirror.rupture',163]],
  bifang: [[0,'story.cg23.l1',0], [60,'story.cg23.l2',92], [174,'story.cg23.break',181]],
};

export async function playMirrorFilm(root, id, { reduce, signal, onCue }) {
  if (reduce || signal?.aborted || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const video = document.createElement('video');
  video.dataset.moveId = 'mirror-' + id;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.muted = true;
  video.src = 'assets/runtime/video/mirror/' + id + '-v2.mp4?v=' + globalThis.EW.VERSION;
  const caption = document.createElement('div');
  caption.className = 'mirror-subtitle';
  caption.setAttribute('aria-live','polite');
  const cues = mirrorCues[id];
  let current = -1, effect = 0;
  function update() {
    if (video.paused || video.readyState < 2) return;
    const frame = Math.floor(video.currentTime * 24);
    while (current + 1 < cues.length && frame >= cues[current + 1][0]) {
      caption.textContent = t(cues[++current][1]);
    }
    while (effect < cues.length && frame >= cues[effect][2]) {
      onCue(cues[effect++][1]);
    }
  }
  video.addEventListener('timeupdate', update);
  try {
    // The existing film player owns skip, visibility, stalls and rotation.
    // Only the game's score and effects play, never the embedded mix.
    const played = playMoveFilm(video, root, {
      signal, label:t('story.skip'), intro:true, requireLandscape:false,
      gate:document.getElementById('rotate'), muted:true, onPlaying:update,
    });
    video.parentElement?.append(caption);
    return await played;
  } finally {
    video.removeEventListener('timeupdate', update);
    disposeMoveFilm(video);
  }
}
