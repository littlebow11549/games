// 漫畫分鏡 GUI（正式外觀；網址 ?ui=old 看回舊版）。只換外觀，不碰玩法；全部圖都到齊才套上，缺一張就維持原本外觀。
(function () {
  'use strict';
  if (/[?&]ui=old(&|$)/.test(location.search)) return;
  var VERSION = '20261226gui1';
  var DIR = 'assets/runtime/pic/ui/gui-v2/brave_guy_gui_';
  var NAMES = [
    'button_primary_normal', 'button_primary_pressed', 'button_primary_disabled', 'button_secondary_green_normal',
    'button_secondary_green_pressed', 'button_secondary_green_disabled', 'button_secondary_ivory_normal',
    'button_secondary_ivory_pressed', 'button_secondary_ivory_disabled', 'button_chip_normal', 'button_chip_pressed',
    'button_chip_disabled', 'dialogue_paper', 'dialogue_dark', 'nameplate_hero', 'nameplate_angel', 'nameplate_boss',
    'modal_panel', 'result_panel', 'result_stat_tile', 'result_fastest_panel', 'boss_nameplate', 'stage_card_locked',
    'stage_card_playable', 'stage_card_playable_pressed', 'stage_card_cleared', 'stage_card_cleared_pressed',
    'stage_card_boss', 'stage_card_boss_pressed', 'hero_card_selected', 'hero_card_selected_pressed',
    'hero_card_unselected', 'hero_card_unselected_pressed', 'meter_hp_frame', 'meter_hp_fill', 'meter_courage_frame',
    'meter_courage_fill', 'meter_guilt_frame', 'meter_guilt_fill', 'meter_boss_frame', 'meter_boss_fill',
    'glyph_resume', 'glyph_restart', 'glyph_home', 'glyph_locked', 'glyph_cleared', 'icon_down_normal',
    'hero_portrait_brave', 'joystick_brave_base', 'joystick_brave_knob', 'combat_brave_normal',
    'combat_brave_pressed', 'combat_brave_disabled', 'combat_brave_lock_on', 'combat_brave_transform_ready',
    'hero_portrait_angel', 'joystick_angel_base', 'joystick_angel_knob', 'combat_angel_normal',
    'combat_angel_pressed', 'combat_angel_disabled', 'combat_angel_lock_on', 'combat_angel_transform_ready',
    'hero_portrait_nightmare', 'joystick_nightmare_base', 'joystick_nightmare_knob', 'combat_nightmare_normal',
    'combat_nightmare_pressed', 'combat_nightmare_disabled', 'combat_nightmare_lock_on',
    'combat_nightmare_transform_ready', 'combat_palm_normal', 'combat_palm_pressed', 'combat_palm_disabled',
    'stage_thumb_1-4', 'stage_thumb_1-2', 'stage_thumb_3-1', 'stage_thumb_1-1', 'stage_thumb_3-2', 'stage_thumb_3-0',
    'stage_thumb_3-5', 'stage_thumb_1-3', 'stage_thumb_3-7', 'stage_thumb_3-4', 'stage_thumb_2-2', 'stage_thumb_3-3',
    'stage_thumb_2-1', 'stage_thumb_1-0', 'stage_thumb_4-1', 'stage_thumb_3-6',
  ];
  var root = document.documentElement;
  // AR-115 默契量表：?bond=new 才套用，認可後改成預設
  if (new URLSearchParams(location.search).get('bond') === 'new') {
    root.dataset.bond = 'new';
    NAMES.push('meter_bond_frame', 'meter_bond_fill', 'meter_bond_fill_full', 'meter_bond_track_mask');
  }

  function load(el, attr, src) {
    return new Promise(function (resolve, reject) { el.onload = resolve; el.onerror = reject; el[attr] = src; });
  }
  var waits = NAMES.map(function (name) {
    var src = new URL(DIR + name + '.webp?v=' + VERSION, document.baseURI).href;
    root.style.setProperty('--ui-' + name.replace(/_/g, '-'), 'url("' + src + '")');
    return load(new Image(), 'src', src);
  });
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  waits.push(load(link, 'href', 'css/ui-comic.css?v=20261228night2'));
  document.head.append(link);

  // 選關卡片的縮圖跟著原本的關號走，關卡清單本身不改。
  var stages = document.getElementById('ov-stages');
  function thumbs() {
    stages.querySelectorAll('.stage').forEach(function (card) {
      card.style.setProperty('--thumb', 'var(--ui-stage-thumb-' + card.querySelector('i').textContent.trim() + ')');
    });
  }
  new MutationObserver(thumbs).observe(stages, { childList: true });
  thumbs();

  Promise.all(waits).then(function () { root.dataset.ui = 'new'; }, function () { link.remove(); });
})();
