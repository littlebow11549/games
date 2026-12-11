// 入口：讀旗標與資料，建立遊戲、選單、方向閘門與評測模式。版本字串只來自 js/version.js。
import { loadAll, browserFetchJson, STAGES } from './core/data.js';
import { Input } from './core/input.js';
import { Save } from './core/save.js';
import { Game } from './core/game.js';
import { installDev } from './core/dev.js';
import { OrientationGate, isHandheld } from './core/orientation.js';

const q = new URLSearchParams(location.search);
const flags = { dev: q.get('dev') === 'all', reduce: q.get('reduce') === '1', autostart: q.get('stage') };
const $ = (s) => document.querySelector(s);

async function boot() {
  const version = globalThis.EW.VERSION;
  const [{ combat, levels }] = [await loadAll(browserFetchJson(version))];
  const save = new Save(flags.dev);
  const input = new Input(document.body, $('#joy-zone'), $('#joy-base'), $('#joy-knob'));
  const game = new Game({ data: { combat }, levels, canvas: $('#view'), root: document.body, flags, input, save });
  globalThis.__game = flags.dev ? game : undefined;

  const gate = new OrientationGate($('#rotate'), () => ({ handheld: isHandheld(), landscape: innerWidth > innerHeight, phase: game.phase === 'combat' && !game.paused ? 'combat' : 'menu', helpOpen: false }));
  setInterval(() => { const b = gate.sync(); input.enabled = !b; }, 250);
  addEventListener('resize', () => gate.sync());

  const buildMenu = () => {
    const box = $('#stage-list'); box.innerHTML = '';
    for (const id of STAGES) {
      const lv = levels[id], b = document.createElement('button');
      const ok = save.isUnlocked(id, STAGES);
      b.dataset.stage = id; b.disabled = !ok;
      b.innerHTML = `<b>${id}</b><span>${lv.title}</span>${ok ? '' : '<small>未解鎖</small>'}`;
      b.addEventListener('click', () => game.startStage(id));
      box.appendChild(b);
    }
    $('#reduce').checked = save.data.settings.reduceMotion;
  };
  $('#reduce').addEventListener('change', (e) => { save.data.settings.reduceMotion = e.target.checked; save.flush(); });
  document.body.addEventListener('menu', buildMenu);
  $('#cutin').addEventListener('pointerdown', () => game.pres.skipCutIn());
  $('#btn-help').addEventListener('click', () => game.hud.overlay('暫停', '操作：左側拖曳移動；右側 普攻／閃避／技能／切換／合力。鍵盤：WASD、J、Space、K、Tab、L。', [['繼續', () => {}], ['回選單', () => game.toMenu()]]));
  buildMenu();
  $('#menu').hidden = !!(flags.autostart && levels[flags.autostart]);
  $('#boot').remove();
  if (flags.dev) { installDev(game); $('#devbar').hidden = false; $('#jump-boss').addEventListener('click', () => globalThis.__dev.jumpToBoss()); }
  if (flags.autostart && levels[flags.autostart]) game.startStage(flags.autostart, { briefing: !flags.dev });
  document.documentElement.dataset.ready = '1';
}

boot().catch((e) => { console.error(e); const b = $('#boot'); if (b) b.textContent = `載入失敗：${e.message}`; });
