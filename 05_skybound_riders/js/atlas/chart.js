import {icon} from '../icons.js?v=r54-world';
import {translate} from '../i18n.js?v=r54-infinity';
import {clamp} from '../math.js?v=r54-world';
import {launchNames,atlas,detailFor,departuresFor,discovery,portals,tourFor,localKey,
        gatesFor,meters,horizontal,nearestZone,zones,contains} from './catalog.js?v=r54-world';
import {loadTile,retryTile,view,grid,tickDistance,terrain,surround,clampPosition} from './surface.js?v=r54-world';
import {markers} from './markers.js?v=r54-infinity';
import {mapGestures} from './gestures.js?v=r54-world';

function starts(o){
  const names=launchNames[o.map];
  return departuresFor(o).map((s,i)=>({...s,index:i,key:'start'+i,kind:'start',
    name:names&&o.mode==='free'?names[i]:'chartStart'}));
}
function gateRows(o,flight){
  if(flight)return flight.goals.gates.map((g,i)=>({...g,kind:'hoop',number:i+1}));
  return gatesFor(o);
}
const stop=(value,text)=>`<option value="${value}">${text}</option>`;
const pad=i=>('0'+i).slice(-2);

export function openChart(host,state,close){
  const {session:flight,pick,settings:{lang}}=state;
  const t=key=>translate(lang,key);
  const o={...pick};
  const free=o.mode==='free',race=o.mode==='race',wild=o.map==='wild';
  const main=atlas[o.map].base;
  const goals=flight?.goals;
  if(wild&&flight&&!race)o.zone=goals.tour||goals.waypoint?.zone||nearestZone(flight.f,o.zone);
  let selected=race?(goals?.index||0)+1:free?
    (flight?(goals.tour?'tour':goals.waypoint?.key||''):state.plan||'tour'):'';
  let camera=null,overview=false,tile=detailFor(o),entries=[],pins=[],route=[],start;
  const initial=selected;
  let disposed=false,frame=0,targets=[],v,reserved=[];
  const seen=new Set(),controller=new AbortController(),{signal}=controller;
  const control=(key,symbol)=>`<button type="button" class="atlas-action" data-cmd="${key}" aria-label="${t(key)}" title="${t(key)}">${symbol}</button>`;
  const select=(key,label,glyph)=>`<label class="map-select">${icon(glyph)}<select data-map-field="${key}" aria-label="${t(label)}"></select>${icon('down')}</label>`;
  const areaSelect=wild&&(!flight||!race);
  const showStart=!flight&&!wild&&free;
  const actionStart=free||!flight;
  const text=flight?t('continue'):t('apply');
  host.innerHTML=`<section class="chart" aria-label="${t('chart')}">
    <header class="chart-header">
      <button type="button" class="tool" data-do="back" aria-label="${t('back')}">${icon('back')}</button>
      <div><small>${t('chart')} <i>/</i> ${t(o.mode)}</small><h1>${t(o.map)}</h1></div>
      <div class="chart-tabs">
        <button type="button" data-cmd="overview">${t('areaAll')}</button>
        <button type="button" data-cmd="detail">${t('areaDetail')}</button>
      </div>
    </header>
    <div class="chart-viewport">
      <canvas class="survey" tabindex="0" aria-label="${t('mapHelp')}"></canvas>
      <div class="map-north" aria-hidden="true">N<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 1L22 22 12 17Z" fill="#ff9c4f"/><path d="M12 1L2 22 12 17Z" fill="#fff4df"/></svg></div>
      <div class="map-tools">${control('zoomIn','+')+control('zoomOut','−')+control('recenter',icon('sight'))}</div>
      <div class="chart-scale"></div>
      <div class="map-hint">${t('mapLoading')}</div>
      <button class="chart-reload" type="button" hidden data-cmd="reload">${icon('retry')}${t('mapMissing')} · ${t('retry')}</button>
    </div>
    <div class="chart-panel">
      <div class="chart-key">
        <span class="location">${icon('course')}${t(flight?'position':'chartStart')}</span>
        <span class="way">${icon(race?'race':'pin')}${t(race?'raceLine':'landmarks')}</span>
        ${flight?`<span class="loot"><i></i>${t('cargoDot')}</span><span class="risk"><i></i>${t('dangerDot')}</span>`:
          `<span class="chart-hint">${t('mapHelp')}</span>`}
      </div>
      <div class="map-fields">
        ${areaSelect?select('zone','mapArea','map'):showStart?select('departure','choosePoint','free'):''}
        ${select('spot',race?'gate':free?'waypoint':'landmarks',race?'race':'pin')}
      </div>
      <div class="chart-caption" aria-live="polite"></div>
      <div class="chart-actions">
        ${free?`<button type="button" data-cmd="clear">${t(flight?'cancelTarget':'explore')}</button>`:''}
        <button type="button" data-cmd="go" class="button gold">${icon(actionStart?'course':'play')}<b>${text}</b>${icon('next','edge')}</button>
      </div>
    </div>
  </section>`;
  const find=key=>host.querySelector(key),canvas=find('.survey'),c=canvas.getContext('2d',{alpha:false});
  const viewport=find('.chart-viewport'),scaleBar=find('.chart-scale'),caption=find('.chart-caption');
  const go=find('[data-cmd=go] b'),note=find('.map-hint'),retry=find('.chart-reload');
  const chooser=find('[data-map-field=spot]'),drawer=find('[data-map-field=zone]'),launch=find('[data-map-field=departure]');
  if(drawer)drawer.innerHTML=zones.map(k=>stop(k,t(k))).join('');
  if(launch)launch.innerHTML=launchNames[o.map].map((k,i)=>stop(i,t(k))).join('');
  const same=()=>!!flight&&initial===selected&&(selected!=='tour'||goals.tour===localKey(o));
  function updatePanel(){
    tile=detailFor(o);
    const choices=starts(o);
    start=choices[o.departure]||choices[0];
    if(drawer)drawer.value=o.zone;
    if(launch)launch.value=o.departure;
    entries=discovery[o.map].filter(p=>!wild||p.zone===o.zone&&p.kind!=='zone');
    if(free&&selected&&selected!=='tour'&&!entries.some(p=>p.key===selected)){
      const foreign=discovery[o.map].find(p=>p.key===selected);
      if(foreign)entries.push(foreign);else selected='tour';
    }
    pins=entries.concat(choices);
    route=race?gateRows(o,flight):[];
    if(race){
      const next=goals?.index||0;
      chooser.innerHTML=route.map((p,i)=>stop(i+1,(i<next?'✓ ':'')+t('gate')+' '+pad(i+1)+' / 08')).join('');
      chooser.value=selected;
    }else{
      const first=free?stop('tour',t('tour')):'';
      const position=flight?t('position'):t('chartStart');
      chooser.innerHTML=first+entries.map(p=>stop(p.key,t(p.key))).join('')+stop('',position);
      chooser.value=selected;
    }
    let heading='',metrics='';
    const from=flight?.f||start;
    if(free&&selected==='tour'){
      route=same()?[goals.waypoint,...goals.queue].filter(Boolean):tourFor(o);
      const len=route.reduce((d,p,i)=>d+horizontal(i?route[i-1]:from,p),0);
      heading=t(route[0].key)+' › '+t(route.at(-1).key);
      metrics=route.length+' '+t('chartStop')+' · '+meters(len);
    }else if(selected){
      const mark=race?route[selected-1]:entries.find(p=>p.key===selected);
      if(free)route=[mark];
      heading=race?t(localKey(o)+'Run'):t(mark.key);
      metrics=meters(horizontal(from,mark))+(race&&!flight?'':' · '+t('seaLevel')+' '+Math.round(mark.y)+' m');
    }else{
      heading=t(localKey(o)+(free?'':'Run'));
      metrics=free?t('seaLevel')+' '+Math.round(from.y)+' m':t(o.mode);
    }
    caption.innerHTML=`<strong>${heading}</strong><span>${metrics}</span>`;
    go.textContent=same()?text:free&&selected?t(selected==='tour'?'tourStart':'chooseTarget'):
      !flight?t('takeHere'):text;
    find('[data-cmd=clear]')?.toggleAttribute('hidden',!selected&&!goals?.waypoint);
    find('.chart').dataset.area=localKey(o);
    find('.chart').dataset.target=selected;
  }
  function request(){
    if(!disposed&&!frame)frame=requestAnimationFrame(redraw);
  }
  function art(sheet){
    const entry=loadTile(sheet);
    if(!entry.image&&!entry.error&&!seen.has(entry)){
      seen.add(entry);
      entry.ready.then(()=>{seen.delete(entry);request()});
    }
    return entry;
  }
  let size=0,width=0,height=0,baseScale=1;
  function roof(){return size/Math.max(520,tile.span*.085)}
  function frameCamera(){
    if(overview)return {x:main.x,z:main.z,k:baseScale};
    // Fit local surveys to the important points. Keep the nose and first
    // destination on the same screen, even on a narrow handset.
    const list=[flight?.f||start,...route,...(race?[]:entries.filter(p=>contains(tile,p)))];
    if(!flight&&!race&&!wild)list.push(...starts(o).filter(p=>contains(tile,p)));
    const xs=list.map(p=>p.x),zs=list.map(p=>p.z);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
    const centre={x:(left+right)/2,z:(top+bottom)/2};
    const fit=Math.min(width*.73/Math.max(1,right-left),height*.73/Math.max(1,bottom-top));
    const k=clamp(Math.min(fit,1.65*size/tile.span),baseScale,roof());
    return {...centre,k};
  }
  function dimensions(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    if(!w||!h)return;
    const old=size;
    width=w;height=h;size=Math.min(w,h);
    baseScale=size/main.span;
    const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1320000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    if(camera&&old)camera.k*=size/old;
    const rect=viewport.getBoundingClientRect();
    reserved=[find('.map-tools'),find('.map-north'),scaleBar].map(el=>{
      const r=el.getBoundingClientRect();
      return {x:(r.x-rect.x)*w/rect.width,y:(r.y-rect.y)*h/rect.height,w:Math.max(el===scaleBar?98:0,r.width*w/rect.width),h:r.height*h/rect.height};
    });
    request();
  }
  function redraw(){
    frame=0;
    if(disposed||!size)return;
    camera??=frameCamera();
    camera.k=clamp(camera.k,baseScale,roof());
    Object.assign(camera,clampPosition(main,camera,width,height,camera.k));
    v=view(width,height,camera.x,camera.z,camera.k);
    const display=overview&&camera.k<=baseScale*2.3;
    const {sheet,drawn,error}=terrain(c,v,o,display,art);
    note.hidden=drawn||error;
    retry.hidden=!error;
    canvas.dataset.ready=error?'error':drawn?'yes':'pending';
    canvas.dataset.sheet=sheet.file;
    canvas.dataset.scale=camera.k.toFixed(7);
    grid(c,v,main);
    surround(c,width,height);
    const points=wild&&display?portals:pins;
    // Other regional starts are selectable on the overview. In flight,
    // a marker may change guidance only, never the actual flight position.
    targets=markers(c,v,{points,route,flight,start,selected,t,reserved,overview:display,race,tour:selected==='tour'});
    const tick=tickDistance(Math.min(width*.24,95)/camera.k);
    scaleBar.style.width=Math.round(camera.k*tick)+'px';
    scaleBar.textContent=meters(tick);
    for(const key of ['overview','detail'])find('[data-cmd='+key+']').setAttribute('aria-pressed',String(display===(key==='overview')));
    find('[data-cmd=zoomIn]').disabled=camera.k>=roof()-.000001;
    find('[data-cmd=zoomOut]').disabled=camera.k<=baseScale+.000001;
  }
  function reset(all=false){overview=all;camera=null;request()}
  function focus(p,k){
    overview=false;
    camera={x:p.x,z:p.z,k:k||Math.max(camera?.k||0,size/(tile.span*.45))};
    request();
  }
  function chooseSpot(key,manual=false){
    selected=race?Number(key):key;
    updatePanel();
    if(!key||key==='tour')reset();
    else{
      const p=race?route[selected-1]:entries.find(p=>p.key===key);
      if(manual)focus(p,Math.max(camera?.k||0,size/(tile.span*.48)));
      else request();
    }
  }
  function region(id){
    if(!areaSelect)return;
    o.zone=id;selected=race?1:free?'tour':'';
    updatePanel();reset();
  }
  function takeoff(i){
    o.departure=i;updatePanel();
    reset();
  }
  function tap({x,y}){
    const label=targets.find(({rect:r})=>r&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
    let best,dist=1e9;
    if(!label)for(const hit of targets){
      if(hit.rect)continue;
      const d=Math.hypot(x-hit.x,y-hit.y);
      if(d<hit.r+4&&d<dist){best=hit;dist=d}
    }
    const p=(label||best)?.point;
    if(!p)return;
    if(p.kind==='hoop'){chooseSpot(p.number);return;}
    if(p.kind==='zone'){
      if(!flight){region(p.zone);return;}
      if(free){o.zone=p.zone;chooseSpot(p.key,true);}
      else if(!race)region(p.zone);
      return;
    }
    if(p.kind==='start'){if(showStart)takeoff(p.index);else focus(p);return;}
    if(!race)chooseSpot(p.key);
  }
  function move(a,b,factor){
    if(!v||!camera)return;
    const pivot={x:camera.x+(a.x-width/2)/camera.k,z:camera.z+(a.y-height/2)/camera.k};
    const k=clamp(camera.k*factor,baseScale,roof());
    camera={x:pivot.x-(b.x-width/2)/k,z:pivot.z-(b.y-height/2)/k,k};
    if(factor!==1){
      overview=k<=baseScale*1.1;
      if(wild&&!overview&&areaSelect&&v.scale<baseScale*2.3){
        const zone=nearestZone(pivot);
        if(contains(atlas.wild.zones[zone].detail,pivot)&&o.zone!==zone){
          o.zone=zone;selected=race?1:free?'tour':'';updatePanel();
        }
      }
    }
    request();
  }
  function zoom(factor){
    const x={x:width/2,y:height/2};
    move(x,x,factor);
  }
  const center=()=>focus(flight?.f||start,size/Math.min(tile.span*.55,3400));
  function finish(plan){
    if(flight&&(plan===initial&&same()||!free))close();
    else close({...o,plan:free?plan:''});
  }
  host.addEventListener('click',e=>{
    const cmd=e.target.closest('[data-cmd]')?.dataset.cmd;
    if(cmd==='go')finish(selected);
    if(cmd==='clear')finish('');
    if(cmd==='overview'||cmd==='detail')reset(cmd==='overview');
    if(cmd==='recenter')center();
    if(cmd==='zoomIn'||cmd==='zoomOut')zoom(cmd==='zoomIn'?1.62:1/1.62);
    if(cmd==='reload'){retryTile(main);retryTile(tile);request()}
  },{signal});
  chooser.addEventListener('change',()=>chooseSpot(chooser.value,true),{signal});
  drawer?.addEventListener('change',()=>region(drawer.value),{signal});
  launch?.addEventListener('change',()=>takeoff(Number(launch.value)),{signal});
  mapGestures(canvas,{move,zoom,tap,center},signal);
  updatePanel();dimensions();
  const observer=new ResizeObserver(dimensions);observer.observe(viewport);
  canvas.focus({preventScroll:true});
  return {dispose(){disposed=true;controller.abort();observer.disconnect();cancelAnimationFrame(frame);seen.clear()}};
}
