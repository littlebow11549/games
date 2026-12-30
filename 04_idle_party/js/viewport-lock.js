// Keep browser zoom gestures out of game input. A full-size illustration uses its own scroll area.
(() => {
  const capture = {capture: true, passive: false};
  const cancel = event => event.preventDefault();
  const editing = target => {
    const element = target instanceof Element ? target : target?.parentElement;
    return element?.isContentEditable || element?.closest('input, textarea, select');
  };
  for (const name of ['selectstart', 'contextmenu']) {
    document.addEventListener(name, event => {
      if (!editing(event.target)) cancel(event);
    }, capture);
  }
  document.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) cancel(event);
  }, capture);

  const zoomKeys = new Set(['=', '+', '-', '_', '0', 'Add', 'Subtract']);
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && zoomKeys.has(event.key)) cancel(event);
    if (!editing(event.target) && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) cancel(event);
  }, capture);

  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(name, cancel, capture);
  }
  const cancelPinch = event => {
    if (event.touches.length > 1) cancel(event);
  };
  document.addEventListener('touchstart', cancelPinch, capture);
  document.addEventListener('touchmove', cancelPinch, capture);

  function mountPortraitGate() {
    const gate = document.getElementById('portrait-lock');
    if (!gate) return;
    const root = document.documentElement;
    const touch = matchMedia('(pointer: coarse)');
    const landscape = matchMedia('(orientation: landscape)');
    const isTouchDevice = () => touch.matches || navigator.userAgentData?.mobile === true ||
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isLandscape = () => typeof window.orientation === 'number'
      ? Math.abs(window.orientation) === 90 : landscape.matches;
    let blocked=false, previousFocus=null;
    function lock(forceFront=false) {
      const next=gate.isConnected && isTouchDevice() && isLandscape();
      const changed=next!==blocked;
      if(next){
        if(changed)previousFocus=document.activeElement;
        root.setAttribute('data-portrait-locked','');
        if(forceFront && gate.open)gate.close();
        if(!gate.open)gate.showModal();
      }else{
        root.removeAttribute('data-portrait-locked');
        if(gate.open)gate.close();
        if(changed&&previousFocus?.isConnected&&!previousFocus.closest('[hidden]'))previousFocus.focus({preventScroll:true});
      }
      blocked=next;
      if(changed)document.dispatchEvent(new Event('portraitlockchange'));
    }
    gate.addEventListener('cancel',cancel);
    // Another dialog may open during load; make the portrait gate the top modal.
    new MutationObserver(records=>{
      lock(records.some(({type,target})=>type==='attributes' && target!==gate &&
        target instanceof HTMLDialogElement && target.open));
    }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
    for(const query of [touch,landscape]) query.addEventListener?.('change',()=>lock());
    window.addEventListener('resize',()=>lock());
    window.addEventListener('orientationchange',()=>lock());
    screen.orientation?.addEventListener('change',()=>lock());
    lock();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountPortraitGate,{once:true});
  else mountPortraitGate();
})();
