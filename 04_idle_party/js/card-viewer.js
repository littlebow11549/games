import {cardArt} from './card-art.js?v=20261215-R3.3';

export function openCardViewer(hero, trigger, {onClose, artwork, label = "完整角色原畫"} = {}) {
  if (!hero?.id || document.getElementById('card-viewer')) return;
  const owner = trigger.closest('dialog');
  const dialog = document.createElement('dialog');
  dialog.id = 'card-viewer';
  dialog.dataset.zoomed = 'false';
  dialog.setAttribute('aria-labelledby', 'card-viewer-title');
  dialog.innerHTML = '<header><div><small></small><h2 id="card-viewer-title"></h2></div>' +
    '<button type="button" data-art-close autofocus>關閉</button></header>' +
    '<div data-art-stage tabindex="0" role="region" aria-label="角色原畫"><img data-art-image draggable="false" alt=""></div>' +
    '<footer><span role="status"></span><button type="button" data-art-zoom aria-pressed="false">原始尺寸</button></footer>';
  dialog.querySelector('header small').textContent = hero.rarity;
  dialog.querySelector('h2').textContent = hero.name;
  const image = dialog.querySelector('[data-art-image]');
  const stage = dialog.querySelector('[data-art-stage]');
  const zoom = dialog.querySelector('[data-art-zoom]');
  const status = dialog.querySelector('[role="status"]');
  function alignFooter() {
    if (!dialog.open || !image.naturalWidth || !image.naturalHeight) return;
    const visibleWidth = dialog.dataset.zoomed === 'true'
      ? Math.min(stage.clientWidth,image.naturalWidth)
      : Math.min(stage.clientWidth,stage.clientHeight * image.naturalWidth / image.naturalHeight);
    if (visibleWidth > 0) dialog.style.setProperty('--art-visible-width',visibleWidth+'px');
  }
  const stageSize = new ResizeObserver(alignFooter);
  image.alt = hero.name + label;
  stage.setAttribute('aria-label', label);
  image.style.visibility = 'hidden';
  zoom.disabled = true;
  image.src = artwork ?? cardArt(hero.id);
  image.decode().then(() => {
    image.style.removeProperty('visibility');
    zoom.disabled = false;
    status.textContent = image.naturalWidth + ' × ' + image.naturalHeight + ' px';
    alignFooter();
  }, () => {
    status.textContent = '無法載入原畫';
  });
  zoom.addEventListener('click', () => {
    const enlarge = dialog.dataset.zoomed !== 'true';
    dialog.dataset.zoomed = String(enlarge);
    zoom.setAttribute('aria-pressed', String(enlarge));
    zoom.textContent = enlarge ? '適合視窗' : '原始尺寸';
    stage.scrollTo(enlarge ? (stage.scrollWidth - stage.clientWidth) / 2 : 0, 0);
    alignFooter();
  });
  let drag;
  stage.addEventListener('pointerdown', event => {
    if (dialog.dataset.zoomed !== 'true' || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = {x:event.clientX, y:event.clientY, left:stage.scrollLeft, top:stage.scrollTop};
    stage.setPointerCapture(event.pointerId);
    stage.dataset.dragging = 'true';
  });
  stage.addEventListener('pointermove', event => {
    if (drag) stage.scrollTo(drag.left + drag.x - event.clientX, drag.top + drag.y - event.clientY);
  });
  stage.addEventListener('lostpointercapture', () => {
    drag = null;
    delete stage.dataset.dragging;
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
    stageSize.disconnect();
    dialog.remove();
    if (!document.hidden && (!owner || owner.open)) {
      const target = trigger.isConnected ? trigger : owner?.querySelector('[data-view-art="' + CSS.escape(hero.id) + '"]');
      target?.focus({preventScroll:true});
    }
    onClose?.();
  }, {once:true});
  document.body.append(dialog);
  dialog.showModal();
  stageSize.observe(stage);
  alignFooter();
}
