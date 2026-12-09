import {routeShots} from './route-cinema-art.js';
import { assetPath } from './asset-paths.js';
const transformationFiles=new Set(['awakening_armor_a','awakening_armor_b','incubus_firststrike']);

// Native-size, lossless illustration playback. No WebGL or character models.
export function createPictureFilm(root,className='picture-film'){
 const canvas=document.createElement('canvas');canvas.className=className;canvas.hidden=true;canvas.setAttribute('aria-hidden','true');root.prepend(canvas);
 const ctx=canvas.getContext('2d'),cache=new Map();let stamp='';
 const header=root.querySelector('.cinema-top'),caption=root.querySelector('.cinema-caption');
 const routeFilmFiles=new Set(['years']);
 const filesFor=file=>(routeFilmFiles.has(file)?routeShots(file):null)||[assetPath(`assets/runtime/lossless/pic/cinematics/${file}.webp`)];
 const imageFor=f=>{const urls=filesFor(f.file);return cache.get(urls.length===1?urls[0]:urls[f.row||0]);};
 function region(f,im){
  if(routeFilmFiles.has(f.file))return [0,im.height];
  return [(f.row||0)*im.height/(f.rows||3),im.height/(f.rows||3)];
 }
 async function prepare(files){
  const wanted=new Set(files.flatMap(filesFor));for(const key of cache.keys())if(!wanted.has(key))cache.delete(key);
  await Promise.all([...wanted].map(async url=>{if(!cache.has(url)){const image=new Image();image.src=url;cache.set(url,image);}const image=cache.get(url);try{await image.decode();if(!image.naturalWidth)throw Error('Empty image');}catch(error){if(cache.get(url)===image)cache.delete(url);throw error;}}));
 }
 function start(){canvas.hidden=false;stamp='';root.dataset.artReady='true';}
 function stop(){canvas.hidden=true;stamp='';}
 function render(frames,time,{reduced=false,impact=0,dark=0,flash=0,color='#baff66',zoom=1}={}){
  const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,1.5),signature=`${w}:${h}:${ratio}:${frames.map(f=>f.file+':'+f.row).join(',')}:${reduced?'still':Math.floor(time*30)}`;
  if(stamp===signature)return;stamp=signature;
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#03070b';ctx.fillRect(0,0,w,h);
  const first=frames[0],bg=imageFor(first);if(!bg?.naturalWidth)return;
  const [by,bh]=region(first,bg),bs=Math.max(w/bg.width,h/bh);
  ctx.globalAlpha=.18;ctx.drawImage(bg,0,by,bg.width,bh,(w-bg.width*bs)/2,(h-bh*bs)/2,bg.width*bs,bh*bs);ctx.globalAlpha=1;
  const protectedFrame=transformationFiles.has(first.file);
  // Fit the complete panel between the live header and localized dialogue, even on a short screen.
  const top=protectedFrame?Math.max(h*.14,header.offsetTop+header.offsetHeight+8):h*.14;
  const area=protectedFrame?Math.max(1,caption.offsetTop-10-top):h*.51;
  frames.forEach((f,i)=>{
   const im=imageFor(f),[sy,sh]=region(f,im),boxH=area/frames.length;
   const motionScale=reduced?1:1+Math.sin(time*.6)*.008;
   const safeScale=Math.min((w*.96-2)/im.width,(boxH-2)/sh);
   const scale=protectedFrame?Math.max(.001,Math.min(safeScale,safeScale*(reduced?1:.955*zoom*motionScale))):Math.min(w*.96/im.width,boxH/sh)*zoom*motionScale;
   const dw=im.width*scale,dh=sh*scale,cx=w*.5,cy=top+boxH*(i+.5),shake=reduced?0:Math.sin(time*91)*impact*(protectedFrame?Math.min(9,Math.max(0,(w-dw)/2-1)):9);
   const left=cx-dw/2+shake;
   ctx.save();ctx.beginPath();ctx.rect(0,top+i*boxH,w,boxH);ctx.clip();ctx.drawImage(im,0,sy,im.width,sh,left,cy-dh/2,dw,dh);
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.globalAlpha=.8;ctx.strokeRect(protectedFrame?left:cx-dw/2,cy-dh/2,dw,dh);ctx.restore();
  });
  if(!reduced&&impact>0){ctx.strokeStyle=color;ctx.globalAlpha=impact*.6;ctx.lineWidth=2;for(let i=0;i<18;i++){const a=i*Math.PI/9;ctx.beginPath();ctx.moveTo(w*.5+Math.cos(a)*w*.45,h*.4+Math.sin(a)*h*.3);ctx.lineTo(w*.5+Math.cos(a)*w,h*.4+Math.sin(a)*h);ctx.stroke();}ctx.globalAlpha=1;}
  if(dark>0){ctx.fillStyle=`rgba(0,0,0,${dark})`;ctx.fillRect(0,0,w,h);}
  if(!reduced&&flash>0){ctx.fillStyle=`rgba(225,255,211,${flash})`;ctx.fillRect(0,0,w,h);}
 }
 return{prepare,start,stop,render};
}
