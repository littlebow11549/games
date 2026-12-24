import { preloadStage } from '../core/preload.js';
// 主線與評測共用過場。未製作的地城不建立 Stage，評測不寫正式進度。
import { harbourFilm } from './harbour.js';
import { t } from '../core/i18n.js';
import { playStory, openingTrack, operationScore, loadCityScript, loadExtraChapter, STORY_CHAPTER_REVIEW, OPENING_SCENES, SEA_BEATS, PORT_BEATS, CITY_BEATS, CITY_BEFORE } from './story.js';
import { heroUltArtKey, highlight } from './presentation.js';

const chapters = {
  '1-1': [OPENING_SCENES['1-1'], []],
  '2-1': [OPENING_SCENES['2-1'], []],
  '2-2': [[...OPENING_SCENES['2-2'],...SEA_BEATS.boss_intro,...SEA_BEATS.boss_awaken], SEA_BEATS.after_duel],
  '3-1': [['plan31','flight','lastTrain','switchyard','carriage','cg09','promise','platform'], []],
  '3-2': [['plan32','thunderHall','ambush','summit','sleeve'], ['shield','cg10','cg11','cg12','empty']],
  '4-1': [['signal','plan41','stockade','prison','cg13','witness','evacuation'], []],
  '4-2': [['plan42','pumps','courier','order','ledger'], ['cg14','names']],
  '5-1': [['receipt','plan51','ascent','shadowway','archive','porcupine','doorway','cg15','origin'], []],
  '5-2': [['plan52','rings','resonator','seat','cg16','thunderBridge'], ['cg17','together','lantern','cg18','returns','dawn','cg19','supper']],
};
export function chapter(id, director = false) {
  if (director === true && id === '1-2') return {
    scenes: [...OPENING_SCENES['1-2'], ...CITY_BEFORE.flatMap(key => CITY_BEATS[key])],
    fight: 1, ending: CITY_BEATS.after_duel,
  };
  if (director === true && chapters[id]) {
    const [scenes, ending] = chapters[id];
    return { scenes, ending, fight:id.endsWith('-2') ? Number(id[0]) : null };
  }
  const extra = id === '6-1';
  return {
    scenes: extra ? ['cg20', 'cg21', 'cg22', 'cg23'] : STORY_CHAPTER_REVIEW[id],
    fight: extra ? 6 : id.endsWith('-2') ? Number(id[0]) : null,
    ending: extra ? ['cg24'] : id === '5-2' ? STORY_CHAPTER_REVIEW.ending : [],
  };
}

export function mountReview({ game, order, fetchJson, showMap, loadStage, select }) {
  const root = game.root;
  const campaign = !game.evaluating;
  const canEnter = id => !campaign || game.save.canEnter(id, game.data.progression);
  let extended = game.flags.director;
  let busy = false, back = false;
  const toMap = () => {
    if (game.phase !== 'menu') game.toMenu();
    game.input.reset();
    showMap();
  };
  const story = (ids, onScene, shownFilms) => playStory(root, ids, { audio:game.audio, onScene, shownFilms, reduce: game.reduceMotion, save: game.save, onMap: () => { back = true; } });
  const launch = async (n, form, intro = n === 1) => {
    const { startKaiju } = await import('../kaiju/index.js');
    return new Promise((resolve, reject) => {
      startKaiju(game, n, {
        intro, difficulty: game.save.settings.difficulty, onExit: resolve,
        skippable: !campaign, form, extended, kept: campaign && !!game.save.duel(n === 6 ? '6-1' : n + '-2').ready,
      }).catch(reject);
    });
  };
  async function run(start, fightOnly = false, one = false, mazeCleared = false, resume = false) {
    if (busy || game.storyOn || game.kaijuOn || !order.includes(start) || !canEnter(start)) return;
    if (campaign && fightOnly && !(start === '6-1' && mazeCleared && !one)) return;
    preloadStage(start);
    let failure = false;
    busy = true; back = false;
    if (game.phase !== 'menu') game.toMenu();
    game.input.reset();
    game.start();
    root.classList.add('ew-reviewing');
    game.storyOn = true;
    try {
      // Claim the score in the click handler, before fetching scripts or decoding the first plate.
      if (!fightOnly) {
        if (game.audio?.wantMusic === 'bgm_map' || game.menuTrack === 'bgm_map') game.audio?.stopMusicForVideo?.();
        game.menuTrack = openingTrack(start);
        game.audio?.music(game.menuTrack);
      }
      if (start !== '6-1' && !(fightOnly && one === 'arena')) {
        extended ||= await loadCityScript(fetchJson);
        if (!extended) throw new Error('Chapter script unavailable');
      }
      const mirrorOpening = async () => {
        const score = operationScore(game,'6-1');
        await loadExtraChapter(fetchJson);
        await story(['cg20'],score);
      };
      const mirror = async () => {
        await loadExtraChapter(fetchJson);
        if (campaign && mazeCleared) game.save.reachDuel('6-1');
        const { runMirror } = await import('./mirror.js');
        return runMirror(game, story, () => back, form => launch(6, form), mazeCleared, one === 'crossing');
      };
      if (fightOnly && (one==='arena' || one==='arena-mirror' || one==='arena-inverse')) {
        const form = start==='6-1' ? (one==='arena-inverse' ? 'inverse' : one==='arena-mirror' ? 'mirror' : 'true') : undefined;
        if (form) await loadExtraChapter(fetchJson);
        const outcome = await launch(Number(start[0]), form, false);
        if (form==='true' && !back) {
          const { shouldPlayRestoration, finishMirror } = await import('./mirror.js');
          if (shouldPlayRestoration(outcome, game.evaluating)) await finishMirror(game, story, () => back);
        }
        return;
      }
      if (one && fightOnly && start === '5-2') {
        if (one === 'supper') {
          await story(['cg19','supper']);
          if (back) return;
        }
        const { showLanternEnding } = await import('./ending.js');
        // Try playback immediately. The film offers a control if the browser blocks autoplay.
        await showLanternEnding(game);
        if (one === 'supper' && !back) await mirrorOpening();
        return;
      }
      if (one === 'crossing' && fightOnly && start === '6-1') return await mirror();
      if (one && fightOnly && start === '6-1') {
        await loadExtraChapter(fetchJson);
        if (one === 'awakening') {
          const { showAwakening } = await import('./mirror.js');
          return await showAwakening(game, story, true);
        }
        if (one === 'restoration') {
          const { finishMirror } = await import('./mirror.js');
          return await finishMirror(game, story, () => back, true);
        }
        const { showEnding } = await import('./ending.js');
        return await showEnding(game, true);
      }
      if (fightOnly && start === '6-1') return await mirror();
      if (fightOnly) {
        await launch(Number(start[0]));
        return;
      }
      for (const id of order.slice(order.indexOf(start))) {
        if (!canEnter(id) || (campaign && id !== '6-1' && game.levels[id])) break;
        preloadStage(id);
        select(id);
        if (id === '6-1') {
          await mirrorOpening();
          if (!back) await loadStage(id);
          break;
        }
        const { scenes, fight, ending } = chapter(id, extended);
        const atDuel = resume && id === start && fight;
        if (!atDuel) {
        const film = { '2-1':'dock', '2-2':'net' }[id];
        const score = operationScore(game, id, true);
        // 進港、下潛的理由先於影片。影片結束後保留未演出的對話。
        const intro = !extended ? [] : id === '2-1' ? ['plan21'] : id === '2-2' ? OPENING_SCENES[id] : [];
        if (intro.length) await story(intro, score);
        if (back) break;
        if (film) score(film);
        const shown = film && await harbourFilm(game,film);
        await story(scenes.slice(intro.length), score, shown ? [film] : []);
        if (back) break;
        if (id === '2-1') {
          for (const [beat, clip] of [['market','beacon'],['lighthouse','rescue']]) {
            const played = await harbourFilm(game,clip);
            await story(PORT_BEATS[beat], undefined, played ? [clip] : []);
            if (back) break;
          }
        }
        if (id === '2-2' && !await harbourFilm(game,'rise') && extended) await story(['tideRise']);
        if (back) break;
        }
        if (fight) {
          if (campaign) game.save.reachDuel(id);
          const outcome = await launch(fight);
          if (outcome !== 'win' && (campaign || outcome !== 'skip')) break;
        }
        if (ending.length) {
          const track = {3:'bgm_s-humanity', 4:'bgm_s-bond', 5:'bgm_s-sacrifice'}[fight];
          if (track) {
            game.menuTrack = track;
            game.audio?.music(track);
          }
          await story(ending);
        }
        if (id === '2-2' && !back) await harbourFilm(game,'coat');
        if (id === '5-2' && !back) {
          const { showLanternEnding } = await import('./ending.js');
          await showLanternEnding(game);
        }
        if (back) break;
        if (campaign) game.save.completeStory(id, game.data.progression);
        // 片尾不打斷已解鎖的隱藏章，下一輪仍先檢查碎片與通關條件。
        if (one) break;
      }
    } catch (err) {
      console.error(err);
      failure = true;
    } finally {
      busy = false; game.storyOn = false;
      root.classList.remove('ew-reviewing');
      if (game.phase !== 'combat') toMap();
      if (failure) game.hud.overlay(t(campaign ? 'story.continue' : 'quick.mode'), t('quick.loadFailed'), [
        [t('btn.retry'), () => { game.hud.closeOverlay(); void run(start, fightOnly, one, mazeCleared); }],
        [t('map.title'), () => { game.hud.closeOverlay(); toMap(); }],
      ]);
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
  const route = { run, toMap, resume: id => id === '6-1' ? run('6-1', true, false, true) : run(id, false, false, false, true), finishMaze: () => run('6-1', true, false, true) };
  if (campaign) return route;
  return { ...route, showcase };
}
