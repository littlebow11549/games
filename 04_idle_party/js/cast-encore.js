// Show only a received cast event. Combat, damage and cooldowns are authoritative elsewhere.
const PALETTES={
 pot:['shield','#ffc66e','#fff2ae'], medic:['heal','#a4f3bb','#e2fff0'],
 kuroha:['heal','#ff93cf','#fff2f8'], yaocen:['pierce','#cfed75','#fff5c3'],
 nilo:['interrupt','#aeadff','#eee5ff'], flag:['mark','#ffa8d7','#ffe7b1'],
 bear:['strike','#ff956d','#ffe0b3'], neon:['strike','#9de6ff','#e1f8ff'],
};
const TAU=Math.PI*2;
function glow(c,x,y,r,color){
 const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color+'96');a.addColorStop(.40,color+'42');a.addColorStop(1,color+'00');c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
}
function path(c,points,color,width){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function halo(c,x,y,rx,ry,color,width){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
export function castShake(age,id,radius) {
 const kind=PALETTES[id]?.[0];
 const peak=kind==='heal'||kind==='shield'||kind==='mark'?1.8:4.2;
 if(age<0 || age>.27) return [0,0];
 const k=(1-age/.27)**2 * Math.min(peak,radius);
 return [Math.sin(age*70)*k,Math.sin(age*87)*k*.59];
}
export function paintCastEncore(c,id,p,q,age,lowMotion){
 const [kind,color,light]=PALETTES[id]||['strike','#ffaa70','#fff2c1'];
 const t=lowMotion?.42:Math.max(0,Math.min(1,age/.74)),op=Math.min(1,age/.1)*(1-Math.pow(t,2))*.92;
 const [sx,sy]=[p[0],p[1]-Math.max(11,p[2]*.25)];
 const self=kind==='shield'||kind==='mark';
 const [x,y]=self?[sx,sy]:[q[0],q[1]-Math.max(11,q[2]*.30)];
 const r=Math.min(44,Math.max(17,q[2]*.40));
 c.save();c.globalAlpha=Math.max(0,op);glow(c,x,y,r*(.8+t*.6),color);
 if(kind==='shield'){
  const hex=Array.from({length:7},(_,i)=>[x+Math.sin(i*TAU/6)*14,y-4-Math.cos(i*TAU/6)*17]);
  path(c,hex,color,2.9);path(c,hex,light,.9);halo(c,x,y+14,12+15*t,4+3*t,light,1.4);
 }else if(kind==='heal'){
  c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo((sx+x)/2,Math.min(sy,y)-24,x,y);c.strokeStyle=color;c.lineWidth=2;c.stroke();
  for(let j=0;j<3;j++){const yy=y-((t*22+j*9)%22)-3,xx=x+(j-1)*9;path(c,[[xx-3,yy],[xx+3,yy]],light,1.5);path(c,[[xx,yy-3],[xx,yy+3]],light,1.5);}
 }else if(kind==='mark'||kind==='interrupt'){
  halo(c,x,y,(7+18*t),kind==='mark'?(5+8*t):(7+18*t),color,2);
  path(c,[[x,y-11],[x+8,y],[x,y+11],[x-8,y],[x,y-11]],light,1.4);
 }else{
  const entry=.18+t*.33, bx=sx+(x-sx)*entry, by=sy+(y-sy)*entry;
  path(c,[[bx,by+8],[x,y],[x+8,y-10]],color,5*(1-t)+1.4);
  path(c,[[bx+2,by+7],[x,y],[x+7,y-9]],light,1.7);
  if(kind==='pierce')path(c,[[x-12,y-13],[x,y],[x+13,y+6]],color,2.0);
  halo(c,x,y,r*(.27+t*.55),r*(.16+t*.34),color,1.7);
 }
 if(!lowMotion)for(let i=0;i<7;i++){
   const a=i*TAU/7+age*.4,len=7+t*(16+(i%3)*4);
   const px=x+Math.cos(a)*len,py=y+Math.sin(a)*len*.75;
   path(c,[[px,py],[px+Math.cos(a)*(3+(i%3)),py+Math.sin(a)*(3+(i%3))]],i%2?light:color,1.4);
 }
 c.restore();
}
