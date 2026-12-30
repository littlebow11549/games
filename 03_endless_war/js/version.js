// 《無盡之戰》?v= 的唯一來源（全專案只有這裡出現版本字串）。
// index.html 以一般 <script> 載入本檔（不帶 ?v=）。本檔寫入 import map、樣式表與入口模組，
// 全部使用同一個版本鍵；各模組之間的 import 一律寫不帶 ?v= 的相對路徑，由 import map 補上。
// 新增或刪除 js 檔時必須同步更新 MODULES；tools/tests/version.test.mjs 會比對磁碟上的檔案。
(function (g) {
  const VERSION = '20261230r38';
  const MODULES = [
    'world/prop-detail.js', 'world/scene-carving.js', 'world/hero-detail.js', 'world/beast-detail.js', 'world/beast-relief.js', 'world/far-relief.js',
    'world/cinematic.js', 'world/rig-policy.js', 'world/hero-bind4.js', 'world/tripo4-weights.js', 'world/rig4-weights.js', 'world/hero-pose.js', 'world/pose-transition.js', 'combat/tidal-surge.js', 'kaiju/duel-review.js', 'ui/art-audit.js', 'world/scene-audit.js', 'world/scene-trim.js', 'world/ar107-atmosphere.js', 'world/ar107-materials-v2.js', 'world/tripo4.js', 'world/ar112.js', 'world/relic-art.js', 'world/ar112-gait.js', 'world/four.js', 'world/four-mini.js', 'world/four-paoxiao.js', 'world/four-kui.js', 'world/four-dijiang.js',
    'main.js', 'ui/hex.js',
    'combat/review-fx.js', 'combat/target-lock.js', 'ui/minimap.js', 'ui/quick-pass.js', 'ui/review.js', 'ui/guide.js', 'ui/mirror.js', 'ui/mirror-film.js', 'ui/ending.js', 'ui/ultimate.js',
    'core/preload.js', 'core/config.js', 'core/assets.js', 'core/data.js', 'core/save.js', 'core/team.js', 'ui/team-picker.js', 'core/i18n.js', 'core/audio.js', 'core/footfalls.js', 'core/orientation.js', 'core/camera.js', 'core/input.js', 'core/dev.js', 'core/game.js',
    'world/review-scenery.js', 'world/maze-surfaces.js', 'world/mirror-depths.js', 'world/mirror-fragments.js', 'world/mirror-bell.js', 'world/tides.js', 'world/storm.js', 'world/storm-city.js', 'world/storm-props.js', 'world/storm-models.js', 'world/storm-surfaces.js', 'world/storm-sky.js', 'world/storm-hazards.js', 'world/tower.js', 'world/tower-art.js', 'world/tower-surfaces.js', 'world/mine.js', 'world/mine-art.js', 'world/mine-surfaces.js', 'world/hunter-mech.js', 'world/forge.js', 'world/forge-art.js', 'world/forge-surfaces.js', 'world/forge-beasts.js', 'world/sky.js', 'world/eye.js', 'world/rings.js', 'world/rings-art.js', 'world/ring-surfaces.js', 'world/ring-beasts.js', 'world/zhulong-studio.js', 'world/eye-art.js', 'world/eye-surfaces.js', 'world/tide-art.js', 'world/tide-surface.js', 'world/terrain-art.js', 'world/kunlun-finish.js', 'world/terrace-detail.js', 'world/studio-light.js', 'world/master-district.js', 'world/master-industry.js', 'world/zhulong-master.js', 'world/kunlun-master.js', 'world/atelier-district.js', 'world/atelier-industry.js', 'world/kunlun-atelier.js', 'world/zhulong-atelier.js', 'world/studio-district.js', 'world/terrain-maps.js', 'world/district.js', 'world/tide-ruins.js', 'world/dungeon.js', 'world/city-layer.js', 'world/city-props.js', 'world/contact-shadows.js', 'world/greybox.js', 'world/stage11-art.js', 'world/pickup-art.js', 'world/cast-motion.js', 'world/xiangliu-motion.js', 'world/zhuyan-maze-art.js', 'world/hero-spear.js', 'world/rock-rig.js',
    'combat/miracle-circle.js', 'ui/skill-palette.js', 'combat/spirit-effects.js', 'combat/screen-light.js', 'combat/team-motion.js', 'combat/contact.js', 'combat/shapes.js', 'combat/tele-art.js', 'combat/enemy-art.js', 'combat/ground-art.js', 'combat/number-art.js', 'combat/fx.js', 'combat/proj.js', 'combat/difficulty.js', 'combat/blessings.js', 'combat/bless-fx.js', 'combat/overdrive.js', 'combat/foes.js', 'combat/party.js', 'combat/beast-form.js', 'combat/rock-guard.js', 'combat/stage.js', 'combat/ink-fx.js', 'combat/ink-arts.js',
    'kaiju/intro.js', 'kaiju/leave.js', 'kaiju/move-film.js', 'kaiju/move-art.js', 'kaiju/attack-fx.js', 'kaiju/ink-stage.js', 'kaiju/attack-fx-assets.js', 'kaiju/rules.js', 'kaiju/arena-art.js', 'kaiju/clash-art.js', 'kaiju/view.js', 'kaiju/duel-art.js', 'kaiju/model.js', 'kaiju/city.js', 'kaiju/stage.js', 'kaiju/index.js',
    'ui/limiter.js', 'ui/story.js', 'ui/story-speed.js', 'ui/harbour.js', 'ui/embers.js', 'ui/title-fire.js', 'ui/worldmap.js', 'ui/stage-keyart.js', 'ui/presentation.js', 'ui/strike.js', 'ui/impact-glyphs.js', 'ui/impact-letter.js', 'ui/settings.js', 'ui/hud.js', 'ui/storm-gauge.js', 'ui/foe-overlays.js',
  ];
  // CSS 用的貼圖（url() 本身不能接版本字串，所以由這裡產生帶 ?v= 的自訂屬性）。換檔時檔名不變、版本字串一改就重抓。
  const ART_CSS = {
    'hud-glyph-sheet': 'icons/hud_glyphs_v3',
    'ui-action': 'ui/ui_hud_action_normal', 'ui-action-pressed': 'ui/ui_hud_action_pressed', 'ui-action-disabled': 'ui/ui_hud_action_disabled', 'ui-action-cooldown': 'ui/ui_hud_action_cooldown',
    'ui-toggle-on': 'ui/ui_common_toggle_on', 'ui-toggle-off': 'ui/ui_common_toggle_off', 'ui-hp-fill': 'ui/ui_hud_hp_meter_fill', 'ui-meter-frame': 'ui/ui_hud_resonance_meter_frame',
    'ui-meter-fill': 'ui/ui_hud_resonance_meter_fill', 'ui-close': 'ui/ui_common_close', 'ui-back': 'ui/ui_common_back',
    'fx-spark': 'fx/fx_manga_hit_spark',
  };
  g.EW = { VERSION, MODULES, ART_CSS, THREE_REV: 'r170' };
  if (typeof document === 'undefined') return;
  const here = new URL(document.currentScript.src);
  const jsBase = new URL('./', here);
  const root = new URL('../', jsBase);
  const imports = { three: new URL(`vendor/three/three.module.min.js?v=${VERSION}`, root).href };
  for (const m of MODULES) { const u = new URL(m, jsBase).href; imports[u] = `${u}?v=${VERSION}`; }
  document.write(`<script type="importmap">${JSON.stringify({ imports })}<\/script>`);
  document.write(`<style id="art-vars">:root{${Object.entries(ART_CSS).map(([k, v]) => `--${k}:url("${new URL(`assets/runtime/pic/${v}.png`, root).href}?v=${VERSION}")`).join(';')}}</style>`);
  document.write(`<link rel="stylesheet" href="${new URL('css/game.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/target-lock.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/minimap.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/quick-pass.css', root).href}?v=${VERSION}">`);
  if (new URLSearchParams(location.search).get('quickpass') === '1' || new URLSearchParams(location.search).get('dev') === 'all') {
    document.write(`<link rel="stylesheet" href="${new URL('css/typography.css', root).href}?v=${VERSION}">`);
    document.write(`<link rel="stylesheet" href="${new URL('css/duel.css', root).href}?v=${VERSION}">`);
  }
  document.write(`<link rel="stylesheet" href="${new URL('css/cinematic-ui.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/arena.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/settings.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/ui-panels-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/ui-surfaces-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/hero-skills-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/bond-meter-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/cooldowns-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/upper-hud-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/storm-front.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/pad-angle-f3.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/blessings.css', root).href}?v=${VERSION}">`);
  document.write('<link rel="stylesheet" href="'+new URL('css/hex.css',root).href+'?v='+VERSION+'">');
  document.write(`<link rel="stylesheet" href="${new URL('css/expedition.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="stylesheet" href="${new URL('css/team-picker.css', root).href}?v=${VERSION}">`);
  document.write(`<link rel="modulepreload" href="${imports[new URL('main.js', jsBase).href]}">`);
  document.write(`<script type="module">import(${JSON.stringify(new URL('main.js', jsBase).href)});<\/script>`);
})(globalThis);
