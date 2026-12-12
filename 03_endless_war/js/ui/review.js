// 評測用劇情路徑。未完成的地城不建立 Stage，也不登記勝利或獎勵。
import { t } from '../core/i18n.js';
import { playStory, loadExtraChapter, STORY_CHAPTER_REVIEW, CITY_BEATS, CITY_BEFORE } from './story.js';
import { heroUltArtKey, highlight } from './presentation.js';

const highlights = {
  '1-2': 'weiyan', '2-1': 'yueli', '2-2': 'hailan', '3-2': 'baizhi',
  '4-2': 'shipo', '5-2': 'shenting', '6-1': 'divine',
};
const duels = {
  '2-2': [['net'], ['cg08','harbour']],
  '3-2': [['sleeve'], ['shield','cg10','cg11','cg12','empty']],
  '4-2': [['ledger'], ['cg14','names']],
  '5-2': [['seat','cg16'], ['cg17','lantern','cg18','dawn','cg19']],
};
export function chapter(id, director = false) {
  if (director === true && id === '1-2') return {
    scenes: CITY_BEFORE.flatMap(key => CITY_BEATS[key]), ult: highlights[id],
    fight: 1, ending: CITY_BEATS.after_duel,
  };
  if (director === true && duels[id]) {
    const [scenes, ending] = duels[id];
    return { scenes, ending, ult:highlights[id], fight:Number(id[0]) };
  }
  const extra = id === '6-1';
  return {
    scenes: extra ? ['cg20', 'cg21', 'cg22', 'cg23'] : STORY_CHAPTER_REVIEW[id],
    ult: highlights[id],
    fight: extra ? 6 : id.endsWith('-2') ? Number(id[0]) : null,
    ending: extra ? ['cg24'] : id === '5-2' ? STORY_CHAPTER_REVIEW.ending : [],
  };
}

export function mountReview({ game, order, fetchJson, showMap, select }) {
  const root = game.root;
  let busy = false, back = false;
  const toMap = () => {
    if (game.phase !== 'menu') game.toMenu();
    game.input.reset();
    showMap();
  };
  const story = ids => playStory(root, ids, { reduce: game.reduceMotion, save: game.save, onMap: () => { back = true; } });
  const launch = async (n, form) => {
    const { startKaiju } = await import('../kaiju/index.js');
    return new Promise((resolve, reject) => {
      startKaiju(game, n, {
        intro: n === 1, difficulty: game.save.settings.difficulty, onExit: resolve,
        skippable: true, form,
      }).catch(reject);
    });
  };
  async function run(start, fightOnly = false, one = false) {
    if (busy || game.storyOn || game.kaijuOn || !order.includes(start)) return;
    busy = true; back = false;
    if (game.phase !== 'menu') game.toMenu();
    game.input.reset();
    game.start();
    root.classList.add('ew-reviewing');
    game.storyOn = true;
    try {
      const mirror = async () => {
        await loadExtraChapter(fetchJson);
        const { runMirror } = await import('./mirror.js');
        return runMirror(game, story, () => back, form => launch(6, form));
      };
      if (one && fightOnly && start === '5-2') {
        const { showLanternEnding } = await import('./ending.js');
        return await showLanternEnding(game, true);
      }
      if (one && fightOnly && start === '6-1') {
        await loadExtraChapter(fetchJson);
        const { showEnding } = await import('./ending.js');
        return await showEnding(game, true);
      }
      if (fightOnly && start === '6-1') return await mirror();
      if (fightOnly) {
        await launch(Number(start[0]));
        return;
      }
      for (const id of order.slice(order.indexOf(start))) {
        select(id);
        if (id === '6-1') { await mirror(); break; }
        const { scenes, ult, fight, ending } = chapter(id, game.flags.director);
        if (ult && ult !== 'weiyan') game.pres.warmComposition(ult);
        if (ult === 'weiyan') game.pres.warmApprovedArt();
        await story(scenes);
        if (back) break;
        if (ult) await highlight(game, ult);
        if (fight && await launch(fight) === 'lose') break;
        if (ending.length) await story(ending);
        if (id === '5-2' && !back) {
          const { showLanternEnding } = await import('./ending.js');
          await showLanternEnding(game);
        }
        if (back || one) break;
      }
    } catch (err) {
      console.error(err);
      game.hud.overlay(t('quick.mode'), t('quick.loadFailed'), [[t('map.title'), () => {}]]);
    } finally {
      busy = false; game.storyOn = false;
      root.classList.remove('ew-reviewing');
      toMap();
    }
  }
  async function showcase(spirits = false) {
    if (busy || game.storyOn || game.kaijuOn || game.paused || game.pres.cutActive) return;
    busy = true;
    game.input.reset();
    game.paused = true;
    root.classList.add('ew-reviewing');
    try {
      const ids = [...game.data.heroes.heroes.filter(h => heroUltArtKey(h.id)).map(h => h.id)];
      if (spirits) ids.push(...game.data.resonance.bonds.list.map(b => b.id));
      else ids.push('divine');
      for (const [i, id] of ids.entries()) {
        if (ids[i + 1]) game.pres.warmComposition(ids[i + 1]);
        await highlight(game, id, undefined, spirits);
      }
    } finally {
      game.paused = false;
      root.classList.remove('ew-reviewing');
      game.input.reset();
      busy = false;
    }
  }
  const play = document.createElement('button');
  play.type = 'button'; play.className = 'ew-play-story ew-quick-trigger';
  play.textContent = t('quick.story');
  play.addEventListener('click', () => run(order[0]));
  root.querySelector('.wm-foot').prepend(play);
  return { run, toMap, showcase };
}
