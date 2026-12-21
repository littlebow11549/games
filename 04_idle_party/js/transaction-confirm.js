// One modal is shared by all paid gameplay actions. This module never spends.
const number = value => Number(value).toLocaleString('zh-TW');
let pending = false;

export function confirmSpend({title, subject, outcome, cost, balance, currency, action, trigger, configure}) {
  const dialog = document.getElementById('transaction-confirm');
  if (pending || !dialog || dialog.open || !Number.isSafeInteger(cost) || cost < 0 ||
      !Number.isSafeInteger(balance) || balance < cost) return Promise.resolve(false);
  const set = (slot,value) => { dialog.querySelector('[data-confirm-'+slot+']').textContent = value; };
  set('title',title);
  set('subject',subject);
  set('outcome',outcome);
  set('cost',number(cost)+' '+currency);
  set('balance',number(balance-cost)+' '+currency);
  set('action',action);
  dialog.returnValue = '';
  pending = true;
  return new Promise(resolve => {
    const cleanup = new AbortController();
    const options = {signal:cleanup.signal};
    dialog.addEventListener('cancel',event => {event.preventDefault();dialog.close('cancel');},options);
    window.addEventListener('pagehide',() => {if(dialog.open)dialog.close('cancel');},options);
    dialog.addEventListener('close',() => {
      cleanup.abort();
      pending = false;
      const approved = dialog.returnValue === 'approve';
      if (trigger?.isConnected && !trigger.disabled) trigger.focus({preventScroll:true});
      resolve(approved);
    },options);
    try {
      configure?.(dialog,cleanup.signal);
      dialog.showModal();
      dialog.querySelector('[data-confirm-title]').focus({preventScroll:true});
    } catch {
      cleanup.abort();
      pending = false;
      resolve(false);
    }
  });
}
