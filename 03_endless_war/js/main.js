// 入口：讀旗標與資料，建立遊戲、選單、方向閘門與評測模式。版本字串只來自 js/version.js。
import { loadAll, browserFetchJson, STAGES } from './core/data.js';
import { Input } from './core/input.js';
import { GREYBOX } from './core/config.js';
import { Save } from './core/save.js';
import { Game } from './core/game.js';
import { installDev } from './core/dev.js';
import { OrientationGate, isHandheld } from './core/orientation.js';
import { loadLang, applyDom, t, hasKey } from './core/i18n.js';
import { GameAudio } from './core/audio.js';
import { buildSettings } from './ui/settings.js';
import { startEmbers } from './ui/embers.js';
import { mountKeyart, onHorizontalSwipe } from './ui/stage-keyart.js';
import { mountOp } from './ui/title.js';
import { mountWorldMap } from './ui/worldmap.js';
import { playStory, showLoading, loadStory, STORY_FLOW } from './ui/story.js';

const q = new URLSearchParams(location.search);
const flags = { dev: q.get('dev') === 'all', reduce: q.get('reduce') === '1', autostart: q.get('stage') };
const $ = (s) => document.querySelector(s);

async function boot() {
  const version = globalThis.EW.VERSION;
  const fetchJson = browserFetchJson(version);
  const save = new Save(flags.dev);
  // 語系：網址 ?lang= 優先，其次存檔設定；劇情文字目前只有繁中。
  const LANGS = ['zh-Hant', 'en', 'ja'], qLang = new URLSearchParams(location.search).get('lang');
  const lang = LANGS.includes(qLang) ? qLang : LANGS.includes(save.data.settings.lang) ? save.data.settings.lang : 'zh-Hant';
  document.documentElement.lang = lang;
  const [{ combat, levels, audio: catalog }] = [await loadAll(fetchJson), await loadLang(fetchJson, lang)];
  await loadStory(fetchJson); applyDom(document);
  const audio = new GameAudio({ catalog, settings: save.data.settings });
  audio.bindUnlock(); audio.bindVisibility(); audio.music('bgm_op');
  const input = new Input(document.body, $('#joy-zone'), $('#joy-base'), $('#joy-knob'));
  const game = new Game({ data: { combat }, levels, canvas: $('#view'), root: document.body, flags, input, save, audio });
  globalThis.__game = flags.dev ? game : undefined;

  // 劇情卡、載入與選單畫面一律直式；戰鬥中（含暫停、祝福、簡報與結算彈窗）可橫式。
  const show = () => !!document.getElementById('story') || !document.getElementById('loading').hidden;
  const gate = new OrientationGate($('#rotate'), () => ({ handheld: isHandheld(), landscape: innerWidth > innerHeight, phase: !show() && (game.kaijuOn || game.phase === 'combat') ? 'combat' : 'menu', helpOpen: false }));
  setInterval(() => { const b = gate.sync(); input.enabled = !b; }, 250);
  addEventListener('resize', () => gate.sync());

  const root = document.body, V = encodeURIComponent(version);
  const keyart = mountKeyart($('#menu'), { version: V, reduce: () => game.reduceMotion });
  for (const l of document.querySelectorAll('#menu .logo, #title .logo')) l.src = `assets/runtime/ui/ui_logo_title.webp?v=${V}`;
  let entering = false;
  // 選單進關：劇情卡（有的話）→ 載入畫面 → 開始。評測模式一樣會播，可跳過。
  const enterStage = async (id) => {
    if (entering) return; entering = true;
    try {
      if (STORY_FLOW[id]) await playStory(root, STORY_FLOW[id], { reduce: game.reduceMotion });
      await showLoading(root, () => game.startStage(id), { minMs: game.reduceMotion ? 300 : 700, area: areaOf(id) });
    } finally { entering = false; }
  };
  game.enterStage = enterStage;
  // 畫面流程：主選單（OP）→ 世界地圖 → 作戰簡報（#menu）→ 進關。打完或暫停回選單時回到作戰簡報（同區）。
  // 鎖在地圖層：簡報只列該區已製作的關卡，左右滑只在該區已解鎖的關卡間切換。
  const screens = { title: $('#title'), map: $('#worldmap'), brief: $('#menu') };
  let screen = 'title';
  const op = mountOp(screens.title, { version: V, reduce: () => game.reduceMotion });
  const unlocked = (id) => save.isUnlocked(id, STAGES);
  const zoneOf = (id) => Number(id.split('-')[0]);
  const stagesIn = (z) => STAGES.filter((id) => zoneOf(id) === z);
  const zoneOpen = (z) => stagesIn(z).some(unlocked);
  const setMusic = (track) => { game.menuTrack = track; if (game.phase === 'menu') audio.music(track); };
  const go = (name) => {
    screen = name;
    screens.title.hidden = name !== 'title'; screens.brief.hidden = name !== 'brief';
    if (name === 'map') worldmap.show(); else worldmap.hide();
    if (name === 'title') { op.start(); setMusic('bgm_op'); } else op.stop();
    if (name === 'map') setMusic('bgm_title');
  };
  const worldmap = mountWorldMap(screens.map, {
    version: V, isOpen: zoneOpen,
    onZone: (z) => { audio.play('sfx_ui_tap'); openZone(z); },
    onLocked: () => audio.play('sfx_ui_tap'),
  });
  let picked = STAGES[0], chipZone = 0;
  // 隊伍：之後的區域依各關主視覺上的三人；目前可玩關沿用預設前三人
  const TEAM = { '2-1': ['weiyan', 'baizhi', 'yueli'], '2-2': ['weiyan', 'yueli', 'hailan'], '3-1': ['weiyan', 'shenting', 'hailan'], '3-2': ['weiyan', 'baizhi', 'hailan'],
    '4-1': ['weiyan', 'baizhi', 'shipo'], '4-2': ['weiyan', 'shipo', 'yueli'], '5-1': ['weiyan', 'baizhi', 'yueli'], '5-2': ['weiyan', 'baizhi', 'shenting'] };
  const areaOf = (id) => t(`menu.area.${id.split('-')[0]}`);
  // 選單換關時換 BGM：第 1 關是區域探索曲（1-1 用主題曲），第 2 關是該區首領曲。
  const BOSS_BGM = { 1: 'b1-zhuyan', 2: 'b2-xiangliu', 3: 'b3-kui', 4: 'b4-paoxiao', 5: 'b5-zhulong', 6: 'b6-dijiang' };
  const menuBgm = (id) => { const [z, n] = id.split('-'); return n === '1' ? (z === '1' ? 'bgm_title' : `bgm_z${z}-explore`) : `bgm_${BOSS_BGM[z]}`; };
  const paintBrief = (dir = 0) => {
    keyart.show(picked, dir); setMusic(menuBgm(picked));
    const [c, n] = picked.split('-');
    $('#menu-code').textContent = `${c.padStart(2, '0')} — ${n.padStart(2, '0')}`;
    $('#menu-area').textContent = areaOf(picked);
    $('#menu-desc').textContent = t(`menu.desc.${picked}`);
    paintChips();
    for (const b of $('#stage-list').children) b.classList.toggle('on', b.dataset.stage === picked);
    paintParty();
  };
  const paintParty = () => {
    const P = $('#menu-party'); P.innerHTML = '';
    const all = [...combat.heroes.heroes].sort((x, y) => x.order - y.order);
    const heroes = TEAM[picked] ? TEAM[picked].map((id) => all.find((h) => h.id === id)).filter(Boolean) : all.slice(0, combat.heroes.common?.partySize ?? 3);
    for (const h of heroes) {
      const d = document.createElement('div'); d.className = 'mp';
      d.innerHTML = `<img alt="" draggable="false" src="assets/runtime/portraits/avatar_${h.id}.webp?v=${V}"><b>${t(h.nameKey)}</b><small>${t(h.lineage.beastKey)}</small>`;
      P.appendChild(d);
    }
  };
  // 關卡鈕只列目前這一區已製作的關卡；未解鎖的關卡顯示「未解鎖」且不可點。換區時重建
  const paintChips = () => {
    const z = zoneOf(picked); if (z === chipZone) return; chipZone = z;
    const box = $('#stage-list'); box.innerHTML = '';
    for (const id of stagesIn(z)) {
      const b = document.createElement('button'), ok = unlocked(id);
      b.type = 'button'; b.dataset.stage = id; b.disabled = !ok;
      b.innerHTML = `<b>${id}</b><span>${hasKey(`menu.stage.${id}`) ? t(`menu.stage.${id}`) : levels[id].title.split('・').pop()}</span>${ok ? '' : `<small>${t('menu.locked')}</small>`}`;
      b.addEventListener('click', () => { const d = Math.sign(STAGES.indexOf(id) - STAGES.indexOf(picked)); picked = id; paintBrief(d); });
      box.appendChild(b);
    }
  };
  // 進入某區的作戰簡報：預設選該區最後一個已解鎖的關卡
  const openZone = (z) => {
    const open = stagesIn(z).filter(unlocked); if (!open.length) return;
    if (zoneOf(picked) !== z || !unlocked(picked)) picked = open.at(-1);
    chipZone = 0; go('brief'); paintBrief();
  };
  const buildMenu = () => {
    if (!unlocked(picked)) picked = STAGES[0];
    chipZone = 0; go('brief'); paintBrief();
  };
  $('#menu-start').addEventListener('click', () => { if (unlocked(picked)) enterStage(picked); });
  onHorizontalSwipe($('#menu'), (dir) => {
    const open = stagesIn(zoneOf(picked)).filter(unlocked);
    const i = open.indexOf(picked) + dir;
    if (i < 0 || i >= open.length) { keyart.show(picked, dir); return; }
    picked = open[i]; audio.play('sfx_ui_tap'); paintBrief(dir);
  });
  $('#title-start').addEventListener('click', () => go('map'));
  $('#title-settings').addEventListener('click', () => game.hud.overlay(t('menu.settings'), '', [], buildSettings(game), { close: true }));
  $('#wm-gear').addEventListener('click', () => { audio.play('sfx_ui_tap'); game.hud.overlay(t('menu.settings'), '', [], buildSettings(game), { close: true }); });
  $('#wm-back').addEventListener('click', () => { audio.play('sfx_ui_tap'); go('title'); });
  $('#menu-back').addEventListener('click', () => go('map'));
  // 直接進關（評測、?stage=）時把選單層全部收起
  const startStage = game.startStage.bind(game);
  game.startStage = (...a) => { op.stop(); screens.title.hidden = true; worldmap.hide(); return startStage(...a); };
  game.menuScreen = () => screen;
  $('#menu-gear').addEventListener('click', () => {
    game.hud.overlay(t('menu.settings'), '', [], buildSettings(game), { close: true });
  });
  document.addEventListener('click', (e) => { if (e.target.closest('#menu button, #title button, #overlay button')) audio.play('sfx_ui_tap'); });
  document.body.addEventListener('menu', () => { if (game.pendingLangReload) { location.reload(); return; } buildMenu(); });
  $('#cutin').addEventListener('pointerdown', () => game.pres.skipCutIn());
  // 暫停：X 關閉（繼續）、「操作說明」點開才看、「回選單」要二次確認。
  $('#btn-help').addEventListener('click', () => {
    game.hud.overlay(t('pause.title'), '', [], buildSettings(game), { close: true });
    const acts = $('#overlay .ov-actions'), body = $('#ov-body');
    const mk = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = `jade-btn ${cls}`; b.innerHTML = '<span></span>'; b.firstChild.textContent = label; b.addEventListener('click', fn); return b; };
    const home = () => {
      const help = mk(t('pause.helpBtn'), 'secondary', () => { const on = !body.textContent; body.textContent = on ? t('pause.help') : ''; help.setAttribute('aria-expanded', String(on)); });
      help.setAttribute('aria-expanded', 'false');
      const menu = mk(t('btn.menu'), 'secondary', () => {
        body.textContent = t('pause.confirmMenu');
        acts.replaceChildren(mk(t('btn.menu'), 'primary', () => game.toMenu()), mk(t('btn.cancel'), 'secondary', () => { body.textContent = ''; home(); }));
      });
      acts.replaceChildren(help, menu);
    };
    home();
  });
  startEmbers($('#menu'), { reduce: () => game.reduceMotion });
  if (flags.autostart && levels[flags.autostart]) { screens.title.hidden = true; screens.brief.hidden = true; worldmap.hide(); } else go('title');
  $('#boot').remove();
  $('#grey-tag').hidden = !GREYBOX;
  if (flags.dev) { document.body.classList.add('dev-all'); installDev(game); $('#devbar').hidden = false; document.body.append($('#devbar')); $('#dev-toggle').addEventListener('click', () => { const p = $('#dev-panel'); p.hidden = !p.hidden; $('#dev-toggle').setAttribute('aria-expanded', String(!p.hidden)); }); $('#jump-boss').addEventListener('click', () => globalThis.__dev.jumpToBoss()); $('#kaiju-btn').addEventListener('click', () => globalThis.__dev.kaiju(1)); }
  if (flags.autostart && levels[flags.autostart]) game.startStage(flags.autostart, { briefing: !flags.dev });
  document.documentElement.dataset.ready = '1';
}

boot().catch((e) => { console.error(e); const b = $('#boot'); if (b) b.textContent = `${t('boot.failed')}${e.message}`; });
