// 29g-1. Match Brave Guy's intentional hold, leaving the title's review gesture alone.
import {confirmSpend} from './transaction-confirm.js?v=20261231-R6.8-monsters1';
import {PIONEER_REFILL} from './season.js?v=20261231-R6.8-monsters1';

export function mountPioneerHold(session,inGame,notice) {
  let press, timer, busy=false;
  const available=()=>!busy && inGame() && session.canRefill() &&
    !document.documentElement.hasAttribute('data-portrait-locked') && !document.querySelector('dialog[open]');
  function cancel() {
    clearTimeout(timer);
    press=null;
  }
  async function open() {
    cancel();
    if (!available()) return;
    busy=true;
    try {
      const balance=session.snapshot().stones;
      const approved=await confirmSpend({
        title:'補充星石', subject:'測試帳號專用', outcome:'目前持有 '+balance.toLocaleString('zh-TW')+' 星石',
        cost:0,credit:PIONEER_REFILL,balance,currency:'星石',action:'確認補充',
        configure(dialog,signal) {
          dialog.classList.add('pioneer-refill');
          signal.addEventListener('abort',()=>dialog.classList.remove('pioneer-refill'));
          const dismiss=()=>{if(document.hidden && dialog.open)dialog.close('cancel');};
          document.addEventListener('visibilitychange',dismiss,{signal});
        }
      });
      if (!approved || !inGame()) return;
      notice('正在確認星石餘額…');
      notice(await session.refill(balance) ? '已補充 '+PIONEER_REFILL.toLocaleString('zh-TW')+' 星石' :
        '未能確認補充，請連線後核對餘額。');
    } finally {
      busy=false;
    }
  }
  window.addEventListener('pointerdown',event=>{
    cancel();
    if (!event.isPrimary || event.button!==0 ||
        event.target.closest('button,a,input,textarea,select,summary,dialog,[role="button"],[contenteditable]') ||
        !available()) return;
    press={id:event.pointerId,x:event.clientX,y:event.clientY};
    timer=setTimeout(open,5000);
  },true);
  window.addEventListener('pointermove',event=>{
    if (press && event.pointerId===press.id &&
        Math.hypot(event.clientX-press.x,event.clientY-press.y)>16) cancel();
  },true);
  for (const name of ['pointerup','pointercancel','lostpointercapture','pagehide']) window.addEventListener(name,cancel,true);
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('contextmenu',event=>{if(press)event.preventDefault();},true);
}
