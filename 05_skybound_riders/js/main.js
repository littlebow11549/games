import {sealsKey} from './feats.js';
import {screen} from './views.js?v=r51';
import {translate,preferences} from './i18n.js?v=r51';
import {PREFS_KEY,nextView,RIDERS,VIEWS} from './config.js?v=r51';
import {createStore,saveFlight,records} from './goals.js?v=r51';
import {Controller} from './controls.js?v=r51';
import {neutral} from './flight.js?v=r51';
import {Hud} from './hud.js?v=r51';
import {AudioBus} from './audio.js?v=r51';

const app=document.querySelector('#game');
const menu=document.querySelector('#menu');
const flight=document.querySelector('#flight');
const canvas=document.querySelector('#view');
const portrait=matchMedia('(orientation: portrait)');
const params=new URLSearchParams(location.search);
const dev=params.get('dev')==='all';
const storage=createStore(dev),settings=preferences(params,storage);
const riderKey='skybound-riders.rider';
const savedRider=params.get('rider')||storage.read(riderKey,'blade');
if(VIEWS.includes(params.get('view')))settings.view=params.get('view');
const departure=['high','dive','river'].indexOf(params.get('from'));
const pick={mode:'free',id:RIDERS.includes(savedRider)?savedRider:'blade',
  map:dev&&params.get('map')!=='streets'?'wild':'taipei',zone:'dunes',departure:departure<0?1:departure};
const credit=document.querySelector('#map-credit');
const dataLink=document.querySelector('#map-data');
credit.addEventListener('click',()=>{if(playing())pause();});
const state={page:'intro',settings,storage,pick,session:null,dev,result:null,waypoint:'',tab:'free'};
const sound=new AudioBus(settings);
const playing=()=>state.page==='flight'&&!!state.session;
const controller=new Controller(flight,playing,pause);
const tick=1/90;
let renderer,hud,studio;
let due=0,frame=0,last=0,buffer=0,scale=1,painted=0,windowStart=0;
let frozen=false,epoch=0,pending;
let resizePending=false;
const history=[];
const samples=[];
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));

async function inspectRider(room){
  // A quick Back while the modules or atlases are downloading must not
  // resurrect the old rider, or gain ownership of a live flight.
  try{
    const [{createRenderer},{openStudio}]=await Promise.all([import('./engine.js?v=r51'),import('./studio.js?v=r52')]);
    if(!room.isConnected)return;
    renderer??=createRenderer(canvas);
    studio=openStudio(renderer,room,pick.id,settings);
    await studio.ready;
  }catch(error){
    if(!room.isConnected)return;
    console.warn(error);
    studio?.dispose();studio=null;
    room.querySelector('.studio-wait').textContent=translate(settings.lang,'studioError');
  }
}
function paint(){
  if(studio){studio.dispose();studio=null;}
  const {page,session}=state;
  app.classList.toggle('flying',!!session && page!=='loading');
  app.dataset.page=page;
  document.documentElement.lang=settings.lang;
  document.documentElement.classList.toggle('reduced',settings.reduced);
  document.title=translate(settings.lang,'title')+' · SKYBOUND RIDERS';
  flight.hidden=!playing();
  credit.hidden=!session?.options.streets;
  if(!credit.hidden){
    dataLink.href='./flight/data.html?lang='+settings.lang;
    dataLink.textContent=settings.lang==='ja'?'地図データ':settings.lang==='en'?'Map data':'圖資下載';
  }
  menu.innerHTML=screen(state);
  if(page==='studio'){
    menu.querySelector('.orbit-space').focus({preventScroll:true});
    inspectRider(menu.querySelector('.studio'));
  }
}
function show(page){
  state.page=page;
  paint();
}
function dialog(page){
  history.push(state.page);
  show(page);
}
function back(){
  if(state.page==='loading')changeScene();
  else if(state.page==='pause')resume();
  else if(['settings','help','studio','board'].includes(state.page)){
    const orbit=state.page==='studio';
    show(history.pop()||'main');
    if(orbit)menu.querySelector('.studio-open')?.focus({preventScroll:true});
  }
  else if(state.page==='result')changeScene();
  else if(!playing() && state.page!=='loading')show(({maps:'riders',riders:'modes',board:'modes'})[state.page]||'main');
}
function save(){storage.write(PREFS_KEY,settings);}
function switchCamera(){
  if(!playing())return;
  settings.view=nextView(settings.view);
  state.session.options.view=settings.view;
  save();
  hud.setView(settings.view,true);
  if(frozen)draw(0,0);
}
function updateUi(e){
  const el=e.target;
  const k=el.dataset.pref;
  if(!k)return;
  const value=el.value;
  if(k==='departure'){pick.departure=Number(value);paint();return;}
  if(k==='zone'){pick.zone=value;paint();return;}
  if(k==='waypoint'){
    state.waypoint=value;state.session.goals.navigate(value);
    return;
  }
  if(k==='volume'){
    settings.volume=Number(value)*.01;
    sound.refresh();save();return;
  }
  if(k==='fps')settings.fps=Number(value);
  else if(k==='lang'||k==='quality'||k==='view')settings[k]=value;
  save();paint();
}
app.addEventListener('change',updateUi);
app.addEventListener('input',e=>{if(e.target.dataset.pref==='volume')updateUi(e);});
// The second finger on the skill button need not generate a click while
// the first finger is still steering. Keep click for keyboard and mouse.
flight.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&playing()&&e.target.closest('[data-do=skill]:enabled')){
    e.preventDefault();
    state.session.f.castSkill();
  }
});
app.addEventListener('click',e=>{
  const el=e.target.closest('[data-do]');
  if(!el)return;
  const {do:act,id}=el.dataset;
  if(act!=='sound'&&act!=='pause')sound.activate();
  if(act!=='skill' && act!=='pause' && act!=='finish')sound.play('ui');
  switch(act){
    case 'skill':if(playing())state.session.f.castSkill();break;
    case 'back':back();break;
    case 'skip':case 'main':dispose();show('main');break;
    case 'exit':location.assign('../?game=skybound-riders');break;
    case 'riders':case 'modes':case 'maps':show(act);break;
    case 'studio':dialog('studio');break;
    case 'pose':studio?.pose(id);break;
    case 'inspect':studio?.inspect();break;
    case 'settings':dialog('settings');break;
    case 'controls':dialog('help');break;
    case 'motion':settings.reduced=!settings.reduced;save();paint();break;
    case 'sound':settings.audio=!settings.audio;sound.refresh();sound.play('ui');save();paint();break;
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
      break;
    case 'ranking':state.board=records(storage);state.tab=pick.mode;dialog('board');break;
    case 'mode':
      if(id==='rank'){state.board=records(storage);state.tab=pick.mode;dialog('board');}
      else{pick.mode=id;show('riders');}
      break;
    case 'tab':state.tab=id;paint();break;
    case 'select':
      if(state.page==='maps')pick.map=id;else pick.id=id;
      paint();
      if(e.detail===0)menu.querySelector('.selected')?.focus();
      break;
    case 'launch':launch();break;
    case 'view':switchCamera();break;
    case 'pause':pause();break;
    case 'resume':resume();break;
    case 'finish':finish();break;
    case 'changeScene':changeScene();break;
  }
});
// The gallery and live session own their camera during a viewport change.
document.addEventListener('fullscreenchange',()=>{
  if(!playing()&&state.page!=='studio'&&state.page!=='loading')paint();
});
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented || e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(playing()&&e.code==='KeyF'){e.preventDefault();state.session.f.castSkill();return;}
  if(playing()&&e.code==='KeyV'){e.preventDefault();switchCamera();return;}
  if(state.page==='intro'&&(e.code==='Space'||e.code==='Enter')){
    e.preventDefault();sound.activate();show('main');return;
  }
  if(!playing() && (e.code==='Escape'||(state.page==='pause'&&e.code==='KeyP'))){
    if(e.target instanceof HTMLSelectElement && CSS.supports('selector(:open)')&&e.target.matches(':open'))return;
    e.preventDefault();back();return;
  }
  if(['maps','riders'].includes(state.page)&&!e.target.closest('select,input')){
    if(['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();
      const cards=[...menu.querySelectorAll('.card')];
      cards[(cards.indexOf(menu.querySelector('.selected'))+(e.code==='ArrowRight'?1:4))%5].click();
    }
    if(e.code==='Enter'&&(e.target===document.body||e.target.closest('.selected'))){
      e.preventDefault();menu.querySelector('.gold').click();
    }
  }
});
function emit(event,key){
  if(event==='seal'){
    const saved=storage.read(sealsKey,{});
    storage.write(sealsKey,{...saved,[key]:true});
  }
  sound.play(event,key);
  if(event==='arrival')state.waypoint='';
  if(hud&&state.session)hud.cue(event,key,state.session.f);
}
function resize(){
  if(!state.session)return;
  state.session.resize(innerWidth,innerHeight,scale);
  hud?.resize();
  if(!playing()||frozen)draw(0,0);
}
function scheduleResize(){
  if(playing()&&!frozen)resizePending=true;
  else resize();
}
// A turn of the device changes the projection and controls, never the active flight.
portrait.addEventListener('change',()=>{
  controller.clear();last=windowStart=painted=0;
  if(state.session)state.session.chase.reset=true;
  scheduleResize();
});
window.addEventListener('resize',scheduleResize);
function pause(){
  if(!playing())return;
  cancelAnimationFrame(frame);controller.clear();sound.stop();
  show('pause');
}
function resume(){
  const s=state.session;
  if(!s)return;
  s.options.reduced=settings.reduced;
  s.options.view=settings.view;
  controller.clear();last=0;windowStart=0;painted=0;
  if(!hud || hud.lang!==settings.lang){
    hud=new Hud(flight,settings,pick.mode);hud.lang=settings.lang;
  }
  hud.setView(settings.view);
  sound.start(pick.id,!!(s.f.flow||s.f.breeze));
  show('flight');
  hud.render(s);
  if(document.hidden){pause();return;}
  if(!frozen)frame=requestAnimationFrame(loop);
}
function changeScene(){dispose();show('maps');}
function finish(){
  if(!state.session)return;
  const {f,goals}=state.session;
  state.result=goals.report(f);
  state.best=saveFlight(storage,state.result);
  dispose();show('result');
}
function dispose(){
  epoch++;
  pending?.abort();pending=null;
  cancelAnimationFrame(frame);controller.clear();sound.stop();history.length=0;
  state.session?.dispose();state.session=null;hud=null;
  flight.replaceChildren();flight.hidden=true;state.waypoint='';
  if(dev)window.review3D=null;
}
async function launch(){
  if(state.page==='loading')return;
  dispose();show('loading');
  const id=epoch;
  pending=new AbortController();
  const {signal}=pending;
  sound.preload();
  const options={...pick,streets:pick.map==='taipei',view:settings.view,quality:settings.quality,reduced:settings.reduced,
    seed:dev?45291:crypto.getRandomValues(new Uint32Array(1))[0]};
  try{
    const js=import('./engine.js?v=r51');
    await nextFrame();await nextFrame();
    const {createRenderer,createSession}=await js;
    if(id!==epoch)return;
    if(!renderer)renderer=createRenderer(canvas);
    const progress=value=>{
      if(id!==epoch)return;
      const indicator=menu.querySelector('progress');
      if(indicator)indicator.value=value;
    };
    progress(1);
    const s=await createSession(renderer,options,emit,{signal,progress});
    if(id!==epoch){s.dispose();return;}
    pending=null;
    state.session=s;
    storage.write(riderKey,options.id);
    if(dev)window.review3D=s.review;
    buffer=0;scale=1;resizePending=false;samples.length=0;
    progress(5);
    await nextFrame();
    if(id!==epoch)return;
    s.draw(0);
    progress(6);
    await nextFrame();
    if(id!==epoch)return;
    resume();
    if(playing())sound.play('launch');
  }catch(err){if(id===epoch)failure(err);}
}
function failure(err){
  console.error(err);
  dispose();show('error');
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  dispose();show('error');
});
function advance(seconds,input){
  const s=state.session;
  buffer+=seconds;
  while(buffer+1e-9>=tick){
    s.step(tick,input);
    buffer-=tick;
    if(s.goals.end)break;
  }
}
function draw(dt,look){
  const s=state.session;
  s.draw(dt,look);hud?.render(s);
  if(playing())sound.update(s.f);
}
function loop(now){
  if(!playing()||frozen)return;
  const delta=last?now-last:1000/settings.fps;
  const interval=1000/settings.fps;
  if(last&&now+.65<due){frame=requestAnimationFrame(loop);return;}
  // Keep phase on high refresh screens. A late frame never queues extra draws.
  due=(!last||now-due>=interval?now:due)+interval;
  last=now;
  const dt=Math.min(.135,delta*.001);
  try{
    if(resizePending){resize();resizePending=false;}
    const intent=controller.read();
    advance(dt,intent);draw(dt,intent.look);
    if(state.session.goals.end){finish();return;}
  }catch(err){failure(err);return;}
  if(!windowStart)windowStart=now;
  if(dev){samples.push(delta);if(samples.length>360)samples.shift();}
  painted++;
  if(now-windowStart>=2000 && painted>=6){
    const fps=(painted-1)*1000/(now-windowStart);
    const before=scale;
    if(fps<settings.fps*.69)scale=Math.max(.69,scale-.08);
    else if(fps>settings.fps*.93)scale=Math.min(1,scale+.03);
    if(scale!==before)resizePending=true;
    windowStart=now;painted=1;
  }
  if(playing()&&!frozen)frame=requestAnimationFrame(loop);
}
if(dev){
  // QA uses the same menus, world, integrator, draw calls and input handlers. Writes stay in RAM.
  window.srReview={
    state,sound,controller,samples,
    get session(){return state.session;},
    freeze(value=true){
      frozen=value;cancelAnimationFrame(frame);last=0;
      if(playing()&&!value)frame=requestAnimationFrame(loop);
    },
    step(seconds,intent=null,paint=true){
      if(!playing()||!frozen)throw Error('Freeze a live session first');
      const input=intent?{...neutral(),...intent}:controller.read();
      advance(seconds,input);
      if(paint)draw(seconds,input.look);
      if(state.session.goals.end)finish();
    },
    draw(){draw(0,0);},
    seek(position){
      if(!playing()||!frozen)throw Error('Freeze a live session first');
      const {f,chase}=state.session;
      for(const k of ['x','y','z','yaw','speed','pitch','track','turn','roll','throttle']){
        if(Number.isFinite(position[k]))f[k]=position[k];
      }
      if(position.yaw!=null && position.track==null)f.track=f.yaw;
      f.alt=f.y-f.ground();chase.heading=f.yaw;chase.pitch=f.pitch;chase.reset=true;
    },
    async fly(options){
      if(!frozen||state.page==='loading')throw Error('Freeze before selecting an airspace');
      for(const k of ['id','map','zone','mode'])if(options[k])pick[k]=options[k];
      for(const k of ['quality','reduced','view'])if(options[k]!=null)settings[k]=options[k];
      await launch();
    }
  };
}
paint();
const introTime=settings.reduced?350:1460;
setTimeout(()=>{if(state.page==='intro')show('main');},introTime);
