import {archiveDeviceMemory} from './device-service.js?v=20261231-R6.8-monsters1';

export function mountMemoryReset(session,identity) {
  const byId = id => document.getElementById(id);
  const dialog = byId('memory-reset-dialog');
  const trigger = byId('open-memory-reset');
  const next = byId('memory-reset-next');
  const confirm = byId('memory-reset-confirm');
  const cancel = byId('memory-reset-cancel');
  const description = byId('memory-reset-description');
  const status = byId('memory-reset-status');
  let sending = false;
  const successKey = 'idle_party.memory-reset-notice';
  try {
    if (sessionStorage.getItem(successKey) === identity.publicUid) {
      const notice = byId('entry-memory-reset-status');
      notice.hidden = false;
      notice.textContent = '記憶已洗掉。使用原遊玩編號開始新旅途。';
      sessionStorage.removeItem(successKey);
    }
  } catch {}
  byId('memory-reset-uid').textContent = identity.publicUid;
  trigger.hidden = false;

  function showStep(final, recovering=false) {
    byId('memory-reset-title').textContent = final ? '確定要重新開始嗎？' : '洗掉記憶';
    description.textContent = final
      ? '確認後，伺服器會先封存目前進度一個月，再讓你以同一編號從霧嶺古道重新出發。遊戲內無法自行還原。'
      : '將清除這次旅途的地圖進度、角色養成、裝備、星石、里程券、招募與領獎紀錄。';
    next.hidden = final;
    confirm.hidden = !final;
    confirm.textContent = recovering ? '重試封存與清除' : '確認洗掉記憶';
    cancel.textContent = recovering ? '保留進度，繼續玩' : '取消';
    status.textContent = recovering ? '上次操作尚未完成，本機進度仍保留。' : '';
    if (!dialog.open) dialog.showModal();
    cancel.focus({preventScroll:true});
  }
  function dismiss() {
    if (sending) return;
    if (session.memoryStatus().pending) {
      if (!session.memoryStatus().owner) { dialog.close(); return; }
      try { session.cancelMemoryArchive(); }
      catch (error) { status.textContent=error.message; return; }
    }
    dialog.close();
  }
  trigger.addEventListener('click',()=>showStep(session.memoryStatus().pending,session.memoryStatus().pending));
  next.addEventListener('click',()=>showStep(true));
  cancel.addEventListener('click',dismiss);
  dialog.addEventListener('cancel',event=>{event.preventDefault(); dismiss();});
  confirm.addEventListener('click',async()=>{
    if (sending) return;
    sending = true;
    cancel.disabled = confirm.disabled = true;
    status.textContent = '正在封存目前進度…';
    try {
      const record = await session.prepareMemoryArchive();
      const receipt = await archiveDeviceMemory(identity,record);
      await session.finishMemoryArchive(receipt.request_id);
      try { sessionStorage.setItem(successKey,identity.publicUid); } catch {}
      const url = new URL(location.href);
      url.searchParams.delete('screen');
      location.replace(url.href);
    } catch (error) {
      let message = error.message;
      if (error instanceof TypeError || ['TimeoutError','AbortError'].includes(error.name)) message = '無法連線至記憶封存服務。';
      if (error.name==='QuotaExceededError') message = '此瀏覽器的可用空間不足，無法完成存檔。';
      status.textContent = message + (error.archiveFinal ? ' 本機進度仍保留，可以繼續遊玩。' : ' 本機進度仍保留。可以重試或繼續遊玩。');
      confirm.hidden=Boolean(error.archiveFinal);
      confirm.textContent = '重試封存與清除';
      cancel.textContent = '保留進度，繼續玩';
      sending = false;
      cancel.disabled = confirm.disabled = false;
      cancel.focus();
    }
  });
  function recover() {
    const current = session.memoryStatus();
    if (current.owner && current.pending && !dialog.open) showStep(true,true);
  }
  window.addEventListener('journey-memory-recovery',recover);
  recover();
}
