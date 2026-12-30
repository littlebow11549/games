import { panelBounds, pictureArea } from './cinema-panels.js?v=20261230story3';
import {assetPath} from './asset-paths.js';
// First-edition dedicated stills and three-row storyboards.
export const BOSS_INTRO_TIMING=Object.freeze({cuts:Object.freeze([4,8]),duration:12});
export const BOSS_STORYBOARDS={
 folaidiKing:{...BOSS_INTRO_TIMING,fx:'mist'},
 qian:{...BOSS_INTRO_TIMING,fx:'coins'},
 qianBiz:{...BOSS_INTRO_TIMING,fx:'coins'},
 jiamangKing:{...BOSS_INTRO_TIMING,fx:'papers'},
 lan:{...BOSS_INTRO_TIMING,fx:'rings'},
 nightmare:{...BOSS_INTRO_TIMING,fx:'glass'},
 midKing:{...BOSS_INTRO_TIMING,fx:'rubble'},
 hell:{...BOSS_INTRO_TIMING,fx:'fire'},
 kabanKing:{...BOSS_INTRO_TIMING,fx:'papers'},
 xinji:{...BOSS_INTRO_TIMING,fx:'feathers'},
 baguashe:{...BOSS_INTRO_TIMING,fx:'gossip'},
 lanMgr:{...BOSS_INTRO_TIMING,fx:'stamp'},
 ganqiaoFull:{...BOSS_INTRO_TIMING,fx:'rubble'},
 guan:{...BOSS_INTRO_TIMING,fx:'crown'},
 incubus:{...BOSS_INTRO_TIMING,fx:'glass'},
};
// Boss banter keeps the score without per-panel sound effects.
export function createBossStoryboard(root,audioProvider){
 const header=root.querySelector('.cinema-top'),caption=root.querySelector('.cinema-caption');
 const canvas=document.createElement('canvas');canvas.className='cinema-storyboard';canvas.setAttribute('aria-hidden','true');root.prepend(canvas);
 const ctx=canvas.getContext('2d'),cache=new Map(),backdrop=document.createElement('canvas');let backKey=null;let key=null,definition=null;
 const filesFor=k=>(k==='folaidiKing'
  ? ['folaidi_corridor','folaidi_eyes','folaidi_reveal']
  : ['boss_'+k+'_storyboard']).map(file=>assetPath('assets/runtime/pic/cinematics/'+file+'.webp'));
 function images(k){return filesFor(k).map(url=>{
  if(!cache.has(url)){const image=new Image();image.src=url;cache.set(url,image);}
  return cache.get(url);
 });}
 function prepare(kinds){const wanted=new Set(kinds.filter(k=>BOSS_STORYBOARDS[k]).flatMap(filesFor));for(const url of cache.keys())if(!wanted.has(url))cache.delete(url);return Promise.all(kinds.filter(k=>BOSS_STORYBOARDS[k]).flatMap(k=>images(k).map(im=>im.decode().catch(error=>{for(const [file,image] of cache)if(image===im)cache.delete(file);throw error;}))));}
 function ready(){return key&&images(key).every(im=>im.complete&&im.naturalWidth>0);}
 function start(k){key=k;definition=BOSS_STORYBOARDS[k];images(k);root.dataset.storyboard=k;root.dataset.artReady='false';root.dataset.beat='0';audioProvider()?.stopLoops?.();audioProvider()?.duckBgm?.(.38);}
 function stop(){key=null;definition=null;delete root.dataset.storyboard;delete root.dataset.beat;canvas.hidden=true;audioProvider()?.duckBgm?.(1);}
 function render(time,reduced,color){
  if(!definition)return;
  const d=definition,beat=time<d.cuts[0]?0:time<d.cuts[1]?1:2,local=time-(beat===0?0:d.cuts[beat-1]),length=(beat===2?d.duration:d.cuts[beat])-(beat===0?0:d.cuts[beat-1]);
  if(root.dataset.beat!==String(beat))root.dataset.beat=String(beat);const shot=beat===2?'hold':'reveal';if(root.dataset.shot!==shot)root.dataset.shot=shot;
  const list=images(key),im=list[list.length===1?0:beat];if(!im.complete||!im.naturalWidth){canvas.hidden=true;root.dataset.artReady='false';return;}
  canvas.hidden=false;if(root.dataset.artReady!=='true')root.dataset.artReady='true';
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const sw=im.naturalWidth;
  const [sy,sh]=list.length===1?panelBounds('boss_'+key+'_storyboard',beat,im.naturalHeight):[0,im.naturalHeight];
  // A subdued full-bleed extension sits behind the sharp frame on tall screens.
  const cacheKey=`${key}:${beat}:${w}:${h}`;
  if(backKey!==cacheKey){backKey=cacheKey;backdrop.width=w;backdrop.height=h;const bg=backdrop.getContext('2d');bg.fillStyle='#03080e';bg.fillRect(0,0,w,h);bg.globalAlpha=.32;bg.filter='blur(18px)';const back=Math.max(w/sw,h/sh);bg.drawImage(im,0,sy,sw,sh,(w-sw*back)/2,(h-sh*back)/2,sw*back,sh*back);}
  ctx.drawImage(backdrop,0,0,w,h);
  const [top,areaH]=pictureArea(header,caption,h);
  const scale=Math.min((w-2)/sw,areaH/sh);
  const zoom=reduced?1:beat===0?.925+local/length*.075:beat===1?.985-local/length*.035:1-Math.min(local/.4,1)*.055;
  const dw=sw*scale*zoom,dh=sh*scale*zoom,cy=top+areaH/2;
  const shake=reduced?0:Math.sin(local*65)*Math.max(0,1-local/.4)*(beat===1?7:11);
  const limit=Math.max(0,(w-dw)/2-1);
  const pan=reduced?0:Math.sin(local/length*Math.PI)*Math.min(12,limit)*(beat===1?-1:1);
  const x=(w-dw)/2+Math.max(-limit,Math.min(limit,pan+shake));
  ctx.drawImage(im,0,sy,sw,sh,x,cy-dh/2,dw,dh);
  const edge=ctx.createLinearGradient(0,0,0,h);edge.addColorStop(0,'#02080fcc');edge.addColorStop(.18,'#02080f00');edge.addColorStop(.55,'#02080f00');edge.addColorStop(1,'#02080ff5');ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
  if(!reduced){
   ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.5;
   for(let i=0;i<22;i++){
    const seed=(i*137.508)%360,progress=(time*(d.fx==='fire'?.19:.095)+i/22)%1;
    const x=(seed/360*w+Math.sin(time*.7+i)*20),y=h*(1-progress),size=3+(i%5)*2;
    ctx.globalAlpha=(beat===2?.45:.19)*Math.sin(progress*Math.PI);
    ctx.save();ctx.translate(x,y);ctx.rotate(time*.3+i);
    if(['coins','crown','rings'].includes(d.fx)){ctx.beginPath();ctx.ellipse(0,0,size,size*.65,0,0,Math.PI*2);ctx.stroke();}
    else if(['papers','stamp','gossip'].includes(d.fx)){ctx.strokeRect(-size,-size*.6,size*2,size*1.2);}
    else if(d.fx==='glass'||d.fx==='rubble'){ctx.beginPath();ctx.moveTo(-size,size);ctx.lineTo(0,-size);ctx.lineTo(size,size*.4);ctx.closePath();ctx.stroke();}
    else if(d.fx==='mist'){ctx.globalAlpha*=.4;ctx.scale(5,1);const fog=ctx.createRadialGradient(0,0,0,0,0,size*2);fog.addColorStop(0,color);fog.addColorStop(1,'transparent');ctx.fillStyle=fog;ctx.fillRect(-size*2,-size*2,size*4,size*4);}
    else{ctx.beginPath();ctx.ellipse(0,0,size*.4,size,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
   }
   if(beat===2&&local<.65){ctx.globalAlpha=(1-local/.65)*.4;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(w/2,cy,w*(.1+local*1.6),h*(.07+local*.7),0,0,Math.PI*2);ctx.stroke();}
   ctx.restore();
  }
 }
 return{prepare,ready,start,stop,render};
}
