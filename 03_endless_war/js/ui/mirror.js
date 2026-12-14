// Loaded only from the hidden chapter. No campaign unlocks or rewards.
import { MIRROR_BEATS, operationScore } from './story.js';
import { mirrorCues, playMirrorFilm } from './mirror-film.js';
import { MIRROR_TRACKS } from '../core/audio.js';
import { isHandheld } from '../core/orientation.js';
import { t } from '../core/i18n.js';
import { keyCodeOf, systemKey } from '../core/input.js';

export function echoStep(step, note) {
  const pattern = ['short','short','long'];
  return pattern[step] === note ? step + 1 : 0;
}

export function echoes(game) {
  game.audio?.preload?.(['sfx_bell_short','sfx_bell_long']);
  return new Promise(resolve => {
    const box = document.createElement('section');
    box.id = 'story'; box.className = 'mirror-bell';
    box.innerHTML = '<button class="st-map"></button><div><h2></h2><p></p><ol><li></li><li></li><li></li></ol><strong aria-live="polite"></strong><footer></footer></div>';
    box.querySelector('h2').textContent = t('mirror.bell');
    box.querySelector('p').textContent = t('mirror.task');
    const state = box.querySelector('strong'), back = box.querySelector('button');
    state.textContent = t('mirror.pattern');
    back.textContent = t('map.title');
    let step = 0, closed = false;
    function finish(ok) {
      if (closed) return;
      closed = true;
      removeEventListener('keydown', onKey, true);
      box.remove(); resolve(ok);
    }
    back.onclick = () => finish(false);
    function note(kind) {
      if (closed || step === 3) return;
      step = echoStep(step, kind);
      game.audio?.play(kind === 'short' ? 'sfx_bell_short' : 'sfx_bell_long');
      box.querySelectorAll('li').forEach((el,i) => el.classList.toggle('lit',i<step));
      state.textContent = t(!step ? 'mirror.fail' : step === 3 ? 'mirror.done' : 'mirror.pattern');
      if (step === 3) setTimeout(() => finish(true), 850);
    }
    for (const [kind, key] of [['short','F'],['long','J']]) {
      const btn = document.createElement('button');
      btn.textContent = t('mirror.' + kind) + '  ' + key;
      btn.onclick = () => note(kind);
      box.querySelector('footer').append(btn);
    }
    function onKey(e) {
      if (systemKey(e) || e.repeat) return;
      const code = keyCodeOf(e);
      if (!['KeyF','KeyJ','Escape'].includes(code)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (code === 'Escape') finish(false);
      else note(code === 'KeyF' ? 'short' : 'long');
    }
    game.root.append(box);
    addEventListener('keydown', onKey, true);
    box.querySelector('footer button').focus({preventScroll:true});
  });
}

// Each shot starts only after that plate has decoded and the portrait stage is visible.
// The defeat is mandatory, including when review skips the playable mirror duel.
export const mirrorShots = [
  ['fracture','unmask',3200],
  ['wings','wings',4100],
  ['rupture','rupture',3100],
  ['descent','loss4',4200],
  ['snow','mittens',4500],
  ['hesitation','hesitation',4200],
  ['tremor','turn',4200],
  ['hesitation','promise',3700],
  ['shelter','shelter',3200],
  ['fledged','fledged',4200],
  ['loss0','loss0',3500],
  ['loss1','loss1',3000],
  ['loss2','loss2',3900],
  ['loss2','loss3',3000],
  ['loss2','silence',3600],
  ['light','loss5',4100],
];

const lossCast = { unmask:'weiyan_sad', hesitation:'weiyan_sad', promise:'weiyan_sad', shelter:'weiyan_angry', loss0:'baizhi_sad', loss1:'weiyan_angry', loss2:'weiyan_sad', loss3:'sijing_true' };
function prepareShots() {
  const plates = new Map();
  for (const [shot] of mirrorShots) {
    if (plates.has(shot)) continue;
    const img = new Image(); img.alt = '';
    const path = shot.startsWith('loss') ? 'mirror/' + shot + '.png' : 'chapters/mirror_' + shot + '.webp';
    img.src = 'assets/review/' + path + '?v=' + globalThis.EW.VERSION;
    plates.set(shot,img.decode().then(() => img, () => null));
  }
  for (const actor of new Set(Object.values(lossCast))) {
    const img = new Image();
    img.className = 'loss-bust'; img.alt = '';
    img.src = 'assets/runtime/portraits/portrait_' + actor + '.webp?v=' + globalThis.EW.VERSION;
    plates.set(actor,img.decode().then(() => img, () => null));
  }
  return plates;
}

async function collapse(game, frames, music, shots) {
  const layer = document.createElement('section');
  layer.id = 'story'; layer.className = 'mirror-loss';
  layer.classList.toggle('motion', !game.reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  layer.tabIndex = -1;
  layer.innerHTML = '<small></small><div class="loss-caption" aria-live="polite"><b></b><p></p></div><progress></progress>';
  const name = layer.querySelector('b');
  const progress = layer.querySelector('progress');
  progress.max = shots.reduce((sum,shot) => sum + shot[2],0);
  const caption = layer.querySelector('p'), title = layer.querySelector('small');
  title.textContent = t(shots[0][0] === 'fracture' ? 'mirror.appear' : 'mirror.cut');
  game.root.append(layer); layer.focus({preventScroll:true});
  game.input.reset();
  let current, elapsed = 0, unduck;
  const visible = () => !document.hidden && !(innerWidth > innerHeight && isHandheld()) && !document.querySelector('#rotate.on');
  try {
    if (shots[0][0] === 'fracture') {
      const played = await playMirrorFilm(layer, 'dijiang', {
        reduce:game.reduceMotion,
        onCue(key) {
          if (key === 'mirror.unmask') game.audio?.play('sfx_fracture',{ vol:.65 });
          if (key === 'mirror.wings') game.audio?.play('sfx_wings');
          if (key === 'mirror.rupture') game.audio?.play('sfx_descent');
        },
      });
      if (played) {
        elapsed = shots.slice(0,mirrorCues.dijiang.length).reduce((sum,shot) => sum + shot[2],0);
        shots = shots.slice(mirrorCues.dijiang.length);
      }
    }
    for (const [shot,line,duration] of shots) {
      let timeout;
      const [frame,actor] = await Promise.race([Promise.all([frames.get(shot), frames.get(lossCast[line])]),new Promise(resolve => {
        timeout = setTimeout(() => resolve([]),8000);
      })]);
      clearTimeout(timeout);
      while (!visible()) await new Promise(requestAnimationFrame);
      if (frame && frame !== current) {
        current?.remove();
        layer.prepend(frame);
        current = frame;
      }
      layer.querySelector('.loss-bust')?.remove();
      if (actor) layer.insertBefore(actor,caption.parentElement);
      layer.dataset.shot = shot;
      const text = t('mirror.' + line);
      const split = lossCast[line] ? text.indexOf('\u3000') : -1;
      name.textContent = split < 0 ? '' : text.slice(0,split);
      caption.textContent = split < 0 ? text : text.slice(split+1);
      if (shot === 'snow') {
        title.hidden = true;
        unduck = game.audio?.duckMusic?.(.38);
      }
      if (line === 'hesitation') game.audio?.play('story_breath_m',{vol:.34});
      if (line === 'turn') { unduck?.(); unduck = null; }
      if (line === 'shelter') game.audio?.play('sfx_wing_pass',{vol:.72});
      if (shot === 'fracture') game.audio?.play('sfx_fracture',{ vol:.65 });
      if (shot === 'wings') game.audio?.play('sfx_wings');
      if (shot === 'rupture') game.audio?.play('sfx_descent');
      if (line === 'silence') unduck = game.audio?.duckMusic?.(.08);
      if (shot === 'light') {
        title.textContent = t('mirror.dawn');
        music(MIRROR_TRACKS.rescue);
        unduck?.(); unduck = null;
      }
      const until = elapsed + duration;
      let prev = performance.now();
      await new Promise(resolve => {
        const tick = now => {
          if (visible()) elapsed = Math.min(until,elapsed + Math.max(0,Math.min(now-prev,100)));
          prev = now;
          progress.value = elapsed;
          if (elapsed >= until) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }
  } finally { unduck?.(); layer.remove(); game.input.reset(); }
}

export function showAwakening(game, story, preview = false) {
  const score = id => { game.menuTrack = id; game.audio?.music(id); };
  if (preview) score(MIRROR_TRACKS.rescue);
  return story(preview ? ['cg23'] : ['cg22','cg23'], image => {
    if (image === 'mirror_ignition' && game.menuTrack !== MIRROR_TRACKS.transformed) score(MIRROR_TRACKS.transformed);
  });
}

export async function runMirror(game, story, left, battle, mazeCleared = false, previewCrossing = false) {
  const music = id => { game.menuTrack = id; game.audio?.music(id); };
  // The direct fight shortcut still includes the story setup and bell puzzle.
  if (!mazeCleared && !previewCrossing) {
    await story(['cg20',...Object.values(MIRROR_BEATS).flat()], operationScore(game,'6-1',true));
    if (left()) return;
  }
  if (!previewCrossing) {
    music(MIRROR_TRACKS.bell);
    if (!mazeCleared && !await echoes(game)) return;
  }
  const frames = prepareShots();
  game.audio?.preload?.(['sfx_fracture','sfx_wings','sfx_descent','sfx_wing_pass','story_breath_m']);
  if (!previewCrossing) {
    await story(['cg21']);
    if (left()) return;
    music(MIRROR_TRACKS.first);
    const first = await battle('mirror');
    if (first !== 'rewind' && !(game.evaluating && first === 'skip')) return;
  } else music(MIRROR_TRACKS.first);
  const loss = mirrorShots.findIndex(([shot]) => shot === 'loss0');
  await collapse(game, frames, music, mirrorShots.slice(0,loss));
  if (left()) return;
  music(MIRROR_TRACKS.inverse);
  const second = await battle('inverse');
  if (second !== 'despair' && !(game.evaluating && second === 'skip')) return;
  await collapse(game, frames, music, mirrorShots.slice(loss));
  if (left()) return;
  await showAwakening(game, story);
  if (left()) return;
  // The arena starts its own track when mounted, even if awakening was skipped.
  const outcome = await battle('true');
  if (!shouldPlayRestoration(outcome, game.evaluating) || left()) return;
  await finishMirror(game, story, left);
  if (!game.evaluating && !left()) game.save.markClear('6-1');
}

export function shouldPlayRestoration(outcome, evaluating) {
  return outcome === 'win' || (outcome === 'skip' && evaluating === true);
}

export async function finishMirror(game, story, left, preview = false) {
  const { showRestoration, showEnding } = await import('./ending.js');
  const played = await showRestoration(game, preview);
  // Only a media failure needs the illustrated sequence. Respect an explicit skip.
  if (played === false && !left()) await story(['restoration']);
  if (left()) return;
  game.menuTrack = 'bgm_win';
  game.audio?.music(game.menuTrack);
  await story(['cg24']);
  if (!left()) await showEnding(game);
}
