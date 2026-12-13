// Loaded only from the hidden chapter. No campaign unlocks or rewards.
import { MIRROR_TRACKS } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { keyCodeOf, systemKey } from '../core/input.js';

export function echoStep(step, note) {
  const pattern = ['short','short','long'];
  return pattern[step] === note ? step + 1 : 0;
}

export function echoes(game) {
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
      game.audio?.play(step === 3 ? 'sfx_ui_confirm' : 'sfx_ui_tap', { pitch: kind === 'short' ? 4 : -5 });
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

// No skip input, no match clock. Only advance while the shot can actually be seen.
async function collapse(game, frames) {
  const layer = document.createElement('section');
  layer.id = 'story'; layer.className = 'mirror-loss';
  layer.tabIndex = -1;
  layer.innerHTML = '<small></small><p aria-live="polite"></p><progress max="18000"></progress>';
  layer.querySelector('small').textContent = t('mirror.cut');
  game.root.append(layer); layer.focus({preventScroll:true});
  game.input.reset();
  try {
    await Promise.race([Promise.allSettled(frames.map(img => img.decode())), new Promise(r => setTimeout(r,2500))]);
    const times = [0,3400,6500,10300,13200,15600];
    let beat = -1, elapsed = 0, prev = performance.now(), current;
    await new Promise(resolve => {
      const tick = now => {
        if (!document.hidden && !document.querySelector('#rotate.on')) elapsed += Math.min(now - prev,100);
        prev = now;
        if (elapsed >= 18000) return resolve();
        if (elapsed >= times[beat + 1]) {
          beat++;
          const frame = frames[beat >= 4 ? 3 : Math.min(beat,2)];
          if (current !== frame && frame.naturalWidth) {
            current?.remove(); layer.prepend(frame); current = frame;
          }
          layer.dataset.beat = beat;
          layer.querySelector('p').textContent = t('mirror.loss'+beat);
          if (beat === 5 && !game.reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            layer.classList.add('tremor');
          }
          if (beat === 0 || beat === 5) game.audio?.play('sfx_pres_impact_heavy');
        }
        layer.querySelector('progress').value = elapsed;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  } finally { layer.remove(); game.input.reset(); }
}

export async function runMirror(game, story, left, battle, mazeCleared = false) {
  const music = id => { game.menuTrack = id; game.audio?.music(id); };
  // The direct fight shortcut still includes the story setup and bell puzzle.
  music(MIRROR_TRACKS.maze);
  if (!mazeCleared) {
    await story(['cg20']);
    if (left() || !await echoes(game)) return;
  }
  const frames = ['loss0','loss1','loss2','true'].map(i => {
    const img = new Image(); img.alt = '';
    img.src = 'assets/review/mirror/' + i + '.png?v=' + globalThis.EW.VERSION;
    return img;
  });
  await story(['cg21']);
  if (left()) return;
  music(MIRROR_TRACKS.first);
  await battle('mirror');
  await collapse(game, frames);
  await story(['cg22','cg23'], scene => {
    if (scene === 'cg23') music(MIRROR_TRACKS.transformed);
  });
  if (left()) return;
  // Skipping the cutscene can bypass the transformation frame.
  if (game.menuTrack !== MIRROR_TRACKS.transformed) music(MIRROR_TRACKS.transformed);
  const outcome = await battle('true');
  if (shouldPlayRestoration(outcome, game.evaluating) && !left()) await finishMirror(game, story, left);
}

export function shouldPlayRestoration(outcome, evaluating) {
  return outcome === 'win' || (outcome === 'skip' && evaluating === true);
}

export async function finishMirror(game, story, left, preview = false) {
  const { showRestoration, showEnding } = await import('./ending.js');
  await showRestoration(game, preview);
  if (left()) return;
  game.menuTrack = 'bgm_win';
  game.audio?.music(game.menuTrack);
  await story(['cg24']);
  if (!left()) await showEnding(game);
}
