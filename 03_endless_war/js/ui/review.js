// 評測用劇情路徑。未完成的地城不建立 Stage，也不登記勝利或獎勵。
import { t, hasKey } from '../core/i18n.js';
import { playStory, loadExtraChapter, STORY_CHAPTER_REVIEW } from './story.js';
import { heroUltArtKey } from './presentation.js';

const highlights = {
  '1-2': 'weiyan', '2-1': 'yueli', '2-2': 'hailan', '3-2': 'baizhi',
  '4-2': 'shipo', '5-2': 'shenting', '6-1': 'divine',
};
export function chapter(id) {
  const extra = id === '6-1';
  return {
    scenes: extra ? ['cg20', 'cg21', 'cg22', 'cg23'] : STORY_CHAPTER_REVIEW[id],
    ult: highlights[id],
    fight: extra ? 6 : id.endsWith('-2') ? Number(id[0]) : null,
    ending: extra ? ['cg24'] : id === '5-2' ? STORY_CHAPTER_REVIEW.ending : [],
  };
}

export async function playHighlight(game, id, canStart) {
  const hero = game.data.heroes.heroes.find(h => h.id === id);
  const ult = hero?.ult, artKey = heroUltArtKey(id);
  if (!artKey || (!ult && id !== 'divine')) return;
  await game.pres.prepareUltArt(artKey);
  if (!canStart()) return;
  game.start?.();
  const name = ult ? (ult.nameKey && hasKey(ult.nameKey) ? t(ult.nameKey) : ult.nameZh) : t('quick.divineName');
  game.pres.cutIn({ heroId: id, name, color: hero?.idColor ?? '#ef7d2c',
    sec: ult?.cutIn.sec ?? 1.5, portrait: ult?.cutIn.portrait, artKey });
}

async function highlight(game, id) {
  await playHighlight(game, id, () => true);
  while (game.pres.cutActive || game.pres.cut.queue.length) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
}

export function mountReview({ game, order, fetchJson, showMap, select }) {
  const root = game.root;
  let busy = false, back = false;
  const toMap = () => {
    if (game.phase !== 'menu') game.toMenu();
    game.input.reset();
    showMap();
  };
  const story = ids => playStory(root, ids, { reduce: game.reduceMotion, onMap: () => { back = true; } });
  const launch = async n => {
    const { startKaiju } = await import('../kaiju/index.js');
    await new Promise((resolve, reject) => {
      startKaiju(game, n, {
        difficulty: game.save.settings.difficulty, onExit: resolve,
        onStart(battle) {
          const btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'kj-skip'; btn.textContent = t('quick.skipFight');
          btn.addEventListener('click', () => battle.stop());
          battle.v.el.append(btn);
        },
      }).catch(reject);
    });
  };
  async function run(start, fightOnly = false) {
    if (busy || game.storyOn || game.kaijuOn || !order.includes(start)) return;
    busy = true; back = false;
    if (game.phase !== 'menu') game.toMenu();
    game.input.reset();
    game.start();
    root.classList.add('ew-reviewing');
    game.storyOn = true;
    try {
      if (fightOnly) {
        await launch(Number(start[0]));
        return;
      }
      for (const id of order.slice(order.indexOf(start))) {
        select(id);
        if (id === '6-1') await loadExtraChapter(fetchJson);
        const { scenes, ult, fight, ending } = chapter(id);
        if (ult && ult !== 'weiyan') game.pres.warmComposition(ult);
        if (ult === 'weiyan') game.pres.warmApprovedArt();
        await story(scenes);
        if (back) break;
        if (ult) await highlight(game, ult);
        if (fight) await launch(fight);
        if (ending.length) await story(ending);
        if (back) break;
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
  async function showcase() {
    if (busy || game.storyOn || game.kaijuOn || game.paused || game.pres.cutActive) return;
    busy = true;
    game.input.reset();
    game.paused = true;
    root.classList.add('ew-reviewing');
    try {
      const ids = [...game.data.heroes.heroes.filter(h => heroUltArtKey(h.id)).map(h => h.id), 'divine'];
      for (const [i, id] of ids.entries()) {
        if (ids[i + 1]) game.pres.warmComposition(ids[i + 1]);
        await highlight(game, id);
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
