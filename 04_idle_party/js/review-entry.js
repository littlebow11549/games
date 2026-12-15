// Match Endless War's five-second hold; the preview uses its existing separate save.
const url = new URL(location.href);
const entry = document.getElementById('entry-screen');
const stage = entry?.querySelector('.entry-stage');
const confirm = document.getElementById('review-confirm');
if (stage && confirm && url.searchParams.get('preview') !== '1' && url.searchParams.get('dev') !== 'all') {
  let down, timer;
  const onHome = () => entry.open && ['title','return'].includes(entry.dataset.mode);
  function stop() {
    clearTimeout(timer);
    down = null;
  }
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !onHome() ||
        event.target.closest('button,a,input,select,textarea,summary,[role="button"]')) return;
    stop();
    event.preventDefault();
    stage.setPointerCapture(event.pointerId);
    down = {id:event.pointerId,x:event.clientX,y:event.clientY};
    timer = setTimeout(() => {
      stop();
      if (document.hidden || !onHome() || document.querySelector('dialog[open]:not(#entry-screen)')) return;
      confirm.returnValue = '';
      confirm.showModal();
      confirm.querySelector('[autofocus]').focus({preventScroll:true});
    }, 5000);
  });
  stage.addEventListener('pointermove', event => {
    if (down?.id === event.pointerId && Math.hypot(event.clientX-down.x,event.clientY-down.y)>16) stop();
  });
  stage.addEventListener('contextmenu', event => {
    if (down || confirm.open) event.preventDefault();
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    stage.addEventListener(name,event=>{if(down?.id===event.pointerId)stop();});
  }
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  confirm.addEventListener('close', () => {
    if (confirm.returnValue !== 'enter') return;
    const next = new URL(location.pathname,location.origin);
    for (const key of ['lang','reduce']) if (url.searchParams.has(key)) next.searchParams.set(key,url.searchParams.get(key));
    next.searchParams.set('preview','1');
    location.assign(next.href);
  });
}
