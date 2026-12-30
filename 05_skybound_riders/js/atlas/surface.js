import {atlas,detailFor,mapFile,contains,startFor} from './catalog.js?v=r54-world';
import {clamp} from '../math.js?v=r54-world';

// Allocate imagery on demand. In particular, a flight in one valley never
// decodes the other six relief sheets or the four city centres.
const recent=new Map();
export function loadTile(tile){
  if(recent.has(tile)){
    const entry=recent.get(tile);
    recent.delete(tile);recent.set(tile,entry);
    return entry;
  }
  const img=new Image();
  img.decoding='async';
  const entry={image:null,error:false};
  entry.ready=new Promise(resolve=>{
    img.onload=()=>{entry.image=img;resolve(entry)};
    img.onerror=()=>{entry.error=true;resolve(entry)};
  });
  img.src=mapFile(tile);
  recent.set(tile,entry);
  if(recent.size>3)recent.delete(recent.keys().next().value);
  return entry;
}
// Start the exact map crop at the same time as the scene, so the first
// draw normally has relief. A delayed or failed chart never blocks pilot input.
export function prefetchStart(options){
  const p=startFor(options),detail=detailFor(options);
  const half=(options.mode==='mission'||options.mode==='survive'?1280:1740)*.5+
    Math.min(700,(p.speed||0)*1.825);
  if(contains(detail,p,-half))loadTile(detail);
  if(!contains(detail,p,half))loadTile(atlas[options.map].base);
}
export function retryTile(tile){recent.delete(tile);}
export function view(width,height,x,z,scale){
  const tx=width*.5-x*scale,ty=height*.5-z*scale;
  return {width,height,x,z,scale,
    project:p=>({x:p.x*scale+tx,y:p.z*scale+ty}),
    ground:(u,v)=>({x:(u-tx)/scale,z:(v-ty)/scale})
  };
}
// Crop in source space before handing a tile to Canvas. No full-size
// intermediate canvases, resampled copies or pixel reads on the game loop.
function drawTile(c,v,tile,image){
  const center=v.project(tile),side=tile.span*v.scale;
  const x=center.x-side/2,y=center.y-side/2;
  const left=Math.max(0,x),top=Math.max(0,y);
  const w=Math.min(v.width,x+side)-left,h=Math.min(v.height,y+side)-top;
  if(w<.01||h<.01)return;
  const s=image.naturalWidth/side;
  c.drawImage(image,(left-x)*s,(top-y)*s,w*s,h*s,left,top,w,h);
}
export function terrain(c,v,options,overview,get){
  const main=atlas[options.map].base,local=detailFor(options);
  c.fillStyle='#0b1d2b';c.fillRect(0,0,v.width,v.height);
  const useDetail=!overview&&contains(local,v,-Math.max(v.width,v.height)*.5/v.scale);
  const full=useDetail&&contains(local,v,Math.max(v.width,v.height)*.5/v.scale);
  const first=useDetail?get(local):null;
  const far=!full||first?.error?get(main):recent.get(main);
  if(far?.image)drawTile(c,v,main,far.image);
  if(first?.image)drawTile(c,v,local,first.image);
  // A detail camera can be focused on a landmark outside that sheet.
  // Report the tiles used for this actual crop so a failed base or detail
  // can be retried without the player having to switch tabs.
  const outside=!full&&!far?.image;
  const error=!!(outside&&far?.error||first?.error);
  const drawn=!!(first?.image||far?.image);
  return {sheet:useDetail?local:main,drawn,error};
}
export function grid(c,v,base){
  const {width,height,scale}=v;
  const unit=tickDistance(95/scale)*scale,zero=v.project({x:0,z:0});
  c.lineWidth=.8;c.strokeStyle='rgba(185,224,242,.14)';
  c.beginPath();
  for(let i=zero.x%unit;i<width;i+=unit){c.moveTo(i,0);c.lineTo(i,height)}
  for(let i=zero.y%unit;i<height;i+=unit){c.moveTo(0,i);c.lineTo(width,i)}
  c.stroke();
  // The round flight boundary remains visible even over the square survey.
  const center=v.project(base),radius=base.span*.5*scale;
  if(radius>Math.hypot(width,height)*4&&Math.hypot(zero.x-width/2,zero.y-height/2)<radius-Math.hypot(width,height))return;
  c.save();c.beginPath();c.rect(0,0,width,height);
  c.arc(center.x,center.y,radius,0,Math.PI*2,true);
  c.fillStyle='rgba(3,13,23,.54)';c.fill('evenodd');
  c.beginPath();c.arc(center.x,center.y,radius,0,Math.PI*2);
  c.strokeStyle='rgba(174,218,234,.43)';c.lineWidth=1.2;c.setLineDash([4,6]);c.stroke();c.restore();
}
export function tickDistance(max){
  const pow=Math.pow(10,Math.floor(Math.log10(max))),ratio=max/pow;
  return pow*(ratio>=5?5:ratio>=2?2:1);
}
export function line(c,v,points,color,width,dash=[],edge=true){
  if(points.length<2)return;
  c.save();
  c.lineJoin=c.lineCap='round';
  c.beginPath();
  for(let i=0;i<points.length;i++){
    const {x,y}=v.project(points[i]);
    if(!i)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.setLineDash(dash);
  if(edge){c.strokeStyle='#05111be0';c.lineWidth=width+2.6;c.stroke()}
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
  c.restore();
}
export function disc(c,x,y,r,fill,stroke,weight=1){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=weight;c.strokeStyle=stroke;c.stroke()}
}
// Arrow points up when yaw is zero. North never rotates under a tap target.
export function player(c,v,f,small=false){
  const q=v.project(f);
  c.save();c.translate(q.x,q.y);c.rotate(f.yaw||0);
  const a=small?.78:1.15;
  c.scale(a,a);
  const cone=c.createRadialGradient(0,0,0,0,0,42);
  cone.addColorStop(0,'rgba(164,246,255,.68)');cone.addColorStop(1,'rgba(108,227,255,0)');
  c.beginPath();c.moveTo(0,0);c.arc(0,0,42,-2.08,-1.06);c.closePath();c.fillStyle=cone;c.fill();
  c.beginPath();c.moveTo(0,-12);c.lineTo(8.3,9);c.lineTo(0,5);c.lineTo(-8.3,9);c.closePath();
  c.lineJoin='round';c.strokeStyle='#001d36';c.lineWidth=5;c.stroke();
  c.fillStyle='#37dfff';c.fill();c.strokeStyle='#edfeff';c.lineWidth=1.8;c.stroke();
  c.restore();
}
export function surround(c,w,h){
  c.save();
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#0314217e');shade.addColorStop(.22,'#051b2908');
  shade.addColorStop(.78,'#051b2903');shade.addColorStop(1,'#0313219c');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.restore();
}
export function clampPosition(base,center,w,h,k){
  const reach=base.span*.5;
  // A remote departure can be right on the coast. Allow the camera to
  // centre the edge of a sheet at large scales, even on a tall screen.
  const limits=px=>Math.min(reach,Math.max(0,reach-px*.46/k,reach*clamp((k*base.span/Math.min(w,h)-1.1)*.79)));
  const mx=limits(w),mz=limits(h);
  return {x:base.x+clamp(center.x-base.x,-mx,mx),z:base.z+clamp(center.z-base.z,-mz,mz)};
}
