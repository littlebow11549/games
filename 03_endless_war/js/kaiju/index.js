// 巨獸決戰入口：正式 1-2 喚醒結算與既有 QA 入口共用。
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
  const query = game.flags?.dev ? new URLSearchParams(globalThis.location?.search) : null;
  const requested = !opts.canStart && !opts.onExit ? query?.get('kaijuArt') : null;
  const artIndex = data.kaiju.findIndex(foe => foe.slug === requested);
  const reviewArt = artIndex >= 0 || query?.get('artReview') === 'ar043';
  const make = () => {
    const b = new KaijuBattle({ data, kaijuIndex: artIndex >= 0 ? artIndex : n - 1, reviewArt, audio: game.audio, rotateArt: game.flags?.rotateArt, reduce: !!game.reduceMotion, seed: opts.seed, difficulty: opts.difficulty ?? 'normal', onExit: () => { game.kaijuOn = false; game.audio?.wantMusic && (game.audio.wantMusic = null); current = null; opts.onExit?.(); } });
    b.onRetry = () => { current = make().start(); opts.onStart?.(current); };
    return b;
  };
  const launched = make();
  game.kaijuOn = true;
  try { current = launched.start(); opts.onStart?.(current); return current; }
  catch (error) { launched.teardown(); game.kaijuOn = false; current = null; throw error; }
}
export const currentKaiju = () => current;
