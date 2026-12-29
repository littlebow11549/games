import {ULT_STYLE} from '../../../js/ui/ultimate.js';
import {energyTrail} from '../../../js/kaiju/arena-art.js';
import {css} from './keyframes.js';

// 用 Shadow DOM 隔離原遊戲 ID，所有動畫由播放器控制時間。
export async function makeOverlay(row,canvas,asset){
 const rewind=row.key==='rewind',trail=row.key==='trail',shield=row.key==='shield';
 const wrap=document.createElement('div');
 wrap.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none';
 const root=wrap.attachShadow({mode:'open'});
 const style=document.createElement('style');
 style.textContent=css+'\n#kj{position:absolute;inset:0;overflow:hidden}#kj .k-impact .k-slice{width:70%;height:22%}#kj .k-impact .k-wave{width:57%}#kj .k-impact .k-dust{width:52%}';
 root.append(style);
 const el=document.createElement('div');el.id='kj';el.className='painted';root.append(el);
 if(row.key==='cut'){
  const {css:cutCSS}=await import('./cut-style.js');
  style.textContent+=cutCSS+'\n#kj{container-type:size}#kj .ult-mark{width:53%;font-size:0}#kj [data-move-actor][data-power=wait] .ult-mark{width:30%;bottom:8%}#kj .ult-mark img{display:block;width:100%}#cutin{position:absolute;inset:0;display:grid;place-items:center}#cutin .ult-stage{position:relative;width:89%;aspect-ratio:184 / 128}';
  const box=document.createElement('div');
  const frame=document.createElement('div'),mark=document.createElement('div');
  frame.className='ult-window';mark.className='ult-mark painted';
  const images=await Promise.all([...(row.images??[row.source]),row.title].map(async path=>{
   const img=new Image();img.className='selected';img.src=asset(path);await img.decode();return img
  }));
  mark.append(images.pop());
  let colors=row.colors;
  if(row.power){
   box.className='duel-splash';
   box.dataset.power=row.power;box.dataset.moveActor=row.actor;
   box.dataset.side=['weiyan','bifang','divine'].includes(row.actor)?'ally':'foe';
   if(row.power!=='wait')images[0].className='duel-strike';
   box.append(frame,mark);
  }else{
   const [width,left,top,...palette]=ULT_STYLE[row.actor==='weiyan'?'weiyan-bifang':row.actor];
   colors=palette;
   box.id='cutin';box.dataset.ult=row.actor;box.className='ult-motion on';
   box.style.cssText='--w:'+width+'%;--x:'+left+'%;--y:'+top+'%;--life:1.5s';
   images.forEach(img=>img.className='cut-composition selected');
   const group=document.createElement('div');group.className='ult-stage';
   group.append(frame,mark);box.append(group);
  }
  ['--hero','--shade','--glint','--white-hot'].forEach((prop,i)=>box.style.setProperty(prop,colors[i]));
  if(row.pair){
   style.textContent+="\n"+(await import("./extra-style.js")).css;
   box.dataset.spirits="pair";box.classList.add("pair-motion","spirit-pair");
   box.style.setProperty("--partner",ULT_STYLE[row.pair[1]==="weiyan"?"weiyan-bifang":row.pair[1]][3]);
   images.forEach((img,i)=>{img.className="spirit-art";img.dataset.slot=i?"right":"left";img.dataset.spirit=row.pair[i]});
  }
  frame.append(...images);el.append(box);
 }else
 if(rewind){
  const img=new Image();
  img.src=asset('assets/runtime/pic/bg/duel/worlds_3.webp');
  await img.decode();
  img.style.cssText='position:absolute;width:100%;height:100%;object-fit:cover;animation:inverse-clock 1.6s ease-out both';
  const dial=document.createElement('div');
  dial.style.cssText='position:absolute;inset:0;background:repeating-conic-gradient(from -1deg,#d7edffdc 0deg .45deg,transparent .55deg 6deg);mask-image:radial-gradient(circle,transparent 21%,#0008 36%,#000 38%,transparent 39%);animation:inverse-dial 1.6s ease-out both';
  el.append(img,dial);
 }else{
  const layer=document.createElement('div');layer.className='k-impact';el.append(layer);
  const enemy=trail&&!['bifang','divine'].includes(row.actor);
  el.dataset.kaiju=row.actor??'zhuyan';
  if(row.actor==='divine')el.dataset.form='true';
  const colors=shield?['#69ddec','#f1ffff','#77f4f040']:enemy?['#9ea4ff','#fff4ee','#a2764e70']:['#ff752e','#fff1aa','#ff95375e'];
  layer.style.cssText='--ix:50%;--iy:50%;--tilt:-18deg;--spread:400px;--edge:'+colors[0]+';--flare:'+colors[1]+';--dust:'+colors[2];
  if(trail)energyTrail(el,layer,enemy?'c':'p',row.big?'big':'small');
  else{
   const add=name=>{const x=document.createElement('i');x.className='k-'+name;layer.append(x);return x};
   add('wave');
   if(!shield){add('slice');add('dust')}
   for(let j=0;j<(shield?8:13);j++){
    const a=j*2.399963,d=28+7*j;
    add('spark').style.cssText='--angle:'+a+'rad;--dx:'+Math.round(Math.cos(a)*d)+'px;--dy:'+Math.round(Math.sin(a)*d*.57)+'px';
   }
  }
 }
 canvas.after(wrap);
 const animations=el.getAnimations({subtree:true});
 if(!animations.length&&canvas.isConnected){wrap.remove();throw Error('此裝置未能初始化動畫')}
 for(const animation of animations)animation.pause();
 let t=0;
 return {frame(dt){
  t=(t+dt*1000)%(row.key==='cut'?(row.power==='small'?870:1500):rewind?1900:trail?660:930);
  for(const a of animations)a.currentTime=t;
 },reset(){t=0},close(){wrap.remove()}};
}
