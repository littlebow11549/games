import {watchViewport} from './viewport.js?v=r55-flight';
import {artPreview} from './emblem-mode.js?v=r56-art';
import {prepareEmblems} from './icons.js?v=r56-art';
import {bindBoostSecret} from './boost-secret.js?v=r54-infinity';
import {prefetchStart} from './atlas/surface.js?v=r54-world';
import {openChart} from './atlas/chart.js?v=r56-art';
import {discovery,tourFor,localKey} from './atlas/catalog.js?v=r54-world';
import {FramePacer} from './pacing.js?v=r54-infinity';
import {FlightMeter} from './flight-meter.js?v=r55-flight';
import {sealsKey} from './feats.js?v=r54-world';
import {screen} from './views.js?v=r56-art';
import {translate,preferences} from './i18n.js?v=r55-flight';
import {PREFS_KEY,nextView,RIDERS,VIEWS} from './config.js?v=r55-flight';
import {createStore,saveFlight,records} from './goals.js?v=r55-flight';
import {Controller} from './controls.js?v=r55-flight';
import {neutral} from './flight.js?v=r55-flight';
import {Hud} from './hud.js?v=r56-art';
import {impactFeedback} from './impact.js?v=r54-impact';
import {AudioBus} from './audio.js?v=r55-flight';

const app=document.querySelector('#game');
const menu=document.querySelector('#menu');
const flight=document.querySelector('#flight');
const canvas=document.querySelector('#view');
const params=new URLSearchParams(location.search);
const dev=params.get('dev')==='all';
// The delivered SKUs are the production default. Keep a developer-only
// control for side-by-side checks against the former procedural avatars.
const fitted=!(dev&&params.get('models')==='classic');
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
const impact=impactFeedback(settings);
const state={page:'intro',canVibrate:impact.supported,settings,storage,pick,session:null,dev,result:null,waypoint:'',plan:'',tab:'free'};
const sound=new AudioBus(settings);
const playing=()=>state.page==='flight'&&!!state.session;
const controller=new Controller(flight,playing,pause);
state.unlimited=false;
const secret=bindBoostSecret({
  canHold:el=>state.page==='main'&&!!el.closest('.intro-page')||
    playing()&&el.classList.contains('winds')||state.page==='pause'&&!!el.closest('.veil'),
  active:()=>state.unlimited,
  t:key=>translate(settings.lang,key),
  pause:()=>{if(!playing())return false;pause();return true;},resume,
  change:on=>{
    state.unlimited=on;
    state.session?.f.setUnlimited(on);
    if(playing())hud.render(state.session);
    else paint();
  }
});
const tick=1/90;
let renderer,hud,studio,chart,chartOrigin;
const pacer=new FramePacer();
const meter=new FlightMeter();
let frame=0,buffer=0;
let frozen=false,epoch=0,pending;
let resizePending=false,toolbarEnd=0;
const history=[];
const samples=[];
const diagnostics=params.get('timings')==='1';
const timings=new Float32Array(240);
let totalFrames=0;
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));

async function inspectRider(room){
  // A quick Back while the modules or atlases are downloading must not
  // resurrect the old rider, or gain ownership of a live flight.
  try{
    const [{createRenderer},{openStudio}]=await Promise.all([import('./engine.js?v=r56-art'),import('./studio.js?v=r55-flight')]);
    if(!room.isConnected)return;
    renderer??=createRenderer(canvas);
    studio=openStudio(renderer,room,pick.id,settings,fitted);
    await studio.ready;
  }catch(error){
    if(!room.isConnected)return;
    console.warn(error);
    studio?.dispose();studio=null;
    room.querySelector('.studio-wait').textContent=translate(settings.lang,'studioError');
  }
}
function setGuide(value,area=pick){
  const {goals}=state.session;
  if(value==='tour')goals.follow(tourFor(area),localKey(area));
  else goals.navigate(value,discovery[pick.map]);
  state.waypoint=goals.waypoint?.key||'';
  if(hud)hud.radar.last=-1;
}
function viewChart(){
  if(!['maps','flight','pause'].includes(state.page))return;
  chartOrigin=state.page;
  if(playing())pause();
  show('chart');
}
function closeChart(decision){
  if(decision){
    if(!state.session){
      pick.departure=decision.departure;pick.zone=decision.zone;
      state.plan=decision.plan;
    }else if(pick.mode==='free'){
      setGuide(decision.plan,decision);
      state.session.sayGuide=!!decision.plan;
    }
  }
  if(chartOrigin==='flight')resume();
  else{
    show(chartOrigin);
    menu.querySelector('[data-do=chart]')?.focus({preventScroll:true});
  }
}
function paint(){
  chart?.dispose();chart=null;
  if(studio){studio.dispose();studio=null;}
  const {page,session}=state;
  app.classList.toggle('flying',!!session && page!=='loading');
  app.dataset.page=page;
  document.documentElement.lang=settings.lang;
  document.documentElement.classList.toggle('reduced',settings.reduced);
  document.title=translate(settings.lang,'title')+' · SKYBOUND RIDERS';
  flight.hidden=!playing();
  credit.hidden=!(session?.options.mapped||(['maps','chart'].includes(page)&&pick.map!=='wild'));
  if(!credit.hidden){
    dataLink.href='./flight/data.html?lang='+settings.lang+'#'+pick.map;
    dataLink.textContent=settings.lang==='ja'?'地図データ':settings.lang==='en'?'Map data':'圖資下載';
  }
  menu.innerHTML=screen(state);
  if(page==='chart')chart=openChart(menu,state,closeChart);
  if(page==='studio'){
    menu.querySelector('.orbit-space').focus({preventScroll:true});
    inspectRider(menu.querySelector('.studio'));
  }
}
function show(page){
  secret.cancel();
  if(state.page==='settings'||state.page==='result')impact.stop();
  if(state.page==='result'&&page!=='result')sound.voice?.stop();
  state.page=page;
  paint();
}
function dialog(page){
  history.push(state.page);
  show(page);
}
function back(){
  if(state.page==='chart'){closeChart();return;}
  if(state.page==='loading')changeScene();
  else if(state.page==='pause')resume();
  else if(['settings','help','studio','board','performance'].includes(state.page)){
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
  if(el.id==='motion'){studio?.pose(el.value);return;}
  const k=el.dataset.pref;
  if(!k)return;
  const value=el.value;
  if(k==='departure'){state.plan='';pick.departure=Number(value);paint();return;}
  if(k==='zone'){state.plan='';pick.zone=value;paint();return;}
  if(k==='waypoint'){
    setGuide(value);
    state.session.sayGuide=!!value;
    return;
  }
  if(k==='volume'){
    settings.volume=Number(value)*.01;
    sound.refresh();save();return;
  }
  if(k==='fps')settings.fps=Number(value);
  else if(k==='lang'||k==='quality'||k==='view')settings[k]=value;
  if(k==='lang')sound.voice?.refresh();
  save();paint();
}
app.addEventListener('change',updateUi);
app.addEventListener('input',e=>{if(e.target.dataset.pref==='volume')updateUi(e);});
// The second finger on the skill button need not generate a click while
// the first finger is still steering. Keep click for keyboard and mouse.
flight.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!playing())return;
  const key=e.target.closest('[data-do=skill]:enabled,[data-do=alt]:enabled');
  if(!key)return;
  e.preventDefault();
  cast(key.dataset.do);
});
function cast(action){
  if(!playing())return;
  const f=state.session.f;
  if(action==='alt')f.castAlt(controller.read().turn);
  else f.castSkill();
}
app.addEventListener('click',e=>{
  const el=e.target.closest('[data-do]');
  if(!el)return;
  const {do:act,id}=el.dataset;
  if(act!=='sound'&&act!=='pause')sound.activate();
  if(act!=='skill' && act!=='alt' && act!=='pause' && act!=='finish')sound.play('ui');
  switch(act){
    case 'skill':case 'alt':cast(act);break;
    case 'skillInfo':{
      const box=el.closest('.skill-brief');
      if(box){
        for(const tab of box.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab===el));
        for(const line of box.querySelectorAll('[data-tip]'))line.hidden=line.dataset.tip!==id;
      }
      break;
    }
    case 'back':back();break;
    case 'skip':case 'main':dispose();show('main');break;
    case 'exit':location.assign('../?game=skybound-riders'+(artPreview?'&art=celestial&lang='+settings.lang:''));break;
    case 'riders':case 'modes':case 'maps':show(act);break;
    case 'studio':dialog('studio');break;
    case 'chart':viewChart();break;
    case 'pose':studio?.pose(id);break;
    case 'inspect':studio?.inspect();break;
    case 'settings':dialog('settings');break;
    case 'performance':if(state.page==='pause')dialog('performance');break;
    case 'controls':dialog('help');break;
    case 'vibration':{
      settings.vibration=!settings.vibration;
      if(!settings.vibration)impact.stop();
      const top=menu.querySelector('.panel').scrollTop;
      save();paint();
      menu.querySelector('.panel').scrollTop=top;
      menu.querySelector('[data-do=vibration]').focus({preventScroll:true});
      break;
    }
    case 'test-impact':
      menu.querySelector('.impact-note').hidden=impact.pulse();
      break;
    case 'motion':settings.reduced=!settings.reduced;save();paint();break;
    case 'voice':settings.voice=!settings.voice;sound.refresh();save();paint();break;
    case 'sound':settings.audio=!settings.audio;sound.refresh();sound.play('ui');save();paint();break;
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
      break;
    case 'ranking':state.board=records(storage);state.tab=pick.mode;dialog('board');break;
    case 'mode':
      if(id==='rank'){state.board=records(storage);state.tab=pick.mode;dialog('board');}
      else{state.plan='';pick.mode=id;show('riders');}
      break;
    case 'tab':state.tab=id;paint();break;
    case 'select':
      if(state.page==='maps'){if(pick.map!==id){state.plan='';pick.departure=id==='taipei'?1:0;}pick.map=id;}else pick.id=id;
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
  if(!playing()&&state.page!=='studio'&&state.page!=='chart'&&state.page!=='loading')paint();
});
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented || e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyM'&&!e.target.closest('select,input')){
    if(state.page==='chart')closeChart();else viewChart();
    return;
  }
  if(playing()&&(e.code==='KeyF'||e.code==='KeyG')){
    e.preventDefault();cast(e.code==='KeyF'?'skill':'alt');return;
  }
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
  if(event==='hit'&&playing())impact.pulse();
  if(event==='seal'){
    const saved=storage.read(sealsKey,{});
    storage.write(sealsKey,{...saved,[key]:true});
  }
  sound.play(event,key,state.session?.goals);
  if(event==='arrival')state.waypoint=state.session?.goals.waypoint?.key||'';
  if(hud&&state.session)hud.cue(event,key,state.session.f);
}
function resize(){
  if(!state.session)return;
  state.session.resize(undefined,undefined,pacer.scale);
  if(!playing()||frozen)draw(0,0);
}
// A turn of the device changes the projection and controls, never the active flight.
watchViewport((turned,toolbars)=>{
  if(turned){
    secret.cancel();
    controller.clear();pacer.reset();
    if(state.session)state.session.chase.reset=true;
  }
  if(!state.session)return;
  if(playing()&&!frozen){
    // Safari may send a new height on every tick of its toolbar animation.
    // Track the view aspect immediately; allocate the backing store once
    // when the height settles. A real turn always resizes on the next draw.
    if(toolbars&&!resizePending){
      state.session.project();
      toolbarEnd=performance.now()+114;
    }else{
      toolbarEnd=0;resizePending=true;
    }
  }else{
    toolbarEnd=0;resize();
  }
});
window.addEventListener('pagehide',()=>{if(playing())pause();});
function pause(){
  if(!playing())return;
  impact.stop();
  cancelAnimationFrame(frame);controller.clear();sound.stop();
  state.perf=meter.report(canvas.width,canvas.height,state.session.options.quality);
  if(diagnostics&&totalFrames>2){
    const raw=Array.from(timings.subarray(0,Math.min(timings.length,totalFrames))).sort((a,b)=>a-b);
    const fps=(1000*raw.length/raw.reduce((n,ms)=>n+ms,0)).toFixed(1);
    state.frameStats=`${fps} FPS　P95 ${Math.round(raw[Math.ceil(.95*raw.length)-1])} ms　${canvas.width}×${canvas.height}`;
  }
  show('pause');
}
function resume(){
  const s=state.session;
  if(!s)return;
  s.options.reduced=settings.reduced;
  s.options.view=settings.view;
  meter.resume(settings.fps);
  controller.clear();pacer.reset();
  if(!hud || hud.lang!==settings.lang){
    hud=new Hud(flight,settings,pick.mode);hud.lang=settings.lang;
  }
  hud.setView(settings.view);
  sound.start(pick.id,!!(s.f.flow||s.f.breeze));
  show('flight');
  hud.render(s);
  if(document.hidden){pause();return;}
  if(s.sayGuide){s.sayGuide=false;sound.voice?.say('navigate',true);}
  if(!frozen)frame=requestAnimationFrame(loop);
}
function changeScene(){dispose();show('maps');}
function finish(){
  if(!state.session)return;
  const {f,goals}=state.session;
  state.result=goals.report(f);
  state.best=saveFlight(storage,state.result);
  dispose({keepImpact:true});show('result');
  if(goals.end&&!document.hidden)sound.voice?.say(goals.end==='success'?'success':'failed');
}
function dispose({keepImpact=false}={}){
  // A final collision must also be felt if it ends a challenge.
  if(!keepImpact)impact.stop();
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
  const options={...pick,fitted,mapped:pick.map!=='wild',streets:pick.map==='taipei',view:settings.view,quality:settings.quality,reduced:settings.reduced,
    seed:dev?45291:crypto.getRandomValues(new Uint32Array(1))[0]};
  try{
    const js=import('./engine.js?v=r56-art');
    prefetchStart(options);
    prepareEmblems(pick.id);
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
    s.f.setUnlimited(state.unlimited);
    if(pick.mode==='free'&&state.plan)setGuide(state.plan);
    storage.write(riderKey,options.id);
    if(dev)window.review3D=s.review;
    totalFrames=0;state.frameStats='';
    meter.reset(settings.fps);state.perf=null;
    buffer=0;pacer.reset(true);resizePending=false;toolbarEnd=0;samples.length=0;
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
function draw(dt,look,phase){
  const s=state.session;
  s.draw(dt,look,phase);hud?.render(s);
  if(playing())sound.update(s.f,s.spray);
}
function loop(now){
  if(!playing()||frozen)return;
  const before=pacer.scale,delta=pacer.sample(now,settings.fps);
  if(!delta){frame=requestAnimationFrame(loop);return;}
  if(before!==pacer.scale||toolbarEnd&&now>=toolbarEnd)resizePending=true;
  const dt=Math.min(.135,delta*.001);
  try{
    if(resizePending){resize();resizePending=false;toolbarEnd=0;}
    const intent=controller.read();
    advance(dt,intent);
    draw(dt,intent.look,state.session.goals.end?undefined:buffer/tick);
    meter.draw(now);
    if(state.session.goals.end){finish();return;}
  }catch(err){failure(err);return;}
  if(diagnostics)timings[totalFrames++%timings.length]=delta;
  if(dev){samples.push(delta);if(samples.length>360)samples.shift();}
  if(playing()&&!frozen)frame=requestAnimationFrame(loop);
}
if(dev){
  // QA uses the same menus, world, integrator, draw calls and input handlers. Writes stay in RAM.
  window.srReview={
    state,sound,controller,samples,
    get performance(){return meter.report(canvas.width,canvas.height,state.session?.options.quality);},
    get session(){return state.session;},
    freeze(value=true){
      frozen=value;cancelAnimationFrame(frame);pacer.reset();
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
      state.plan='';
      if(options.map&&options.map!==pick.map)pick.departure=options.map==='taipei'?1:0;
      if(Number.isInteger(options.departure))pick.departure=options.departure;
      for(const k of ['id','map','zone','mode'])if(options[k])pick[k]=options[k];
      for(const k of ['quality','reduced','view'])if(options[k]!=null)settings[k]=options[k];
      await launch();
    }
  };
}
// Shareable, read-only entry to the same gallery used by character select.
// The normal game-center route still opens the complete title screen.
if(params.get('stage')==='studio'){
  history.push('riders');show('studio');
}else if(params.get('stage')==='riders')show('riders');
else{
  paint();
  const introTime=settings.reduced?350:1460;
  setTimeout(()=>{if(state.page==='intro')show('main');},introTime);
}
