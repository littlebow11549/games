// Android: the first tap in a game opened from the game centre puts the page in full screen.
// Browsers allow this only after a tap and leave full screen on every page change, so each game loads this file itself.
(function () {
  'use strict';
  var host = window;
  // A game that runs in a frame of its own page asks for the outer page; inside another site there is nothing to ask for.
  try { while (host.parent !== host) { host = host.parent; void host.document.body; } } catch (e) { return; }
  var page = host.document, need = document.currentScript && document.currentScript.dataset.from;
  if (!/Android/i.test(navigator.userAgent) || !page.fullscreenEnabled || (need && new URLSearchParams(host.location.search).get('from') !== need)) return;
  var stop = function () { document.removeEventListener('pointerup', tap, true); page.removeEventListener('fullscreenchange', stop); };
  function tap(e) {
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    // The tap serves the game first. Sharing or opening a window uses up its permission; the next tap is tried then.
    setTimeout(function () {
      if (page.fullscreenElement) return stop();
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      page.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(function () { /* the next tap tries again */ });
    }, 80);
  }
  document.addEventListener('pointerup', tap, true);
  // Once per visit: a player who leaves full screen is not sent back into it.
  page.addEventListener('fullscreenchange', stop);
})();
