// 單一離屏 WebGL 畫布共享所有同時播放中的卡片。圖集、影片與 UI 不需 WebGL。
import * as THREE from 'three';
import {createStage} from './stage.js?v=3';
import {paintFire} from '../../../js/ui/title-fire.js';
import {createStrike} from '../../../js/ui/strike.js';
const asset=rel=>new URL('../../../'+rel,import.meta.url).href;
const active=new Set();
const dark='#0a1223';
let next=0,gl;
function loop(now){
 next=0;
 for(const ctl of active){
  if(!ctl.ready||ctl.paused&&!ctl.first)continue;
  if(!ctl.first&&now-ctl.last<(active.size>5?39:28))continue;
  const dt=ctl.first?.025:Math.min(.08,(now-ctl.last)/1000)*ctl.rate;
  ctl.last=now;ctl.first=false;
  try{ctl.render(dt)}catch(e){ctl.fail(e)}
 }
 wake();
}
function wake(){
 if(!next&&[...active].some(c=>c.ready&&(!c.paused||c.first)))next=requestAnimationFrame(loop);
}
function backdrop(ctx){
 ctx.fillStyle=dark;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
}
async function loadImage(url){
 const img=new Image();
 img.src=asset(url);
 await img.decode();
 return img;
}
function timed(seconds,draw,pause=.18){
 let t=0;
 return {frame(dt){t=(t+dt)%(seconds+pause);draw(Math.min(t/seconds,1))},reset(){t=0}};
}
function fit(ctx,img,aspect,sx=0,sy=0,sw=img.width,sh=img.height){
 const {width:w,height:h}=ctx.canvas;
 const width=Math.min(w,h*aspect),height=width/aspect;
 ctx.drawImage(img,sx,sy,sw,sh,(w-width)/2,(h-height)/2,width,height);
}
async function layer(row,surface){
 const ctx=surface.getContext('2d',{alpha:false}), w=surface.width,h=surface.height;
 backdrop(ctx);
 if(row.type==='kaiju' && (row.revision===3 || (row.revision==null && ['bifang-big','bifang-small','xiangliu-big','paoxiao-small'].includes(row.move))))return (await import('../../../js/kaiju/duel-review.js')).reviewLayer(row.move,surface);
 if(row.type==="extra")return (await import("./extras.js")).makeExtra(row,surface,asset);
 if(row.type==='atlas'){
  const im=await loadImage(row.source);
  const {cfg:c}=row, n=c.n??c.frames, cols=c.cols;
  const sw=c.w??c.width??im.width/cols,sh=c.h??c.height??im.height/c.rows;
  const ms=c.ms??c.durations?.reduce((a,b)=>a+b,0)??n*1000/c.fps;
  const ends=c.durations?.map((_,i,a)=>a.slice(0,i+1).reduce((p,t)=>p+t,0));
  return timed(ms/1000,p=>{
   backdrop(ctx);
   let j=ends?ends.findIndex(t=>t>ms*p):Math.floor(n*p);
   if(j<0||j>=n)return;
   ctx.globalCompositeOperation=c.screen?'screen':'source-over';
   fit(ctx,im,c.aspect??sw/sh,(j%cols)*sw,Math.floor(j/cols)*sh,sw,sh);
   ctx.globalCompositeOperation='source-over';
  },.15);
 }
 if(row.type==='ui'){
  if(row.key==='fire'){
   const canvas=document.createElement('canvas');
   canvas.getBoundingClientRect=()=>({width:h*440/363.5,height:h});
   return timed(4,p=>{paintFire(canvas,p*4000);backdrop(ctx);fit(ctx,canvas,440/363.5)},0);
  }
  if(row.key==='strike'){
   const canvas=document.createElement('canvas');
   const draw=createStrike(canvas,{id:row.hero,face:{x:1,z:-.2},combo:1,css:row.css},row.heavy);
   return timed(.34,p=>{backdrop(ctx);draw(p);fit(ctx,canvas,1)});
  }
  if(row.key==='cut'||row.key==='slice'||row.key==='shield'||row.key==='rewind'||row.key==='trail'){
   const {makeOverlay}=await import('./overlay.js');
   return makeOverlay(row,surface,asset);
  }
  const img=await loadImage(row.source);
  return timed(row.ms/1000,p=>{
   ctx.fillStyle=row.key==='ink'?'#9eabc3':dark;ctx.fillRect(0,0,w,h);
   ctx.save();
   ctx.globalAlpha=p<.15?.9*p/.15:p<.6?.9-(p-.15)/3:.75*(1-p)/.4;
   if(row.zoom){ctx.translate(w/2,h/2);ctx.scale(1.08-.08*p,1.08-.08*p);ctx.translate(-w/2,-h/2)}
   fit(ctx,img,img.width/img.height);
   ctx.restore();
  },.3);
 }
 if(!gl)gl=new THREE.WebGLRenderer({alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 const stage=await createStage(row);
 return {
  close:()=>stage.close(),
  reset:()=>stage.reset(),
  frame(dt){
   const width=active.size>5?320:448;
   if(gl.domElement.width!==width)gl.setSize(width,width*.625,false);
   stage.frame(dt,gl);
   ctx.drawImage(gl.domElement,0,0,w,h);
  }
 };
}
function view(parent,tag){
 const el=document.createElement(tag);
 el.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain;background:'+dark;
 parent.append(el);return el;
}
function videoPlayer(container,row,fail){
 const el=view(container,'video');
 el.defaultMuted=el.muted=el.loop=el.playsInline=true;
 let dead=false,paused=false;
 const play=()=>{if(!dead&&!paused)el.play().catch(e=>{if(!dead&&!paused&&e.name!=='AbortError')fail(e)})};
 el.onerror=()=>{if(!dead)fail(new Error('無法解碼影片'))};
 el.src=asset(row.source);play();
 return Object.assign(()=>{dead=true;el.pause();el.removeAttribute('src');el.load();el.remove()},{
  pause(v=true){paused=v;if(v)el.pause();else play()},
  play(){paused=false;play()},
  speed(v){el.playbackRate=v},
  replay(){el.currentTime=0;paused=false;play()}
 });
}
/** 清理函式同時提供 .pause(bool)、.play()、.speed(倍率)、.replay()。 */
export function mount(container,row){
 let dead=false,player,notice,video;
 const ctl={first:true,paused:false,rate:1,ready:false,render(dt){player.frame(dt)},fail};
 function fail(e){
  if(dead||notice)return;
  active.delete(ctl);
  console.error('預覽無法播放',row.id,e);
  notice=view(container,'div');
  notice.style.cssText+=';display:grid;place-items:center;color:#f1c98e;font-size:14px;text-align:center;padding:12px';
  notice.textContent=row.type==='video'?'影片未播放，請按重播或開啟來源檔':'預覽未載入，請檢查網路或 WebGL';
 }
 if(row.type==='video'){
  video=videoPlayer(container,row,fail);
  return Object.assign(()=>{dead=true;video();notice?.remove()},{...video,replay(){notice?.remove();notice=null;video.replay()}});
 }
 const surface=view(container,'canvas');surface.width=448;surface.height=280;
 active.add(ctl);
 layer(row,surface).then(p=>{
  if(dead){p.close?.();return}
  player=p;ctl.ready=true;wake();
 }).catch(fail);
 function dispose(){
  if(dead)return;
  dead=true;active.delete(ctl);player?.close?.();surface.remove();notice?.remove();
 }
 return Object.assign(dispose,{
  pause(v=true){ctl.paused=v;if(!v){ctl.last=performance.now();wake()}},
  play(){dispose.pause(false)},
  speed(v){if(Number.isFinite(v)&&v>0)ctl.rate=v},
  replay(){player?.reset();ctl.first=true;ctl.paused=false;wake()}
 });
}

// Build both sides before advancing either clock. A single controller means
// simultaneous start, pause, speed changes, and disposal even on slow devices.
export function mountComparison(container,item) {
  let dead=false, pair=[];
  const surfaces=['更新前','正式版'].map(label=>{
    const box=document.createElement('div');box.className='slot';
    const canvas=view(box,'canvas');canvas.width=448;canvas.height=280;
    const tag=document.createElement('span');tag.textContent=label;
    box.append(tag);container.append(box);return canvas;
  });
  const ctl={first:true,paused:false,rate:1,ready:false,
    render(dt){for(const side of pair)side.frame(dt)},
    fail(error){
      active.delete(ctl);console.error(item.id,error);
      if(!dead)container.textContent='載入失敗，請重新整理或檢查 WebGL。';
    }
  };
  const jobs=surfaces.map((canvas,i)=>layer({...item,id:item.baseId,revision:i*3,auditReview:i*3},canvas));
  Promise.allSettled(jobs).then(results=>{
    pair=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
    const problem=results.find(r=>r.status==='rejected');
    if(dead||problem){
      pair.forEach(s=>s.close?.());pair=[];
      if(!dead)ctl.fail(problem.reason);
      return;
    }
    ctl.ready=true;active.add(ctl);wake();
  });
  function dispose(){dead=true;active.delete(ctl);pair.forEach(s=>s.close?.());pair=[]}
  return Object.assign(dispose,{
    pause(p=true){ctl.paused=p;ctl.last=performance.now();wake()},
    speed(n){ctl.rate=n},
    replay(){pair.forEach(s=>s.reset?.());ctl.first=true;ctl.paused=false;wake()}
  });
}
