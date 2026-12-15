// Keep browser zoom gestures out of game input. A full-size illustration uses its own scroll area.
(() => {
  const capture = {capture: true, passive: false};
  const cancel = event => event.preventDefault();
  document.addEventListener('contextmenu', cancel, capture);
  document.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) cancel(event);
  }, capture);

  const zoomKeys = new Set(['=', '+', '-', '_', '0', 'Add', 'Subtract']);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && zoomKeys.has(event.key)) cancel(event);
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) cancel(event);
  }, capture);

  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(name, cancel, capture);
  }
  const cancelPinch = event => {
    if (event.touches.length > 1) cancel(event);
  };
  document.addEventListener('touchstart', cancelPinch, capture);
  document.addEventListener('touchmove', cancelPinch, capture);
})();
