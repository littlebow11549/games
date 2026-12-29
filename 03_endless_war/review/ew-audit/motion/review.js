import {skeleton,diagnostics} from './rig-panel.js';
import * as T from 'three';
import {heroes,actor,other,routes,cue,tick,sequence,rawStart,rawStep} from './motion.js?v=3';
import {enableHero} from '../../../js/world/stage11-art.js';
const $=key=>document.getElementById(key), data=await fetch('./motion.json').then(r=>r.json());
const canvas=$('view'),sel=$('profile'),tab=$('tab'),search=$('search');
let renderer;
try {
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.setScissorTest(true);
} catch { $('pending').textContent='此裝置無法開啟 WebGL。仍可查看清單與數據。'; }
const labels={idle:'待機',walk:'步行',run:'跑步',move:'移動',guard_run:'持盾跑步',guard_hold:'舉盾',guard_up:'架盾',guard_bash:'收盾反擊',quake:'震地',arrival:'登場',dive:'俯衝',charge:'衝撞',attack:'攻擊',fall:'倒地',death:'死亡',roll:'翻滾',football_save:'閃避',hit_to_body_01:'受擊',hit:'受擊',hurt:'受擊',punch_right:'右拳',punch_left:'左拳',punch_finish:'終結拳',shoot:'射擊',slash:'揮擊',skill:'技能',invoke:'大招',tidal_cry:'潮汐大招',link_cast:'合體施放',chop:'劈砍',roar:'咆哮',sweep:'橫掃',heavy:'重擊',peck:'啄擊',wave:'波動',spear_thrust:'突刺',spear_drive:'重刺',evade:'閃避',recoil:'後仰',first:'一段',second:'二段',fan:'扇擊'};
let def=heroes[0],file='',row,options=[],selected,actors=[],layout=[],generation=0,angle=.2,zoom=1,playing=true,elapsed=0,duration=0,events=[],at=-1,dirty=true;
const paired=f=>f==='ar114/xuangui.glb'||/^tripo4\/(mini|pao)(-far)?\.glb$/.test(f);
let describeRig=()=>{},bonesOn=new URLSearchParams(location.search).get('bones')==='1';
diagnostics(heroes).then(fn=>{describeRig=fn;fn(file||def.model+'.glb')}).catch(()=>$('rigSummary').textContent='檢測資料未載入');
function overlay(){
 $('overlay').setAttribute('aria-pressed',bonesOn);
 $('overlay').textContent=bonesOn?'隱藏骨架':'顯示骨架';
 for(const v of layout)v.bones.visible=bonesOn;
 dirty=true;
}
$('overlay').onclick=()=>{bonesOn=!bonesOn;overlay()};overlay();
$('closer').onclick=()=>{zoom=Math.max(.25,zoom/1.3);dirty=true};
$('wider').onclick=()=>{zoom=Math.min(1.6,zoom*1.3);dirty=true};
const people=$('people');
for(const h of heroes){
  const b=document.createElement('button');b.textContent=h.nameZh;b.dataset.id=h.id;
  b.onclick=()=>{def=h;file='';selector.value='';if(tab.value==='source')tab.value='actions';change()};people.appendChild(b);
}
const selector=document.createElement('select');selector.ariaLabel='其他角色';selector.add(new Option('其他角色與巨獸（'+data.others.length+'）',''));
for(const o of data.others)selector.add(new Option(o.nameZh+' · '+o.file.replace('.glb',''),o.file));
people.appendChild(selector);
selector.onchange=()=>{file=selector.value;tab.value=file?'clips':'actions';change()};
sel.onchange=tab.onchange=change;
search.oninput=()=>renderList();
const deg=n=>n==null?'—':n.toFixed(1)+'°';
function change(){
  describeRig(file||def.model+'.glb');
  for(const b of people.querySelectorAll('button'))b.setAttribute('aria-pressed',!file&&b.dataset.id===def.id);
  tab.hidden=!!file;sel.hidden=!!file||tab.value==='source';search.value='';
  row=file?data.others.find(o=>o.file===file):data.profiles.find(h=>h.id===def.id&&h.profile===sel.value);
  if(tab.value==='actions'){
    options=[{label:'連續打斷',combo:true,name:'跑步 → 連擊 → 受擊 → 閃避'},
      ...row.before.records.map((c,i)=>({...c,event:routes(def)[i],after:row.after.records[i]}))];
  }else{
    const raw=tab.value==='source',src=raw?data.catalog.find(c=>c.file===def.model+'.glb').clips:row.clips;
    options=src.map(c=>({...c,label:labels[c.name]||c.name,after:row.polished?.find(x=>x.name===c.name)||c,raw}));
  }
  $('list').scrollTop=0;
  const query=new URLSearchParams(location.search);
  select(options.find(r=>r.name===query.get('clip'))||options[0]);
}
function renderList(){
  const list=$('list');list.replaceChildren();
  const filtered=options.filter(c=>(c.label+' '+c.name).toLowerCase().includes(search.value.toLowerCase()));
  $('totals').innerHTML='<span>'+filtered.length+' / '+options.length+' 項</span><span>'+(tab.value==='source'?'秒數':'每步最大轉角')+'</span>';
  if(!filtered.length)list.textContent=options.length?'沒有符合的動作':'本體沒有內嵌片段，請查看完整片段。';
  for(const c of filtered){
    const b=document.createElement('button');b.setAttribute('aria-pressed',selected===c);
    const n=document.createElement('span'),label=document.createElement('b'),sub=document.createElement('small');
    label.textContent=c.label;sub.textContent=(c.name===c.label?'':c.name+'　')+(c.sec?c.sec+' s':'')+(c.derived?'　衍生':'');n.append(label,sub);
    const v=document.createElement('em');v.textContent=c.combo?'A / B':c.raw?c.sec+' s':deg(c.peak.degrees);
    if(c.peak?.degrees>45||c.seam?.degrees>8)v.className='flag';
    b.append(n,v);b.onclick=()=>select(c);list.appendChild(b);
  }
}
function describe(c){
  $('title').textContent=row.nameZh+'　'+(c?.label||'無內嵌動畫');
  if(!c){$('stats').innerHTML='';$('info').textContent='請切換至完整片段。';return;}
  const pair=(!file||paired(file))&&!c.raw;
  $('stage').classList.toggle('dual',pair);$('right').hidden=!pair;$('right').textContent=file==='ar114/xuangui.glb'?'流暢度候選':'正式版';
  $('left').textContent=pair?'更新前':c.raw?'GLB 原片':'模型片段';
  let stats;
  if(c.combo){
    const before=row.before.stress,after=row.after.stress;
    $('info').textContent='先看快速連擊，再看受擊後切閃避。下列數字是另外連續打斷 80 次的最大值，排除刻意瞬切的命中姿勢。';
    stats=[['切換首幀・更新前',deg(before.delta.degrees)],['切換首幀・更新後',deg(after.delta.degrees)],['同時播放',before.active+' → '+after.active]];
  }else if(c.raw){
    $('info').textContent='檔案原始動畫。未裁切或套用實戰速度。';
    stats=[['片段長度',c.sec+' s'],['軌道',c.tracks],['來源',def.model]];
  }else{
    $('info').textContent=(c.event?'使用遊戲指令播放，前後加入待機以觀察過渡。':'按完整時長播放，未套用戰鬥裁切或特效。')+
      ' 更新前最大轉角出現在 '+(c.peak.bone.replace(/^mixamorig/,'')||'無轉動')+'。'+
      (c.seam?' 循環首尾差 '+deg(c.seam.degrees)+(pair?' → '+deg(c.after.seam.degrees):'')+'。':'')+
      (c.name.startsWith('QA_')?' 這是驗證片段，相柳實戰使用程式姿態。':'');
    stats=[['更新前單步',deg(c.peak.degrees)],pair?['更新後單步',deg(c.after.peak.degrees)]:['軌道',c.tracks],['時長',c.sec+' s']];
  }
  $('stats').innerHTML=stats.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
}
function sceneFor(ar){
  const scene=new T.Scene(),camera=new T.OrthographicCamera();
  const fill=new T.HemisphereLight(0xfff6ea,0xaec4df,1.85),light=new T.DirectionalLight(0xffedd9,2.15);
  light.position.set(4,6,6);
  const rim=new T.DirectionalLight(0x81beff,2.2);rim.position.set(-4,4,-3);
  scene.add(fill,light,rim,ar.mesh);
  ar.mesh.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(ar.mesh,true),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  if(ar.hero){size.y=def.stats.height*1.32;size.x=size.y*.72;size.z=size.y*.6;center.set(0,size.y*.5,0);}
  const span=Math.max(size.y,size.x,size.z,.01);
  const grid=new T.GridHelper(span*4,26,0x536a7d,0x344756);
  grid.position.y=ar.hero?-.02:box.min.y;grid.material.transparent=true;grid.material.opacity=.55;
  const bones=skeleton(ar.mesh,bonesOn);scene.add(grid,bones);return {scene,camera,center,size,span,grid,bones};
}
function clear(){
  for(const {grid,bones} of layout){bones.dispose();grid.geometry.dispose();grid.material.dispose();}
  for(const ar of actors){
    ar.a.mixer.stopAllAction();
    ar.mesh.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose();for(const m of [o.material].flat())if(m){for(const k of Object.values(m))if(k?.isTexture)k.dispose();m.dispose();}});
  }
  actors=[];layout=[];duration=0;elapsed=0;
}
let actorKey='';
async function select(c){
  selected=c;renderList();describe(c);const id=++generation;
  if(!renderer)return;
  if(!c){clear();actorKey='';renderer.clear();$('pending').textContent='切換至完整片段';return;}
  const key=file||def.id+'/'+sel.value+'/'+tab.value;
  if(key!==actorKey){
    clear();actorKey='';$('pending').textContent='載入 '+row.nameZh+'…';
    try{
      const models=paired(file)?await Promise.all([other(file),other(file,true)]):file||c.raw?[await other(file||def.model+'.glb')]:await Promise.all([actor(def,sel.value,false),actor(def,sel.value,true)]);
      if(id!==generation)return;
      actors=models;layout=actors.map(sceneFor);actorKey=key;angle=file==='ar114/xuangui.glb'?-1.9:.2;zoom=1;
    }catch(e){$('pending').textContent='讀取失敗　'+e.message;return;}
  }
  $('pending').textContent='';reset();setPlay(true);
}
function reset(){
  if(!actors.length)return;
  const c=selected;
  at=-1;elapsed=0;events=[];
  if(c.combo||c.event){
    events=c.combo?sequence(def):[{label:'待機',sec:.45},{...c.event,sec:c.event.cue?c.sec:Math.max(2.5,c.sec)},{label:'回復',sec:.75}];
    duration=0;for(const e of events){e.start=duration;duration+=e.sec;}
    for(const a of actors){enableHero(a.hero,null);enableHero(a.hero,{},sel.value!=='game',sel.value==='art');}
  }else{
    for(const a of actors)rawStart(a,c.name);
    duration=actors[0].a.current.getClip().duration+.32;
  }
  advance(0);
}
function advance(dt){
  if(!duration)return;
  if(elapsed+dt>duration){reset();return;}
  do{
    if(events.length&&at+1<events.length&&elapsed>=events[at+1].start-1e-7){
      at++;for(const a of actors)cue(a,events[at]);
    }
    const delta=Math.min(dt,1/60,(events[at+1]?.start??Infinity)-elapsed);
    for(const a of actors)events.length?tick(a,delta):rawStep(a,delta);
    elapsed+=delta;dt-=delta;
  }while(dt>1e-7);
  $('now').textContent=events[at]?.label||selected.name;
  $('transport').value=elapsed/duration*1000;
  $('time').textContent=elapsed.toFixed(2)+' / '+duration.toFixed(2)+' s';dirty=true;
}
function draw(){
  if(!layout.length)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,view=w/layout.length;
  renderer.setSize(w,h,false);
  layout.forEach(({scene,camera,center,size,span},i)=>{
    const ratio=view/h,hh=Math.max(size.y*1.47,Math.max(size.x,size.z)*1.31/ratio)*zoom*.5;
    camera.top=hh;camera.bottom=-hh;camera.left=-hh*ratio;camera.right=hh*ratio;
    camera.near=.001;camera.far=span*20;camera.updateProjectionMatrix();
    camera.position.set(Math.sin(angle),.13,Math.cos(angle)).multiplyScalar(span*4).add(center);camera.lookAt(center);
    renderer.setViewport(i*view,0,view,h);renderer.setScissor(i*view,0,view,h);renderer.render(scene,camera);
  });dirty=false;
}
function setPlay(on){playing=on;$('play').textContent=on?'暫停':'播放';}
$('play').onclick=()=>setPlay(!playing);$('restart').onclick=()=>{reset();setPlay(true)};
$('front').onclick=()=>{angle=0;dirty=true};
$('transport').oninput=e=>{const f=+e.target.value/1000;setPlay(false);reset();advance(f*duration)};
let x;canvas.onpointerdown=e=>{x=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle-=(e.clientX-x)*.014;x=e.clientX;dirty=true;}};
new ResizeObserver(()=>{dirty=true}).observe(canvas);
let last=performance.now();
function frame(time){if(playing)advance(Math.min(.12,(time-last)/1000)*Number($('rate').value));last=time;if(dirty&&renderer)draw();requestAnimationFrame(frame)}
const query=new URLSearchParams(location.search);
def=heroes.find(h=>h.id===query.get('hero'))||def;
if(['review','art'].includes(query.get('profile')))sel.value=query.get('profile');
if(query.get('guardian')==='xuangui'){file='ar114/xuangui.glb';selector.value=file;}
const target=query.get('file');
if(target){
  const h=heroes.find(v=>v.model+'.glb'===target);
  if(h)def=h;
  else if(data.others.some(r=>r.file===target)){file=target;selector.value=file;}
}
if(bonesOn)$('rigs').open=true;
if(query.has('clip')||file)tab.value='clips';
change();requestAnimationFrame(frame);
