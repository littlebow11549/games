import { auditArt } from './art-audit.js';
// 劇情卡播放器：全畫面 CG＋下方字幕框（說話者名牌、小頭像、進度 n/total）；點擊或 Space／Enter 換下一句，右上「跳過」，結束後 resolve。
// 開機載入 1–19 幕及擴充對話，鏡淵在隱藏章入口載入。
// 選關時先準備首張場景與人像，後續圖依劇情順序預下載。
import { prioritize, decodeAhead } from '../core/preload.js';
import { musicFor, MIRROR_TRACKS } from '../core/audio.js';
import { storyTimer } from './story-speed.js';
import { mirrorCues, playMirrorFilm } from './mirror-film.js';
import { harbourFilm } from './harbour.js';
import { keyCodeOf, systemKey } from '../core/input.js';
import { t, addDict, hasKey } from '../core/i18n.js';

/** 進關前的劇情卡：關卡 → CG 用途 ID（對應 assets/runtime/pic/cg/<id>.webp，腳本以 cgNN_ 開頭配對）。 */
export const STORY_FLOW = {
  '1-1': ['cg01', 'cg02'], '2-1': ['cg07'], '4-1': ['cg13'],
};
/** Bind the existing story events without unlocking stages. */
export const STORY_BEATS = {
  '1-2': { boss_intro: ['cg03'], boss_mid: ['cg04', 'cg05'], boss_awaken: ['cg06'] },
  '2-2': { boss_awaken: ['cg08'] },
  '3-1': { stage_mid: ['cg09'] },
  '3-2': { boss_fight: ['cg10'], boss_end: ['cg11'], after_boss: ['cg12'] },
  '4-2': { boss_awaken: ['cg14'] },
  '5-1': { stage_mid: ['cg15'] },
  '5-2': { boss_mid: ['cg16'], boss_final: ['cg17'] },
};
// Dev-only, normal chapters. No hidden-chapter entry and no unlock writes.
export const STORY_CHAPTER_REVIEW = {
  '1-1': STORY_FLOW['1-1'], '1-2': Object.values(STORY_BEATS['1-2']).flat(),
  '2-1': STORY_FLOW['2-1'], '2-2': STORY_BEATS['2-2'].boss_awaken,
  '3-1': STORY_BEATS['3-1'].stage_mid,
  '3-2': ['boss_fight', 'boss_end', 'after_boss'].flatMap((beat) => STORY_BEATS['3-2'][beat]),
  '4-1': STORY_FLOW['4-1'], '4-2': STORY_BEATS['4-2'].boss_awaken,
  '5-1': STORY_BEATS['5-1'].stage_mid, '5-2': Object.values(STORY_BEATS['5-2']).flat(),
  'ending': ['cg18', 'cg19'],
};
// 正式關卡和劇情連播共用相同的場景編排。
export const OPENING_SCENES = {
  '1-1':['lastCall','kunlun','cg01','fallout','lifelineRail','briefing','cg02','rollCall'],
  '1-2':['plan12','factory'], '2-1':['plan21','landfall','cg07'], '2-2':['plan22','temple'],
  '3-1':['plan31','flight','lastTrain'], '3-2':['plan32'], '4-1':['signal','plan41'], '4-2':['plan42'], '5-1':['receipt','plan51','ascent'], '5-2':['plan52'],
};
// 正式進關由 startStage 接手音樂。連播不建立 Stage，在第一張行動畫面交棒。
export function openingTrack(id) {
  if (id === '1-1') return 'bgm_s-sacrifice';
  if (id === '6-1') return MIRROR_TRACKS.bell;
  return 'bgm_briefing';
}

export function operationScore(game, id, replay = false) {
  // Fade out the map before the distress call. Returning to the train must not restart the cue.
  // The hidden chapter also needs a fresh cue because the credits stopped playback.
  if (id === '1-1' || id === '6-1') {
    game.menuTrack = openingTrack(id);
    game.audio?.music(game.menuTrack);
  }
  // The bell continues across the hidden briefing. Only a real maze entry
  // starts its exploration track, never a dialogue or fight-only shortcut.
  if (id === '6-1') return () => {};
  let briefing = false;
  return image => {
    let track;
    if (image.endsWith('_brief')) {
      briefing = true;
      track = 'bgm_briefing';
    } else if (replay && briefing && image !== 'cg10_cup' && (id !== '1-1' || image === 'keyart_1-1')) {
      briefing = false;
      track = musicFor({ phase:'combat', stageId:id });
    }
    if (track && track !== game.menuTrack) {
      game.menuTrack = track;
      game.audio?.music(track);
    }
  };
}
export const STORM_BEATS = { switch:['switchyard'], stage_mid:['carriage','cg09','promise'], platform:['platform'] };
export const MINE_BEATS = { camp: ['stockade'], cell: ['prison', 'cg13'], shaft: ['witness'], lift: ['evacuation'] };
// 4-2 lead sheet: the ledger scene splits where Paoxiao rises (before the fight) and answers it (before the duel).
export const FORGE_BEATS = { pumps: ['pumps'], courier: ['courier'], order: ['order'], boss_intro: ['ledger:0:9'], boss_awaken: ['ledger:9:15'], after_duel: ['cg14', 'names'] };
// 5-1: Menghuai plants his line before the fight and lays it down after; the father waits behind the last door.
export const EYE_BEATS = { shadowway: ['shadowway'], archive: ['archive'], spikes: ['porcupine:0:2'], truce: ['porcupine:2:9'], doorway: ['doorway'], father: ['cg15', 'origin'] };
// 5-2: the lightning bridge scene is split so the walk, the last rest and the dragon each keep their part.
export const RING_BEATS = { rings: ['rings'], resonator: ['resonator'], seat: ['seat', 'cg16'], bridge: ['thunderBridge:0:4'], oath: ['thunderBridge:4:8'], boss_intro: ['thunderBridge:8:13'],
  after_duel: ['cg17', 'together', 'lantern', 'cg18', 'returns', 'dawn', 'cg19', 'supper'] };
export const TOWER_BEATS = {
  drums:['thunderHall'], ambush:['ambush'], lookout:['lookout32'], summit:['summit','sleeve'],
  after_duel:['shield','cg10','cg11','cg12','empty'],
};
export const PORT_BEATS = { market:['beacon'], lighthouse:['lifeline'] };
export const CITY_BEATS = {
  valve1:['pipe'], valve2:['reply'], card:['badge'], boss_intro:['cg03','knock'],
  boss_mid:['cg04','price'], boss_awaken:['cg05','lesson','sync'], after_duel:['cg06','home','fare'],
};
export const CITY_BEFORE = ['valve1','valve2','card','boss_intro','boss_mid','boss_awaken'];
// 僅於鏡淵載入的劇情。每段在對應房間清場後、祝福或敲鐘前播放。
export const MIRROR_BEATS = {
  frag1:['crossings'], frag2:['seaEcho'], frag3:['reverseTrain'], frag4:['pitEcho'],
  frag5:['eyeEcho'], study:['studyLens'], belltower:['beforeBell'],
};
export const SEA_BEATS = { boss_intro:['net'], boss_awaken:['tideWings'], after_duel:['releaseNet','cg08','harbour'] };
const inserts = new Map();
export async function loadCityScript(fetchJson) {
  try {
    const data = await fetchJson('data/story/city-review.zh-Hant.json');
    for (const [id, [img, lines]] of Object.entries(data)) {
      WAIST_UP_CGS.add(id);
      inserts.set(id, lines.map(([speaker, text, expression, lineImage, coveredBy], i) => {
        const key = 'story.city.' + id + '.' + i;
        addDict({ [key]: localizedLines[key] ?? text });
        return { coveredBy, img: lineImage || img, speaker, key, portrait: expression ? 'portrait_' + speaker + '_' + expression : undefined };
      }));
    }
    return true;
  } catch { return false; }
}
const WAIST_UP_CGS = new Set(Object.values(STORY_CHAPTER_REVIEW).flat());

/** 戰鬥中播劇情卡：暫停戰鬥時鐘與輸入，播完（或跳過）恢復再呼叫 after。
 *  timings 可給陣列，未播過的依序合併（例：一擊跳過第二階段時，喚醒前補播 boss_mid）。同一次挑戰每段只播一次。 */
export function playBeat(g, timings, after = () => {}) {
  const id = g.stage?.id, seen = (g.storySeen ??= new Set()), ids = [];
  const films = [];
  for (const tm of [].concat(timings)) {
    const key = `${id}:${tm}`, list = id === '6-1' ? MIRROR_BEATS[tm] : id === '2-2' && g.stage.tides
      ? (g.flags?.director ? SEA_BEATS[tm] : tm === 'after_duel' ? ['cg08'] : null)
      : g.flags?.director && id === '3-1' ? STORM_BEATS[tm]
      : g.flags?.director && id === '3-2' && g.stage.tides ? TOWER_BEATS[tm]
      : g.flags?.director && id === '4-1' && g.stage.tides ? MINE_BEATS[tm]
      : g.flags?.director && id === '4-2' && g.stage.tides ? FORGE_BEATS[tm]
      : g.flags?.director && id === '5-1' && g.stage.tides ? EYE_BEATS[tm]
      : id === '5-2' && g.stage.tides ? (g.flags?.director ? RING_BEATS[tm] : tm === 'after_duel' ? ['cg17', 'cg18', 'cg19'] : null)
      : g.flags?.director && id === '2-1' ? PORT_BEATS[tm]
      : g.flags?.director && id === '1-2' ? CITY_BEATS[tm] : STORY_BEATS[id]?.[tm];
    const shot = typeof document !== 'undefined' && g.stage.tides && (id === '2-1' || id === '2-2') && (id === '2-1'
      ? {market:'beacon',lighthouse:'rescue'} : {boss_intro:'net',boss_awaken:'rise',after_duel:'coat'})[tm];
    if (!seen.has(key) && (list?.length || shot)) {
      seen.add(key);
      if (shot) films.push(shot);
      if (list) ids.push(...list);
    }
  }
  if (!ids.length && !films.length) { after(); return Promise.resolve(false); }
  const was = g.paused; g.paused = true; g.storyOn = true; g.input?.reset();
  const stage = g.stage;
  return (async () => {
    const shownFilms = [];
    for (const film of films) {
      if (film !== 'coat' && film !== 'rise' && await harbourFilm(g, film)) shownFilms.push(film);
    }
    const skipped = ids.length && await playStory(g.root, ids, { audio:g.audio, shownFilms, reduce: g.reduceMotion, save: g.save });
    if (films.includes('rise') && !await harbourFilm(g,'rise') && inserts.has('tideRise')) {
      await playStory(g.root,['tideRise'],{ audio:g.audio, reduce:g.reduceMotion, save:g.save });
    }
    if (films.includes('coat')) await harbourFilm(g,'coat');
    return skipped;
  })().then((skipped) => {
    if (g.stage !== stage) return false;
    g.paused = was; g.storyOn = false; g.input?.reset(); g.last = 0; after(); return skipped;
  });
}
// 群戲與動作鏡頭用靠近字幕的半身像，保留畫面上方的敘事。
const FULL_SHOTS = new Set([
  'cg12_vigil','cg12_search','cg13_call','cg12_ash','cg12_calm','cg12_forgot',
  'cg12_salvage','cg13_radio','cg13_gate','cg02_cut','cg02_tags','cg04_board',
  'cg04_dad','cg05_beat','cg06_catch','cg06_fade','cg06_token','cg07_cage',
  'cg07_list','cg07_hand','cg08_heart','cg08_again','cg08_freight','cg09_air',
  'cg09_edge','cg09_escape','cg10_snap','cg10_pull','cg10_target','cg13_slope',
  'cg13_rubble','cg13_apprentice','cg13_catch','cg13_message','cg13_lens','cg14_pipes',
  'cg14_valve','cg14_song','cg14_memory','cg14_tags','cg14_rage','cg14_swallow',
  'cg15_plea','cg15_seven','cg15_touch','cg15_heartbeat','cg15_stair','cg15_resolve',
  'cg14_change','cg14_roar','cg15_foxes','cg15_pulse','cg15_eye','cg15_dark','cg15_fusion',
  'cg16_fall','cg16_radio','cg17_remember','cg17_current','cg17_share','mirror_bowls',
  'mirror_station','mirror_inverted','mirror_sea','mirror_train','mirror_pit','mirror_noodles',
  'mirror_gold','mirror_snow','mirror_knock','mirror_tether','mirror_sparks','mirror_bond',
  'mirror_home','mirror_gloves','cg18_shore','cg18_sorry','cg19_supper','cg09_shelter',
  'cg09_sound','cg04_cover','cg06_under','cg09_huan','cg09_broken','cg09_lantern',
  'cg05_feather','cg05_door','cg08_lamp','cg14_pulse','cg15_song',
  'cg15_truce','cg16_cross','cg16_wall','cg16_drain','mirror_knot',
  'keyart_6-1_brief','mirror_platform','mirror_harbor','mirror_storm','mirror_forge','mirror_prism','mirror_cards',
  'mirror_prison','mirror_drops','mirror_stand','mirror_ascend','mirror_reunion',
  'cg19_stranger','cg19_glasses',
  'cg03_static','cg03_fox','cg09_lever','cg09_train','cg10_cup','cg10_drums','cg10_lift',
  'cg10_band','cg10_spark','cg10_change','cg10_wings','cg13_shell','cg14_fish','cg14_wings',
  'cg16_sun','cg16_fist','cg16_wings','mirror_tremor',
  'cg01_sos','cg01_rain','cg05_lesson','cg06_hat','cg12_names','mirror_hat',
  'cg02_brief','cg03_brief','cg07_brief','cg08_brief','cg09_brief','cg10_brief',
  'cg13_brief','cg14_brief','cg15_brief','cg16_brief','mirror_brief',
  'cg08_order','cg08_core','cg08_wings','cg09_echo','cg09_rail','cg10_bo','cg13_cell','cg14_bashe','cg14_order',
  'cg15_archive','cg15_guard','cg16_ring','cg16_bridge','cg17',
]);
const CAST = new Set(['weiyan','shenting','baizhi','yueli','hailan','shipo','yanlie','baichong','zhuyan','queen','shu','hu','dragon','xingtian']);
export function portraitSource(line) {
  if (!line || line.speaker === 'narration') return null;
  if (line.portrait) return line.portrait;
  if (line.speaker === 'sijing') {
    if (line.key?.startsWith('story.cg21.') || line.img === 'cg21') return 'portrait_sijing_mask';
    if (line.img === 'mirror_crack') return 'portrait_sijing_mirror';
    return 'portrait_sijing_dean';
  }
  return CAST.has(line.speaker) ? 'portrait_' + line.speaker + '_neutral' : null;
}
const V = () => globalThis.EW?.VERSION ?? '0';
const reviewImages = new Set();
const masterShot = id => /^cg(?:0[1-9]|1[0-9])$/.test(id);
// Keep the story ID stable. An image ID ending in _brief also changes the score.
const originalURL = (id) => id.startsWith('keyart_')
  ? `assets/runtime/pic/bg/${id === 'keyart_5-2' ? 'keyart_5-2_brief' : id}.webp?v=${V()}`
  : `assets/${reviewImages.has(id) ? 'runtime/pic/chapters' : 'runtime/pic/cg'}/${id}.webp?v=${V()}`;
const url = id => auditArt(id) || originalURL(id);
export async function loadExtraChapter(fetchJson) {
  if (reviewImages.size) return;
  const [payload, translation] = await Promise.all([
    fetchJson('data/story/review.zh-Hant.json'),
    storyLang === 'zh-Hant' ? null : fetchJson('i18n/review.' + storyLang + '.json'),
  ]);
  // A hidden-chapter preview can recover even if the initial base-script request failed.
  scripts ??= { cgs:[], text:{} };
  scripts.cgs.push(...payload.cgs);
  addDict(payload.text);
  addDict(translation);
  for (const id of ['restoration','duel6',...Object.values(MIRROR_BEATS).flat()]) {
    if (!payload[id]) continue;
    inserts.set(id, payload[id]);
    // 舊場景的倒影沿用主線圖，不能改寫它們日後重播時的來源。
    for (const line of payload[id]) if (/^(mirror_|cg2[0-4]$)/.test(line.img)) reviewImages.add(line.img);
    WAIST_UP_CGS.add(id);
  }
  for (const scene of payload.cgs) {
    const id = 'cg' + scene.cg;
    reviewImages.add(id);
    for (const line of scene.lines) if (line.img) reviewImages.add(line.img);
    WAIST_UP_CGS.add(id);
  }
}
let scripts = null, storyLang = 'zh-Hant', localizedLines = {};

/** 開機時載入劇情腳本與文字（失敗只退回舊文字，不擋遊戲）。 */
export async function loadStory(fetchJson, lang = 'zh-Hant') {
  storyLang = lang;
  inserts.clear();
  reviewImages.clear();
  localizedLines = {};
  try {
    scripts = await fetchJson('data/story/public.zh-Hant.json');
    addDict(scripts.text);
  } catch { scripts = null; return; }
  // Share the shot list, portraits and film coverage across languages.
  if (lang !== 'zh-Hant') {
    localizedLines = await fetchJson('i18n/lines.' + lang + '.json');
    addDict(localizedLines);
  }
}

/** 一組 CG id → 逐句清單 [{ img, speaker, key, portrait }]。 */
export function storyLines(ids, shownFilms = []) {
  const out = [];
  for (const entry of ids) {
    // "id:from:to" plays part of a scripted scene.
    const [id, from, to] = entry.split(':');
    if (from && inserts.has(id)) { out.push(...inserts.get(id).slice(+from, +to).filter(line => !shownFilms.includes(line.coveredBy))); continue; }
    if (inserts.has(id)) { out.push(...inserts.get(id).filter(line => !shownFilms.includes(line.coveredBy))); continue; }
    const cg = scripts?.cgs.find((c) => c.id.startsWith(`${id}_`));
    if (cg) for (const l of cg.lines) out.push({ img: l.img || id, speaker: l.speaker, key: l.key, portrait: l.portrait });
    else out.push({ img: id, speaker: 'narration', key: `story.${id}` });
  }
  return out;
}

export function primeStory(ids, lines = ids && storyLines(ids)) {
  if (!lines?.length || typeof Image === 'undefined') return;
  const sources = new Set();
  for (const line of lines) {
    if (line.img) sources.add(masterShot(line.img) ? 'assets/runtime/pic/cg/hd/' + line.img + '.webp?v=' + V() : url(line.img));
    const bust = portraitSource(line);
    if (bust) sources.add('assets/runtime/pic/portraits/' + bust + '.webp?v=' + V());
  }
  prioritize([...sources]);
  void decodeAhead([...sources].slice(0, 2));
}

export function playStory(root, ids, { audio = null, reduce = false, onMap = null, signal = null, save = null, compact = false, shownFilms = [], onScene = null } = {}) {
  return new Promise((resolve) => {
    if (signal?.aborted || !ids?.length) { resolve(false); return; }
    const lines = storyLines(ids, shownFilms), total = lines.length;
    if (!total) { resolve(false); return; }
    if (!compact) primeStory(ids, lines);
    audio?.preload?.(['sfx_page_key']);
    const el = document.createElement('div'); el.id = 'story'; if (reduce) el.classList.add('still');
    el.innerHTML = '<img class="st-img" alt="" draggable="false"><div class="st-cap"><div class="st-who" hidden><b></b></div><p></p><div class="st-foot"><span class="st-prog"></span><small></small></div></div><div class="st-actions"><button type="button" class="st-mode ew-cinematic-action"><span aria-hidden="true"></span></button><button type="button" class="st-skip"></button></div>';
    const review = !compact && (ids.every((id) => WAIST_UP_CGS.has(id)) || new URLSearchParams(location.search).get('storyUI') === 'review');
    el.classList.toggle('kj-story', compact);
    el.classList.toggle('dialog-review', review);
    const previousFocus = document.activeElement;
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'story-current-line');
    root.appendChild(el);
    let img = el.querySelector('.st-img');
    const p = el.querySelector('p'), hint = el.querySelector('small'), skip = el.querySelector('.st-skip'), prog = el.querySelector('.st-prog');
    const mode = el.querySelector('.st-mode');
    p.id = 'story-current-line';
    p.setAttribute('aria-live', 'polite');
    p.setAttribute('aria-atomic', 'true');
    const who = el.querySelector('.st-who'), whoName = who.querySelector('b');
    const portraitCache = new Map();
    const face = l => compact && ['weiyan','baizhi','shenting','hailan','shipo','yueli'].includes(l?.speaker)
      ? 'avatar_' + l.speaker : portraitSource(l);
    const portraitFor = (source) => {
      if (!portraitCache.has(source)) {
        const node = new Image();
        node.className = 'st-bust';
        node.alt = '';
        node.draggable = false;
        node.src = `assets/runtime/pic/portraits/${source}.webp?v=${V()}`;
        portraitCache.set(source, node.decode().then(() => node, () => null));
      }
      return portraitCache.get(source);
    };
    let bust = null, visibleSource = null;
    const sceneCache = new Map();
    const sceneFor = (id) => {
      if (!sceneCache.has(id)) {
        const node = new Image();
        node.className = 'st-img'; node.alt = ''; node.draggable = false;
        if (FULL_SHOTS.has(id) || id === 'mirror_unity' || id === 'mirror_desk') node.classList.add('st-ensemble');
        const decode = async () => {
          if (masterShot(id)) {
            node.src = `assets/runtime/pic/cg/hd/${id}.webp?v=${V()}`;
            try { await node.decode(); return node; }
            catch { /* Older installations can still load the original compact plate. */ }
          }
          node.src = url(id);
          try { await node.decode(); return node; } catch {
            if (!auditArt(id)) return null;
            node.src = originalURL(id);
            return node.decode().then(() => node, () => null);
          }
        };
        sceneCache.set(id, decode());
      }
      return sceneCache.get(id);
    };
    skip.textContent = t('story.skip'); let i = 0, done = false, cur = null, loading = false;
    let waitTimer, portraitTimer, cancelSceneWait;
    let auto = save?.settings.storyAuto === true;
    const gate = document.getElementById('rotate');
    const blocked = () => document.hidden || (compact ? innerWidth < innerHeight : gate?.classList.contains('on'));
    const cues = audio?.catalog?.storyCues ?? {};
    const streaks = document.createElement('div');
    streaks.className = 'st-streaks';
    who.parentNode.before(streaks);
    let activeVoice, timer, cueEpoch = 0;
    const stopCue = () => {
      ++cueEpoch;
      clearTimeout(timer);
      if (activeVoice) audio.stopEffect(activeVoice);
      activeVoice = null;
      if (el.dataset.impact === 'awakening') {
        try { navigator.vibrate?.(0); } catch { /* No haptics available. */ }
      }
      delete el.dataset.impact;
    };
    const playCue = key => {
      const { sound, impact, delayMs = 110, volume = 1 } = cues[key] ?? {};
      if (impact && !compact && !reduce && !blocked()) {
        void streaks.offsetWidth;
        el.dataset.impact = impact;
        if (impact === 'awakening' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          try { navigator.vibrate?.([65, 42, 145]); } catch { /* Optional on handhelds. */ }
        }
      }
      if (!sound || !audio?.canSound) return;
      const epoch = cueEpoch;
      timer = setTimeout(async () => {
        const decoded = await audio.ensure(audio.sfx.get(sound));
        if (decoded && !done && epoch === cueEpoch && !blocked() && audio.canSound) {
          if (audio.play(sound, {vol:volume})) activeVoice = sound;
        }
      }, delayMs);
    };
    const paintMode = () => {
      mode.dataset.playing = String(auto);
      mode.setAttribute('aria-label', t(auto ? 'story.mode.pause' : 'story.mode.play'));
    };
    const autoTimer = storyTimer(mode, save, blocked, () => next());
    const queueAuto = () => {
      autoTimer.clear();
      if (done || !auto || loading || blocked()) return;
      const chars = Array.from(p.textContent.trim()).length;
      // Long lines remain visible proportionally longer; pause/resume gives a fresh reading window.
      const cjk = /^(zh|ja)(-|$)/i.test(document.documentElement.lang);
      const delay = Math.max(2300, 1050 + chars * (cjk ? 115 : 52));
      autoTimer.start(delay);
    };
    const gateObserver = gate && new MutationObserver(queueAuto);
    const paintLine = (l) => {
      p.textContent = t(l.key); prog.textContent = `${i + 1}/${total}`;
      const named = l.speaker !== 'narration' && hasKey(`story.name.${l.speaker}`);
      who.hidden = !named; who.dataset.speaker = l.speaker;
      if (named) whoName.textContent = t(`story.name.${l.speaker}`);
      const source = face(l);
      el.classList.toggle('st-inset', !compact && (FULL_SHOTS.has(l.img) || l.img.startsWith('mirror_') || l.img === 'cg21'));
      if (source !== visibleSource) {
        bust?.remove(); bust = null; visibleSource = null;
        el.classList.remove('st-speaking');
        const lineIndex = i;
        if (source) portraitFor(source).then(node => {
          if (!node || done || i !== lineIndex) return;
          img.after(node); bust = node; visibleSource = source;
          el.classList.add('st-speaking');
        });
      }
      hint.textContent = t(i + 1 < total || ids.some(id => inserts.has(id) || reviewImages.has(id)) ? 'story.next' : 'story.go');
    };
    let film;
    const show = async () => {
      const l = lines[i];
      if (!compact && l.key === mirrorCues.bifang[0][1] &&
          mirrorCues.bifang.every(([,key],n) => lines[i+n]?.key === key)) {
        loading = true;
        audio?.preload?.(mirrorCues.bifang.map(([,key]) => cues[key]?.sound).filter(Boolean));
        let ignited = false;
        film = new AbortController();
        const after = lines[i+mirrorCues.bifang.length];
        if (after) {
          sceneFor(after.img);
          if (face(after)) portraitFor(face(after));
        }
        const played = await playMirrorFilm(el, 'bifang', {
          reduce, signal:film.signal,
          onCue(key) {
            if (key === 'story.cg23.l2') { ignited = true; onScene?.('mirror_ignition'); }
            stopCue();
            playCue(key);
          },
        });
        film = null;
        if (done) return;
        loading = false;
        stopCue();
        if (played) {
          if (!ignited) onScene?.('mirror_ignition'); // Skipped before the eyes opened.
          i += mirrorCues.bifang.length;
          if (i >= total) finish(false);
          else await show();
          return;
        }
      }
      audio?.preload?.(lines.slice(i,i+3).map(line=>cues[line.key]?.sound).filter(Boolean));
      const candidate = compact || l.img === cur ? null : sceneFor(l.img);
      const nextScene = lines.find((line, index) => index > i && line.img !== l.img);
      if (!compact && nextScene) sceneFor(nextScene.img);
      const source = face(l);
      const portrait = source && source !== visibleSource ? portraitFor(source) : null;
      const upcoming = face(lines[i + 1]);
      if (upcoming) portraitFor(upcoming);
      if (candidate || portrait) {
        // 解碼之前不換字幕；快取落空時先留上一個完整畫面。
        loading = true; el.setAttribute('aria-busy', 'true');
        hint.textContent = t('boot.loading');
        const deadline = new Promise(resolve => {
          cancelSceneWait = () => resolve(null);
          waitTimer = setTimeout(cancelSceneWait, reviewImages.has(l.img) || FULL_SHOTS.has(l.img) ? 15000 : 4500);
        });
        // Keep the previous shot intact until speaker and backdrop are both ready.
        const ready = Promise.all([candidate, portrait && Promise.race([
          portrait, new Promise(resolve => { portraitTimer = setTimeout(resolve, 2200); }),
        ])]).then(([scene]) => scene);
        const node = await Promise.race([ready, deadline]);
        clearTimeout(waitTimer); clearTimeout(portraitTimer); cancelSceneWait = null;
        if (done) return;
        loading = false; el.removeAttribute('aria-busy');
        if (candidate) {
          cur = l.img;
          onScene?.(cur);
          el.classList.add('in');
          if (node) { img.replaceWith(node); img = node; img.hidden = false; }
          else if (!img.src) img.hidden = true;
        }
      }
      paintLine(l);
      playCue(l.key);
      queueAuto();
    };
    const finish = (skipped) => {
      if (done) return;
      done = true; film?.abort(); stopCue(); autoTimer.clear(); gateObserver?.disconnect();
      document.removeEventListener('visibilitychange', queueAuto);
      if (compact) removeEventListener('resize', queueAuto);
      signal?.removeEventListener('abort',abort); cancelSceneWait?.(); removeEventListener('keydown', onKey, true); el.remove();
      if (previousFocus?.isConnected && !previousFocus.closest('[hidden], [inert]')) previousFocus.focus({ preventScroll: true });
      resolve(skipped);
    };
    const abort = () => finish(true);
    signal?.addEventListener('abort',abort,{once:true});
    let back;
    if (onMap) {
      back = document.createElement('button');
      back.className = 'st-map'; back.type = 'button'; back.textContent = t('map.title');
      back.addEventListener('click', e => { e.stopPropagation(); onMap(); finish(true); });
      el.querySelector('.st-actions').before(back);
    }
    const next = (manual = false) => {
      if (done || loading || blocked()) return;
      if (manual) audio?.play?.('sfx_page_key');
      autoTimer.clear();
      stopCue();
      if (++i >= total) finish(false);
      else void show();
    };
    const onKey = (e) => {
      if (systemKey(e)) return;
      const code = keyCodeOf(e);
      if (film) {
        if (code === 'Escape' || code === 'Tab') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (code === 'Escape' && !e.repeat) film.abort();
        }
        return;
      }
      if (code === 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const buttons = [back, autoTimer.button, mode, skip].filter(Boolean);
        const index = buttons.indexOf(document.activeElement);
        const nextIndex = index < 0 ? (e.shiftKey ? buttons.length - 1 : 0)
          : (index + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        buttons[nextIndex].focus({ preventScroll: true });
      } else if (code === 'Escape' && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        finish(true);
      } else if (['Space', 'KeyJ', 'Enter', 'NumpadEnter'].includes(code) && ![skip, back, mode, autoTimer.button].includes(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) next(true);
      }
    };
    addEventListener('keydown', onKey, true);
    el.addEventListener('click', (e) => { if (!e.target.closest('button')) next(true); });
    mode.addEventListener('click', () => {
      if (blocked()) return;
      auto = !auto;
      if (!auto) stopCue();
      if (save) { save.settings.storyAuto = auto; save.flush(); }
      paintMode();
      queueAuto();
    });
    paintMode();
    document.addEventListener('visibilitychange', queueAuto);
    if (compact) addEventListener('resize', queueAuto);
    gateObserver?.observe(gate, { attributes: true, attributeFilter: ['class'] });
    skip.addEventListener('click', () => finish(true));
    show();
    el.focus({ preventScroll: true });
  });
}

/** 進關載入畫面：loading01 插圖，載入完成且至少顯示 minMs 後關閉。 */
export async function showLoading(root, work, { minMs = 700, area = '' } = {}) {
  const el = root.querySelector('#loading'), [img, logo] = el.querySelectorAll('img'), V = globalThis.EW?.VERSION ?? '0';
  const bar = el.querySelector('.ld-bar i'), pct = el.querySelector('#ld-pct');
  img.src = `assets/runtime/pic/bg/bg_loading.webp?v=${V}`; logo.src = root.querySelector('#menu .logo').src;
  el.querySelector('#ld-title').textContent = area ? t('load.enter', { area }) : t('boot.loading');
  const status = el.querySelector('#ld-status'), reload = el.querySelector('#ld-reload');
  const paint = (percent) => {
    bar.style.width = `${percent}%`;
    pct.textContent = `${percent}%`;
    bar.parentElement.setAttribute('aria-valuenow', String(percent));
  };
  let decoded = 0;
  const decodeArt = async (image) => {
    await image.decode();
    if (reload.hidden) paint(Math.round(++decoded * 100 / 3));
  };
  paint(0);
  status.textContent = t('load.building');
  reload.hidden = true;
  el.hidden = false;
  const visibleSince = performance.now();
  try {
    // 背景、標誌、已就緒的出擊簡報各算一項。最短展示時間只影響何時關閉畫面。
    await Promise.all([decodeArt(img), decodeArt(logo)]);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await work();
    paint(100);
    const remaining = Math.max(0, minMs - (performance.now() - visibleSince));
    await new Promise((resolve) => setTimeout(resolve, remaining));
    el.hidden = true;
  } catch (error) {
    console.error('Stage loading failed', error);
    status.textContent = t('load.failed');
    reload.hidden = false;
    reload.onclick = () => location.reload();
    reload.focus();
  }
}
