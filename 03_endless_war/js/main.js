// 入口：讀旗標與資料，建立遊戲、選單、方向閘門與評測模式。版本字串只來自 js/version.js。
import { loadAll, browserFetchJson, STAGES } from './core/data.js';
import { Input } from './core/input.js';
import { Save } from './core/save.js';
import { Game } from './core/game.js';
import { installDev } from './core/dev.js';
import { OrientationGate, isHandheld } from './core/orientation.js';
import { loadLang, applyDom, t } from './core/i18n.js';
import { GameAudio } from './core/audio.js';
import { buildSettings } from './ui/settings.js';
import { playStory, showLoading, STORY_FLOW } from './ui/story.js';

const q = new URLSearchParams(location.search);
const flags = { dev: q.get('dev') === 'all', reduce: q.get('reduce') === '1', autostart: q.get('stage') };
const $ = (s) => document.querySelector(s);

async function boot() {
  const version = globalThis.EW.VERSION;
  const fetchJson = browserFetchJson(version);
  const [{ combat, levels, audio: catalog }] = [await loadAll(fetchJson), await loadLang(fetchJson)];
  applyDom(document);
  const save = new Save(flags.dev);
  const audio = new GameAudio({ catalog, settings: save.data.settings });
  audio.bindUnlock(); audio.bindVisibility(); audio.music('bgm_title');
  const input = new Input(document.body, $('#joy-zone'), $('#joy-base'), $('#joy-knob'));
  const game = new Game({ data: { combat }, levels, canvas: $('#view'), root: document.body, flags, input, save, audio });
  globalThis.__game = flags.dev ? game : undefined;

  const gate = new OrientationGate($('#rotate'), () => ({ handheld: isHandheld(), landscape: innerWidth > innerHeight, phase: game.kaijuOn || game.phase === 'combat' && (!game.paused || game.blessingOpen) ? 'combat' : 'menu', helpOpen: false }));
  setInterval(() => { const b = gate.sync(); input.enabled = !b; }, 250);
  addEventListener('resize', () => gate.sync());

  const root = document.body, V = encodeURIComponent(version);
  $('#menu').style.setProperty('--menu-bg', `url(${new URL(`assets/runtime/bg/bg_title.webp?v=${V}`, location.href).href})`);
  $('#menu .logo').src = `assets/runtime/ui/ui_logo_title.webp?v=${V}`;
  let entering = false;
  // 選單進關：劇情卡（有的話）→ 載入畫面 → 開始。評測模式一樣會播，可跳過。
  const enterStage = async (id) => {
    if (entering) return; entering = true;
    try {
      if (STORY_FLOW[id]) await playStory(root, STORY_FLOW[id], { reduce: game.reduceMotion });
      await showLoading(root, () => game.startStage(id), { minMs: game.reduceMotion ? 300 : 700 });
    } finally { entering = false; }
  };
  game.enterStage = enterStage;
  const buildMenu = () => {
    const box = $('#stage-list'); box.innerHTML = '';
    for (const id of STAGES) {
      const lv = levels[id], b = document.createElement('button');
      const ok = save.isUnlocked(id, STAGES);
      b.dataset.stage = id; b.disabled = !ok;
      b.innerHTML = `<b>${id}</b><span>${lv.title}</span>${ok ? '' : `<small>${t('menu.locked')}</small>`}`;
      b.addEventListener('click', () => enterStage(id));
      box.appendChild(b);
    }
    const st = $('#settings'); st.innerHTML = ''; st.appendChild(buildSettings(game));
  };
  document.addEventListener('click', (e) => { if (e.target.closest('#menu button, #overlay button')) audio.play('sfx_ui_tap'); });
  document.body.addEventListener('menu', buildMenu);
  $('#cutin').addEventListener('pointerdown', () => game.pres.skipCutIn());
  $('#btn-help').addEventListener('click', () => {
    game.hud.overlay(t('pause.title'), t('pause.help'), [[t('btn.resume'), () => {}], [t('btn.menu'), () => game.toMenu()]], buildSettings(game));
    const card = $('#overlay .ov-card'), x = document.createElement('button');
    x.type = 'button'; x.className = 'ov-close'; x.setAttribute('aria-label', t('btn.resume')); x.addEventListener('click', () => game.hud.closeOverlay());
    card.appendChild(x); card.querySelectorAll('.ov-actions button')[1]?.classList.add('ic-back');
  });
  buildMenu();
  $('#menu').hidden = !!(flags.autostart && levels[flags.autostart]);
  $('#boot').remove();
  if (flags.dev) { installDev(game); $('#devbar').hidden = false; document.body.append($('#devbar')); $('#jump-boss').addEventListener('click', () => globalThis.__dev.jumpToBoss()); $('#kaiju-btn').addEventListener('click', () => globalThis.__dev.kaiju(1)); }
  if (flags.autostart && levels[flags.autostart]) game.startStage(flags.autostart, { briefing: !flags.dev });
  document.documentElement.dataset.ready = '1';
}

boot().catch((e) => { console.error(e); const b = $('#boot'); if (b) b.textContent = `${t('boot.failed')}${e.message}`; });
