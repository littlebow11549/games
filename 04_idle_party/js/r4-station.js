import {r4Request} from './r4-account-api.js?v=20261231-R6.8-monsters1';
import {flushAccountBeforePairing} from './cloud-save.js?v=20261231-R6.8-monsters1';

export function mountR4Station(identity) {
  const el = id => document.getElementById(id);
  const section = el('account-station'), menu = el('station-menu'), panel = el('panel');
  const issue = el('issue-pair-code'), takeover = el('account-takeover'), value = el('pair-code-value');
  const status = el('pair-code-status'), receipt = el('pair-code-receipt');
  let writer = identity.is_writer, ticket = 0, timer;

  function clearCode(message='') {
    ticket++;
    clearTimeout(timer);
    receipt.hidden = true;
    value.value = '';
    status.textContent = message;
    issue.disabled = false;
  }
  function showWriter(isWriter) {
    writer = isWriter;
    issue.hidden = !writer;
    takeover.hidden = writer;
    if (!writer) clearCode('另一台裝置目前持有存檔權。');
  }
  function visible() {
    return panel.open && !menu.hidden && !document.hidden;
  }
  section.hidden = false;
  showWriter(writer);
  issue.addEventListener('click',async () => {
    if (issue.disabled || !writer || !visible()) return;
    clearCode('正在同步目前進度與配對碼…');
    const current = ticket;
    issue.disabled = true;
    try {
      await flushAccountBeforePairing();
      if (current !== ticket || !visible() || !writer) return;
      const response = await r4Request('/me/pair-code',{deviceKey:identity.deviceKey,method:'POST',body:{}});
      if (current !== ticket || !visible() || !writer) return;
      const expires = Date.parse(response.expires_at);
      if (response.public_uid !== identity.publicUid || !/^[0-9A-F]{12}$/.test(response.code) ||
          !Number.isFinite(expires) || expires <= Date.now()) throw Error('配對碼回執無效。');
      value.value = response.code;
      receipt.hidden = false;
      const localTime = new Intl.DateTimeFormat('zh-TW',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(expires);
      status.textContent = '有效至本機時間 ' + localTime + '，僅限使用一次。請只提供給自己的新裝置。';
      timer = setTimeout(() => clearCode('配對碼已過期，可重新產生。'),expires - Date.now());
    } catch (error) {
      if (current === ticket) {
        clearCode(error.status === 409 ? '存檔權已變更，請稍後核對裝置狀態。' : '無法確認存檔與配對碼，請確認連線及目前遊戲分頁後重試。');
      }
    } finally {
      if (current === ticket) issue.disabled = false;
    }
  });
  takeover.addEventListener('click',() => window.dispatchEvent(new Event('journey-cloud-takeover')));
  window.addEventListener('journey-cloud-writer',event => {
    if (typeof event.detail?.isWriter !== 'boolean') return;
    const changed = writer !== event.detail.isWriter;
    showWriter(event.detail.isWriter);
    if (changed && writer) clearCode('此裝置已接手存檔。');
  });
  el('copy-pair-code').addEventListener('click',async () => {
    if (!value.value) return;
    try { await navigator.clipboard.writeText(value.value); }
    catch { value.focus(); value.select(); }
  });
  // A station visit can end via a different panel without closing the dialog.
  const clearPrivateView = () => { if (!visible()) clearCode(); };
  panel.addEventListener('close',clearPrivateView);
  new MutationObserver(clearPrivateView).observe(menu,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',clearPrivateView);
  window.addEventListener('pagehide',() => clearCode());
}
