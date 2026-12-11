// 巨獸決戰入口（只在 ?dev=all 由 core/dev.js 呼叫）。灰模：不接正式流程。
import { KaijuBattle } from './stage.js';

let current = null;

/** game：Game 實例（取 audio、reduceMotion、kaijuOn 旗標）。n：1～6 場次。 */
export async function startKaiju(game, n = 1, opts = {}) {
  current?.stop();
  const data = await (await fetch(`data/combat/kaiju.json?v=${globalThis.EW?.VERSION ?? ''}`)).json();
  const make = () => {
    const b = new KaijuBattle({ data, kaijuIndex: n - 1, audio: game.audio, rotateArt: game.flags?.rotateArt, reduce: !!game.reduceMotion, seed: opts.seed, difficulty: opts.difficulty ?? 'normal', onExit: () => { game.kaijuOn = false; game.audio?.wantMusic && (game.audio.wantMusic = null); current = null; } });
    b.onRetry = () => { current = make().start(); };
    return b;
  };
  game.kaijuOn = true;
  current = make().start();
  return current;
}
export const currentKaiju = () => current;
