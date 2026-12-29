import {NumberArt} from '../../../js/combat/number-art.js';
import {letterArt} from '../../../js/ui/impact-letter.js';
import {css} from './extra-style.js';

const pic='assets/runtime/pic/';
async function bitmap(path,asset){
 const img=new Image();img.src=asset(path);
 await img.decode();return img;
}
export async function makeExtra(row,canvas,asset){
 const {key,mode,value}=row;
 const wrap=document.createElement('div');
 wrap.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none';
 const root=wrap.attachShadow({mode:'open'});
 const style=document.createElement('style');
 style.textContent=css.replaceAll('../assets/runtime/pic/ui/kaiju_orb.webp',asset(pic+'ui/kaiju_orb.webp'))+'\n.stage{position:absolute;inset:0;display:grid;place-items:center;container-type:size}';
 root.append(style);
 const stage=document.createElement('div');
 stage.className='stage';root.append(stage);
 function box(className,props,parent=stage){
  const el=document.createElement('div');
  el.className=className;el.style.cssText=props;parent.append(el);return el;
 }
 async function photo(path,props,parent=stage){
  const img=await bitmap(path,asset);img.style.cssText=props;parent.append(img);return img;
 }
 let duration=900;
 if(mode==='number'){
  const cls=['invalid','dodge'].includes(key)?'dmg-block':key==='normal'?'':'dmg-'+key;
  const el=box('dmg '+cls,'left:50%;top:62%;white-space:nowrap');
  if(cls==='dmg-block')el.textContent=value;
  else{
   const art=new NumberArt();
   art.image=await bitmap(pic+'ui/combat_numbers.webp',asset);
   art.paint(el,value,cls,'zh-Hant');
  }
 }else if(mode==='letter'){
  stage.id='ono-layer';
  const el=box('ono','left:50%;top:50%');
  const vector=letterArt(key,null,null);
  if(vector){el.classList.add('impact-letter');el.style.width='43%';el.innerHTML=vector}
  else el.textContent=value;
  duration=810;
 }else if(['pulse','ignite','mission','sweep'].includes(key)){
  const launch=key==='ignite';
  const base=box(launch?'ew-title-launch':'',launch?'position:absolute;left:50%;top:50%;width:57%;aspect-ratio:4.46':'position:relative;width:72%;aspect-ratio:4.4;overflow:hidden');
  if(!launch)await photo('css/start-plate.svg','display:block;width:100%;height:100%',base);
  const word=await photo('css/'+(key==='mission'?'start-mission-zh':'start-zh')+'.svg',launch?'display:block;width:100%;height:100%':'position:absolute;left:20%;top:12%;width:60%;height:76%;object-fit:contain',base);
  if(!launch){
   if(key==='sweep'){
    box('','position:absolute;left:-40%;top:0;bottom:0;width:34%;background:linear-gradient(100deg,#fff0,#fffc 50%,#fff0);transform:skewX(-20deg);animation:start-sweep 2.6s ease-in-out infinite',base);
    await photo('css/start-arrow-gold.svg','position:absolute;right:5%;width:10%;top:30%;height:40%;animation:start-nudge 2.6s ease-in-out infinite',base);
    duration=2600;
   }else if(key==='mission'){base.style.animation='ew-mission-breathe 2.4s ease-in-out infinite';duration=2400}
   else{word.style.animation='ew-title-word-pulse 2.35s ease-in-out infinite';duration=2350}
  }
 }else if(key==='boot'||key==='boss'){
  const boss=key==='boss', base=box('','position:relative;width:72%;height:'+(boss?'10%':'4%')+';background:linear-gradient(90deg,'+(boss?'#b72832,#e28a50':'#349bcb,#9affee')+');transform:skew(-16deg)');
  if(boss){
   base.style.overflow='hidden';
   box('','position:absolute;inset:0;background:linear-gradient(110deg,transparent 38%,#ffca825e,transparent 62%);animation:boss-sheen .75s ease-out both;mix-blend-mode:screen',base);
   duration=1150;
  }else box('','position:absolute;right:-3px;top:-2px;width:8px;height:8px;transform:rotate(45deg);background:#fffde3;box-shadow:0 0 18px #ffe36c;animation:boot-spark .45s ease-in-out infinite alternate',base);
 }else if(key==='ping'||key==='nope'){
  const base=box('wm-node '+(key==='ping'?'open':'locked'),'position:absolute;left:50%;top:61%;transform:translate(-50%,-44px)'+(key==='nope'?';animation:wm-nope .3s ease-in-out':''));
  const pin=box('wm-pin','',base);
  await photo(pic+'ui/worldmap/node_city.png','',pin);
  duration=key==='ping'?1600:700;
 }else if(key==='jade'){
  stage.id='kj';
  const jade=box('kj-shards','width:24%;aspect-ratio:1');
  const im=await bitmap(pic+'ui/kaiju_orb.webp',asset);
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7,b=(i+1)*Math.PI*2/7;
   const pt=a=>(50+80*Math.cos(a))+'% '+(50+80*Math.sin(a))+'%';
   const fragment=document.createElement('i');
   fragment.style.cssText='background-image:url("'+im.src+'");clip-path:polygon(50% 50%,'+pt(a)+','+pt(b)+');--x:'+(90*Math.cos(a+.45))+'%;--y:'+(90*Math.sin(a+.45))+'%;--spin:'+(i%2?-27:32)+'deg';
   jade.append(fragment);
  }
  duration=720;
 }else if(key==='tag'){
  const tag=box('','color:#e7ffff;font:bold italic 9cqw sans-serif;letter-spacing:.13em;border-inline-start:5px solid #81f4da;padding:0 5%;background:#184657;animation:hero-enter .94s ease-out both');
  tag.textContent='衛焰';duration=1180;
 }else if(key==='relight'||key==='ready'){
  const el=box('','width:31%;aspect-ratio:1;clip-path:polygon(25% 6%,75% 6%,100% 50%,75% 94%,25% 94%,0 50%);background:linear-gradient(#318d97,#104150);color:white;display:grid;place-items:center');
  el.innerHTML='<svg viewBox="0 0 48 48" width="51%" fill="currentColor"><path d="M23 4H40L27 20H40L15 45L22 27H8Z"/></svg>';
  el.style.animation=key==='ready'?'ult-glow 1.15s ease-in-out infinite alternate':'hero-ignite .82s ease-out';
  duration=key==='ready'?2300:1120;
 }else{
  const shot=({mirror:'anchor',rupture:'rupture',flare:'light',ending:'shelter',awakening:'awaken',ignition:'awaken',rays:'fracture'})[key];
  const img=await photo(pic+'chapters/mirror_'+shot+'.webp','width:100%;height:100%;position:absolute;object-fit:cover');
  const anim={mirror:'mirror-enter .38s ease-out',rupture:'skyshake .52s ease-out',ending:'ed-in .55s ease-out',rays:'story-jolt .37s ease-out',ignition:'story-ignition .54s ease-out',awakening:'story-rupture .87s linear'};
  if(anim[key])img.style.animation=anim[key];
  if(key==='flare'||key==='rupture')box('','position:absolute;inset:0;background:radial-gradient(ellipse at 50% 28%,white,#acaaff99 30%,transparent 80%);animation:mirror-flare .86s both');
  if(['rays','ignition','awakening'].includes(key)){
   box('','position:absolute;inset:0;opacity:0;background:repeating-conic-gradient(from 13deg,transparent 0 2deg,#fff9 2.1deg,transparent 2.35deg 5deg,#ffdc87 5.2deg,transparent 5.56deg 6deg,#fff7 6.1deg,transparent 6.33deg 11deg);mask-image:radial-gradient(ellipse,transparent 39%,#000b 69%,#000 94%);mix-blend-mode:screen;animation:'+(key==='awakening'?'story-wave .94s ease-out':'story-rays .6s ease-out'));
  }
  duration=1550;
 }
 canvas.after(wrap);
 const animations=stage.getAnimations({subtree:true});
 if(!animations.length&&canvas.isConnected){wrap.remove();throw Error(row.id)}
 animations.forEach(a=>a.pause());
 let t=0;
 return {frame(dt){t=(t+dt*1000)%duration;for(const a of animations)a.currentTime=t},reset(){t=0},close(){wrap.remove()}};
}
