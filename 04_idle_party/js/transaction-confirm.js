// One modal is shared by all paid gameplay actions. This module never spends.
const number = value => Number(value).toLocaleString('zh-TW');
let pending = false;

export function confirmSpend({title, subject, outcome, cost, balance, currency, action, trigger, configure, credit=0}) {
  const dialog = document.getElementById('transaction-confirm');
  if (pending || !dialog || dialog.open || !Number.isSafeInteger(cost) || cost < 0 ||
      !Number.isSafeInteger(balance) || balance < cost || !Number.isSafeInteger(credit) || credit < 0 ||
      !Number.isSafeInteger(balance-cost+credit)) return Promise.resolve(false);
  const set = (slot,value) => { dialog.querySelector('[data-confirm-'+slot+']').textContent = value; };
  set('title',title);
  set('subject',subject);
  set('outcome',outcome);
  set('cost',(credit?'+'+number(credit):number(cost))+' '+currency);
  set('balance',number(balance-cost+credit)+' '+currency);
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
      if (credit) {
        const labels=dialog.querySelectorAll('.ds-confirm-quote dt');
        const original=Array.from(labels,label=>label.textContent);
        labels[0].textContent='本次補充';
        labels[1].textContent='補充後餘額';
        cleanup.signal.addEventListener('abort',()=>labels.forEach((label,i)=>label.textContent=original[i]));
      }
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
