import {demoLedger} from './demo-ledger.js?v=20261215-R3.3';
import {createServiceClient} from './service-client.js?v=20261215-GM36';
import {mountMemoryArchives} from './memory-archives.js?v=20261215-GM36';

const $ = id => document.getElementById(id);
const reasons = {activity:'活動獎勵',maintenance:'維護補給',compensation:'服務補償',other:'其他'};
const number = value => new Intl.NumberFormat('zh-TW').format(value);
const clock = new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const date = value => value && Number.isFinite(Date.parse(value)) ? clock.format(new Date(value)) : '—';
const modal = $('modal'), form = $('dispatch-form');
let ledger, service = null, serviceRole = '', stage = 'compose', reviewed = null, busy = false;
let revision = 0, detailVersion = 0;
export function addMemoryArchiveLookup(readHosted, signal) {
  mountMemoryArchives(document.querySelector('.gm-sovereign'), (uid,offset,requestSignal) =>
    service ? service.memoryArchives(uid,offset,requestSignal) : readHosted(uid,offset,requestSignal),signal);
}
const selected = new Set(), knownPlayers = new Map(), pending = new Map();
const el = (tag,text,cls) => {
  const element=document.createElement(tag);
  if(text!==undefined) element.textContent=text;
  if(cls) element.className=cls;
  return element;
};
function button(text,cls,action) {
  const btn=el('button',text,cls);btn.type='button';btn.addEventListener('click',action);return btn;
}
function status(text,kind='success') {
  $('notice').hidden=!text;$('notice').textContent=text;$('notice').dataset.kind=kind;
}
function showModal(title,...children) {
  $('modal-title').textContent=title;$('modal-content').replaceChildren(...children);
  if(!modal.open) modal.showModal();
}
function message(error) {
  if(error?.status===401) return '憑證未通過或已到期。請重新登入營運服務。';
  if(error?.status===403) return '此營運帳號沒有執行這項動作的權限。';
  return error?.message || '操作未完成，請稍後重試。';
}
function playerName(id) { return knownPlayers.get(id)?.name || id; }
function isMulti() {return form.elements.mode.value==='multiple';}
function receivers() {
  if(service) return [...new Set($('public-uids').value.trim().split(/[\s,，;；]+/).filter(Boolean))];
  return isMulti() ? [...selected] : [$('single-player').value].filter(Boolean);
}
function amount() {
  const raw=$('amount').value.trim();
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) return 0;
  const n=Number(raw.replaceAll(',',''));return Number.isSafeInteger(n)?n:0;
}
function payload() {
  return {playerIds:receivers().sort(),amount:amount(),reasonCode:$('reason-code').value,reason:$('reason').value.trim(),body:$('message').value.trim()};
}
function activePicker() {return service ? $('public-uids') : isMulti() ? $('player-query') : $('single-player');}
function updateDisplay() {
  const multi=isMulti();$('single-picker').hidden=Boolean(service)||multi;$('multi-picker').hidden=Boolean(service)||!multi;$('live-picker').hidden=!service;
  $('live-id-hint').textContent=multi?'可逐行輸入或用逗號隔開，重複代碼合併計算。核對時會查詢每位玩家。':'輸入一位玩家的公開代碼，核對時會查詢營運服務。';
  const n=receivers().length, stones=amount();
  $('mobile-total').textContent=number(n*stones)+' 星石';
  $('summary-total').textContent=number(n*stones);$('summary-players').textContent=number(n)+' 人';
  $('summary-amount').textContent=stones?number(stones)+' 星石':'—';
  $('picked-count').textContent='已選 '+selected.size+' 人';
  const visible=filteredPlayers();
  $('select-all').checked=visible.length>0 && visible.every(p=>selected.has(p.id));
  $('select-all').indeterminate=!$('select-all').checked && visible.some(p=>selected.has(p.id));
}
function filteredPlayers() {
  const term=$('player-query').value.trim().toLowerCase();
  return (ledger?.players||[]).filter(p=>(p.id+' '+p.name).toLowerCase().includes(term));
}
function renderPicker() {
  const list=$('player-list'), names=filteredPlayers();list.replaceChildren();
  for(const p of names) {
    const item=el('label',undefined,'player-option'),box=el('input');box.type='checkbox';box.value=p.id;box.checked=selected.has(p.id);
    box.addEventListener('change',()=>{if(box.checked) selected.add(p.id);else selected.delete(p.id);updateDisplay();});
    item.append(box,el('span',p.name),el('small',p.id));list.append(item);
  }
  if(!names.length) list.append(el('p','找不到符合的玩家。','picker-empty'));
  updateDisplay();
}
function loadDemo() {
  ledger=demoLedger.snapshot();knownPlayers.clear();
  if(ledger.error) status(ledger.error,'error');
  const select=$('single-player'),old=select.value;select.replaceChildren(new Option('選擇虛構玩家',''));
  for(const p of ledger.players){knownPlayers.set(p.id,p);select.add(new Option(p.name+' · '+p.id,p.id));}
  select.value=old;renderPicker();
}
function cleanErrors() {
  for(const id of ['recipient','amount','reason']) {const slot=$(id+'-error');slot.hidden=true;slot.textContent='';}
  for(const input of form.querySelectorAll('[aria-invalid=true]')) input.removeAttribute('aria-invalid');
}
function flag(id,target,text) {
  const slot=$(id+'-error');slot.hidden=false;slot.textContent=text;target.setAttribute('aria-invalid','true');
}
function validate(p) {
  cleanErrors();const errors=[];
  if(!p.playerIds.length || (!isMulti() && p.playerIds.length!==1) || p.playerIds.length>200)
    errors.push(['recipient',activePicker(),isMulti()?'請選擇 1 至 200 位收件玩家。':'請指定一位收件玩家。']);
  if(p.amount<1 || p.amount>10000) errors.push(['amount',$('amount'),'每人星石須為 1 至 10,000 的整數。']);
  else if(p.amount*p.playerIds.length>100000) errors.push(['amount',$('amount'),'本批總額超過 100,000 星石，請調整數量或人數。']);
  if(!p.reason || Array.from(p.reason).length>80) errors.push(['reason',$('reason'),'請填寫 1 至 80 字的信件標題。']);
  for(const args of errors) flag(...args);
  if(errors.length) errors[0][1].focus();
  return !errors.length;
}
function facts(pairs) {
  const dl=el('dl',undefined,'review-dl');
  for(const [term,definition] of pairs) dl.append(el('dt',term),el('dd',definition));
  return dl;
}
async function keyFor(p) {
  const content=JSON.stringify(p);
  const digest=crypto.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(content))),x=>x.toString(16).padStart(2,'0')).join(''):null;
  const slot='star-journey.admin.pending.'+(service?'service.':'demo.')+(digest||content);
  let id=pending.get(slot);
  try {if(digest) id ||= sessionStorage.getItem(slot);} catch {}
  if(!id) {id='GR-'+Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('');pending.set(slot,id);try{if(digest)sessionStorage.setItem(slot,id);}catch{}}
  return {id,slot};
}
function clearKey(slot) {pending.delete(slot);try{sessionStorage.removeItem(slot);}catch{}}
async function verifyPlayers(ids,client) {
  let cursor=0;
  await Promise.all(Array.from({length:Math.min(5,ids.length)},async()=>{
    while(cursor<ids.length) {
      const id=ids[cursor++], player=await client.lookup(id);
      if(!player) throw Error('找不到玩家代碼 '+id+'。請核對收件名單。');
      if(service===client) knownPlayers.set(player.id,player);
    }
  }));
}
async function review(event) {
  event.preventDefault();if(busy)return;
  const p=payload();if(!validate(p))return;
  status('');const startRevision=revision, client=service, go=form.querySelector('[type=submit]');
  busy=true;go.disabled=true;
  try {
    if(client) await verifyPlayers(p.playerIds,client);
    const key=await keyFor(p);
    if(startRevision!==revision || client!==service)return;
    reviewed={...key,data:p,client};
    const intro=el('p',number(p.amount*p.playerIds.length)+' 星石','modal-sum');
    const addresses=p.playerIds.map(id=>playerName(id)+(playerName(id)!==id?' · '+id:''));
    const list=facts([
      ['收件玩家',addresses.length<=2 ? addresses.join('\n') : number(addresses.length)+' 位玩家'],
      ['每人金額',number(p.amount)+' 星石'],['營運原因',reasons[p.reasonCode]],['信件標題',p.reason],
      ...(p.body?[['信件內容',p.body]]:[])
    ]);
    const names=[];
    if(addresses.length>2){
      const disclosure=el('details',undefined,'recipient-review'), fullList=el('ul');
      fullList.tabIndex=0;fullList.setAttribute('aria-label','全部收件玩家');
      for(const address of addresses)fullList.append(el('li',address));
      disclosure.append(el('summary','查看 '+number(addresses.length)+' 位收件玩家'),fullList);
      names.push(disclosure);
    }
    const note=el('p',client?'確認後會立即入帳至以上玩家的營運錢包。':'確認後會立即入帳至以上虛構帳戶。開信只會更新已讀時間。','demo-note');
    const alert=el('p','','dialog-status');alert.setAttribute('role','status');
    const actions=el('div',undefined,'modal-action');
    actions.append(button('返回修改','secondary',()=>modal.close()),button(client?'確認正式派送':'確認示範派送','primary',e=>sendBatch(e.currentTarget,alert)));
    showModal('核對派送',intro,list,...names,note,alert,actions);
    actions.firstElementChild.focus();
  } catch(error){flag('recipient',activePicker(),message(error));activePicker().focus();}
  finally{go.disabled=false;busy=false;}
}
async function sendBatch(go,alert) {
  if(busy||!reviewed)return;
  const receipt=reviewed;busy=true;go.disabled=true;go.previousElementSibling.disabled=true;alert.textContent='正在送出…';
  try {
    const response=await (receipt.client||demoLedger).send({batchId:receipt.id,...receipt.data});
    if(!response.ok) throw Error(response.message||'派送未完成。');
    const id=response.batchId||receipt.id;
    clearKey(receipt.slot);reviewed=null;modal.close();
    form.reset();selected.clear();cleanErrors();
    if(!service) loadDemo();else updateDisplay();
    await setView('history');status((response.duplicate?'本批已處理，原入帳紀錄已保留。':'本批已入帳。')+' 批號 '+id);
  } catch(error){alert.textContent=message(error);go.disabled=false;go.previousElementSibling.disabled=false;}
  finally{busy=false;}
}
function entries(batch,state=ledger) {return (state?.deliveries||[]).filter(d=>d.batchId===batch.id);}
function batchStatus(batch,rows) {
  if(batch.state) return batch.state==='completed'?'complete':'pending';
  return rows.length && rows.every(d=>d.creditedAt||d.claimedAt) ? 'complete':'pending';
}
function renderHistory() {
  const body=$('history-list'),query=$('history-query').value.trim().toLowerCase(),filter=$('history-status').value;body.replaceChildren();
  const visible=(ledger?.batches||[]).filter(b=>{
    const status=batchStatus(b,entries(b));
    return (filter==='all'||filter===status) && (!query||[b.id,b.reason,...(b.playerIds||[]).flatMap(id=>[id,playerName(id)])].join(' ').toLowerCase().includes(query));
  });
  $('history-count').textContent=visible.length+' 個批次';
  for(const b of visible) {
    const rows=entries(b),n=b.recipientCount??b.playerIds?.length??rows.length, s=batchStatus(b,rows);
    const row=button('','record',()=>openDetail(b.id)),main=el('span',undefined,'record-main'),meta=el('span',undefined,'record-meta');
    main.append(el('strong',b.reason||'營運派送'),el('small',b.id));meta.append(el('span',number(b.totalAmount??b.amount*n)+' 星石 · '+n+' 人','record-money'),el('small',date(b.createdAt)+'（台北）'));
    const tag=el('span',s==='complete'?'已入帳　›':'待入帳　›','record-tag');tag.dataset.status=s;
    row.append(main,meta,tag);body.append(row);
  }
  if(!visible.length)body.append(el('p',query||filter!=='all'?'查無符合條件的批次。':'目前沒有派送紀錄。','empty'));
}
async function setView(view) {
  if(serviceRole==='viewer')view='history';
  stage=view;revision++;status('');$('compose').hidden=view!=='compose';$('history').hidden=view!=='history';
  for(const b of document.querySelectorAll('[data-view]')){if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  if(view!=='history')return;
  const client=service, check=revision;
  try {
    if(client){$('history-count').textContent='讀取中…';$('history-list').replaceChildren();const data=await client.batches();if(check!==revision||client!==service)return;ledger=data;}
    else loadDemo();
    renderHistory();
  } catch(error){if(check===revision){$('history-count').textContent='';$('history-list').replaceChildren();status(message(error),'error');}}
}
async function openDetail(id,feedback='') {
  const version=++detailVersion, client=service;
  try {
    const state=client?await client.detail(id):demoLedger.snapshot();
    if(version!==detailVersion||client!==service)return;
    const b=state.batches.find(v=>v.id===id);if(!b)throw Error('找不到這個批次。');
    const rows=entries(b,state), n=b.recipientCount??b.playerIds?.length??rows.length;
    const fields=facts([['批號',b.id],['派送事由',reasons[b.reasonCode]||'營運派送'],['信件標題',b.reason],...(b.body?[['信件內容',b.body]]:[]),['派送明細',n+' 人 × '+number(b.amount)+' 星石'],['建立時間',date(b.createdAt)+'（台北）']]);
    const list=el('ul',undefined,'deliveries'),audit=el('ul',undefined,'audit');
    for(const d of rows) {
      const li=el('li'),line=el('div',undefined,'detail-line'),name=el('div'),credited=d.creditedAt||d.claimedAt;
      name.append(el('strong',playerName(d.playerId)),el('small',d.playerId+' · '+(credited?'入帳 '+date(credited):'尚未入帳')));
      const tag=el('span',d.readAt?'已讀 '+date(d.readAt):'未讀','status-label');if(d.readAt)tag.dataset.status='complete';line.append(name,tag);li.append(line);
      if(credited&&Number.isFinite(d.balanceAfter))li.append(el('small','入帳後餘額 '+number(d.balanceAfter)+' 星石','hint'));
      if(d.entryId){const proof=el('details',undefined,'receipt-proof');proof.append(el('summary','對帳編號'),el('code',d.entryId));li.append(proof);}
      if(!client&&!d.readAt) {
        const actions=el('div',undefined,'sim-actions');actions.append(button('模擬玩家開信','tiny',async e=>{
          e.currentTarget.disabled=true;
          try {const result=await demoLedger.read({deliveryId:d.id});if(!result.ok)throw Error(result.message);loadDemo();renderHistory();await openDetail(id,'已記錄首次開信時間，錢包餘額維持原值。');}
          catch(error){status(message(error),'error');modal.close();}
        }));li.append(actions);
      }
      list.append(li);
    }
    for(const record of (state.audit||[]).filter(r=>r.batchId===id)){
      const li=el('li'),actions={send:'建立批次',credit:'星石入帳',read:'首次開信'};
      li.append(el('span',(actions[record.action]||record.action)+' · '+(record.actor||record.playerId||'營運服務')),el('small',date(record.at)));audit.append(li);
    }
    const nodes=[fields,el('h3','收件與入帳'),list];if(audit.children.length)nodes.push(el('h3','稽核紀錄'),audit);
    const f=el('p',feedback,'dialog-status');f.setAttribute('role','status');nodes.push(f);
    showModal('派送明細',...nodes);
  }catch(error){status(message(error),'error');}
}
function resetLocation() {
  revision++;detailVersion++;reviewed=null;knownPlayers.clear();selected.clear();form.reset();cleanErrors();
  $('history-query').value='';$('history-query').placeholder=service?'事由或批號':'事由、批號、玩家名稱或編號';$('history-status').value='all';
  $('mode-tag').textContent=service?'營運服務':'設計預覽';
  $('service-switch').textContent=service?'離開服務':'營運登入';
  $('scope-note').textContent=service?'營運服務已連線。核對後確認派送會寫入玩家錢包。':'此為設計預覽。派送僅寫入這個瀏覽器的虛構帳戶。';
  if(service){ledger={players:[],batches:[],deliveries:[],audit:[]};renderPicker();}
  else loadDemo();
  const composeTab=document.querySelector('[data-view=compose]');
  composeTab.disabled=serviceRole==='viewer';
  composeTab.title=composeTab.disabled?'此帳號僅可查詢派送紀錄。':'';
  setView(serviceRole==='viewer'?'history':'compose');
}
async function login() {
  if(busy)return;
  if(service){service=null;serviceRole='';resetLocation();status('已離開營運服務，現在顯示虛構帳戶。');return;}
  const waiting=el('p','正在查詢本站的營運服務…','service-note');
  showModal('營運服務登入',waiting);
  try {
    const probe=await fetch('/ops/v1/session',{credentials:'omit',mode:'same-origin',redirect:'error',cache:'no-store',headers:{Accept:'application/json'}});
    const identification=probe.headers.get('content-type')?.includes('application/json') ? await probe.json() : null;
    if(probe.status!==401 || identification?.error_code!=='authentication_required')throw Error();
  } catch {
    if(!modal.open || !waiting.isConnected)return;
    waiting.textContent='這個網址僅提供設計預覽。請至管理人員提供的營運服務網址登入。';
    $('modal-content').append(button('返回設計預覽','secondary',()=>modal.close()));
    return;
  }
  if(!modal.open || !waiting.isConnected)return;
  const loginForm=el('form'),field=el('input'),label=el('label','營運人員短期憑證');
  field.id='staff-token';field.type='password';field.autocomplete='off';field.required=true;field.spellcheck=false;
  label.htmlFor=field.id;
  const note=el('p','連線至本站的營運服務。憑證僅在本頁記憶體使用，重新整理後須再次登入。','service-note');
  const result=el('p','','dialog-status');result.setAttribute('role','alert');
  const go=el('button','連線驗證','primary');go.type='submit';
  const actions=el('div',undefined,'modal-action');actions.append(button('取消','secondary',()=>modal.close()),go);
  loginForm.append(note,label,field,result,actions);showModal('營運服務登入',loginForm);field.focus();
  loginForm.addEventListener('submit',async e=>{
    e.preventDefault();if(go.disabled)return;
    const token=field.value.trim();if(!token)return;
    go.disabled=true;result.textContent='正在驗證…';
    try {
      const client=createServiceClient(token),session=await client.connect();
      if(!modal.open || !field.isConnected)return;
      field.value='';service=client;serviceRole=session.role;modal.close();resetLocation();status(session.role==='viewer'?'營運服務已連線，可查詢派送與收件紀錄。':'營運服務已連線，可建立星石派送。');
    } catch(error){result.textContent=error?.status===404?'此網址尚未提供營運服務。可關閉視窗使用設計預覽。':message(error);go.disabled=false;field.select();}
  });
}
$('dismiss').addEventListener('click',()=>{if(!busy)modal.close();});
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
modal.addEventListener('close',()=>{reviewed=null;detailVersion++;$('modal-content').replaceChildren();});
for(const tab of document.querySelectorAll('[data-view]'))tab.addEventListener('click',()=>setView(tab.dataset.view));
$('service-switch').addEventListener('click',login);
$('player-query').addEventListener('input',renderPicker);
$('select-all').addEventListener('change',e=>{
  for(const p of filteredPlayers()){if(e.target.checked)selected.add(p.id);else selected.delete(p.id);}renderPicker();
});
form.addEventListener('input',e=>{revision++;cleanErrors();if(e.target.type!=='checkbox')updateDisplay();});
form.addEventListener('change',updateDisplay);
form.addEventListener('submit',review);
$('refresh-history').addEventListener('click',()=>setView('history'));
$('history-query').addEventListener('input',renderHistory);$('history-status').addEventListener('change',renderHistory);
window.addEventListener('storage',event=>{
  if(service||event.key!=='star-journey.admin.demo-ledger.v1')return;
  loadDemo();if(stage==='history')renderHistory();
});
resetLocation();
