const registry='https://star-journey-device-registry.inwarddrive32.chatgpt.site/v1/devices/';
const $=id=>document.getElementById(id);
const format=new Intl.NumberFormat('zh-TW');
const perRecipientLimit=50000, batchLimit=50000;
let generation=0, controller, cached=null;
const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');

function parseRecipients() {
  const raw=$('uids').value.trim();
  const ids=[...new Set(raw.split(/[\s,，;；]+/).filter(Boolean))].sort();
  if(!ids.length || ids.length>200)throw {field:'uids',text:'請輸入 1 至 200 位玩家的公開編號。'};
  if(ids.some(id=>!/^SJ-[0-9A-F]{16}$/.test(id)))throw {field:'uids',text:'請核對玩家編號，格式為 SJ- 加上 16 個大寫 0–9、A–F。'};
  return ids;
}
function parseForm() {
  const ids=parseRecipients();
  const input=$('stone-amount').value.trim();
  const n=Number(input);
  if(!/^\d+$/.test(input)||!Number.isSafeInteger(n)||n<1||n>perRecipientLimit)throw {field:'stone-amount',text:'每人星石須為 1 至 '+format.format(perRecipientLimit)+' 的整數。'};
  if(n*ids.length>batchLimit)throw {field:'stone-amount',text:'整批星石超過 '+format.format(batchLimit)+'，請調整人數或金額。'};
  const batch=$('batch').value.trim();
  if(!/^[A-Za-z0-9_-]{1,80}$/.test(batch)||/SJ-[0-9A-F]{16}/.test(batch))throw {field:'batch',text:'請使用 1 至 80 個英文字母、數字、橫線或底線作批號，並保留玩家編號在收件欄。'};
  return {ids,n,batch};
}
function clearResult() {
  generation++;controller?.abort();
  $('ready').hidden=true;$('copy-status').textContent='';$('form-error').hidden=true;
  $('step-note').textContent='核對後可取得收件派發碼、每人金額與批號。每批最多 200 人及 '+format.format(batchLimit)+' 星石。';
  for(const input of $('grants').querySelectorAll('[aria-invalid=true]'))input.removeAttribute('aria-invalid');
}
async function fetchStatuses(ids,version,stop) {
  const key=ids.join(',');
  if(cached?.key===key && Date.now()-cached.at<60000)return showStatuses(ids,cached.states);
  const states=ids.map(()=>null);
  let cursor=0, unavailable=false;
  const timeout=setTimeout(()=>stop.abort(),5500);
  try {
    await Promise.all(Array.from({length:Math.min(6,ids.length)},async()=>{
      while(!unavailable&&cursor<ids.length&&!stop.signal.aborted){
        const i=cursor++;
        try {
          const response=await fetch(registry+encodeURIComponent(ids[i]),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:stop.signal});
          if(!response.ok)throw Error();
          const result=await response.json();
          if(result.uid!==ids[i]||typeof result.exists!=='boolean')throw Error();
          states[i]=result.exists;
        } catch{unavailable=true;}
      }
    }));
  }finally{clearTimeout(timeout);}
  if(version!==generation)return;
  cached={key,states,at:Date.now()};
  showStatuses(ids,states);
}
function showStatuses(ids,states){
  const ready=states.filter(v=>v===true).length,missing=states.filter(v=>v===false).length,unknown=states.length-ready-missing;
  const phrase=['已登記 '+ready+' 人'];
  if(missing)phrase.push('尚未同步 '+missing+' 人');
  if(unknown)phrase.push('暫時無法核對 '+unknown+' 人');
  const note=phrase.join(' · ')+(unknown||missing?'。離線登記者仍可使用相同遊玩編號派發。':'。');
  $('registry-state').textContent=note;$('lookup-state').textContent=note;
  $('lookup-state').hidden=false;$('lookup-details').hidden=false;
  for(const target of ['status-list','lookup-list']) $(target).replaceChildren(...ids.map((id,i)=>{
    const li=document.createElement('li');
    li.textContent=id+' · '+(states[i]===true?'已登記':states[i]===false?'尚未同步':'暫時無法核對');return li;
  }));
}
$('grants').addEventListener('input',e=>{
  clearResult();
  if(e.target.id==='uids'){$('lookup-state').hidden=true;$('lookup-details').hidden=true;}
});
$('lookup').addEventListener('click',async()=>{
  let ids;
  try{ids=parseRecipients();}
  catch(error){$('form-error').textContent=error.text;$('form-error').hidden=false;$('uids').setAttribute('aria-invalid','true');$('uids').focus();return;}
  clearResult();const version=generation;
  $('lookup-state').textContent='正在查詢遊玩編號…';$('lookup-state').hidden=false;
  controller=new AbortController();await fetchStatuses(ids,version,controller);
});
$('grants').addEventListener('submit',async event=>{
  event.preventDefault();clearResult();const version=generation;
  let parsed;
  try{parsed=parseForm();}
  catch(error){const input=$(error.field);input.setAttribute('aria-invalid','true');$('form-error').textContent=error.text;$('form-error').hidden=false;input.focus();return;}
  const {ids,n,batch}=parsed;
  $('step-note').textContent='正在計算本批的收件派發碼…';
  try{
    const enc=new TextEncoder();
    const hashes=await Promise.all(ids.map(async id=>'sha256:'+hex(await crypto.subtle.digest('SHA-256',enc.encode('star-journey:recipient:v1:'+id)))));
    if(version!==generation)return;
    $('dispatch-codes').value=hashes.join(',');$('dispatch-amount').value=n;$('dispatch-batch').value=batch;
    $('total').textContent=format.format(ids.length)+' 人 × '+format.format(n)+' 星石，共 '+format.format(ids.length*n)+' 星石';
    $('step-note').textContent='以下三欄可複製到 GitHub。倉庫公開的派發索引只記錄收件雜湊與金額。';
    $('ready').hidden=false;$('registry-state').textContent='正在核對玩家登記狀態…';$('status-list').replaceChildren();
    $('result-title').tabIndex=-1;$('result-title').focus();
    controller=new AbortController();await fetchStatuses(ids,version,controller);
  }catch{
    if(version!==generation)return;
    $('step-note').textContent='無法產生派發碼。請用提供安全連線的瀏覽器開啟這個頁面。';
  }
});
for(const button of document.querySelectorAll('[data-copy]')){
  button.addEventListener('click',async()=>{
    const field=$(button.dataset.copy);
    try {await navigator.clipboard.writeText(field.value);$('copy-status').textContent='已複製'+button.textContent.slice(2)+'。';}
    catch{field.focus();field.select();$('copy-status').textContent='已選取欄位。請使用裝置的複製功能。';}
  });
}
$('stone-amount').placeholder='1 至 '+format.format(perRecipientLimit);
clearResult();
const now=new Date().toISOString().slice(0,10).replaceAll('-','');
$('batch').value='GM-'+now+'-'+hex(crypto.getRandomValues(new Uint8Array(5))).toUpperCase();
