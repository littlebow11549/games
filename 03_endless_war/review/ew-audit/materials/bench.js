import * as T from 'three';
import { GLTFLoader } from '../../../vendor/three/loaders/GLTFLoader.js';
import { pickupFinish } from '../../../js/world/pickup-art.js';
import { detailMaterial } from '../../../js/world/scene-audit.js';
import { readDetail } from '../../../js/world/scene-trim.js';
import { attachKaijuCity } from '../../../js/kaiju/city.js';

const $=s=>document.querySelector(s);
const assets=[
 ['pickup-loot','戰利品','保留原本的彩繪，讓獸紋、包邊與金屬爪在轉動時出現不同的反光。'],
 ['pickup-supply','補給','使用原圖的明暗起伏補表面凹凸，保留陰影面的識別色。'],
 ['pickup-shard','碎片','縮小高度起伏、降低粗糙度，讓晶體保有乾淨的亮面。'],
 ['boathouse-fishing-boat-tripo-v2','船屋漁船','保留船身的圖案，補上木紋起伏。拖曳可檢查甲板和船舷。','wood'],
 ['prop_nestcore','巢核','檢查底部岩板的切面。保留上半部的發光紋路與圖案。','basalt'],
 ['rock','朱厭投石','重現巨靈戰的手持投石。保持低面數輪廓，在岩面補上層理。','basalt']
];
const samples=[
 ['steel','青鋼','冷色鋼板的刮紋與磨損。',0x547188,.46,.55],
 ['bronze','銅金','沿著雲紋起伏的暖金反光。',0xbf8041,.52,.48],
 ['basalt','礦岩','破碎的礦脈與片狀岩層。',0x797275,.07,.87],
 ['jade','青玉','淺玉色的裂隙與細金脈。',0x4dbcb1,.08,.38],
 ['wood','船木','深淺相間的木纖維。',0x945933,.02,.78],
 ['ceramic','靛瓷','靛藍釉面與分岔的金線。',0x334785,.18,.34]
];
const list=[...assets,...samples], buttons=[];
for(const [id,title] of list) {
  const tile=samples.some(s=>s[0]===id);
  const button=document.createElement('button');
  button.textContent=title;
  button.onclick=()=>location.hash=id;
  $(tile?'#tiles':'#props').append(button);
  buttons.push(button);
  if(tile){
    const link=document.createElement('a'), thumb=new Image();
    thumb.alt='';thumb.src=id+'.webp';button.prepend(thumb);
    link.href=thumb.src;link.target='_blank';link.rel='noopener';
    link.append(thumb.cloneNode(),title+' ↗');$('#raw').append(link);
  }
}
let renderer, scene, camera, pivot, active=[], request=0, running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let yaw=0, pitch=.14, previous=0, drag=null, dirty=true;
const spin=$('#spin'), board=$('#stage'), split=$('#cut'), zoom=$('#zoomIn');
function init(){
  renderer=new T.WebGLRenderer({canvas:$('#view'),alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.autoClear=false;
  scene=new T.Scene();camera=new T.PerspectiveCamera(30,1,.01,80);
  pivot=new T.Group();scene.add(pivot,new T.HemisphereLight(0xe6f3ff,0x574459,1.46));
  for(const [x,y,z,color,power] of [[-4,5,3,0xffdfa7,2.22],[3,2,-3,0x5dd7ff,3.4],[4,1,2,0xc3deff,.76]]){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
  }
  new ResizeObserver(()=>{dirty=true}).observe(board);
  renderer.setAnimationLoop(frame);
}
function frame(t){
  const dt=Math.max(0,Math.min((t-previous)/1000,.05));previous=t;
  if(!dirty&&!running)return;
  const w=board.clientWidth,h=board.clientHeight;
  if(!w||!h)return;
  if(running)yaw+=dt*.42;
  pivot.rotation.set(pitch,yaw,0,'XYZ');
  const k=Math.round(w*split.value/100);
  if(dirty){
    renderer.setSize(w,h,false);camera.aspect=w/h;
    camera.position.z=5.05*100/zoom.value/Math.min(1,w/h);
    camera.updateProjectionMatrix();
    $('#split').style.left=split.value+'%';
    dirty=false;
  }
  renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
  for(const [i,view] of active.entries()){
    view.visible=true;
    renderer.setScissor(i?k:0,0,i?w-k:k,h);
    renderer.render(scene,camera);
    view.visible=false;
  }
}
function release(objects){
  const set=new Set();
  for(const group of objects)group.traverse(o=>{
    if(!o.isMesh)return;
    set.add(o.geometry);
    for(const mat of [].concat(o.material)){
      set.add(mat);
      for(const value of Object.values(mat))if(value?.isTexture)set.add(value);
    }
  });
  set.forEach(x=>x.dispose());
}
function play(value){
  running=value;spin.textContent=value?'暫停旋轉':'自動旋轉';dirty=true;
}
function reset(){pitch=.14;yaw=0;zoom.value=100;split.value=45;dirty=true}
async function display(){
  const index=Math.max(0,list.findIndex(a=>a[0]===location.hash.slice(1)));
  const token=++request,[id,title,desc,role,metalness,roughness]=list[index], tile=index>=assets.length;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  $('#loading').hidden=false;$('#loading').textContent='載入模型中…';
  $('#no').textContent=(tile?'SAMPLE':'MODEL')+'   /   '+String(index%6+1).padStart(2,'0');
  $('#name').textContent=title;$('#desc').textContent=desc;
  $('#before').textContent=tile?'素面':'現行版';$('#after').textContent=tile?'材質試樣':'第二輪';
  pivot.clear();release(active);active=[];dirty=true;
  try{
    const rock=id==='rock', pickup=id.startsWith('pickup-');
    const model=tile?new T.Mesh(new T.SphereGeometry(1.12,128,80),new T.MeshStandardMaterial({color:role,metalness,roughness})):
      rock?new T.Mesh(new T.IcosahedronGeometry(.091,0),new T.MeshStandardMaterial({color:0x80624b,roughness:.98})):
      (await new GLTFLoader().loadAsync('../../../assets/runtime/models/'+id+'.glb')).scene;
    const texture=pickup?null:await readDetail(tile?id:role);
    if(token!==request){release([model]);return}
    if(!pickup&&!texture){release([model]);throw Error('tile')}
    if(rock)model.scale.set(1,.83,.94);
    if(pickup)model.traverse(o=>{if(o.isMesh)o.material=pickupFinish(o.material.map,id.slice(7),false)});
    const next=model.clone(true);
    next.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      if(pickup)o.material=pickupFinish(m.map,id.slice(7),true);
      else if(!(id==='prop_nestcore'&&m.map)){
        o.material=detailMaterial(m,tile?id:role,texture,tile?.49:rock?.62:role==='wood'?.135:.48);
      }
    });
    const bounds=new T.Box3().setFromObject(model),sphere=bounds.getBoundingSphere(new T.Sphere());
    for(const part of [model,next]){
      const wrap=new T.Group();
      part.position.sub(sphere.center);wrap.add(part);wrap.scale.setScalar((tile?1.5:pickup?1.22:1.06)/sphere.radius);
      wrap.visible=false;pivot.add(wrap);active.push(wrap);
    }
    reset();if(role==='basalt'&&!rock)pitch=-.7;
    $('#loading').hidden=true;
  }catch(e){
    if(token===request)$('#loading').textContent='模型載入失敗，請重新整理。';
    console.error(e);
  }
}
spin.onclick=()=>play(!running);$('#resetView').onclick=reset;
zoom.oninput=split.oninput=()=>{dirty=true};
const view=$('#view');
view.onpointerdown=e=>{play(false);view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
view.onpointermove=e=>{
  if(!drag)return;
  yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.57,Math.min(1.57,pitch+(e.clientY-drag[1])*.012));
  drag=[e.clientX,e.clientY];dirty=true;
};
view.onlostpointercapture=()=>{drag=null};
try{init();play(running);window.onhashchange=display;display()}
catch{$('#loading').textContent='此裝置無法開啟 WebGL，請查看場景對照與下方底圖。'}

let city, cityToken=0, updated=true;
const citySlot=$('#city'),state=$('#cityState');
new ResizeObserver(()=>city?.tick()).observe(citySlot);
async function showCity(){
  const token=++cityToken;
  city?.dispose();city=null;
  if(!$('details').open)return;
  state.textContent='載入中…';
  const names={iron:'steel',bronze:'bronze',jade:'jade',amber:'bronze'};
  const tiles={};
  if(updated)await Promise.all(['steel','bronze','jade'].map(async id=>tiles[id]=await readDetail(id)));
  if(token!==cityToken)return;
  const finish=(id,original)=>{
    const role=names[id];
    if(!tiles[role])return;
    const copy=detailMaterial(original,role,tiles[role],.47);
    const build=copy.onBeforeCompile;
    copy.onBeforeCompile=function(shader,r){
      build.call(this,shader,r);
      // The prototype models the 1920 x 1080 stage in pixels.
      const profile=shader.uniforms.ewProfile.value;
      profile.x=role==='bronze'?62:104;
      profile.y=1.05;
    };
    return copy;
  };
  city=attachKaijuCity('zhuyan',citySlot,updated?finish:null);
  const ok=await city.ready;
  if(token!==cityToken)return;
  state.textContent=ok?(updated?'材質試作':'原型'):'載入失敗';
  $('#toggleCity').textContent=updated?'切換至原型':'切換至材質試作';
}
$('details').ontoggle=showCity;
$('#toggleCity').onclick=()=>{updated=!updated;showCity()};
