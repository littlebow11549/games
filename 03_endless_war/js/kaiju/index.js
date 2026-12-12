// 巨獸決戰入口：正式 1-2 喚醒結算與既有 QA 入口共用。
import { t } from '../core/i18n.js';
import { cityIntro } from './intro.js';
import { highlight } from '../ui/presentation.js';
import { KaijuBattle } from './stage.js';

let current = null;

/** game：Game 實例（取 audio、reduceMotion、kaijuOn 旗標）。n：1～6 場次。 */
export async function startKaiju(game, n = 1, opts = {}) {
  current?.stop();
  const response = await fetch(`data/combat/kaiju.json?v=${globalThis.EW?.VERSION ?? ''}`);
  if (!response.ok) throw new Error('Kaiju data unavailable');
  const data = await response.json();
  if (opts.canStart && !opts.canStart()) return null;
  game.input?.reset();
  if (n === 1 && opts.intro) {
    const was = game.storyOn;
    game.storyOn = true;
    try { await cityIntro(game); } finally { game.storyOn = was; }
    if (opts.canStart && !opts.canStart()) return null;
  }
  const started = battle => {
    if (opts.skippable) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'kj-skip'; btn.textContent = t('quick.skipFight');
      btn.addEventListener('click', () => battle.stop());
      battle.v.el.append(btn);
    }
    opts.onStart?.(battle);
  };
  const make = () => {
    const b = new KaijuBattle({ data, kaijuIndex: n - 1, audio: game.audio, rotateArt: game.flags?.rotateArt, reduce: !!game.reduceMotion, seed: opts.seed, difficulty: opts.difficulty ?? 'normal', onExit: () => { game.kaijuOn = false; game.audio?.wantMusic && (game.audio.wantMusic = null); current = null; opts.onExit?.(b.m?.over ?? null); } });
    b.evaluating = game.evaluating;
    b.present = game.pres;
    b.playHero = id => highlight(game, id, () => b.alive);
    b.onRetry = () => { current = make().start(); started(current); };
    return b;
  };
  const launched = make();
  game.kaijuOn = true;
  try { current = launched.start(); started(current); return current; }
  catch (error) { launched.teardown(); game.kaijuOn = false; current = null; throw error; }
}
export const currentKaiju = () => current;
