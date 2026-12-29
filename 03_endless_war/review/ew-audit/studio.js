import {birdProof} from './revisions/bird.js';
import { mount, mountComparison } from './fx/player.js?v=3';
import { makeRevisions, attachTools } from './revisions/round3.js';

const $ = s => document.querySelector(s);
async function list(path) {
  const response=await fetch(path+'/catalog.json?v=2');
  if (!response.ok) throw Error(response.status+' '+path);
  return response.json();
}
const [fx,art]=await Promise.all([list('fx'),list('art')]).catch(e=>{
  $('#notice').textContent='清單載入失敗，請重新整理。'+e.message;
  throw e;
});
const revisions=makeRevisions(fx,art);
const all=fx.concat(art,revisions), byId=new Map(all.map(i=>[i.id,i]));
const key='ew.studio.1', labels={todo:'待審',pass:'通過',fix:'需調整'};
const section={
  pilot:['畢方 · 大招試稿','ART   /   01',revisions.filter(i=>i.url),'原圖在左，試稿在右。手機由上往下對照。可切換原版與修訂，也可開啟<a target="_blank" href="revisions/art/mirror_sunburst.webp">破曉風格參考 ↗</a>。'],
  fixes:['特效複審','REVIEW   /   03',revisions.filter(i=>!i.url),'左原版、右修訂版。兩邊同步播放，這輪獨立評分。 <a href="revisions/compare.mp4">半速比對影片 ↗</a>　<a href="../../?auditReview=3&amp;lang=zh-Hant" target="_blank" rel="noopener">試玩特效 ↗</a>　<a href="#recheck">相柳小招複核</a>'],
  recheck:['單項複核','REVIEW   /   01',fx.filter(i=>i.id==='kaiju-xiangliu-small'),'相柳小招沿用原版。這裡與「全部特效」共用同一筆評分和備註。'],
  fresh:['本輪新增特效','FX   /   NEW',fx.filter(i=>i.fresh),'新增的獨立預覽會在這裡集中顯示。與全部特效共用通過、需調整及備註紀錄。'],
  fx:['特效檢視','FX',fx,'自動循環播放可見項目。遊戲模組以固定機位重播，模擬走位、片段與原始素材各自標註。點 ⤢ 放大檢查。'],
  risk:['插畫疑慮','ART DIRECTION',art.filter(i=>i.risk),'依角色輪廓、描線、材質、光色和相鄰鏡頭篩選。列入疑慮只是建議，審核狀態由你決定。'],
  shipo:['石破 · 成年 V4','CHARACTER',art.filter(i=>i.shipo).sort((a,b)=>Number(!!b.alt)-Number(!!a.alt)),'左為現行圖，右為修訂候選。另見 <a target="_blank" href="art/v4.webp">成年 V4 設定稿 ↗</a>。相同圖像在各頁共用紀錄。'],
  art:['圖像總覽','GALLERY',art,'含一般與高畫質過場、結局、立繪、招式及影片。可用檔名定位，影片靜音播放。']
};
let values={}, mode, items=[], subset=[], page, status, zoomed, paused=matchMedia('(prefers-reduced-motion: reduce)').matches, speed=1;
const size=6, grid=$('#grid'), dlg=$('#zoom'), active=new Map();
const storageWarning='無法寫入本機，請先匯出紀錄。';
try {values=JSON.parse(localStorage.getItem(key)||'{}')||{};} catch {$('#notice').textContent=storageWarning}
function record(i){return values[i.id]||{state:'todo',note:''}}
function save(i,patch){
  values[i.id]={...record(i),...patch,time:new Date().toISOString()};
  persist(); progress();
}
function persist(){
  try {localStorage.setItem(key,JSON.stringify(values));$('#notice').textContent='已存於此瀏覽器 · 換裝置請先匯出'}
  catch {$('#notice').textContent=storageWarning}
}
function progress(){
  const count=s=>items.filter(i=>record(i).state===s).length, a=count('pass'), b=count('fix');
  $('#done').textContent='已審 '+(a+b)+' / '+items.length;
  $('#tally').textContent=a+' 通過 · '+b+' 需調整';
  $('.bar i').style.width=100*a/items.length+'%';$('.bar b').style.width=100*b/items.length+'%';
}
function loadPage(){
  mode=Object.hasOwn(section,location.hash.slice(1))?location.hash.slice(1):'fx';
  const [title,tag,data,guide]=section[mode];items=data;
  document.body.classList.toggle('revisions',mode==='fixes'||mode==='pilot');
  if(dlg.open)dlg.close();
  $('#title').textContent=title;$('#guide').innerHTML=guide;$('#chapter').textContent='ENDLESS WAR   /   '+tag;
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+mode));
  for(const [field,prompt] of [['group','全部分類'],['role','全部角色'],['kind','全部類型']]){
    const sel=$('#'+field);sel.replaceChildren(new Option(prompt,''));
    for(const val of new Set(items.map(i=>i[field]).filter(Boolean)))sel.add(new Option(val,val));
  }
  reset();window.scrollTo(0,0);
}
function reset(){
  for(const id of ['q','group','role','kind'])$('#'+id).value='';
  status='all';filter();
}
function filter(){
  const query=$('#q').value.toLowerCase().trim();
  subset=items.filter(i=>['group','role','kind'].every(field=>!$('#'+field).value||i[field]===$('#'+field).value)
    &&(status==='all'||(status==='note'?record(i).note.trim():record(i).state===status))
    &&[i.name,i.role,i.description,i.source,i.id,record(i).note].join(' ').toLowerCase().includes(query));
  for(const b of $('#tabs').children)b.classList.toggle('on',b.dataset.status===status);
  page=0;render();
}
function stop(el){
  if(active.has(el)){active.get(el)();active.delete(el);el.replaceChildren()}
}
function playArt(el,i){
  const videos=[];
  for(const [path,label] of [[i.url,i.alt?'現行':''],[i.alt,'修訂候選']]){
    if(!path)continue;
    const video=path.endsWith('.mp4'), a=document.createElement(video?'video':'a');
    const box=document.createElement('div');box.className='slot';
    if(video){
      a.muted=a.loop=a.playsInline=true;a.src=path;a.controls=dlg.open;videos.push(a);
    }else{
      const img=new Image();img.alt=i.name;img.src=path;a.href=path;a.target='_blank';a.append(img);
    }
    box.append(a);el.append(box);
    if(label){const tag=document.createElement('span');tag.textContent=label;box.append(tag)}
  }
  if(i.baseId && i.alt){
    const [base,layer]=el.querySelectorAll('img'),link=el.closest('article').querySelector('.source');
    const a=layer.parentElement;
    a.removeAttribute('href');link.removeAttribute('href');link.textContent='試稿載入中…';
    layer.style.visibility='hidden';
    Promise.all([base.decode(),layer.decode()]).then(()=>{
      if(!a.isConnected)return;
      const proof=birdProof(base,layer);
      proof.setAttribute('aria-label',i.name);layer.replaceWith(proof);
      proof.toBlob(blob=>{
        if(!a.isConnected||!blob)return;
        a.href=link.href=URL.createObjectURL(blob);link.textContent='開啟試稿原尺寸 ↗';
        url=a.href;
      });
    }).catch(()=>{if(a.isConnected)link.textContent='試稿未載入，請重新整理。'});
  }
  let url;
  const apply=fn=>videos.forEach(fn);
  return Object.assign(()=>{if(url)URL.revokeObjectURL(url);apply(v=>{v.pause();v.removeAttribute('src');v.load()})},{
    pause:(p=true)=>apply(v=>p?v.pause():v.play().catch(()=>{})),speed:n=>apply(v=>v.playbackRate=n),
    replay:()=>apply(v=>{v.currentTime=0;v.play().catch(()=>{})})
  });
}
function start(el){
  if(active.has(el)||!el.isConnected)return;
  const i=byId.get(el.closest('article').dataset.id);
  try{
    const p=i.url?playArt(el,i):i.baseId?mountComparison(el,i):mount(el,i);
    active.set(el,p);p.speed(speed);p.pause(paused);
  }catch(e){el.textContent='無法播放，請重試或開啟來源。';console.error(i.id,e)}
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(!entry.isIntersecting)stop(entry.target);
  for(const entry of entries)if(entry.isIntersecting&&!dlg.open)start(entry.target);
});
function release(){
  observer.disconnect();for(const el of active.keys())stop(el);
}
function refresh(i){
  for(const card of document.querySelectorAll('article')){
    if(card.dataset.id!==i.id)continue;
    card.dataset.state=record(i).state;
    for(const btn of card.querySelectorAll('[data-vote]')){
      const selected=btn.dataset.vote===record(i).state;
      btn.classList.toggle('on',selected);btn.setAttribute('aria-pressed',selected);
    }
    const note=card.querySelector('textarea');if(note!==document.activeElement)note.value=record(i).note;
  }
}
function card(i,detail=false){
  const a=document.createElement('article');a.dataset.id=i.id;
  if(i.url)a.className='art';
  a.innerHTML='<div class="media"><div class="slot player" style="display:flex"></div><div class="flag"></div><button class="maximize" aria-label="放大檢視">⤢</button></div><div class="body"><div class="row"><div><div class="meta"></div><h3></h3></div><div class="tools"><button class="replay">↻ 重播</button></div></div><div class="description"></div><a class="source" target="_blank"></a><div class="votes"><button data-vote="pass">✓ 通過</button><button data-vote="fix">需調整</button><button data-vote="todo">待審</button></div><textarea rows="2" placeholder="備註，例如命中時火光太短…"></textarea></div>';
  const get=s=>a.querySelector(s), player=get('.player');
  get('.flag').textContent=i.kind;get('.meta').textContent=i.group+'  /  '+i.role;
  get('h3').textContent=i.name;get('.description').textContent=i.description;
  const link=get('.source');link.textContent=i.source+' ↗';link.href=i.url||'../../'+i.source.split('#')[0];
  get('.maximize').hidden=detail;get('.maximize').onclick=()=>openOne(i);
  const still=i.url&&!i.url.endsWith('.mp4');get('.replay').hidden=still;
  if(detail&&!still){
    const p=document.createElement('button');p.textContent='播放 / 暫停';let stopped=paused;
    p.onclick=()=>active.get(player)?.pause(stopped=!stopped);get('.tools').prepend(p);
    const s=document.createElement('button');s.textContent='0.5×';s.onclick=()=>{s.classList.toggle('on');active.get(player)?.speed(s.classList.contains('on')?.5:1)};get('.tools').prepend(s);
  }
  get('.replay').onclick=()=>{start(player);active.get(player)?.replay()};
  get('.votes').onclick=e=>{
    const state=e.target.dataset.vote;if(!state)return;
    save(i,{state});refresh(i);
    if(state==='fix')get('textarea').focus({preventScroll:true});
  };
  const note=get('textarea');note.value=record(i).note;
  note.setAttribute('aria-label',i.name+'備註');if(i.url)note.placeholder='備註，例如肩甲與上一幕不同…';
  note.oninput=()=>{save(i,{note:note.value});refresh(i)};
  if(i.baseId)attachTools(a,i,record(byId.get(i.baseId)));
  return a;
}
function render(){
  release();progress();grid.replaceChildren();
  const pages=Math.max(1,Math.ceil(subset.length/size));
  const visible=subset.slice(page*size,(page+1)*size);
  for(const i of visible){
    const a=card(i);grid.append(a);refresh(i);observer.observe(a.querySelector('.player'));
  }
  if(!visible.length)grid.textContent='沒有符合項目，請變更篩選。';
  $('#total').textContent='符合 '+subset.length+' 項';$('#page').replaceChildren(...Array.from({length:pages},(_,j)=>new Option((j+1)+' / '+pages,j,false,page===j)));
  $('#prev').disabled=!page;$('#next').disabled=page+1>=pages;
}
function openOne(i){
  if(!i)return;release();zoomed=subset.indexOf(i);
  $('#pos').textContent=(zoomed+1)+' / '+subset.length;
  $('#back').disabled=zoomed===0;$('#forward').disabled=zoomed+1===subset.length;
  $('#detail').replaceChildren(card(i,true));
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
  refresh(i);start($('#detail .player'));
}
$('#back').onclick=()=>openOne(subset[zoomed-1]);$('#forward').onclick=()=>openOne(subset[zoomed+1]);
dlg.onkeydown=e=>{if(e.target.tagName!=='TEXTAREA'&&['ArrowLeft','ArrowRight'].includes(e.key))openOne(subset[zoomed+(e.key==='ArrowLeft'?-1:1)])};
$('#close').onclick=()=>dlg.close();dlg.onclose=()=>{$('#detail').replaceChildren();render()};
$('#page').onchange=e=>{page=Number(e.target.value);render();$('.filter').scrollIntoView()};
$('#prev').onclick=()=>{page--;render();$('.filter').scrollIntoView()};
$('#next').onclick=()=>{page++;render();$('.filter').scrollIntoView()};
$('#tabs').onclick=e=>{if(e.target.dataset.status){status=e.target.dataset.status;filter()}};
$('#reset').onclick=reset;
for(const el of document.querySelectorAll('.filter input,.filter select'))el.oninput=filter;
function playback(){
  $('#pause').textContent=paused?'播放全部':'暫停全部';$('#slow').classList.toggle('on',speed!==1);
  for(const p of active.values()){p.speed(speed);p.pause(paused||document.hidden)}
}
$('#pause').onclick=()=>{paused=!paused;playback()};$('#slow').onclick=()=>{speed=speed===1?.5:1;playback()};
document.addEventListener('visibilitychange',playback);
function download(text,ext,mime){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));
  a.download=(mode==='fixes'||mode==='pilot'?'EW-review-v3-':'EW-review-')+new Date().toISOString().slice(0,10)+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$('#save').onclick=()=>download(JSON.stringify({schema:key,records:values},null,2),'json','application/json');
$('#csv').onclick=()=>{
  const rows=[['識別碼','分組','角色','名稱','類型','審核','備註','檔案','說明','更新時間'],...all.map(i=>{
    const v=record(i);return [i.id,i.group,i.role,i.name,i.kind,labels[v.state],v.note,i.source,i.description,v.time||''];
  })];
  const esc=s=>'"'+String(s).replace(/^[\s]*[+=@-]/,"'$&").replaceAll('"','""')+'"';
  download('\uFEFF'+rows.map(row=>row.map(esc).join(',')).join('\r\n'),'csv','text/csv;charset=utf-8');
};
$('#read').onclick=()=>$('#upload').click();
$('#upload').onchange=async e=>{
  const input=e.target;
  try{
    const data=JSON.parse(await input.files[0].text());
    if(data.schema!==key||!data.records)throw Error();
    const add=Object.entries(data.records).filter(([id,val])=>byId.has(id)&&Object.hasOwn(labels,val?.state)&&typeof val.note==='string');
    if(!add.length)throw Error();
    if(!confirm('合併 '+add.length+' 筆紀錄？同一項目的舊備註與決定將被取代。'))return;
    for(const [id,val] of add)values[id]={state:val.state,note:val.note,time:String(val.time||'')};
    persist();filter();
  }catch{$('#notice').textContent='未匯入，請選擇本頁匯出的 JSON 紀錄。'}
  finally{input.value=''}
};
window.onhashchange=loadPage;loadPage();playback();
