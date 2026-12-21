import {cardArt} from './card-art.js?v=20261221-R5.1';

// Eye positions in each full illustration, measured from the top-left as percentages.
const focalPoints = {
  pot:[42,23], bear:[58,26], flag:[32,20], medic:[60,23], runner:[54,28],
  'runner-sr':[53,27], nilo:[48,24], neon:[52,21], yaocen:[60,25],
  kuroha:[50,30], queen:[51,29], frostbear:[63,21], selevna:[51,16],
  'reed-shield':[46,14], 'bell-port':[37,15], 'kite-shot':[41,18], 'moss-herb':[43,23],
  'rope-knot':[51,18], 'chalk-route':[38,16], 'tide-buckler':[49,11], 'kiln-gate':[55,16],
  'swift-shuttle':[38,17], 'wax-mender':[51,13], 'tea-steam':[57,14], 'hook-pilot':[30,12],
  'glass-chime':[39,16], 'forge-tortoise':[42,15], 'loom-guard':[54,16], 'flare-skater':[59,15],
  'rain-cantor':[52,13], 'moth-signal':[53,13], 'dawn-suture':[50,10], 'prism-trap':[44,12],
  'sky-bastion':[39,12], 'spring-crown':[44,17], 'eclipse-bell':[60,14]
};

export function portraitEyes(id) {
  return focalPoints[id] ?? [50,24];
}

export function openCardViewer(hero, trigger, {onClose, artwork, label = "角色立繪"} = {}) {
  if (!hero?.id || document.getElementById('card-viewer')) return;
  const owner = trigger.closest('dialog');
  const dialog = document.createElement('dialog');
  dialog.id = 'card-viewer';
  dialog.setAttribute('aria-labelledby', 'card-viewer-title');
  dialog.innerHTML = '<header><div><small></small><h2 id="card-viewer-title"></h2></div>' +
    '<button type="button" data-art-close autofocus>關閉</button></header>' +
    '<div data-art-stage tabindex="0" role="region" aria-label="角色原畫">' +
    '<img data-art-image hidden draggable="false" alt=""><p data-art-error role="status" hidden></p></div>';
  dialog.querySelector('header small').textContent = hero.rarity;
  dialog.querySelector('h2').textContent = hero.name;
  const image = dialog.querySelector('[data-art-image]');
  const stage = dialog.querySelector('[data-art-stage]');
  const error = dialog.querySelector('[data-art-error]');
  if (artwork) {
    image.setAttribute('data-art-sheet', '');
  } else {
    // Percent anchors track the crop on resize. Keep the queen's raised star in frame.
    const [x,y] = portraitEyes(hero.id);
    image.style.objectPosition = (hero.id === 'queen' ? 91 : x) + '% ' + (y < 19 ? 0 : y) + '%';
  }
  image.alt = hero.name + label;
  stage.setAttribute('aria-label', label);
  image.src = artwork ?? cardArt(hero.id);
  image.decode().then(() => {
    image.hidden = false;
  }, () => {
    error.hidden = false;
    error.textContent = '無法載入原畫';
  });

  const close = () => { if (dialog.open) dialog.close(); };
  const cleanup = new AbortController();
  const options = {signal:cleanup.signal};
  dialog.querySelector('[data-art-close]').onclick = close;
  owner?.addEventListener('close', close, options);
  window.addEventListener('pagehide', close, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); }, options);
  dialog.addEventListener('close', () => {
    cleanup.abort();
    dialog.remove();
    if (!document.hidden && (!owner || owner.open)) {
      const target = trigger.isConnected ? trigger : owner?.querySelector('[data-view-art="' + CSS.escape(hero.id) + '"]');
      target?.focus({preventScroll:true});
    }
    onClose?.();
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
}
