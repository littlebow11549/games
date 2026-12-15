import {canPlaceMember, ROSTER} from './model.js?v=20261215-retreat-portrait1';

// Keep touch scrolling native until a deliberate long press picks a member up.
export function mountPartyDrag(panel, snapshot, place) {
  let drag=null, suppressClick=false;
  function clear() {
    if (!drag) return;
    clearTimeout(drag.timer);
    drag.ghost?.remove();
    drag.source.classList.remove('party-picked');
    panel.classList.remove('party-dragging');
    for (const seat of panel.querySelectorAll('[data-drop-ready],[data-drop-over]')) {
      delete seat.dataset.dropReady;
      delete seat.dataset.dropOver;
    }
    drag=null;
  }
  function start(source, x, y, pointer) {
    clear();
    suppressClick=false;
    if (!source || !panel.open || panel.dataset.screen!=='roster') return;
    const state=snapshot(), id=source.dataset.member;
    if (!state.party.some((_,i)=>canPlaceMember(state,id,i))) return;
    drag={source,id,x,y,pointer,partyIds:state.party.map(h=>h.id)};
  }
  function move(x,y) {
    if (!drag?.ghost) return;
    const scale = panel.getBoundingClientRect().width / panel.offsetWidth;
    drag.ghost.style.left = x / scale + 'px';
    drag.ghost.style.top = y / scale + 'px';
    const current=document.elementFromPoint(x,y)?.closest('[data-drop-ready]');
    for (const seat of panel.querySelectorAll('[data-drop-over]')) delete seat.dataset.dropOver;
    if (current && panel.contains(current)) current.dataset.dropOver='';
  }
  function lift() {
    if (!drag?.source.isConnected || !panel.open) {clear();return;}
    const state=snapshot();
    const seats=[...panel.querySelectorAll('[data-slot-select]')]
      .filter(seat=>canPlaceMember(state,drag.id,Number(seat.dataset.slotSelect)));
    if (!seats.length) {clear();return;}
    for (const seat of seats) seat.dataset.dropReady='';
    const ghost=document.createElement('div');
    ghost.className='party-drag-token';
    ghost.setAttribute('aria-hidden','true');
    const portrait=drag.source.querySelector('img').cloneNode();
    portrait.alt='';
    ghost.append(portrait,ROSTER.find(h=>h.id===drag.id).name);
    drag.ghost=ghost;
    drag.source.classList.add('party-picked');
    panel.classList.add('party-dragging');
    panel.append(ghost);
    move(drag.x,drag.y);
  }
  function finish(x,y) {
    if (!drag?.ghost) {clear();return;}
    const drop=document.elementFromPoint(x,y)?.closest('[data-slot-select]');
    const {id,source,partyIds}=drag;
    const slot=drop && panel.contains(drop) ? Number(drop.dataset.slotSelect) : -1;
    const allowed=source.isConnected && canPlaceMember(snapshot(),id,slot);
    suppressClick=true;
    clear();
    if (allowed) place({id,slot,partyIds});
  }
  panel.addEventListener('pointerdown',event=>{
    if (event.pointerType==='touch' || !event.isPrimary || event.button!==0) return;
    start(event.target.closest('[data-member]'),event.clientX,event.clientY,event.pointerId);
  });
  window.addEventListener('pointermove',event=>{
    if (!drag || drag.pointer!==event.pointerId) return;
    if (!drag.ghost && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>=6) lift();
    if (drag?.ghost) {event.preventDefault();move(event.clientX,event.clientY);}
  });
  window.addEventListener('pointerup',event=>{
    if (drag?.pointer===event.pointerId) finish(event.clientX,event.clientY);
  });
  window.addEventListener('pointercancel',event=>{
    if (drag?.pointer===event.pointerId) clear();
  });
  panel.addEventListener('touchstart',event=>{
    if (event.touches.length!==1) {clear();return;}
    const t=event.touches[0];
    start(event.target.closest('[data-member]'),t.clientX,t.clientY,'touch');
    if (drag) drag.timer=setTimeout(lift,240);
  },{passive:true});
  panel.addEventListener('touchmove',event=>{
    if (drag?.pointer!=='touch') return;
    const t=event.touches[0];
    if (event.touches.length!==1 || !event.cancelable) {clear();return;}
    if (!drag.ghost) {
      if (Math.hypot(t.clientX-drag.x,t.clientY-drag.y)>8) clear();
      return;
    }
    event.preventDefault();
    move(t.clientX,t.clientY);
  },{passive:false});
  panel.addEventListener('touchend',event=>{
    if (drag?.pointer!=='touch') return;
    if (drag.ghost) event.preventDefault();
    const t=event.changedTouches[0];
    finish(t.clientX,t.clientY);
  },{passive:false});
  panel.addEventListener('touchcancel',clear);
  panel.addEventListener('contextmenu',event=>{if(drag)event.preventDefault();});
  panel.addEventListener('dragstart',event=>{if(event.target.closest('[data-member]'))event.preventDefault();});
  panel.addEventListener('click',event=>{
    if (!suppressClick || !event.detail) return;
    suppressClick=false;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  panel.addEventListener('keydown',event=>{
    if (event.key==='Escape' && drag?.ghost) {event.preventDefault();clear();}
  });
  panel.addEventListener('close',clear);
  window.addEventListener('blur',clear);
}
