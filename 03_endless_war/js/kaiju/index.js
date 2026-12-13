// 巨獸決戰入口：正式 1-2 喚醒結算與既有 QA 入口共用。
import { t } from '../core/i18n.js';
import { harbourFilm, prepareBoat } from '../ui/harbour.js';
import { playStory } from '../ui/story.js';
import { cityIntro, firstEncounterIntro } from './intro.js';
import { highlight } from '../ui/presentation.js';
import { encounterSupports } from './rules.js';
import { MIRROR_TRACKS } from '../core/audio.js';
import { KaijuBattle } from './stage.js';

let current = null;
const launching = new WeakSet();

/** game：Game 實例（取 audio、reduceMotion、kaijuOn 旗標）。n：1～6 場次。 */
export async function startKaiju(game, n = 1, opts = {}) {
  if (launching.has(game)) return null;
  launching.add(game);
  try { return await launchKaiju(game, n, opts); }
  finally { launching.delete(game); }
}

async function launchKaiju(game, n, opts) {
  current?.stop();
  const response = await fetch(`data/combat/kaiju.json?v=${globalThis.EW?.VERSION ?? ''}`);
  if (!response.ok) throw new Error('Kaiju data unavailable');
  const data = await response.json();
  data.shared.support = encounterSupports(data.shared.support, game.data.progression.stages, n);
  const form = n === 6 ? opts.form : null;
  if (form === 'mirror') {
    Object.assign(data.kaiju[5], { nameZh:t('mirror.form1'), bgm:MIRROR_TRACKS.first, hp:40, finale:{ buildUpSec:40, playerDamageMul:1, bossDamageMul:1 } });
  } else if (form === 'inverse') {
    Object.assign(data.kaiju[5], { nameZh:t('mirror.inverse'), bgm:MIRROR_TRACKS.inverse, rewindRounds:5, fakeTargets:6 });
  } else if (form === 'true') {
    Object.assign(data.kaiju[5], { nameZh:t('mirror.form2'), bgm:MIRROR_TRACKS.finale, fakeTargets:7 });
  }
  if (opts.canStart && !opts.canStart()) return null;
  game.input?.reset();
  if (n === 1 && opts.intro) {
    const was = game.storyOn;
    game.encounterOn = true;
    game.storyOn = true;
    try {
      const played = await firstEncounterIntro(game, data.kaiju[0].bgm, opts.canStart);
      if (!played && (!opts.canStart || opts.canStart())) await cityIntro(game, data.kaiju[0].bgm);
    } finally { game.storyOn = was; game.encounterOn = false; }
    if (opts.canStart && !opts.canStart()) return null;
  }
  const started = battle => {
    if (form === 'true') game.menuTrack = battle.k.bgm;
    if (opts.skippable) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'kj-skip'; btn.textContent = t('quick.skipFight');
      btn.addEventListener('click', () => battle.stop({ skipped: true }));
      battle.v.el.append(btn);
    }
    opts.onStart?.(battle);
  };
  const make = () => {
    const b = new KaijuBattle({ data, kaijuIndex: n - 1, audio: game.audio, rotateArt: game.flags?.rotateArt, reduce: !!game.reduceMotion, seed: opts.seed, difficulty: opts.difficulty ?? 'normal', onExit: outcome => {
      game.kaijuOn = false;
      if (!form && game.audio?.wantMusic) game.audio.wantMusic = null;
      current = null;
      if (outcome === 'menu' && !opts.onExit) game.toMenu();
      opts.onExit?.(outcome);
    } });
    b.form = form;
    if (((opts.extended || game.flags?.director) && n <= 5) || form === 'true') {
      let boat;
      if (n === 2) {
        b.interludeAbort = new AbortController();
        boat = prepareBoat(game, b.interludeAbort.signal);
      }
      b.interlude = async signal => {
        let boatShown = false;
        if (boat) {
          try { boatShown = await harbourFilm(game,'boat',{root:b.v.el,battle:true,signal,boat}); }
          finally { boat = null; }
        }
        if (!signal.aborted) await playStory(b.v.el,['duel'+n],{audio:game.audio,reduce:b.reduce,signal,save:game.save,compact:true,shownFilms:boatShown?['boat']:[]});
      };
    }
    b.evaluating = game.evaluating;
    b.present = game.pres;
    b.playHero = (id, support) => highlight(game, id, () => b.alive, support ? 'support' : false);
    b.onRetry = () => { current = make().start(); started(current); };
    return b;
  };
  const launched = make();
  game.kaijuOn = true;
  try { current = launched.start(); started(current); return current; }
  catch (error) { launched.teardown(); game.kaijuOn = false; current = null; throw error; }
}
export const currentKaiju = () => current;
