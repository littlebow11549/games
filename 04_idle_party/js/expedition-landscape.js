import {roadHalfWidth} from './road-layout.js?v=20261231-road1';
// Background plates and painted, repeating materials share the existing world camera.
// Deck width in world units, paving, masonry tint, inlay, emission, atmospheric haze.
const regions = {
  'mist-pass':       [roadHalfWidth('mist-pass'), 'stone', '#9b9757', '#dfcb83', '#ffdf85', '#efffcf', 'moss'],
  'broken-ferry':    [roadHalfWidth('broken-ferry'), 'wood',  '#a87045', '#dba465', '#ffefa8', '#c3f4fe', 'rope'],
  'copper-mine':     [roadHalfWidth('copper-mine'), 'stone', '#985434', '#cd8347', '#ffae49', '#ffb377', 'rail'],
  'echo-well':       [roadHalfWidth('echo-well'), 'stone', '#5a4e91', '#afa0ef', '#8cfdff', '#bfc8ff', 'gem'],
  'star-observatory':[roadHalfWidth('star-observatory'), 'stone', '#657788', '#f6be67', '#77f5ff', '#95dcef', 'star'],
  'glass-marsh':     [roadHalfWidth('glass-marsh'), 'stone', '#649982', '#d2bc86', '#9affcf', '#afeadf', 'marsh'],
  'ember-kiln':      [roadHalfWidth('ember-kiln'), 'stone', '#a34a30', '#e49247', '#ffad49', '#ff9d5c', 'kiln'],
  'wind-viaduct':    [roadHalfWidth('wind-viaduct'), 'wood',  '#946347', '#f3c886', '#ffe9b1', '#dcf3ff', 'rope'],
  'moon-belfry':     [roadHalfWidth('moon-belfry'), 'stone', '#615984', '#c4aed7', '#e6deff', '#b6a6ff', 'star'],
  'dawn-gate':       [roadHalfWidth('dawn-gate'), 'stone', '#d6a783', '#ffca73', '#fff2ab', '#ffe3bd', 'sun']
};
const roadside = {
  moss:'reeds', marsh:'reeds', sun:'sun-pillar', star:'sun-pillar',
  rope:'port-lantern', rail:'port-lantern', kiln:'port-lantern', gem:'prism-pillar'
};
const tau = Math.PI * 2;
const wrap = (n,period) => n - Math.floor(n / period) * period;
const clamp = v => Math.max(0,Math.min(1,v));
function strip(c, x0, x1, stops) {
  const ramp=c.createLinearGradient(x0,0,x1,0);
  stops.forEach((color,i)=>ramp.addColorStop(i/(stops.length-1),color));
  return ramp;
}
function star(c,x,y,r,color) {
  c.beginPath();
  for (let i=0;i<16;i++) {
    const a=i*tau/16, scale=r*(i%2?.22:i%4?.54:1);
    c.lineTo(x+Math.cos(a)*scale,y+Math.sin(a)*scale);
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function disc(c,x,y,r,color) {
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function face(c,points,fill) {
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fillStyle=fill;c.fill();
}
function surface(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
}
// Bake the inlay and edge bevels only when entering a district. Mirror the
// second tile at its joint so the stone veins and plank grain wrap continuously.
function makeDeck(tile,theme) {
  const [,type,tint,metal,light,,style]=theme;
  const size=tile.naturalWidth||512, c=surface(size,size*2);
  c.scale(size/512,size/512);
  if(tile.naturalWidth)c.drawImage(tile,0,0,512,512);
  else{
    c.fillStyle='#a49a94';c.fillRect(0,0,512,512);
    c.fillStyle='#6b5e5a';
    for(let y=0;y<512;y+=type==='wood'?32:64)c.fillRect(0,y,512,2);
  }
  c.globalCompositeOperation='multiply';
  c.fillStyle=tint+(type==='wood'?'42':'9e');c.fillRect(0,0,512,512);
  c.globalCompositeOperation='source-over';
  c.fillStyle=strip(c,0,512,['#151225bb','#1614221c','#ffedba18','#18122a0e','#14102bcc']);
  c.fillRect(0,0,512,512);
  const metalBand=strip(c,0,7,['#472941',metal,'#fff1bc','#a06344','#432941']);
  for(const side of [1,-1]){
    c.save();
    if(side<0){c.translate(512,0);c.scale(-1,1);}
    c.fillStyle=strip(c,0,26,['#35253d','#75687a','#574f64','#262136']);
    c.fillRect(0,0,26,512);
    c.fillStyle=metalBand;c.fillRect(0,0,7,512);
    c.fillStyle=metal;c.fillRect(22,0,2.5,512);
    if(style==='star'||style==='sun'||style==='gem'){
      c.fillRect(36,0,2,512);
      for(let y=32;y<512;y+=64){
        face(c,[[14,y-24],[21,y],[14,y+24],[7,y]],metal);
        face(c,[[14,y-17],[18,y],[14,y+17],[10,y]],'#473552');
        star(c,14,y,7,light);
      }
    }else if(style==='rail'){
      c.fillStyle=strip(c,85,98,['#493031','#f6c688','#8a6252','#49323b']);
      c.fillRect(85,0,13,512);
      for(let y=12;y<512;y+=32){
        c.fillStyle='#372832';c.fillRect(76,y,30,7);
        disc(c,82,y,3,metal);disc(c,93,y,3,metal);
      }
    }else{
      for(let y=16;y<512;y+=32){
        disc(c,14,y,5,'#31243a');disc(c,14,y-1,3,metal);
      }
    }
    c.restore();
  }
  if(style==='star'||style==='sun'){
    c.save();c.globalAlpha=.46;
    c.translate(256,256);c.strokeStyle=metal;c.lineWidth=2;
    for(const r of [66,72,91]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke();}
    for(let n=0;n<32;n++){c.rotate(tau/32);c.fillStyle=metal;c.fillRect(-1,73,2,n%4?6:17);}
    star(c,0,0,111,'#574364');star(c,0,0,103,metal);star(c,0,0,65,'#7e5363');
    star(c,0,0,40,light);c.restore();
  }
  c.setTransform(1,0,0,-1,0,size*2);
  c.drawImage(c.canvas,0,0,size,size,0,0,size,size);
  return c.canvas;
}
// Each scanline uses a world Z, not a screen-space offset. Subdivide the
// perspective nonlinearly and sample only the visible device-pixel rows.
function road(c,w,h,travel,point,theme,deck,marker,dpr) {
  const [half,,,metal,,mist,style]=theme;
  const repeat=half*2;
  const far=travel+62;
  const horizon=point(0,far);
  const fogTop=horizon[1];
  let edge=point(half,far), left=point(-half,far);
  let row=Math.floor(horizon[1]*dpr);
  const bottom=Math.round(h*dpr);
  const texel=deck.width/repeat;
  c.save();
  c.setTransform(1,0,0,1,0,0);
  for(let z=far;z>travel-7 && row<bottom;){
    const next=z-Math.min(1.5,Math.max(.14,(z-travel+7)*.023));
    const a=point(-half,next),b=point(half,next);
    const y0=left[1]*dpr,y1=a[1]*dpr;
    const end=Math.min(bottom,Math.round(y1));
    while(row<end){
      const rows=1;
      const k=clamp((row+rows*.5-y0)/(y1-y0));
      const x=left[0]+k*(a[0]-left[0]);
      const right=edge[0]+k*(b[0]-edge[0]);
      const v=wrap(-(z+(next-z)*k)*texel,deck.height);
      const span=Math.min(deck.height,Math.max(.75,(z-next)*texel*rows/(y1-y0)));
      c.drawImage(deck,0,Math.max(0,Math.min(deck.height-span,v-span*.5)),deck.width,span,x*dpr,row,(right-x)*dpr,rows);
      row+=rows;
    }
    left=a;edge=b;z=next;
  }
  c.restore();
  const haze=c.createLinearGradient(0,fogTop-14,0,fogTop+h*.21);
  haze.addColorStop(0,mist+'00');haze.addColorStop(.155,mist+'aa');haze.addColorStop(1,mist+'00');
  c.fillStyle=haze;c.fillRect(0,fogTop-14,w,h*.21+14);
  if(!marker) return;
  const leafy=style==='moss'||style==='marsh';
  const spacing=leafy?(style==='moss'?1.62:2.33):7.4;
  for(let i=Math.floor(far/spacing);i*spacing>travel-6;i--){
    const z=i*spacing;
    c.globalAlpha=clamp((far-z-9)/39);
    for(const side of [-1,1]){
      const variety=Math.sin(i*16.283+side*91);
      if(style==='marsh'&&variety<-.44)continue;
      const [x,y,s]=point(side*(half-.15),z);
      if(!leafy){
        const b=point(side*(half-.15),z+spacing);
        const level=style==='rope'||style==='rail'?1.05:.88;
        const y1=y-s*level,y2=b[1]-b[2]*level;
        c.beginPath();c.moveTo(x,y1);
        c.quadraticCurveTo((x+b[0])/2,(y1+y2)/2+.27*(s+b[2]),b[0],y2);
        c.lineWidth=Math.max(.8,s*.082);c.strokeStyle='#3c283bd4';c.stroke();
        c.lineWidth=Math.max(.45,s*.043);c.strokeStyle=metal;c.stroke();
      }
      if(x+1.6*s<0||x-1.6*s>w||y-3.6*s>h)continue;
      const size=s*(leafy?1.72+.48*variety:2.04+(i%3===0?.32:0));
      c.save();c.translate(x,y);
      c.fillStyle='#24152e66';c.beginPath();
      c.ellipse(0,.025*s,size*(leafy?.46:.27),size*.055,0,0,tau);c.fill();
      if(leafy&&side<0)c.scale(-1,1);
      c.drawImage(marker,-size*.5,-size*(leafy?.83:.96),size,size);
      c.restore();
    }
  }
  c.globalAlpha=1;
}
export function createLandscape(invalidate) {
  let district,sky,paving,deck,marker;
  function load(id) {
    const image=new Image();
    image.onload=image.onerror=()=>{if(image===sky||image===paving||image===marker)invalidate();};
    image.src=new URL('../assets/runtime/pic/expedition-25e/'+id+'.webp',import.meta.url).href;
    return image;
  }
  function draw(c,w,h,id,travel,point,dpr) {
    const theme=regions[id];
    if (!theme) return false;
    if(district!==id){
      sky=load(id);
      if(!district || (paving.complete&&!paving.naturalWidth) || theme[1]!==regions[district][1])paving=load(theme[1]);
      if(!district || (marker.complete&&!marker.naturalWidth) || roadside[theme[6]]!==roadside[regions[district][6]])marker=load(roadside[theme[6]]);
      district=id;deck=null;
    }
    // Missing layers degrade independently. Even without the tile, keep
    // the painted skyline, projected inlay and lamps of the current region.
    const ready=im=>im.complete && im.naturalWidth>0;
    if(!deck&&paving.complete)deck=makeDeck(paving,theme);
    const [x,y]=point(0,travel+62);
    const width=Math.max(w*1.18,h*1.05);
    const height=Math.max(h*1.1,w*.84);
    const pan=Math.max((w-width)*.48,Math.min((width-w)*.48,(x-w*.5)*.56));
    const top=Math.max(h-height,Math.min(0,y-height*.367));
    if(ready(sky))c.drawImage(sky,(w-width)*.5+pan,top,width,height);
    else{
      const wash=c.createLinearGradient(0,0,0,h);
      wash.addColorStop(0,theme[2]);wash.addColorStop(.33,theme[5]);wash.addColorStop(1,'#261c35');
      c.fillStyle=wash;c.fillRect(0,0,w,h);
    }
    if(deck)road(c,w,h,travel,point,theme,deck,ready(marker)?marker:null,dpr);
    else{
      const path=[];
      for(let z=travel+62;z>=travel-6;z--)path.push(point(theme[0],z));
      for(let z=travel-6;z<=travel+62;z++)path.push(point(-theme[0],z));
      face(c,path,theme[2]);
    }
    return ready(sky)&&ready(paving)&&ready(marker) ? true : null;
  }
  return {draw,destroy(){sky=paving=deck=marker=null;}};
}
