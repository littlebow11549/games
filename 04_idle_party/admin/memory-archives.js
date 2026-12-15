const uidFormat = /^SJ-[A-F0-9]{16}$/;
const dateTime = new Intl.DateTimeFormat('zh-TW', {
  timeZone:'Asia/Taipei', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
});
const number = new Intl.NumberFormat('zh-TW');

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function addField(list, name, value) {
  const pair = element('div');
  pair.append(element('dt',name),element('dd',value));
  list.append(pair);
}

function summary(row) {
  const item = element('li'), details = element('dl');
  item.append(element('strong',row.request_id),details);
  addField(details,'封存時間',dateTime.format(new Date(row.archived_at)));
  addField(details,'到期時間',dateTime.format(new Date(row.expires_at)));
  addField(details,'封存大小',number.format(row.bytes)+' 位元組');
  return item;
}

function validPage(data, uid, offset) {
  return data?.offset === offset && Number.isSafeInteger(data.limit) && data.limit > 0 &&
    data.limit <= 100 && Array.isArray(data.archives) && data.archives.length <= data.limit &&
    data.archives.every(row => row?.public_uid === uid && typeof row.request_id === 'string' &&
      row.request_id.length > 0 && Number.isSafeInteger(row.bytes) && row.bytes >= 0 &&
      Number.isFinite(Date.parse(row.archived_at)) && Number.isFinite(Date.parse(row.expires_at)));
}

export function mountMemoryArchives(host, readPage, panelSignal) {
  const trigger = element('button','查詢封存摘要','secondary gm-archive-open');
  trigger.type = 'button';
  const dialog = element('dialog',undefined,'gm-archive-dialog');
  dialog.setAttribute('aria-labelledby','gm-archive-title');
  const head = element('header'), heading = element('h2','記憶封存摘要');
  heading.id = 'gm-archive-title';
  const close = element('button','關閉','secondary');
  close.type = 'button';
  head.append(heading,close);

  const form = element('form'), label = element('label','玩家公開編號'), field = element('input');
  form.noValidate = true;
  field.id = 'gm-archive-uid'; field.type = 'text'; field.autocomplete = 'off';
  field.autocapitalize = 'characters'; field.spellcheck = false;
  field.placeholder = 'SJ-0123456789ABCDEF';
  label.htmlFor = field.id;
  const submit = element('button','查詢','primary');
  submit.type = 'submit';
  const status = element('p',undefined,'gm-archive-status');
  status.id = 'gm-archive-status'; status.setAttribute('role','status');
  field.setAttribute('aria-describedby',status.id);
  form.append(label,field,submit);
  const records = element('ol',undefined,'gm-archive-list');
  records.setAttribute('aria-label','封存紀錄');
  const more = element('button','顯示更多紀錄','secondary');
  more.type = 'button'; more.hidden = true;
  dialog.append(head,element('p','依公開編號查閱仍在保存期限內的封存紀錄。時間以台北顯示。'),form,status,records,more);
  document.body.append(dialog);
  host.append(trigger);

  let active, uid = '', offset = 0;
  const shown = new Set();
  function clear() {
    active?.abort();
    active = null; uid = ''; offset = 0; shown.clear();
    records.replaceChildren(); status.textContent = ''; more.hidden = true;
    submit.disabled = false; more.disabled = false;
    field.removeAttribute('aria-invalid');
  }
  async function load() {
    const request = new AbortController(), pageOffset = offset;
    active = request; submit.disabled = true; more.disabled = true;
    status.textContent = '正在查詢封存紀錄…';
    try {
      const data = await readPage(uid,pageOffset,AbortSignal.any([panelSignal,request.signal,AbortSignal.timeout(15000)]));
      if (request !== active || panelSignal.aborted || !dialog.open) return;
      if (!validPage(data,uid,pageOffset)) throw new Error('format');
      data.archives.forEach(row => {
        if (shown.has(row.request_id)) return;
        shown.add(row.request_id);
        records.append(summary(row));
      });
      offset = pageOffset + data.archives.length;
      more.hidden = data.archives.length < data.limit;
      status.textContent = shown.size
        ? uid+' · 已顯示 '+number.format(shown.size)+' 筆封存紀錄。'
        : uid+' 目前沒有保存中的封存紀錄。';
    } catch (error) {
      if (request !== active || panelSignal.aborted || !dialog.open) return;
      if ([401,403].includes(error.status)) {
        clear();
        status.textContent = '查詢權限已失效，請重新登入管理服務。';
      } else if (error.status === 404 || error.status === 503) {
        status.textContent = '此服務目前未提供封存查詢。';
      } else if (error.status === 429) {
        status.textContent = '查詢次數過多，請稍後再試。';
      } else {
        status.textContent = '無法讀取封存紀錄，請稍後重新查詢。';
      }
    } finally {
      if (request === active) {active = null; submit.disabled = false; more.disabled = false;}
    }
  }
  trigger.addEventListener('click',() => {dialog.showModal(); field.focus();});
  close.addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => {clear(); field.value = ''; if (trigger.isConnected) trigger.focus();});
  panelSignal.addEventListener('abort',() => {clear(); field.value = ''; dialog.remove();}, {once:true});
  field.addEventListener('input',clear);
  form.addEventListener('submit',event => {
    event.preventDefault();
    if (active) return;
    clear();
    uid = field.value.trim().toUpperCase();
    if (!uidFormat.test(uid)) {
      field.setAttribute('aria-invalid','true');
      status.textContent = '公開編號須以 SJ- 開頭，後接 16 位數字或 A 至 F 的英文字母。';
      field.focus();
      return;
    }
    field.value = uid; void load();
  });
  more.addEventListener('click',() => {if (!active && uid) void load();});
}
