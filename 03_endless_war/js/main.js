import { canPick, heroReady, seatGuest, teamFor } from './core/team.js';
import { openTeamPicker } from './ui/team-picker.js';
import { decodeAhead, initPreload, preloadStage } from './core/preload.js';
import { mountHex } from './ui/hex.js';
import { installSkillPalette } from './ui/skill-palette.js';
// 入口：讀旗標與資料，建立遊戲、選單、方向閘門與評測模式。版本字串只來自 js/version.js。
import { loadAll, localizeRecords, localizeLevel, browserFetchJson, STAGES } from './core/data.js';
import { Input, keyCodeOf, systemKey, lockTouchZoom } from './core/input.js';
import { Save } from './core/save.js';
import { Game } from './core/game.js';
import { preparePickups } from './world/pickup-art.js';
import { prepareStageArt } from './world/stage11-art.js';
import { prepare as prepareAr112 } from './world/ar112.js';
import { installDev } from './core/dev.js';
import { OrientationGate, isHandheld, deviceLandscape, mountH5 } from './core/orientation.js';
import { loadLang, applyDom, t, hasKey } from './core/i18n.js';
import { GameAudio, stageSelectMusic } from './core/audio.js';
import { buildSettings } from './ui/settings.js';
import { mountReview } from './ui/review.js';
import { mountQuickPass } from './ui/quick-pass.js';
import { mountWorldMap, ZONES } from './ui/worldmap.js';
import { mountTitleFire } from './ui/title-fire.js';
import { startEmbers } from './ui/embers.js';
import { KEYART, mountKeyart, onHorizontalSwipe } from './ui/stage-keyart.js';
import { guide } from './ui/guide.js';
import { harbourFilm } from './ui/harbour.js';
import { primeStory, playStory, operationScore, showLoading, loadStory, loadCityScript, loadExtraChapter, OPENING_SCENES, STORY_FLOW } from './ui/story.js';
import {fourOn, ar112Mode} from './core/config.js';
const q = new URLSearchParams(location.search);
const quickPass = q.get('quickpass') === '1';
if (quickPass && q.get('show') === 'cast') seatGuest(q.get('hero'));
const dev = !quickPass && q.get('dev') === 'all';
const requestedStage = q.get('stage');
const flags = {
  dev, quickPass, artReview: q.get('artReview') === '1', cityReview: q.get('maze'), reduce: q.get('reduce') === '1',
  autostart: requestedStage,
  enemyArt: true, groundArt: true, bossBanner: true, foeOverlays: true, numberArt: true, rotateArt: true,
};
if (flags.artReview) document.documentElement.dataset.artReview='1';
// Only explicit review URLs trigger scripted demonstrations.
const combatReview = dev ? q.get('combatUi') : null;
const review = {
  enemyArt: dev && q.get('enemyFx') === 'review',
  groundArt: dev && q.get('groundFx') === 'review',
  bossBanner: combatReview === 'boss', foeOverlays: combatReview === 'foes',
  numberArt: combatReview === 'numbers', rotateArt: combatReview === 'rotate',
};
const $ = (s) => document.querySelector(s);
async function boot() {
  if (mountH5()) return;
  if(fourOn()){
    try{
      flags.four=await import('./world/four.js');
    }
    catch(e){console.warn('EW-FOUR',e)}
  }
  // Suppress selection and artwork dragging inside this game document only.
  // Keep native controls, keyboard events and all held pointer gestures intact.
  const blockSelection = e => {
    const node = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    if (!node || node.isContentEditable || node.closest('input,textarea,select,option')) return;
    if (e.type !== 'contextmenu' || e.pointerType === 'touch') e.preventDefault();
  };
  for (const event of ['selectstart', 'dragstart', 'contextmenu']) {
    document.body.addEventListener(event, blockSelection, true);
  }
  if (q.get('palette')!=='original') installSkillPalette(document);
  if (navigator.maxTouchPoints > 0) lockTouchZoom(document);
  // The unversioned splash art can already have failed before this module runs.
  // Keep valid layers visible and restore a failed layer when it loads again.
  for (const image of document.querySelectorAll('#boot img, #loading img')) {
    const sync = () => {
      image.hidden = image.hasAttribute('src') && image.complete && image.naturalWidth === 0;
    };
    image.addEventListener('error', sync);
    image.addEventListener('load', sync);
    sync();
  }
  const version = globalThis.EW.VERSION;
  const startDownloads = initPreload(version);
  for (const label of document.querySelectorAll('.load-version')) label.textContent = 'v' + version;
  const fetchJson = browserFetchJson(version);
  // Quick Pass borrows preferences only. Its progress and settings never reach campaign storage.
  const createSave = () => new Save(flags.dev || flags.quickPass, flags.quickPass ? null : undefined);
  let save = createSave();
  if (quickPass) Object.assign(save.settings, new Save(false).settings);
  // 語系：網址 ?lang= 優先，其次存檔設定。
  const LANGS = ['zh-Hant', 'en', 'ja'], asked = q.get('lang'), qLang = asked === 'zh' ? 'zh-Hant' : asked;
  const lang = LANGS.includes(qLang) ? qLang : LANGS.includes(save.data.settings.lang) ? save.data.settings.lang : 'zh-Hant';
  document.documentElement.lang = lang;
  if (save.data.settings.lang !== lang) { save.data.settings.lang = lang; save.flush(); }
  const splash = $('#boot');
  const percent = document.createElement('b');
  percent.className = 'boot-pct';
  splash.querySelector('.boot-status').append(percent);
  const progress = value => {
    splash.style.setProperty('--progress', value + '%');
    percent.textContent = value + '%';
  };
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const started = performance.now();
  const still = flags.reduce || save.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  splash.classList.toggle('still', still);
  const suffix = lang === 'zh-Hant' ? '' : '_' + lang;
  const logo = $('.boot-logo');
  logo.src = `assets/runtime/pic/ui/ui_logo_title${suffix}.webp?v=${version}`;
  // Keep one fixed image mounted across the boot-to-title handoff.
  const poster = $('.boot-scene');
  const entryArt = decodeAhead([
    'css/start-plate.svg','css/start-arrow-gold.svg','css/start-zh.svg',
    'css/expedition-frame.svg','css/expedition-focus.svg','assets/runtime/pic/items/loot.webp',
    ...ZONES.map(z => 'assets/runtime/pic/ui/worldmap/node_' + z.node + '.png?v=' + version),
  ]);
  const art = Promise.allSettled([entryArt, logo.decode(), poster.decode()]);
  progress(20);
  const [{ combat, levels, audio: catalog }, fields] = await Promise.all([
    loadAll(fetchJson),
    lang === 'zh-Hant' ? null : fetchJson('i18n/fields.' + lang + '.json'),
    loadLang(fetchJson, lang).then(() => {
      // A data request can fail before this locale has finished loading.
      if (splash.classList.contains('load-error')) {
        paintBootError(splash);
        return;
      }
      $('.boot-status span').textContent = t('boot.loading');
      progress(42);
      return loadStory(fetchJson, lang);
    }),
  ]);
  localizeRecords(combat, fields);
  const canFight = bond => combat.resonance.bonds.list.find(b => b.id === bond)?.heroes.every(id => heroReady(combat.heroes.heroes, id));
  save.onClear = () => save.syncBonds(combat.progression, canFight);
  save.onClear();
  for (const level of Object.values(levels)) localizeLevel(level, fields);
  progress(68);
  flags.director = await loadCityScript(fetchJson);
  applyDom(document);
  {
    const start = $('#title-start');
    const label = document.createElement('span');
    label.textContent = start.textContent;
    start.replaceChildren(label);
    start.dataset.caption = lang === 'en' ? 'ENDLESS WAR' : 'START GAME';
  }
  const audio = new GameAudio({ catalog, settings: save.data.settings });
  const musicToggle = $('#enable-music');
  // An opt-out click should not also retry the blocked track in the global capture handler.
  audio.bindUnlock(globalThis, event => Boolean(event?.target?.closest?.('[data-music-toggle]')));
  audio.bindVisibility();
  const paintTitleMusic = () => musicToggle.setAttribute('aria-pressed', String(audio.musicEnabled));
  audio.onMusicVolume = paintTitleMusic;
  paintTitleMusic();
  musicToggle.addEventListener('click', () => {
    audio.setMusicEnabled(!audio.musicEnabled);
    save.flush();
  });
  audio.music(quickPass ? 'bgm_map' : 'bgm_title');
  mountHex(document);
  const input = new Input(document.body, $('#joy-zone'), $('#joy-base'), $('#joy-knob'));
  // The direct duel/story previews are 2D; do not block them on a
  // missing WebGL context for the unrelated maze renderer.
  const allow2d = quickPass && (q.get('show') === 'arena' || q.get('show') === 'mirror' || q.get('show') === 'crossing');
  const game = new Game({ data: { combat }, levels, canvas: $('#view'), root: document.body, flags, input, save, audio, allow2d });
  audio.tryAutoplay();
  let evaluating = dev || quickPass;
  document.body.classList.toggle('ew-polish',evaluating);
  const order = combat.progression.stageOrder;
  game.stageIds = order;
  globalThis.__game = flags.dev ? game : undefined;
  // 演出（劇情卡、載入、暫停中的字卡與結算）一律直式；只有巨靈決戰可橫式。
  const show = () => !!document.getElementById('story') || !document.getElementById('loading').hidden;
  game.portraitMaze = isHandheld;
  const gate = new OrientationGate($('#rotate'), () => ({ handheld: isHandheld(), landscape: deviceLandscape(), kaijuOn: !!document.getElementById('kj'), maze: game.phase === 'combat' }));
  input.canPlay = () => !gate.blocked && game.phase === 'combat' && !game.paused && !game.storyOn && !game.kaijuOn
    && !game.openingActive && !game.stage?.done && !show() && !$('.ew-quick-pass[open]');
  const syncGate = () => {
    const blocked = gate.sync();
    if (blocked && input.enabled) input.reset();
    const frozen = blocked && game.phase === 'combat';
    if (game.orientationBlocked !== frozen) {
      game.orientationBlocked = frozen;
      document.body.toggleAttribute('data-maze-wide', frozen);
      if (frozen && game.stage) game.renderer.render(game.scene, game.camera);
    }
    input.enabled = !blocked;
  };
  syncGate();
  setInterval(syncGate, 250);
  addEventListener('resize', syncGate);
  // Host rotation can leave the logical viewport unchanged.
  if (window.frameElement?.id === 'ew-h5') {
    const host = window.parent;
    host.addEventListener('resize', syncGate);
    const observer = new MutationObserver(syncGate);
    observer.observe(window.frameElement, {attributes:true, attributeFilter:['data-duel']});
    addEventListener('pagehide', () => {
      observer.disconnect();
      host.removeEventListener('resize', syncGate);
    }, {once:true});
  }
  const root = document.body, V = encodeURIComponent(version);
  const keyart = mountKeyart($('#menu'), { version: V, reduce: () => game.reduceMotion });
  $('#menu .logo').src = logo.src;
  let entering = false;
  // 選單進關：劇情卡（有的話）→ 載入畫面 → 開始。評測模式一樣會播，可跳過。
  const loadMaze = async id => {
    if (id === '6-1') levels[id] ??= localizeLevel(await fetchJson('levels/' + id + '.dungeon.json'), fields);
  };
  const enterStage = async (id, { startCue = false } = {}) => {
    if (entering || !$('#loading').hidden || !unlocked(id) || game.storyOn || game.kaijuOn) return;
    if (startCue) void audio.playStart();
    picked = id;
    const story = id === '6-1' || !levels[id];
    const fresh = () => story ? game.review?.run(id) : loadStage(id);
    if (evaluating || !save.duel(id).ready) return fresh();
    game.hud.overlay(t('resume.title'), t('resume.body', { id }), [
      [t('resume.duel'), () => story ? game.review.resume(id) : loadStage(id, true)],
      [t('resume.all'), fresh],
    ], '', { close: true });
  };
  const stageIntro = async id => {
    flags.director ||= await loadCityScript(fetchJson);
    const intro = flags.director && OPENING_SCENES[id] || STORY_FLOW[id];
    if (!intro) return;
    const options = { audio: game.audio, reduce: game.reduceMotion, save: game.save, onScene: operationScore(game,id) };
    const dock = id === '2-1';
    if (dock && flags.director) await playStory(root, intro.slice(0,1), options);
    const shown = dock && await harbourFilm(game,'dock');
    await playStory(root, dock && flags.director ? intro.slice(1) : intro, {
      ...options, shownFilms:shown ? ['dock'] : [],
    });
  };
  const prepareArt = id => {
    const team = teamFor(save, combat.heroes.heroes, levels, id);
    const shipo = (id === '4-1' || team.includes('shipo')) && heroReady(combat.heroes.heroes, 'shipo');
    return Promise.all([
      prepareStageArt(id, team), preparePickups(), flags.four?.prepareStage(id), prepareAr112(id),
      shipo && decodeAhead(['assets/runtime/pic/portraits/avatar_shipo.webp?v=' + version]),
    ]);
  };
  const loadStage = async (id, resume = false) => {
    entering = true;
    preloadStage(id);
    game.pres.warmBifang();
    game.foeOverlays?.warm();
    game.fx.warm();
    audio.preloadStage();
    // Start the actual model/terrain preparation while the intro plays. Report
    // failures through the existing loading screen even if they happen early.
    const prepared = Promise.allSettled([loadMaze(id), prepareArt(id)]);
    input.reset();
    try {
      if (!resume) await stageIntro(id);
      await showLoading(root, async () => {
        for (const result of await prepared) if (result.status === 'rejected') throw result.reason;
        if (resume) return game.prepareDuel(id);
        game.startStage(id);
        const portraits = root.querySelectorAll('#overlay .br-party img');
        await Promise.all(Array.from(portraits, (portrait) => portrait.decode()));
      }, { minMs: game.reduceMotion ? 300 : 700, area: areaOf(id) });
      if (resume) game.resumeDuel();
    } finally { entering = false; }
  };
  game.enterStage = enterStage;
  // 選單：作戰簡報版面（區域、關卡、出擊編成、開始行動）；難度與音效收進右上設定。
  let picked = STAGES[0], chipZone = '';
  const TEAM = { '2-1': ['weiyan', 'baizhi', 'yueli'], '2-2': ['weiyan', 'yueli', 'hailan'], '3-2': ['weiyan', 'baizhi', 'hailan'],
    '4-1': ['weiyan', 'baizhi', 'shipo'], '4-2': ['weiyan', 'shipo', 'yueli'], '5-1': ['weiyan', 'baizhi', 'yueli'], '5-2': ['weiyan', 'baizhi', 'yueli'] };
  const zoneOf = id => Number(id.split('-')[0]);
  const zoneStages = zone => order.filter(id => zoneOf(id) === zone);
  const unlocked = id => save.canEnter(id, combat.progression);
  const areaOf = (id) => t(`menu.area.${id.split('-')[0]}`);
  const paintBrief = (dir = 0) => {
    preloadStage(picked);
    primeStory((flags.director && OPENING_SCENES[picked]) || STORY_FLOW[picked]);
    keyart.show(picked, dir);
    if (!$('#menu').hidden && game.phase === 'menu' && !game.storyOn) {
      game.menuTrack = stageSelectMusic(picked);
      audio.music(game.menuTrack);
    }
    $('#menu-area').textContent = areaOf(picked);
    $('#menu-desc').textContent = t(`menu.desc.${picked}`);
    paintChips();
    for (const b of $('#stage-list').children) b.classList.toggle('on', b.dataset.stage === picked);
    const start = $('#menu-start');
    const mazeEntry = Boolean(levels[picked] || picked === '6-1');
    start.toggleAttribute('data-start-entry', mazeEntry);
    start.querySelector('span').textContent = t(mazeEntry ? 'menu.start' : evaluating ? 'quick.story' : picked.endsWith('-2') ? 'story.duel' : 'story.continue');
    paintParty();
  };
  const paintParty = () => {
    const P = $('#menu-party'); P.innerHTML = '';
    const all = [...combat.heroes.heroes].sort((x, y) => x.order - y.order);
    const mazeEntry = Boolean(levels[picked] || picked === '6-1');
    $('#team-edit').hidden = !(mazeEntry && canPick(save));
    const ids = mazeEntry ? teamFor(save, all, levels, picked) : TEAM[picked];
    const heroes = ids ? ids.map((id) => all.find((h) => h.id === id)).filter(Boolean) : all.slice(0, combat.heroes.common?.partySize ?? 3);
    for (const h of heroes) {
      const d = document.createElement('div'); d.className = 'mp';
      d.innerHTML = `<img alt="" draggable="false" src="assets/runtime/pic/portraits/avatar_${h.id}.webp?v=${V}"><b>${t(h.nameKey)}</b><small>${t(h.lineage.beastKey)}</small>`;
      P.appendChild(d);
    }
  };
  $('#team-edit').addEventListener('click', () => {
    const heroes = combat.heroes.heroes;
    audio.play('sfx_ui_tap');
    openTeamPicker({ root, heroes, save, levels, stage: picked, team: teamFor(save, heroes, levels, picked), audio,
      onDone: () => { paintParty(); $('#team-edit').focus({ preventScroll: true }); } });
  });
  const buildMenu = () => {
    if (!unlocked(picked)) picked = STAGES[0];
    chipZone = ''; paintBrief();
  };
  // 關卡鈕只列目前這一區的兩關，換區時重建
  const paintChips = () => {
    const z = zoneOf(picked); if (z === chipZone) return; chipZone = z;
    const box = $('#stage-list'), { missing } = save.shardProgress(combat.progression); box.innerHTML = '';
    for (const id of zoneStages(z)) {
      const b = document.createElement('button');
      const ok = unlocked(id);
      b.type = 'button'; b.dataset.stage = id; b.disabled = !ok;
      b.innerHTML = `<b>${id}</b><span>${hasKey(`menu.stage.${id}`) ? t(`menu.stage.${id}`) : levels[id].title.split('・').pop()}</span>${!ok ? `<small>${t('menu.locked')}</small>` : missing.includes(id) ? `<small class="no-shard">${t('menu.noShard')}</small>` : ''}`;
      b.addEventListener('click', () => { const d = Math.sign(order.indexOf(id) - order.indexOf(picked)); picked = id; paintBrief(d); });
      box.appendChild(b);
    }
  };
  $('#menu-start').addEventListener('click', event => {
    enterStage(picked, { startCue: event.currentTarget.hasAttribute('data-start-entry') });
  });
  onHorizontalSwipe($('#menu'), (dir) => {
    const open = zoneStages(zoneOf(picked)).filter(unlocked);
    const i = open.indexOf(picked) + dir;
    if (i < 0 || i >= open.length) { keyart.show(picked, dir); return; }
    picked = open[i]; audio.play('sfx_ui_tap'); paintBrief(dir);
  });
  const title = $('#title');
  $('#title .title-logo img').src = $('#menu .logo').src;
  const syncTitleFire = mountTitleFire(title, () => game.reduceMotion);
  const map = mountWorldMap($('#worldmap'), {
    version: V,
    isOpen: zone => zoneStages(zone).some(unlocked),
    shards: () => save.data.cleared.length || save.data.shards.length ? save.shardProgress(combat.progression) : null,
    onZone: zone => {
      const available = zoneStages(zone).filter(unlocked);
      if (!available.length) return;
      if (!available.includes(picked)) {
        picked = (!evaluating && available.find(id => !save.data.cleared.includes(id))) || available[0];
      }
      map.hide();
      $('#menu').hidden = false;
      buildMenu();
      $('#menu-start').focus({ preventScroll: true });
    },
  });
  const prepareMap = () => {
    const mirror = zoneStages(6).some(unlocked);
    const first = order.find(id => unlocked(id) && !save.data.cleared.includes(id)) || picked;
    const next = KEYART[first] || KEYART['1-1'];
    return decodeAhead(['assets/runtime/pic/ui/worldmap/worldmap_' + (mirror ? 'unlocked' : 'locked') + '.webp?v=' + V,
      'assets/runtime/pic/' + next + '?v=' + V]);
  };
  const showMap = () => {
    title.hidden = true;
    $('#menu').hidden = true;
    map.show();
    game.menuTrack = 'bgm_map';
    audio.music(game.menuTrack);
    // Focus the map heading, not a location the player has not selected.
    $('#wm-title').focus({ preventScroll: true });
  };
  const createReview = () => mountReview({ game, order, fetchJson, showMap, loadStage,
    select(id) {
      picked = id;
      title.hidden = true;
      map.hide();
      $('#menu').hidden = false;
      buildMenu();
    },
  });
  game.review = createReview();
  const opening = $('#opening'), video = opening.querySelector('video'), playButton = $('#op-play');
  const playOpening = () => {
    if (opening.hidden || document.hidden || gate.sync()) return;
    playButton.hidden = true;
    video.play().catch(error => {
      if (!opening.hidden && !document.hidden && error.name !== 'AbortError') playButton.hidden = false;
    });
  };
  const closeOpening = () => {
    if (opening.hidden) return;
    opening.hidden = true;
    game.openingActive = false;
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
  const showTitle = focusButton => {
    map.hide();
    title.hidden = false;
    game.menuTrack = 'bgm_title';
    audio.music(game.menuTrack);
    focusButton.focus({ preventScroll: true });
  };
  const replayButton = $('#title-replay');
  const openingId = 'opening-verse1';
  replayButton.hidden = false;
  let replayOpening = false;
  const finishOpening = event => {
    if (opening.hidden) return;
    if (event.type !== 'error' && !save.data.seen.cutscenes.includes(openingId)) {
      save.data.seen.cutscenes.push(openingId);
      save.flush();
    }
    closeOpening();
    if (replayOpening) showTitle(replayButton);
    else showMap();
  };
  game.closeOpening = closeOpening;
  const startOpening = replay => {
    replayOpening = replay;
    title.hidden = true;
    opening.hidden = false;
    game.openingActive = true;
    audio.stopMusicForVideo();
    video.src = `assets/runtime/video/opening-verse1.mp4?v=${V}`;
    const lyrics = video.querySelector('track');
    if (!lyrics.hasAttribute('src')) {
      lyrics.srclang = lang;
      lyrics.label = t('lang.' + lang);
      lyrics.src = `assets/runtime/video/opening-lyrics.${lang}.vtt?v=${V}`;
    }
    lyrics.track.mode = 'showing';
    video.volume = save.data.settings.bgmVolume ?? 0.8;
    video.muted = audio.muted || video.volume === 0;
    playOpening();
    $('#op-skip').focus({ preventScroll: true });
  };
  const titleStart = $('#title-start');
  const launchStartWord = () => {
    if (game.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const label = titleStart.querySelector('span');
    if (!label || !label.offsetWidth || !label.offsetHeight) return;
    const rect = label.getBoundingClientRect(), style = getComputedStyle(label);
    const burst = document.createElement('div');
    burst.className = 'ew-title-launch';
    burst.setAttribute('aria-hidden', 'true');
    Object.assign(burst.style, { left: rect.left + rect.width / 2 + 'px',
      top: rect.top + rect.height / 2 + 'px',
      width: label.offsetWidth + 'px', height: label.offsetHeight + 'px' });
    const word = document.createElement('span');
    word.textContent = label.textContent;
    word.classList.toggle('vector', style.backgroundImage !== 'none');
    for (const key of ['fontFamily', 'fontWeight', 'fontSize', 'fontStyle', 'letterSpacing',
      'textTransform', 'color', 'backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat']) {
      word.style[key] = style[key];
    }
    burst.append(word);
    document.body.append(burst);
    burst.addEventListener('animationend', event => {
      if (event.animationName === 'ew-title-word-out') burst.remove();
    });
    setTimeout(() => burst.remove(), 650);
  };
  titleStart.addEventListener('click', () => {
    if (title.hidden) return;
    void audio.playStart();
    launchStartWord();
    // Start media inside the same gesture. The visual exits above the first frame.
    if (save.data.seen.cutscenes.includes(openingId)) showMap();
    else startOpening(false);
  });
  replayButton.addEventListener('click', () => startOpening(true));
  video.addEventListener('ended', finishOpening);
  video.addEventListener('error', finishOpening);
  $('#op-skip').addEventListener('click', finishOpening);
  playButton.addEventListener('click', playOpening);
  const syncOpeningPlayback = () => {
    if (opening.hidden) return;
    if (document.hidden || gate.sync()) video.pause();
    else if (video.paused && playButton.hidden) playOpening();
  };
  document.addEventListener('visibilitychange', syncOpeningPlayback);
  addEventListener('resize', syncOpeningPlayback);
  $('#menu-back').addEventListener('click', showMap);
  $('#wm-back').addEventListener('click', () => showTitle($('#title-start')));
  const openSettings = () => {
    const actions = [[t('pause.helpBtn'), () => guide(game, openSettings)]];
    game.hud.overlay(t('menu.settings'), '', actions, buildSettings(game), { close: true });
  };
  $('#menu-gear').addEventListener('click', openSettings);
  $('#title-settings').addEventListener('click', openSettings);
  $('#wm-gear').addEventListener('click', openSettings);
  $('#overlay').addEventListener('change', (event) => {
    if (!title.hidden && event.target.matches('[data-set="reduceMotion"]')) syncTitleFire();
  });
  document.addEventListener('click', (e) => { if (e.target.closest('#title button:not(#title-start), #worldmap button, #menu button:not(#menu-start[data-start-entry]), #overlay button')) audio.play('sfx_ui_tap'); });
  document.body.addEventListener('menu', () => { if (game.pendingLangReload) { location.reload(); return; } buildMenu(); });
  const cutSkip = $('#cutin .cut-skip');
  cutSkip.addEventListener('click', () => game.pres.skipCutIn());
  $('#cutin').addEventListener('pointerdown', e => {
    if (!cutSkip.contains(e.target)) game.pres.skipCutIn();
  });
  // 暫停：X 關閉（繼續）、「操作說明」點開才看、「回選單」要二次確認。
  $('#btn-help').addEventListener('click', () => {
    game.hud.overlay(t('pause.title'), '', [], buildSettings(game), { close: true });
    const acts = $('#overlay .ov-actions'), body = $('#ov-body');
    const mk = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', fn); return b; };
    const home = () => {
      const help = mk(t('pause.helpBtn'), '', () => guide(game, () => $('#btn-help').click()));
      help.setAttribute('aria-haspopup', 'dialog');
      const menu = mk(t('btn.menu'), '', () => {
        body.textContent = t('pause.confirmMenu');
        acts.replaceChildren(mk(t('btn.cancel'), '', () => { body.textContent = ''; home(); }), mk(t('btn.menu'), 'danger', () => game.toMenu()));
      });
      acts.replaceChildren(help, menu);
    };
    home();
  });
  // 切到背景時停在暫停畫面，回來後由玩家按繼續。
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && input.canPlay() && !game.pres.cutActive && $('#overlay').hidden) $('#btn-help').click();
  });
  buildMenu();
  startEmbers($('#menu'), { reduce: () => game.reduceMotion });
  // 不攔截輸入欄、瀏覽器組合鍵和對話播放器。選單保留 Tab 原生導覽。
  window.addEventListener('keydown', e => {
    if ($('#review-confirm').open || splash.isConnected || e.defaultPrevented || e.repeat || game.kaijuOn || show()) return;
    const code = keyCodeOf(e);
    if (e.metaKey || e.altKey || e.ctrlKey || (systemKey(e) && code !== 'Escape')) return;
    if (root.classList.contains('ew-reviewing') || game.storyOn) {
      if (game.pres.cutActive && ['Escape', 'Enter', 'Space'].includes(code)) game.pres.skipCutIn();
      e.preventDefault();
      return;
    }
    const quick = $('.ew-quick-pass[open]');
    if (quick) {
      if (code === 'Escape') { quick.open = false; quick.querySelector('summary').focus(); }
      return;
    }
    if (!$('#overlay').hidden) {
      if (code === 'Escape' || (code === 'KeyP' && game.phase === 'combat')) $('#overlay .ov-close')?.click();
      return;
    }
    if (game.pres.cutActive) {
      if (code === 'Escape' || code === 'Enter') game.pres.skipCutIn();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (input.canPlay()) $('#btn-help').click();
      else if (code === 'Escape') {
        if (!opening.hidden) $('#op-skip').click();
        else if (!$('#menu').hidden) showMap();
        else if (!$('#worldmap').hidden) showTitle($('#title-start'));
      }
      return;
    }
    const direction = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[code];
    if (!direction) return;
    const inMap = !$('#worldmap').hidden;
    if (!inMap && $('#menu').hidden) return;
    const nodes = Array.from(document.querySelectorAll(inMap ? '.wm-node.open' : '#stage-list button:enabled'));
    const index = nodes.indexOf(inMap ? document.activeElement : $('#stage-list .on'));
    const nextIndex = inMap && index < 0
      ? (direction > 0 ? 0 : nodes.length - 1)
      : (Math.max(0, index) + direction + nodes.length) % nodes.length;
    const node = nodes[nextIndex];
    if (!node) return;
    e.preventDefault();
    if (inMap) { node.focus(); node.scrollIntoView({ block: 'center' }); }
    else { node.click(); $('#menu-start').focus({ preventScroll: true }); }
  });
  // Review only. Keep the current party when warping inside a live maze.
  async function reviewEncounter(id) {
    if (!evaluating || entering || !unlocked(id) || game.storyOn || game.kaijuOn || !$('#loading').hidden) return;
    if (game.phase === 'combat' && game.stage?.id === id) {
      game.stage.jumpToBoss({ review: true });
      return;
    }
    entering = true;
    try {
      await showLoading(root, async () => {
        await loadMaze(id);
        if (id === '6-1') await loadExtraChapter(fetchJson);
        await prepareArt(id);
        picked = id;
        game.storySeen = null;
        game.startStage(id, { briefing: false });
        game.stage.jumpToBoss({ review: true });
      }, { area: areaOf(id) });
    } finally { entering = false; }
  }
  const mountPass = () => mountQuickPass({ onBoss: reviewEncounter, root, title: title.querySelector('.title-poster'), game, levels, order, enabled: evaluating, picked: () => picked,
    stageLabel: id => hasKey(`menu.stage.${id}`) ? t(`menu.stage.${id}`) : levels[id]?.title.split('・').pop(),
    onEnter: enterReview });
  async function enterReview(href) {
    if (evaluating || title.hidden) return;
    // Keep the user's audio activation. A new document would lose it on Safari.
    history.pushState(null, '', href);
    addEventListener('popstate', () => location.reload(), { once: true });
    evaluating = flags.quickPass = true;
    game.prepareTeamMotion();
    const temp = createSave();
    Object.assign(temp.settings, save.settings);
    save = game.save = temp;
    audio.settings = save.settings;
    root.classList.add('ew-polish');
    removeHold();
    game.review = createReview();
    showMap();
    for (const name of ['typography', 'duel']) {
      const sheet = document.createElement('link');
      sheet.rel = 'stylesheet'; sheet.href = `css/${name}.css?v=${V}`;
      const cinematic = document.head.querySelector('link[href*="/css/cinematic-ui.css"]');
      document.head.insertBefore(sheet, cinematic);
    }
    mountPass();
    flags.director ||= await loadCityScript(fetchJson);
  }
  const removeHold = mountPass();
  const directStage = flags.autostart && unlocked(flags.autostart);
  const blessingPreview = quickPass && q.get('show') === 'bless';
  const chapterPreview = flags.dev && q.has('storyChapter');
  if (directStage && levels[flags.autostart]) await prepareArt(flags.autostart);
  const standardEntry = !directStage && !chapterPreview && !quickPass && !dev;
  const mapArt = prepareMap();
  if (standardEntry) {
    progress(86);
    await Promise.all([delay(Math.max(0, 1050 - (performance.now() - started))), Promise.race([Promise.all([art, mapArt]), delay(8000)])]);
    progress(100);
    await delay(still ? 60 : 180);
  }
  title.hidden = !!(directStage || chapterPreview);
  $('#menu').hidden = !chapterPreview || !!directStage;
  if (standardEntry && !still) {
    title.inert = true;
    splash.classList.add('leaving');
    await delay(220);
    title.inert = false;
  }
  splash.remove();
  const firstStage = flags.autostart || q.get('chapter') || order.find(id => unlocked(id) && !save.data.cleared.includes(id)) || picked;
  void startDownloads(firstStage, lang);
  video.poster = poster.src;
  if (flags.dev) { document.body.classList.add('dev-all'); installDev(game); $('#devbar').hidden = false; document.body.append($('#devbar')); $('#dev-toggle').addEventListener('click', () => { const p = $('#dev-panel'); p.hidden = !p.hidden; $('#dev-toggle').setAttribute('aria-expanded', String(!p.hidden)); }); $('#jump-boss').addEventListener('click', () => globalThis.__dev.jumpToBoss()); $('#kaiju-btn').addEventListener('click', () => globalThis.__dev.kaiju(1)); }
  if (directStage) picked = flags.autostart;
  if (directStage && levels[flags.autostart] && !flags.dev && !blessingPreview && !(quickPass && ['skills','cast'].includes(q.get('show')))) {
    await stageIntro(flags.autostart);
  }
  if (directStage && levels[flags.autostart]) game.startStage(flags.autostart, { briefing: !flags.dev && !flags.quickPass });
  else if (directStage) void game.review.run(flags.autostart);
  else if (chapterPreview) void globalThis.__dev.chapterStory(q.get('storyChapter'));
  else if (quickPass && q.get('show') === 'arena' && /^(?:[1-5]-2|6-1)$/.test(q.get('chapter'))) {
    await flags.four?.prepareStage(q.get('chapter'));
    void game.review.run(q.get('chapter'), true, q.get('form') === 'inverse' ? 'arena-inverse' : q.get('form') === 'mirror' ? 'arena-mirror' : 'arena');
  }
  else if (quickPass && q.get('show') === 'shards') void game.review.run('6-1',true);
  else if (quickPass && q.get('show') === 'crossing') void game.review.run('6-1',true,'crossing');
  else if (quickPass && q.get('show') === 'mirror') void game.review.run('6-1',true,false,true);
  else if (quickPass && q.get('show') === 'duel' && /^[1-5]-2$/.test(q.get('chapter'))) void game.review.run(q.get('chapter'),false,true);
  else if (quickPass && q.get('show') === 'prologue') void game.review.run('1-2', false, true);
  else if (quickPass && q.get('show') === 'city') void game.review.run('1-2', true);
  else if (quickPass && q.get('show') === 'supper') void game.review.run('5-2', true, 'supper');
  else if (quickPass && q.get('show') === 'lanterns') void game.review.run('5-2', true, true);
  else if (quickPass && q.get('show') === 'awakening') void game.review.run('6-1', true, 'awakening');
  else if (quickPass && q.get('show') === 'restoration') void game.review.run('6-1', true, 'restoration');
  else if (quickPass && q.get('show') === 'ending') void game.review.run('6-1', true, true);
  else if (quickPass) {
    showMap();
    if (q.get('show') === 'panel') $('.ew-quick-pass').open = true;
  }
  else {
    // Keep Enter available without painting a keyboard ring on first load.
    const start = $('#title-start');
    start.classList.add('initial-focus');
    start.addEventListener('blur', () => start.classList.remove('initial-focus'), { once: true });
    start.focus({ preventScroll: true });
  }
  // AR-107 scene review: opt-in evaluation saves only, use the existing normal room teleport.
  // No changes to the real map, encounter rules, stage progression or normal start.
  if (flags.dev && game.phase === 'combat' && game.stage && q.has('vista')) {
    const vista=q.get('vista'),first=({'3-2':'summit','4-1':'pit','4-2':'boss'})[game.stage.id];
    const added=({'3-2':['drumhall','balcony'],'4-1':['shaft','lift'],'4-2':['arena','forge']})[game.stage.id]||[];
    const mode=q.get('scene'),allowed=['ar107','ar107-v2','ar107-batch2','ar107-prior','old',null].includes(mode);
    const target=allowed&&(vista===first||added.includes(vista))?vista:null;
    if (target) {
      const stage = game.stage;
      if (stage.id === '4-2' && target==='boss') stage.jumpToBoss({review:true});
      else if (stage.teleport(target) && stage.id === '3-2') {
        const weather = stage.tides, room = stage.map.byId[target];
        if (weather?.floorOf?.[target]) { weather.floor = weather.floorOf[target]; weather.gauge?.floor(weather.floor,weather.floors); }
        // Spawn south of the normal z < room.z0 + 19 story trigger; walking north still triggers it.
        const z = target==='summit'?Math.min(room.z1 - 1.5, room.z0 + 20.3):Math.min(room.z1-1.5,room.cz+2.4);
        const x=target==='balcony'?room.cx-2.1:room.cx; // eval entry avoids the existing centerline rod.
        game.party.place(x,z); game.camRig.snap(x,z);
      }
    }
  }
  // AR-111 and AR-112 review: go straight to the room where the new model appears.
  if (quickPass && q.get('show') === 'cast' && ar112Mode() && game.phase === 'combat') {
    const stage = game.stage, mine = stage.id === '4-1' && stage.tides;
    const lead = game.party.heroes.findIndex(h => h.id === q.get('hero')); if (lead > 0) game.party.switchTo(lead, true);
    if (q.get('room') && stage.map.byId[q.get('room')]) stage.teleport(q.get('room')); // Any room, for scenery review.
    else if (['4-2','5-2'].includes(stage.id)) stage.jumpToBoss({ review:true });
    else if (stage.id === '5-1') stage.teleport('observatory');
    else if (mine) {
      mine.breakWall(mine.cracks.find(c => c.id === 'shaft')); mine.ambush = 'done'; mine.rescue();
      stage.teleport('camp'); mine.resetTrail(game.party.active);
    }
  }
  // Optional Quick Pass shortcuts. Reuse normal encounters, camera and controls.
  if (quickPass && q.get('show') === 'skills' && ['art','studio','master','atelier'].includes(q.get('terrain')) && game.phase === 'combat') {
    const scene=q.get('vista'), stage=game.stage;
    if ((flags.four && scene==='boss' && ['1-1','4-2'].includes(stage.id)) || (stage.id==='5-1' && scene==='core') || (stage.id==='5-2' && scene==='boss')) {
      stage.jumpToBoss({ review:true });
    } else if (stage.id==='5-1' && scene==='night' && stage.teleport('shadowpath')) {
      if(stage.tides.day) stage.tides.turn();
      stage.tides.night=1;
    }
  }
  if (blessingPreview && game.phase === 'combat') {
    const room = game.stage.map.rooms.find(r => r.bless);
    if (room) game.stage.offerBlessing(room);
  } else if (quickPass && q.get('show') === 'spirits' && game.phase === 'combat') {
    void game.review.showcase(true);
  } else if (quickPass && q.get('show') === 'ult' && game.phase === 'combat') {
    game.hud.overlay(t('quick.showcase'), '', [
      [t('quick.preview'), () => void game.review.showcase()], [t('map.title'), game.review.toMap],
    ]);
  }
  if (review.enemyArt && flags.autostart === '1-1') {
    const stage = game.stage;
    game.fx.enemyArt.ready.then(() => {
      if (game.stage !== stage) return;
      const h = game.party.active;
      for (const [id, dx, dz] of [['enemy02', -3, -3], ['enemy07', 3, -3], ['enemy04', 0, -4]]) {
        stage.spawnNow(id, h.x + dx, h.z + dz);
      }
    });
  }
  if (review.groundArt && flags.autostart === '1-1') {
    const stage = game.stage;
    game.fx.groundArt.warm().then(() => {
      if (game.phase !== 'combat' || game.stage !== stage || !stage.teleport('plaza')) return;
      game.party.switchTo(2, true);
      game.party.trySkill();
    });
  }
  if (review.numberArt && flags.autostart === '1-1') {
    const stage = game.stage;
    game.fx.numberArt.warm().then(() => {
      if (game.phase !== 'combat' || game.stage !== stage || !stage.teleport('plaza')) return;
      const h = game.party.active;
      stage.spawnNow('enemy01', h.x + h.face.x * 1.5, h.z + h.face.z * 1.5);
      game.party.attack();
    });
  }
  if (review.foeOverlays && flags.autostart === '1-1') {
    const stage = game.stage;
    game.foeOverlays.warm().then(() => {
      if (game.phase !== 'combat' || game.stage !== stage || !stage.teleport('plaza')) return;
      const h = game.party.active;
      const normal = stage.spawnNow('enemy01', h.x - 2.7, h.z - 2);
      const elite = stage.spawnNow('elite01', h.x + 2.7, h.z - 3);
      const dev = globalThis.__dev;
      dev.blessing('bless02_b');
      game.party.dealDamage(normal, normal.maxHp * 0.18);
      dev.blessing('bless07_c');
      dev.blessing('bless03_d');
      game.party.dealDamage(elite, elite.maxHp * 0.12);
      game.party.dealDamage(elite, 1, { skill: true });
    });
  }
  if (review.bossBanner && directStage) game.stage.jumpToBoss();
  if (review.rotateArt) await globalThis.__dev.kaiju(1);
  document.documentElement.dataset.ready = '1';
}

function paintBootError(splash) {
  const panel = splash.querySelector('.boot-status');
  const version = panel.querySelector('.load-version');
  version.textContent = 'v' + globalThis.EW.VERSION;
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = hasKey('load.reload') ? t('load.reload') : '↻';
  retry.onclick = () => location.reload();
  const message = document.createElement('span');
  message.textContent = hasKey('load.failed') ? t('load.failed') : '⚠';
  panel.replaceChildren(message, version, retry);
  retry.focus();
}

boot().catch(e => {
  console.error(e);
  const b = $('#boot');
  if (!b) return;
  b.classList.remove('leaving');
  b.classList.add('load-error');
  paintBootError(b);
});
