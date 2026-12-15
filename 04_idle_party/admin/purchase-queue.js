import {STONE_PACKS} from '../js/shop.js?v=20261215-R3.3';

const packs = new Map(STONE_PACKS.map(pack => [pack.id,pack.name]));
const number = new Intl.NumberFormat('zh-TW');
const clock = new Intl.DateTimeFormat('zh-TW', {
  timeZone:'Asia/Taipei', dateStyle:'medium', timeStyle:'short', hour12:false
});
const states = new Map([
  ['pending','待核准'], ['approved','已核准'], ['claimed','已領取'], ['delivered','已派發']
]);

function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function button(label, className) {
  const item = element('button',label,className);
  item.type = 'button';
  return item;
}

function purchaseItem(row, approve) {
  const item = element('li');
  item.dataset.purchaseId = row.id;
  const title = element('div',undefined,'purchase-summary');
  const pack = packs.get(row.pack_id) || row.pack_id;
  title.append(element('strong',pack + ' · ' + number.format(row.amount) + ' 星石'),
    element('span',states.get(row.status) || '其他狀態','purchase-state'));
  const ids = element('dl');
  const time = Date.parse(row.created_at);
  for (const [label,value] of [['玩家 UID',row.public_uid],['申請單號',row.id],
    ['申請時間',Number.isFinite(time) ? clock.format(time) : '—']]) {
    ids.append(element('dt',label),element('dd',value));
  }
  item.append(title,ids);
  if (row.status === 'pending') {
    const action = button('允許派發','primary');
    action.dataset.purchaseApprove = row.id;
    action.setAttribute('aria-label','允許派發 ' + row.public_uid + ' 的 ' + number.format(row.amount) + ' 星石');
    action.addEventListener('click',() => approve(row));
    item.append(action);
  }
  return item;
}

export function mountPurchaseQueue(host, request, panelSignal) {
  const open = button('購石申請','secondary gm-purchases-open');
  open.dataset.gmPurchases = '';
  const dialog = element('dialog',undefined,'gm-archive-dialog gm-purchases-dialog');
  dialog.id = 'gm-purchases-dialog';
  dialog.setAttribute('aria-labelledby','gm-purchases-title');
  const head = element('header'), heading = element('h2','購石申請');
  heading.id = 'gm-purchases-title';
  const close = button('關閉','secondary');
  head.append(heading,close);
  const controls = element('div',undefined,'purchase-toolbar');
  const refresh = button('重新整理','secondary');
  refresh.dataset.purchaseRefresh = '';
  controls.append(element('span','待核准優先 · 台北時間'),refresh);
  const receipt = element('p',undefined,'gm-archive-status');
  receipt.dataset.purchaseReceipt = '';
  receipt.setAttribute('role','status');
  const status = element('p',undefined,'gm-archive-status');
  status.setAttribute('role','status');
  const list = element('ol',undefined,'gm-archive-list purchase-list');
  list.setAttribute('aria-label','購石申請清單');
  const more = button('載入更多','secondary');
  more.dataset.purchaseMore = '';
  more.hidden = true;
  dialog.append(head,element('p','核准後，星石將派發給申請所列的玩家。'),controls,receipt,status,list,more);
  document.body.append(dialog);
  host.append(open);

  const visibleIds = new Set();
  let pendingApproval = false, generation = 0, nextOffset = 0;

  function canDisplay() {
    return dialog.open && !panelSignal.aborted;
  }

  async function load(offset = 0) {
    if (!canDisplay() || pendingApproval) return;
    const version = ++generation;
    refresh.disabled = true;
    more.disabled = true;
    if (offset === 0) {
      visibleIds.clear();
      list.replaceChildren();
      more.hidden = true;
      dialog.scrollTop = 0;
    }
    status.textContent = '正在查詢申請…';
    try {
      const data = await request('purchases?limit=50&offset=' + offset);
      if (!canDisplay() || version !== generation) return;
      if (!Array.isArray(data.purchases)) throw new Error();
      for (const row of data.purchases) {
        const id = row?.id;
        const validId = (typeof id === 'string' && id.length > 0) || (Number.isSafeInteger(id) && id > 0);
        if (!validId || typeof row.public_uid !== 'string' || !Number.isSafeInteger(row.amount) || row.amount < 1)
          throw new Error();
      }
      let firstNewRow;
      // Another GM may approve a request between pages and move it across the sort boundary.
      for (const row of data.purchases) {
        const id = String(row.id);
        if (!visibleIds.has(id)) {
          visibleIds.add(id);
          const item = purchaseItem(row,approve);
          list.append(item);
          firstNewRow ??= item;
        }
      }
      nextOffset = offset + data.purchases.length;
      if (offset > 0 && firstNewRow && document.activeElement === more) {
        firstNewRow.tabIndex = -1;
        firstNewRow.focus();
      }
      more.hidden = !data.has_more || data.purchases.length === 0;
      status.textContent = visibleIds.size ? '已顯示 ' + number.format(visibleIds.size) + ' 筆申請。' : '目前沒有購石申請。';
    } catch (error) {
      if (!canDisplay() || version !== generation) return;
      status.textContent = error.status === 403 ? '此帳號沒有查看購石申請的權限。' : '讀取申請失敗，請重新整理。';
    } finally {
      if (canDisplay() && version === generation) refresh.disabled = more.disabled = false;
    }
  }

  async function approve(row) {
    if (!canDisplay() || pendingApproval) return;
    pendingApproval = true;
    generation++;
    refresh.disabled = more.disabled = true;
    for (const control of list.querySelectorAll('button')) control.disabled = true;
    receipt.textContent = '正在核准申請 ' + row.id + '…';
    try {
      const {purchase} = await request('purchases/approve',{method:'POST',body:{id:row.id}});
      if (panelSignal.aborted) return;
      if (!purchase || String(purchase.id) !== String(row.id) || !['approved','claimed','delivered'].includes(purchase.status)) throw new Error();
      receipt.textContent = '回執 ' + row.id + ' · ' + states.get(purchase.status) + ' · ' +
        row.public_uid + ' · ' + number.format(row.amount) + ' 星石';
    } catch (error) {
      if (panelSignal.aborted) return;
      receipt.textContent = error.status === 403 ? '此帳號沒有核准派發的權限。' :
        '未取得申請 ' + row.id + ' 的核准回執，請依最新狀態核對。';
    } finally {
      pendingApproval = false;
      if (canDisplay()) await load();
    }
  }

  open.addEventListener('click',() => {
    dialog.showModal();
    if (!pendingApproval) {receipt.textContent = ''; void load();}
    close.focus();
  });
  refresh.addEventListener('click',() => { void load(); });
  more.addEventListener('click',() => { void load(nextOffset); });
  close.addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => {
    generation++;
    list.replaceChildren();
    status.textContent = '';
    if (open.isConnected) open.focus();
  });
  panelSignal.addEventListener('abort',() => {generation++;dialog.remove();}, {once:true});
}
