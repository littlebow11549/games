// 巨獸決戰入口：正式 1-2 喚醒結算與既有 QA 入口共用。
import { t } from '../core/i18n.js';
import { harbourFilm, prepareBoat } from '../ui/harbour.js';
import { playStory } from '../ui/story.js';
import { cityIntro, firstEncounterIntro } from './intro.js';
import { highlight } from '../ui/presentation.js';
import { encounterSupports, finalForm } from './rules.js';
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

async function readinessData() {
  // Rule data is small and version-sensitive. Do not let a prewarmed
  // artwork-cache entry substitute a previous balance schema.
  const url = `data/combat/kaiju.json?v=${globalThis.EW?.VERSION ?? ''}&duelRules=1`;
  let error;
  for (const cache of ['no-cache','reload']) {
    try {
      const response = await fetch(url, {cache, signal:AbortSignal.timeout?.(6500)});
      if (!response.ok) throw new Error(`Kaiju data unavailable: ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data.shared?.cpu?.pressure?.maxClaimRatio) ||
          !Array.isArray(data.shared?.charge?.tiers) || !data.finalForms?.inverse?.rewind) {
        throw new Error('Outdated kaiju combat data');
      }
      return data;
    } catch (err) { error = err; }
  }
  throw error;
}

async function launchKaiju(game, n, opts) {
  current?.stop();
  const data = await readinessData();
  data.shared.support = encounterSupports(data.shared.support, game.data.progression.stages, n);
  const form = n === 6 ? opts.form : null;
  if (form) {
    const names = { mirror:'mirror.form1', inverse:'mirror.inverse', true:'mirror.form2' };
    const tracks = { mirror:MIRROR_TRACKS.first, inverse:MIRROR_TRACKS.inverse, true:MIRROR_TRACKS.finale };
    data.kaiju[5] = { ...finalForm(data, form), nameZh:t(names[form]), bgm:tracks[form] };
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
  const lossKey = 'duel-' + (form ?? n), record = game.save;
  const make = () => {
    const b = new KaijuBattle({ data, losses: record?.duel?.(lossKey).losses ?? 0, kept: !!opts.kept, kaijuIndex: n - 1, audio: game.audio, rotateArt: game.flags?.rotateArt, reduce: !!game.reduceMotion, seed: opts.seed, difficulty: opts.difficulty ?? 'normal', onExit: outcome => {
      game.kaijuOn = false;
      if (!form && game.audio?.wantMusic) game.audio.wantMusic = null;
      current = null;
      if (outcome === 'menu' && !opts.onExit) game.toMenu();
      opts.onExit?.(outcome);
    } });
    b.form = form;
    b.onOver = result => record?.countDuel?.(lossKey, result === 'win');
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
    b.saveMusicPreference = () => game.save?.flush?.();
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
