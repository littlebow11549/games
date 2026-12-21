import {cardArt} from './card-art.js?v=20261221-R5.1';

export function openCardViewer(hero, trigger, {onClose, artwork, label = "完整角色原畫"} = {}) {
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
