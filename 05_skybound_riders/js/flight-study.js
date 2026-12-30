import {createRenderer,createSession} from './engine.js?v=r54-infinity';
import {Controller} from './controls.js?v=r54-infinity';
import {bindBoostSecret} from './boost-secret.js?v=r54-infinity';
import {impactFeedback} from './impact.js?v=r54-impact';
import {AudioBus} from './audio.js?v=r54-world';
import {neutral} from './flight.js?v=r54-infinity';
import {depart,departures} from './soar.js?v=r54-world';
import {icon} from './icons.js?v=r54-world';
import {nextView,VIEWS,RIDERS,PREFS_KEY} from './config.js?v=r54-infinity';
import {createStore} from './goals.js?v=r54-infinity';
import {preferences,translate} from './i18n.js?v=r54-infinity';

const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
const streets=q.get('map')==='streets';
const dev=q.get('dev')==='all', storage=createStore(dev);
const prefs=preferences(q,storage),settings={...prefs,soar:true,view:'first'};
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const preview=storage.read('sbr.air.settings',{});
for(const k of ['audio','reduced']) if(typeof preview?.[k]==='boolean')settings[k]=preview[k];
if(VIEWS.includes(preview?.view))settings.view=preview.view;
if(VIEWS.includes(q.get('view')))settings.view=q.get('view');
if(dev&&['low','medium','high'].includes(q.get('quality')))settings.quality=q.get('quality');
const {lang}=settings,t=key=>translate(lang,key), path='../?lang='+lang;
const save=()=>storage.write('sbr.air.settings',{audio:settings.audio,reduced:settings.reduced,view:settings.view});
const impact=impactFeedback(settings);
const sound=new AudioBus(settings);
const startLabels=['soarA','soarB','soarC'];
let selected=Math.max(0,['high','dive','river'].indexOf(q.get('from')));
let session,renderer,phase='load',help=false,restart=false;
let last=0,frame=0,accumulator=0,scaled=1,frozen=false,hide=false,clearMsg,ui;
let hits=0,startFrame=0,since=0,debounce,resizePending=false;
const tick=1/90, durations=[], touch=$('touch'),deck=$('deck'),tools=$('tools'),canvas=$('sky');
const playing=()=>phase==='flying';
document.documentElement.lang=lang;
document.title=t('soarName')+' · SKYBOUND RIDERS';
document.body.classList.toggle('mobile',mobile);
if(streets){
  // The OSM attribution stays visible in clean flight and paused views.
  document.body.classList.add('withMap');
  const info=document.createElement('footer');
  info.id='mapCredit';
  const label=lang==='en'?'Map data':lang==='ja'?'地図データ':'圖資下載';
  const link=(text,href)=>{
    const a=document.createElement('a');
    a.textContent=text;a.href=href;a.target='_blank';a.rel='noopener noreferrer';
    a.addEventListener('click',()=>{if(playing())pause();});
    info.append(a);
  };
  link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright');
  link('ODbL','https://opendatacommons.org/licenses/odbl/1-0/');
  link(label,'./data.html?lang='+encodeURIComponent(lang));
  document.body.append(info);
}
document.body.classList.toggle('reduced',settings.reduced);
const control=new Controller(touch,playing,pause);
let unlimited=false;
const secret=bindBoostSecret({
  canHold:el=>!help&&(playing()&&el.classList.contains('winds')||
    ['ready','paused'].includes(phase)&&deck.contains(el)),
  active:()=>unlimited,t,resume:start,
  pause:()=>{if(!playing())return false;pause();return true;},
  change:on=>{
    unlimited=on;session.f.setUnlimited(on);
    document.body.classList.toggle('infinite',on);
  }
});
const name=(id)=>t(startLabels[id]);
const put=(e,s)=>{if(e.textContent!==s)e.textContent=s;};
const button=(action,img,label,extra='')=>`<button class="tool" data-action="${action}" title="${label}" aria-label="${label}" ${extra}>${icon(img)}</button>`;
function notify(s){
  clearTimeout(clearMsg);
  $('notice').hidden=false;
  $('notice').textContent=s;
  clearMsg=setTimeout(()=>$('notice').hidden=true,1450);
}
function set(p){
  secret.cancel();
  phase=p;document.body.dataset.phase=p;
  $('boot').hidden=p!=='load';
  $('fault').hidden=p!=='fault';
  tools.hidden=p==='fault';
  deck.hidden=!['ready','paused'].includes(p);
  touch.hidden=!playing();
  $('notice').hidden=true;
  drawTools();
  if(!deck.hidden)drawPanel();
}
function drawTools(){
  const audio=button('mute',settings.audio?'audio':'mute',t('soarEar')+' · '+t(settings.audio?'on':'off'),'aria-pressed="'+settings.audio+'"');
  const prev=playing()?`<div class="location">${icon('pin')}${name(selected)}</div>`:`<a class="back" href="${path}" aria-label="${t('soarBack')}" title="${t('soarBack')}">${icon('back')}<span>${t('soarBack')}</span></a>`;
  const option=v=>`<button type="button" data-camera-choice="${v}" aria-pressed="${settings.view===v}" title="${t(v)}${mobile?'':' (V)'}">${icon(v==='first'?'sight':v)}<span>${t(v)}</span></button>`;
  const pair=`<div class="viewBar" role="group" aria-label="${t('soarUse')}">${option('first')}${option('third')}</div>`;
  tools.innerHTML=prev+pair+'<div class="icons">'+audio+
    (playing()?button('hide','sight',t(hide?'soarShow':'soarHide')+' (H)'):button('help','help',t('soarHelp'))) +
    (document.fullscreenEnabled&&!mobile?button('full',document.fullscreenElement?'shrink':'expand',t('soarFull')):'')+
    (playing()?button('pause','pause',t('pause')+' (Esc)'):'')+'</div>';
}
function drawPanel(){
  const point=(p,i)=>`<button data-spot="${i}" aria-pressed="${selected===i}" class="spot">
    <span>${icon(['altitude','down','turbo'][i])}${name(i)}</span><small>${Math.round(p.y)} m</small></button>`;
  const views=VIEWS.map((v,i)=>`<button data-view="${v}" aria-pressed="${settings.view===v}">${icon(i? v:'sight')}${t(v)}</button>`).join('');
  const legend=(k,txt)=>`<span><b>${k}</b>${t(txt)}</span>`;
  const info=mobile?'':legend('A D','steer')+legend('E','up')+legend('Shift','down')+legend('W','accelerate')+legend('S','brake')+legend('Space','boost');
  if(help){
    deck.innerHTML=`<div class="help">
      <h2>${t('soarHelp')}</h2>
      <div class="bindings">${info}${mobile?'':legend('Q','rear')+legend('V','soarUse')+legend('Esc','pause')}</div>
      <p>${mobile?t('soarDrag'):t('soarTips')+(lang==='en'?'.':'。')}${lang==='en'?' ':''}${t('soarEase')}</p>
      <div role="group" aria-label="${t('soarUse')}" class="views">${views}</div>
      <div class="helpEnd"><button data-action="reduce" aria-pressed="${settings.reduced}">${icon(settings.reduced?'check':'options')} ${t('motion')}</button>
      ${impact.supported?`<button data-action="vibration" aria-pressed="${settings.vibration}">${icon(settings.vibration?'check':'options')} ${t('vibration')}</button>`:''}
      <button data-action="help" class="done">${t('soarDone')}</button></div>
    </div>`;
    return;
  }
  const resume=phase==='paused'&&!restart;
  deck.innerHTML=`<div class="panel">
      <div class="title">
        <div class="eyebrow"><i></i> SKYBOUND RIDERS</div>
        <h1>${t(resume?'paused':'soarName')}</h1>
      </div>
      <div class="choices" role="group" aria-label="${t('soarSite')}">${(session?.world.departures||departures).map(point).join('')}</div>
      <div class="launch"><button class="go" data-action="start">${t(resume?'continue':'start')} ${icon('arrow')}</button>
      <span class="hint">${t('soarTips')}</span></div>
    </div>`;
}
function install(){
  const drive=(key,glyph)=>`<button data-key="${key}" aria-label="${t(key)}">${icon(glyph)}</button>`;
  touch.innerHTML=`<div class="winds" data-view></div>
    <div id="metrics">
      <span><b id="velocity">0</b> km/h</span><i></i>
      <span>${icon('altitude')}<b id="height">0</b> m</span>
      <em><u id="energy"></u></em>
    </div>
    ${mobile?`<div data-stick aria-label="${t('steer')}"><i></i></div>
      <div class="trim">${drive('brake','slow')}${drive('accelerate','turbo')}${drive('boost','boost')}</div>`:''}`;
  ui={height:$('height'),speed:$('velocity'),energy:$('energy')};
}
function refresh(){
  const {f}=session;
  put(ui.height,Math.round(f.alt)+'');put(ui.speed,Math.round(f.speed*3.6)+'');
  ui.energy.style.transform='scaleX('+f.energy/100+')';
  ui.energy.parentElement.style.opacity=f.energy<99.7?'1':'0';
}
function view(v){
  if(!VIEWS.includes(v))return;
  settings.view=v;save();drawTools();
  if(!session)return;
  session.options.view=v;
  session.chase.reset=true;
  if(playing()){notify(t(v));tools.dataset.view=v;}
  else drawPanel();
  if(frozen||!playing())paint(0);
}
function emit(event,key){
  if(event==='hit'&&playing())impact.pulse();
  if(event==='hit'){notify(t('soarHit'));hits++;}
  if(event==='edge')notify(t('edge'));
  sound.play(event,key);
}
// Changing the drawing buffer size clears it. Never do that after the last
// draw of a frame. A running game consumes the request just before drawing.
function resize(){
  if(!session)return;
  if(playing()&&!frozen){resizePending=true;return;}
  resizePending=false;
  session.resize(innerWidth,innerHeight,scaled);
  paint(0);
}
function paint(dt,look=0,phase){
  session.draw(dt,look,phase);
  refresh();
  if(playing())sound.update(session.f,session.spray);
}
function select(i,draw=true){
  if(!session||!departures[i]||help||playing())return;
  selected=i;restart=true;
  depart(session,selected);session.f.setUnlimited(unlimited);hits=0;accumulator=0;
  drawPanel();if(draw)paint(0);
}
function pause(){
  if(!playing())return;
  impact.stop();
  control.clear();sound.stop();
  cancelAnimationFrame(frame);
  restart=false;help=false;
  set('paused');
}
function start(){
  if(!session||!['ready','paused'].includes(phase)||help)return;
  sound.start(session.options.id);
  sound.loading?.then(()=>{if(!sound.air&&playing()&&settings.audio)notify(t('soarNoSound'));});
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  restart=false;control.clear();last=0;since=0;startFrame=0;
  durations.length=0;
  set('flying');
  if(document.hidden)pause();
  else if(!frozen)frame=requestAnimationFrame(loop);
}
function step(seconds,input,draw=true,live=false){
  accumulator+=seconds;
  while(accumulator+1e-9>=tick){session.step(tick,input);accumulator-=tick;}
  if(draw)paint(Math.min(seconds,.12),input.look||0,live?accumulator/tick:undefined);
}
function loop(now){
  if(!playing()||frozen)return;
  const delta=last?now-last:1000/settings.fps;
  if(delta<1000/settings.fps-.78){frame=requestAnimationFrame(loop);return;}
  last=now;
  try{
    if(resizePending){
      resizePending=false;
      session.resize(innerWidth,innerHeight,scaled);
    }
    step(Math.min(.135,delta*.001),control.read(),true,true);
  }
  catch(error){fail(error);return;}
  if(dev){durations.push(delta);if(durations.length>360)durations.shift();}
  if(!since)since=now;
  if(++startFrame>=6&&now-since>2000){
    const rate=(startFrame-1)*1000/(now-since),prev=scaled;
    if(rate<settings.fps*.74)scaled=Math.max(.64,scaled-.09);
    else if(rate>settings.fps*.946)scaled=Math.min(1,scaled+.04);
    if(prev!==scaled)resizePending=true;
    startFrame=1;since=now;
  }
  if(playing())frame=requestAnimationFrame(loop);
}
function fail(error){
  console.error(error);cancelAnimationFrame(frame);sound.stop();control.clear();
  set('fault');
  $('fault').innerHTML=`<p>${t('failed')}</p><button class="go" data-action="retry">${t('retry')}</button><a href="${path}">${t('soarBack')}</a>`;
}
function mute(){
  settings.audio=!settings.audio;
  if(settings.audio&&settings.volume===0)settings.volume=.58;
  sound.refresh();save();drawTools();
  notify(t('soarEar')+' · '+t(settings.audio?'on':'off'));
}
function instruments(){
  hide=!hide;
  document.body.classList.toggle('quiet',hide);drawTools();
}
$('shell').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-spot')){select(Number(b.dataset.spot));return;}
  if(b.dataset.cameraChoice){if(b.dataset.cameraChoice!==settings.view)view(b.dataset.cameraChoice);return;}
  if(b.hasAttribute('data-view')){view(b.dataset.view);return;}
  switch(b.dataset.action){
    case 'start':start();break;
    case 'pause':pause();break;
    case 'retry':location.reload();break;
    case 'mute':mute();break;
    case 'hide':instruments();break;
    case 'help':help=!help;drawPanel();break;
    case 'vibration':
      settings.vibration=!settings.vibration;
      if(!settings.vibration)impact.stop();
      storage.write(PREFS_KEY,{...storage.read(PREFS_KEY,{}),vibration:settings.vibration});
      drawPanel();break;
    case 'reduce':
      settings.reduced=!settings.reduced;save();
      document.body.classList.toggle('reduced',settings.reduced);
      if(session){session.options.reduced=settings.reduced;session.chase.reset=true;paint(0);}
      drawPanel();break;
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
      break;
  }
});
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.repeat||phase==='load'||phase==='fault')return;
  if(e.code==='Escape'&&help){e.preventDefault();help=false;drawPanel();return;}
  if(e.code==='KeyV'){e.preventDefault();view(nextView(settings.view));return;}
  if(e.code==='KeyM'){e.preventDefault();mute();return;}
  if(playing()&&e.code==='KeyH'){e.preventDefault();instruments();return;}
  if(playing()||help)return;
  if(/^Digit[123]$/.test(e.code)){e.preventDefault();select(+e.code.slice(-1)-1);}
  if((e.code==='Enter'||e.code==='Space')&&!e.target.closest('button,a')||
    (e.code==='Escape'||e.code==='KeyP')&&phase==='paused'){
    e.preventDefault();start();
  }
});
window.addEventListener('resize',()=>{control.clear();last=0;clearTimeout(debounce);debounce=setTimeout(resize,43);});
document.addEventListener('fullscreenchange',drawTools);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('WebGL context lost'));});
window.addEventListener('pagehide',()=>{if(playing())pause();});
async function load(){
  install();
  renderer=createRenderer(canvas);
  const chosen=q.get('rider')||storage.read('skybound-riders.rider','blade');
  const options={map:'taipei',mode:'free',id:RIDERS.includes(chosen)?chosen:'blade',zone:'dunes',quality:settings.quality,
    soar:true,streets,fitted:!(dev&&q.get('models')==='classic'),seed:45291,reduced:settings.reduced,view:settings.view};
  session=await createSession(renderer,options,emit);
  depart(session,selected);resize();
  if(dev)window.srAir={
    get session(){return session;},get phase(){return phase;},get selected(){return selected;},
    settings,sound,control,durations,select,start,pause,view,paint,
    freeze(value=true){
      frozen=value;cancelAnimationFrame(frame);last=0;
      if(playing()&&!value)frame=requestAnimationFrame(loop);
    },
    step(seconds,input,draw=true){
      if(!playing()||!frozen)throw Error('Freeze the active session first');
      step(seconds,input?{...neutral(),...input}:control.read(),draw);
    }
  };
  set('ready');
}
load().catch(fail);
