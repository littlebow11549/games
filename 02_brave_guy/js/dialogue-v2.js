/* Approved formal default. Backward comparison: ?dialogue=old or ?ui=old. Visual only. */
(function(){
  if(new URLSearchParams(location.search).get('dialogue')==='old'||new URLSearchParams(location.search).get('ui')==='old')return;
  var names=["frame_story_hero", "frame_story_angel", "frame_story_enemy", "frame_story_guest", "frame_narration", "nameplate_hero", "nameplate_angel", "nameplate_enemy", "nameplate_guest", "nameplate_system", "bubble_hero", "bubble_angel", "bubble_guest", "bubble_enemy", "bubble_nightmare", "bubble_brave_support", "bubble_scared", "bubble_menu", "bubble_hint", "bubble_urgency", "tail_hero", "tail_angel", "tail_guest", "tail_enemy", "tail_system", "tail_neutral", "tail_danger", "impact_burst", "panel_pause", "panel_result_win", "panel_result_lose", "panel_roster", "panel_unlock", "panel_secret", "panel_restart", "panel_reset", "panel_orientation", "header_system", "header_hero", "header_angel", "header_defeat", "header_danger", "header_guest", "tile_hero", "tile_system", "tile_danger"];
  names.push("brave_guy_gui_item_card_v1");
  var base='assets/runtime/pic/ui/dialogue-v2/';
  var root=document.documentElement;
  // Avoid leaking a load failure into the game's boot error handler. Fetch failures
  // leave the original styles untouched. Apply only after every component and CSS exists.
  var sheet='css/dialogue-v2.css?v=20261228dlg7formal';
  Promise.all(names.map(function(n){return fetch(base+n+'.png').then(function(r){if(!r.ok)throw Error(n);return r.blob();}).then(function(blob){return new Promise(function(resolve,reject){var image=new Image();image.onload=resolve;image.onerror=reject;image.src=base+n+'.png';});});}).concat(fetch(sheet).then(function(r){if(!r.ok)throw Error('style');return r.text();}))).then(function(){
    // Wait for normal AR-078 artwork and document, then activate independently of game state.
    var start=Date.now(),timer=setInterval(function(){
      if(root.dataset.ui==='new'){
        clearInterval(timer);var link=document.createElement('link');link.rel='stylesheet';link.href=sheet;
        link.onload=function(){root.dataset.dialogueV2='true';};link.onerror=function(){link.remove();};document.head.append(link);
      }else if(Date.now()-start>30000)clearInterval(timer);
    },100);
  }).catch(function(){/* unchanged original visuals */});
})();
