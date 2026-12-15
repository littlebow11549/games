const uidFormat=/^SJ-[0-9A-F]{16}$/;
const timeFormat=new Intl.DateTimeFormat('zh-TW',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Taipei'});
const date=value=>Number.isFinite(Date.parse(value))?timeFormat.format(new Date(value)):'未記錄';
function tag(name,text,attrs={}){
  const el=document.createElement(name);
  if(text!==undefined)el.textContent=text;
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  return el;
}
export function mountDeviceRegistry({host,request,signal,dispatch}){
  const shell=tag('details',undefined,{class:'panel gm-device-registry'});
  const summary=tag('summary','已登記裝置與遊玩紀錄');
  const info=tag('p','僅列出已同步到正式登記冊的裝置。遊玩紀錄從功能啟用後開始保留 90 天。',{class:'hint'});
  const form=tag('form');const label=tag('label','搜尋遊玩編號');
  const search=tag('input',undefined,{type:'search',placeholder:'輸入 SJ- 開頭或完整編號',maxlength:'19',autocomplete:'off',spellcheck:'false'});
  const submit=tag('button','搜尋',{type:'submit',class:'tiny'});
  const status=tag('p','',{role:'status',class:'gm-note'});
  const items=tag('ul',undefined,{class:'gm-device-rows','aria-label':'已登記裝置'});
  const more=tag('button','載入更多',{type:'button',class:'tiny',hidden:''});
  const entry=tag('div',undefined,{class:'gm-device-detail'});
  label.append(search);form.append(label,submit);shell.append(summary,info,form,status,items,more,entry);
  host.prepend(shell);
  let next=null,filter='',requestId=0,visitsId=0,opened=false;
  const setStatus=text=>status.textContent=text;
  const errorText=error=>error?.status===401?'管理工作階段已結束，請重新登入。':error?.status===404?'裝置名單服務尚未更新。':'暫時無法讀取登記冊。請重試。';
  function include(uid){
    if (!dispatch) return;
    const ids=new Set(dispatch.value.trim().split(/[\s,，;；]+/).filter(Boolean));
    ids.add(uid);
    dispatch.value=[...ids].join('\n');dispatch.dispatchEvent(new Event('input',{bubbles:true}));dispatch.focus();
  }
  async function visit(uid){
    if(!uidFormat.test(uid))return;
    const n=++visitsId;
    entry.replaceChildren(tag('h3',uid),tag('p','正在讀取遊玩紀錄…',{role:'status'}));
    try{
      const data=await request('device-visits?'+new URLSearchParams({uid}));
      if(n!==visitsId||signal.aborted||data.uid!==uid)return;
      const heading=tag('h3',uid);heading.tabIndex=-1;
      const times=tag('ul',undefined,{'aria-label':'最近遊玩紀錄'});
      for(const value of (Array.isArray(data.visits)?data.visits.slice(0,30):[]))times.append(tag('li',date(value)));
      entry.replaceChildren(heading,tag('p','登記時間：'+date(data.created_at)+'（台灣時間）'),tag('h4','最近遊玩紀錄'),
        times.children.length?times:tag('p','尚無可顯示紀錄。不補列舊的遊玩紀錄。'));
      if(dispatch){
        const add=tag('button','加入收件名單',{type:'button',class:'secondary'});
        add.addEventListener('click',()=>include(uid),{signal});entry.append(add);
      }
      heading.focus();
    }catch(err){if(n===visitsId&&!signal.aborted)entry.replaceChildren(tag('p',errorText(err),{role:'status'}));}
  }
  async function list(reset){
    const n=++requestId;
    if(reset){
      filter=search.value.trim().toUpperCase();next=null;items.replaceChildren();entry.replaceChildren();visitsId++;
    }
    submit.disabled=true;more.disabled=true;setStatus('正在查詢裝置…');
    try{
      const data=await request('devices?'+new URLSearchParams({q:filter,...(next?{after:next}:{})}));
      if(n!==requestId||signal.aborted)return;
      if(!Array.isArray(data.devices))throw Error();
      for(const row of data.devices.slice(0,25)){
        if(!uidFormat.test(row?.uid))continue;
        const line=tag('li');
        const pick=tag('button',row.uid,{type:'button',class:'tiny'});
        pick.addEventListener('click',()=>void visit(row.uid),{signal});
        line.append(pick,tag('small','最近遊玩：'+date(row.last_visit)));items.append(line);
      }
      next=uidFormat.test(data.next??'')?data.next:null;more.hidden=!next;
      setStatus(items.children.length?'目前列出 '+items.children.length+' 筆；選編號可看紀錄。':'沒有符合的已登記裝置。');
    }catch(err){if(n===requestId&&!signal.aborted){setStatus(errorText(err));more.hidden=!next;}}
    finally{if(n===requestId&&!signal.aborted){submit.disabled=false;more.disabled=false;}}
  }
  shell.addEventListener('toggle',()=>{if(shell.open&&!opened){opened=true;void list(true)}},{signal});
  form.addEventListener('submit',e=>{e.preventDefault();void list(true)},{signal});
  more.addEventListener('click',()=>{if(next)void list(false)},{signal});
}
