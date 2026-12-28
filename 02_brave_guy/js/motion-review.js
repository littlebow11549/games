import {useNewMotion} from './motion-transition.js?v=20261226motion2';
import * as T from '../vendor/three/three.module.min.js';
import {loadModel,createVisual} from './visuals.js?v=20261228gait1';
import {performances} from './actor-performance.js?v=20261226duo';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search),modern=useNewMotion(location.search);
const compareGaits = modern && ['next','current'].includes(query.get('gait'));
const isStride = () => visual?.gaits && (state==='run'||state==='walk');
const names={student:'學生',worker:'上班族',brave:'勇氣超人',nightmare:'惡夢超人',angel_playable:'小天使・可操作',angel:'小天使・支援',student_spirit:'學生英靈',brave_spirit:'超人英靈',ganqiao:'小幹譙',ganqiao_mid:'悶幹譙',ganqiaoFull:'幹譙龍',midKing:'特大隻悶幹譙',jiasen:'假森',jiamang:'假忙森',jiamangKing:'假忙森主管',folaidi:'佛賴弟',folaidiKing:'佛賴弟王',kaban:'加班鬼',kabanKing:'加班鬼王',qian_school:'錢大姐',qian_manager:'錢經理',lan_school:'藍教頭',lan_manager:'藍經理',hell:'地獄超人',xinji:'新雞',guan:'冠老闆',baguashe:'八卦蛇',junxiong:'俊熊・校園',junxiong_office:'俊熊・職場',incubus:'夢魘超人',incubus_final:'夢魘超人・最終型態'};
const labels={idle:'待機',run:'跑步',backstep:'後撤',attack:'攻擊',attack1:'左拳／第一擊',attack2:'右拳／第二擊',attack3:'第三擊',skill1:'技能一',skill2:'技能二',skill3:'技能三',ult:'大招',dodge:'閃避',hit:'受擊',die:'倒下',stun:'暈眩／防禦',transform:'變身',transformArrival:'變身登場',burst:'爆發',spawn:'登場',rescue:'救援',talk:'低語',wave:'波動',finalDash:'最終衝刺',finalQuake:'最終震地',copyCast:'複製施法',chargeRush:'衝撞',gossipCast:'八卦施法',spreadCast:'散射',officeFan:'揮扇',officeSummon:'召喚',officeWhistle:'吹哨',officeHeal:'治療',officeMeeting:'會議',hellRush:'地獄衝刺',hellQuake:'地獄震地',hellFire:'地獄火焰',hellTaunt:'挑釁',hellKi:'地獄氣功',guanDive:'俯衝',guanPies:'派餅',kabanSlam:'重砸',kabanSummon:'加班召喚'};
const shared={midKing:'ganqiao_mid',jiamangKing:'jiamang',folaidiKing:'folaidi'};
const bossHeights={midKing:4.4,jiamangKing:3.4,folaidiKing:4.6};
const {models}=await fetch('assets/manifest.json').then(r=>{if(!r.ok)throw Error('角色清單載入失敗');return r.json()});
const scene=new T.Scene();scene.background=new T.Color('#172638');scene.fog=new T.Fog('#172638',18,45);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;$('stage').prepend(renderer.domElement);
const camera=new T.PerspectiveCamera(40,1,.01,100);scene.add(new T.HemisphereLight('#e8f3ff','#596474',2.2));
const sun=new T.DirectionalLight('#fff1da',2.4);sun.position.set(-5,9,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-10;sun.shadow.camera.right=10;sun.shadow.camera.top=10;sun.shadow.camera.bottom=-10;scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:'#263a4b',roughness:1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new T.GridHelper(30,30,'#4c6777','#324a5c');grid.position.y=.003;scene.add(grid);
let visual,role,state='idle',elapsed=0,duration=1,paused=false,loading=false,ticket=0,height=2,clipStart=0;
const loaded=new Set();
for(const key of Object.keys(performances))$('role').add(new Option(names[key]||key,key));
function cameraView(){const view=$('view').value,h=height;
 if (compareGaits && visual?.gaits && view==='side') {camera.position.set(h*2.01,h*.59,0);camera.lookAt(0,h*.48,0);return;}
 camera.position.set(view==='side'?h*3.1:view==='three'?h*1.8:0,h*.86,view==='game'?-h*3.15:view==='side'?0:h*3.15);camera.lookAt(0,h*.48,0);}
function resize(){const r=$('stage').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe($('stage'));
function play(next=state,seconds){
 if(!visual)return;state=next;elapsed=0;paused=false;$('pause').textContent='暫停';visual.state='';visual.reactionLeft=0;
 if(isStride()){
  visual.current=null;visual.playLocomotion(state==='walk'?(compareGaits?1.7:2.4):['student','worker'].includes(role)?7:8.6);
  duration=visual.current.getClip().duration/visual.current.timeScale;
 }else{duration=seconds??visual.actions[state].getClip().duration;visual.play(state,duration);}
 clipStart=visual.current.time;$('action').value=state;comparison();
}
async function select(next){
 const id=++ticket;loading=true;$('status').textContent='正在準備 '+names[next]+'…';$('error').textContent='';
 const kind=shared[next]||next,cfg=models[kind];
 try{
  if(!loaded.has(kind)){if(!await loadModel(kind,cfg))throw Error('角色載入失敗，請重新選擇');loaded.add(kind);}if(id!==ticket)return;
  if(visual){scene.remove(visual.root);visual.dispose();}
  const appearance=shared[next]?{role:next,modelKind:kind,height:bossHeights[next],kingWake:next==='folaidiKing'}:{player:true};
  visual=createVisual(kind,true,appearance);scene.add(visual.root);height=appearance?.height||cfg.height||2;role=next;$('role').value=next;
  $('action').replaceChildren();for(const key of Object.keys(visual.actions))$('action').add(new Option(labels[key]||key,key));if(visual.gaits)$('action').add(new Option('步行','walk'));cameraView();play(visual.gaits && (state==='walk'||state==='run') ? state : 'idle');
  $('status').textContent=(visual.newStride&&visual.gaits?'步態試玩':modern?'正式版':'舊版對照')+' · '+names[next]+' · '+Object.keys(visual.actions).length+' 個狀態';
 }catch(e){$('error').textContent=e.message;}finally{if(id===ticket)loading=false;}
}
$('role').onchange=()=>select($('role').value);$('action').onchange=()=>play($('action').value);$('view').onchange=()=>{cameraView();comparison()};$('replay').onclick=()=>play();$('pause').onclick=()=>{paused=!paused;if(visual?.current)visual.current.paused=paused;$('pause').textContent=paused?'繼續':'暫停'};
$('time').oninput=()=>{if(!visual)return;paused=true;$('pause').textContent='繼續';visual.mixer.stopAllAction();const a=visual.current;a.reset().setEffectiveWeight(1).play();const phase=Number($('time').value)/1000;a.time=isStride()?(clipStart+phase*a.getClip().duration)%a.getClip().duration:phase*a.getClip().duration;a.paused=true;if(visual.transition){visual.transition.duration=0;visual.transition.current=a;}visual.update(0);elapsed=Number($('time').value)/1000*duration;};
function comparison() {
 const alt=new URL(location.href);
 if (compareGaits && visual?.gaits) {
  alt.searchParams.set('gait',visual.newStride?'current':'next');
  $('compare').textContent=visual.newStride?'對照正式版':'看新步態';
 } else {
  alt.searchParams.set('motion',modern?'old':'new');
  $('compare').textContent=modern?'比較舊版':'觀看新版';
 }
 if(role)alt.searchParams.set('role',role);
 alt.searchParams.set('action',state);
 alt.searchParams.set('view',$('view').value);
 alt.searchParams.set('speed',$('speed').value);
 $('compare').href=alt.href;
}
$('speed').onchange=comparison;
let last=performance.now();
function frame(now) {
 const dt=Math.min(.05,(now-last)/1000)*Number($('speed').value);
 last=now;
 if (visual && !loading && !paused && !document.hidden) {
  visual.update(dt);
  elapsed+=dt;
  if (isStride()) elapsed%=duration;
  else if (elapsed>duration+.6) play();
  $('time').value=Math.min(1000,elapsed/duration*1000);
 }
 renderer.render(scene,camera);
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Read-only automation surface for reproducible pose and transition review.
window.motionReview={select,play,get visual(){return visual},get role(){return role},get ready(){return !!visual&&!loading},get roles(){return Object.keys(performances)},get scene(){return scene},get renderer(){return renderer},get duration(){return duration},get camera(){return camera},set paused(v){paused=v},step(dt){visual.update(dt);renderer.render(scene,camera)},seek(fraction){$('time').value=fraction*1000;$('time').oninput();renderer.render(scene,camera)}};
if (compareGaits) {
 $('note').textContent='步行與跑步會連續播放。切換角色、角度或速度後，可用右上角的按鈕比較同一個動作。';
 $('trial').href='./?gait='+query.get('gait')+'&dev=all';
}
if (['1','0.5','0.25'].includes(query.get('speed'))) $('speed').value=query.get('speed');
if(['game','front','side','three'].includes(query.get('view')))$('view').value=query.get('view');
await select(query.get('role')&&names[query.get('role')]?query.get('role'):'brave');

if(visual&&(visual.actions[query.get('action')]||(query.get('action')==='walk'&&visual.gaits)))play(query.get('action'));
