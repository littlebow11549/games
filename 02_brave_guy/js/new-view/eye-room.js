// Rooms for the eye-level stages: painted wall bays with real depth, windows, a coffered ceiling.
// One atlas per room, so the whole shell is two draws per side.
import * as T from '../../vendor/three/three.module.min.js';
import {rng} from './stage-kit.js?v=20261226duo';

const C=512,COLS=4;
// Atlas cells. The view outside the windows is not here: eye-view.js draws it.
const PAINTED={rows:2,wall:[0,0,1,1],trim:[1,0,1,1],art:[0,1,1,1],ceiling:[1,1,1,1],glow:[2,1,1,1],accent:[3,1,1,1],banner:[3,1,1,1]};
// With delivered textures the wall keeps its full 1024 x 1536 and brass gets a sheet of its own.
const DELIVERED={...PAINTED,rows:5,wall:[0,2,2,3],accent:[2,2,1,1],banner:[3,2,1,1]};
// Authored atlas stays <= 2048 x 4096; wall UVs retain the full 1024 x 1536 source.
const AUTHORED={rows:8,wall:[0,0,2,3],pillar:[2,0,1,3],banner:[3,0,1,2],glow:[3,2,1,1],
 wainscot:[0,3,3,1],trim:[3,3,1,1],cornice:[0,4,3,1],accent:[3,4,1,1],
 ceiling:[0,5,2,2],beam:[2,5,2,2],lockers:[0,7,1,1],lightPanel:[1,7,1,1],art:[2,7,1,1],door:[3,7,1,1]};
const cellsOf=p=>p.sceneArt?AUTHORED:p.maps?DELIVERED:PAINTED;
const mix=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();

function brush(g,w,h,color,seed,{n=150,drift=.16,vertical=false}={}){
  const r=rng(seed);g.fillStyle=color;g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){
    const x=r()*w,y=r()*h,l=60+r()*150,t=14+r()*34;
    g.globalAlpha=.10+r()*.14;g.strokeStyle=mix(color,i%3?(i%2?'#ffffff':'#7a5a9a'):'#2a1c40',drift+r()*drift);g.lineWidth=t;g.lineCap='round';
    g.beginPath();g.moveTo(x-(vertical?0:l),y-(vertical?l:0));g.quadraticCurveTo(x,y+r()*20-10,x+(vertical?0:l),y+(vertical?l:0));g.stroke();
  }
  g.globalAlpha=1;
}
const shade=(g,w,h,stops)=>{const q=g.createLinearGradient(0,0,0,h);for(const [p,c] of stops)q.addColorStop(p,c);g.fillStyle=q;g.fillRect(0,0,w,h);};
const line=(g,x0,y0,x1,y1,c,w,a=1)=>{g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.globalAlpha=1;};

const WALLS={
  plaster(g,c){for(let i=1;i<4;i++)line(g,0,i*128,C,i*128+4,mix(c,'#ffffff',.3),2,.18);},
  stone(g,c){for(let y=0;y<4;y++){line(g,0,y*128,C,y*128,mix(c,'#3a2a50',.55),5,.7);line(g,0,y*128+5,C,y*128+5,mix(c,'#ffffff',.6),3,.5);for(let x=0;x<2;x++)line(g,(x+(y%2)*.5)*256,y*128,(x+(y%2)*.5)*256,y*128+128,mix(c,'#3a2a50',.55),4,.6);}},
  panel(g,c){for(let x=0;x<2;x++)for(let y=0;y<2;y++){const a=x*256+18,b=y*256+18;g.strokeStyle=mix(c,'#1c1030',.5);g.lineWidth=7;g.strokeRect(a,b,220,220);g.strokeStyle=mix(c,'#ffffff',.42);g.lineWidth=3;g.strokeRect(a+7,b+7,206,206);}},
  slat(g,c){for(let x=0;x<8;x++){line(g,x*64,0,x*64,C,mix(c,'#160c28',.6),7,.8);line(g,x*64+6,0,x*64+6,C,mix(c,'#ffffff',.5),3,.45);}},
  crack(g,c,a){const r=rng(9);for(let i=0;i<5;i++){let x=r()*C,y=0;g.beginPath();g.moveTo(x,y);while(y<C){x+=r()*90-45;y+=30+r()*50;g.lineTo(x,y);}g.strokeStyle=mix(c,'#000000',.6);g.lineWidth=12;g.globalAlpha=.7;g.stroke();g.strokeStyle=a;g.lineWidth=3.5;g.globalAlpha=.95;g.stroke();}g.globalAlpha=1;},
};
const ARTS={
  // Boards carry shapes, never words: the game ships in three languages.
  notes(g,c){g.fillStyle=mix(c,'#1a1230',.55);g.fillRect(0,0,C,C);const r=rng(21),p=['#ffd84f','#ff8fa8','#7fdcff','#b6f27a','#ffffff','#c9a2ff'];for(let i=0;i<34;i++){const x=r()*430+10,y=r()*430+10,s=52+r()*30;g.save();g.translate(x+s/2,y+s/2);g.rotate(r()*.5-.25);g.fillStyle='#00000055';g.fillRect(-s/2+5,-s/2+6,s,s);g.fillStyle=p[i%6];g.fillRect(-s/2,-s/2,s,s);g.fillStyle='#3a2a4a';for(let k=0;k<3;k++)g.fillRect(-s*.34,-s*.22+k*s*.2,s*(.4+r()*.28),4);g.restore();}},
  chart(g,c){g.fillStyle='#f4f1ff';g.fillRect(0,0,C,C);g.fillStyle=mix(c,'#20143a',.4);g.fillRect(0,0,C,62);const r=rng(4);for(let i=0;i<7;i++){const h=70+r()*230;g.fillStyle=['#ff6f7d','#ffb84d','#5fc8ff','#7ddc8a'][i%4];g.fillRect(48+i*62,460-h,42,h);}line(g,30,462,482,462,'#3a2a4a',7);g.strokeStyle='#d6243c';g.lineWidth=12;g.beginPath();g.moveTo(50,170);g.lineTo(190,250);g.lineTo(300,210);g.lineTo(460,400);g.stroke();},
  frame(g,c,a){g.fillStyle=mix(a,'#3a2410',.25);g.fillRect(0,0,C,C);g.strokeStyle=mix(a,'#ffffff',.5);g.lineWidth=10;g.strokeRect(20,20,C-40,C-40);const q=g.createLinearGradient(0,50,0,460);q.addColorStop(0,'#3b2f66');q.addColorStop(.6,'#c86a7a');q.addColorStop(1,'#ffcf8a');g.fillStyle=q;g.fillRect(50,50,C-100,C-100);g.fillStyle='#2b1d44';g.beginPath();g.moveTo(50,462);g.lineTo(190,250);g.lineTo(270,350);g.lineTo(350,200);g.lineTo(462,462);g.fill();},
  shelf(g,c){g.fillStyle=mix(c,'#120a1e',.72);g.fillRect(0,0,C,C);const r=rng(14),p=['#a8433f','#3f6ea8','#d0a24a','#4a8a63','#7c4f9a','#d9cdb8'];for(let y=0;y<4;y++){let x=14;while(x<484){const w=14+r()*20,h=78+r()*28;g.fillStyle=p[(r()*6)|0];g.fillRect(x,y*128+116-h,w,h);g.fillStyle='#ffffff33';g.fillRect(x+2,y*128+116-h,4,h);x+=w+2+(r()<.1?26:0);}g.fillStyle=mix(c,'#ffffff',.2);g.fillRect(0,y*128+114,C,14);}},
};
// Delivered sheets are flat colour; the room light darkens them, so the stage may add some back.
function sheet(g,image,w,h,gain=0){g.drawImage(image,0,0,w,h);if(gain){g.globalCompositeOperation='lighter';g.globalAlpha=gain;g.drawImage(image,0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';}}
// Woven hanging: a border, a coin with a square eye, two folds. No lettering.
function hanging(g,w,h,cloth,gold){
  brush(g,w,h,cloth,17,{n:70,vertical:true});g.strokeStyle=gold;g.lineWidth=16;g.strokeRect(26,14,w-52,h-28);g.lineWidth=5;g.strokeRect(50,32,w-100,h-64);
  g.save();g.translate(w/2,h/2);g.scale(2.1,1);g.lineWidth=11;g.beginPath();g.arc(0,0,78,0,7);g.stroke();g.lineWidth=5;g.beginPath();g.arc(0,0,60,0,7);g.stroke();g.lineWidth=9;g.strokeRect(-21,-21,42,42);g.restore();
  for(const x of[w*.3,w*.7]){const q=g.createLinearGradient(x-46,0,x+46,0);q.addColorStop(0,'#00000000');q.addColorStop(.5,'#0a141055');q.addColorStop(.62,'#ffffff14');q.addColorStop(1,'#ffffff00');g.fillStyle=q;g.fillRect(x-46,0,92,h);}
}
// A wall of deposit boxes: steel doors in brass frames, each with a keyhole and a pull. No numbers.
ARTS.lockers=(g,c,a)=>{
  const r=rng(31),cols=4,rows=6,w=C/cols,h=C/rows;g.fillStyle=mix(c,'#04100c',.72);g.fillRect(0,0,C,C);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const X=x*w+6,Y=y*h+6,W=w-12,H=h-12,t=mix(mix(c,'#2f8a68',.42),r()<.5?'#ffffff':'#04140e',r()*.10);
    g.fillStyle=mix(a,'#3a2408',.30);g.fillRect(X,Y,W,H);g.fillStyle=mix(a,'#ffffff',.35);g.fillRect(X,Y,W,2.5);g.fillRect(X,Y,2.5,H);
    g.fillStyle=t;g.fillRect(X+6,Y+6,W-12,H-12);g.fillStyle=mix(t,'#ffffff',.28);g.fillRect(X+6,Y+6,W-12,3);g.fillStyle=mix(t,'#000000',.42);g.fillRect(X+6,Y+H-10,W-12,4);
    // A blank name plate above, a round lock below: side by side they read as digits.
    g.fillStyle=mix(a,'#fff2cc',.45);g.fillRect(X+W*.28,Y+H*.24,W*.44,9);g.fillStyle=mix(a,'#2a1804',.35);g.fillRect(X+W*.28,Y+H*.24+9,W*.44,3);
    g.fillStyle=mix(a,'#2a1804',.3);g.beginPath();g.arc(X+W*.5,Y+H*.62+1.5,10,0,7);g.fill();g.fillStyle=mix(a,'#ffffff',.2);g.beginPath();g.arc(X+W*.5,Y+H*.62,8.5,0,7);g.fill();
  }
};
function paintAtlas(p){
  const CELL=cellsOf(p),cv=document.createElement('canvas');cv.width=C*COLS;cv.height=C*CELL.rows;const g=cv.getContext('2d');
  const cell=(k,draw)=>{const [x,y,w,h]=CELL[k];g.save();g.translate(x*C,y*C);g.beginPath();g.rect(0,0,w*C,h*C);g.clip();draw(w*C,h*C);g.restore();};
  const a=p.sceneArt;
  const authored=(name,w,h,tint,gain=0)=>{if(!a?.[name]?.image)return false;sheet(g,a[name].image,w,h,gain);if(tint){g.globalCompositeOperation='multiply';g.globalAlpha=p.gilt?.9:.28;g.fillStyle=p.gilt?mix(tint,'#8fd8c4',.35):tint;g.fillRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';}return true;};
  cell('wall',(w,h)=>{if(authored('wall',w,h,null,a?.beamCeiling?.image ? .35 : (p.maps?.wallGain||0)))return;if(p.maps){sheet(g,p.maps.wall,w,h,p.maps.wallGain);return;}brush(g,w,h,p.wall,1);WALLS[p.pattern||'plaster'](g,p.wall,p.accent);shade(g,w,h,[[0,'#1a103066'],[.16,'#1a103000'],[.72,'#1a103000'],[1,'#1a103055']]);});
  cell('trim',(w,h)=>{if(authored('pillar',w,h,p.trim))return;brush(g,w,h,p.trim,2,{vertical:true});g.strokeStyle=mix(p.trim,'#120820',.55);g.lineWidth=14;g.strokeRect(7,7,w-14,h-14);g.strokeStyle=mix(p.trim,'#ffffff',.45);g.lineWidth=5;g.strokeRect(20,20,w-40,h-40);shade(g,w,h,[[0,'#ffffff30'],[.2,'#ffffff00'],[1,'#12082044']]);});
  cell('art',(w,h)=>{if(a?.profile.art!=='banner_treasury'&&authored('art',w,h))return;ARTS[p.art||'frame'](g,p.wall,p.accent);});
  cell('ceiling',(w,h)=>{if(authored('beamCeiling',w,h,p.ceiling)||authored('ceiling',w,h,p.ceiling))return;brush(g,w,h,p.ceiling||mix(p.wall,'#1a1230',.35),3,{n:90});});
  cell('glow',(w,h)=>{const q=g.createRadialGradient(w/2,h/2,20,w/2,h/2,w*.72);q.addColorStop(0,'#fffdf2');q.addColorStop(1,p.lamp||'#ffe2a6');g.fillStyle=q;g.fillRect(0,0,w,h);});
  cell('accent',(w,h)=>{if(a&&a.profile.trim==='stone'&&authored('mat_brass',w,h,null,p.maps?.brassGain||0)){}else if(p.maps)sheet(g,p.maps.brass,w,h,p.maps.brassGain);else brush(g,w,h,p.accent,6,{vertical:true});shade(g,w,h,[[0,'#ffffff55'],[.4,'#ffffff00'],[1,'#12082055']]);});
  if(p.maps||a)cell('banner',(w,h)=>{if(a?.profile.art==='banner_treasury'&&authored('art',w,h,null,p.gilt?.7:0))return;hanging(g,w,h,mix(p.wall,'#0f6a4c',.45),p.accent);});
  if(a){
    for(const name of ['pillar','wainscot','cornice'])cell(name,(w,h)=>{if(!authored(name,w,h,p.trim))brush(g,w,h,p.trim,2,{vertical:true});});
    cell('beam',(w,h)=>{if(authored('beamCeiling',w,h,p.ceiling)||authored('cornice',w,h,p.trim))return;brush(g,w,h,p.trim,2);});
    cell('lightPanel',(w,h)=>{if(!authored('lightPanel',w,h)){g.fillStyle=p.lamp||'#ffe2a6';g.fillRect(0,0,w,h);}if(a?.beamCeiling){g.globalCompositeOperation='multiply';g.fillStyle='#ffdc91';g.globalAlpha=.76;g.fillRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';}});
    cell('lockers',(w,h)=>ARTS.lockers(g,p.wall,p.accent));
    cell('door',(w,h)=>{brush(g,w,h,'#8a5636',23,{vertical:true});for(let x=1;x<6;x++)line(g,x*w/6,0,x*w/6,h,'#3a1f14',5,.55);shade(g,w,h,[[0,'#ffe0b030'],[.4,'#00000000'],[1,'#1a080860']]);});
  }
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  for(const name of ['wall','trim','ceiling']){const [x,y,w,h]=CELL[name];t.userData[name+'Region']=new T.Vector4(x/COLS,1-(y+h)/CELL.rows,(x+w)/COLS,1-y/CELL.rows);}
  return t;
}

// Collects quads; faces wind counter-clockwise seen from the side they point to.
function sheetBuilder(CELL){
  const pos=[],nor=[],uv=[],col=[],idx=[];
  const quad=(a,b,c,d,n,cell,glow=0,[u0,v0,u1,v1]=[0,0,1,1])=>{
    const k=pos.length/3,[cx,cy,cw,ch]=CELL[cell],m=.004;pos.push(...a,...b,...c,...d);for(let i=0;i<4;i++){nor.push(...n);col.push(glow,0,0,0);}
    const U=u=>(cx+cw*(m+u*(1-2*m)))/COLS,V=v=>1-(cy+ch*(1-m-v*(1-2*m)))/CELL.rows;
    uv.push(U(u0),V(v0),U(u1),V(v0),U(u1),V(v1),U(u0),V(v1));idx.push(k,k+1,k+2,k,k+2,k+3);
  };
  const build=()=>{const g=new T.BufferGeometry();for(const [n,a,s] of[['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,4]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));g.setIndex(idx);g.computeBoundingSphere();return g;};
  return {quad,build};
}
// A wall is drawn in its own frame: u runs along it, y up, d out into the room.
// `plain` lists stretches with furniture against them: no window, lamp or picture there.
// `cores` are wall blocks standing out to the back of a lift or a counter.
// `inner`: this wall has a door or a lift in it, so the building goes on behind it. No window anywhere along it.
// `doors` are places for a painted double door, in metres along the wall.
function wallSide(origin,along,inward,length,p,seed,{plain=[],cores=[],inner=false,doors=[]}={}){
  const {quad,build}=sheetBuilder(cellsOf(p)),panes=[],paneUvs=[],sconces=[],r=rng(seed),H=p.height,at=(u,y,d)=>[origin[0]+along[0]*u+inward[0]*d,y,origin[1]+along[1]*u+inward[1]*d];
  const N=[inward[0],0,inward[1]],A=[along[0],0,along[1]],B=[-along[0],0,-along[1]];
  const flat=(u0,u1,y0,y1,d,cell,glow,uvs)=>quad(at(u0,y0,d),at(u1,y0,d),at(u1,y1,d),at(u0,y1,d),N,cell,glow,uvs);
  const box=(u0,u1,y0,y1,d,cell,glow=0)=>{
    flat(u0,u1,y0,y1,d,cell,glow);
    quad(at(u1,y0,d),at(u1,y0,0),at(u1,y1,0),at(u1,y1,d),A,cell,glow,[0,0,.12,1]);quad(at(u0,y0,0),at(u0,y0,d),at(u0,y1,d),at(u0,y1,0),B,cell,glow,[0,0,.12,1]);
    quad(at(u0,y1,d),at(u1,y1,d),at(u1,y1,0),at(u0,y1,0),[0,1,0],cell,glow,[0,.9,1,1]);quad(at(u0,y0,0),at(u1,y0,0),at(u1,y0,d),at(u0,y0,d),[0,-1,0],cell,glow,[0,0,1,.1]);
  };
  const n=Math.max(1,Math.round(length/p.bay)),w=length/n,sill=p.sill??1.15,head=H-(p.head??1.0),deep=.34;
  // Around a focus (the vault) the wall is planned from its centre outwards: stone, lamp, boxes, lamp ...
  const planned=u=>{const far=Math.round(Math.abs(u-p.focus)/w);return far<1?'plain':far%2?'lamp':'lockers';};
  // On an inner wall lamps and pictures take turns where windows would have been.
  const pick=i=>{const k=p.bays[(i+seed)%p.bays.length];return k==='window'&&inner?(i%2?'lamp':'art'):k;};
  for(let i=0;i<n;i++){
    const u0=i*w,u1=u0+w,kind=plain.some(([m,n])=>m<u1-.3&&n>u0+.3)?'plain':p.focus==null?pick(i):planned(u0+w/2),a=u0+w*.13,b=u1-w*.13;
    if(kind==='window'){
      flat(u0,u1,0,sill,0,'wall',0,[0,0,1,sill/H]);flat(u0,u1,head,H,0,'wall',0,[0,head/H,1,1]);flat(u0,a,sill,head,0,'wall',0,[0,sill/H,.13,head/H]);flat(b,u1,sill,head,0,'wall',0,[.87,sill/H,1,head/H]);
      panes.push(at(a,sill,-deep),at(b,sill,-deep),at(b,head,-deep),at(a,sill,-deep),at(b,head,-deep),at(a,head,-deep));
      // Authored panorama sections differ per bay, never repeat the entire image.
      const viewName=p.sceneArt?.profile.view,firstNorth=(seed===3&&paneUvs.length===0),hash=((seed*5+i*7)%19)/18;
      let lo=.02+hash*.62;
      if(viewName==='view_night')lo=firstNorth?0:.23+hash*.43; // avoid repeating the moon
      if(viewName==='view_sunset')lo=firstNorth?.33:((i+seed)%2?.02+hash*.09:.57+hash*.07); // reserve the sun
      const hi=lo+.34;
      paneUvs.push(lo,.02,hi,.02,hi,.98,lo,.02,hi,.98,lo,.98);
      quad(at(a,sill,-deep),at(a,sill,0),at(a,head,0),at(a,head,-deep),A,'trim',.12,[0,0,.2,1]);quad(at(b,sill,0),at(b,sill,-deep),at(b,head,-deep),at(b,head,0),B,'trim',.12,[0,0,.2,1]);
      quad(at(a,sill,0),at(b,sill,0),at(b,sill,-deep),at(a,sill,-deep),[0,1,0],'trim',.35,[0,.8,1,1]);
      const m=.055,mid=(a+b)/2,rail=sill+(head-sill)*.68;flat(mid-m,mid+m,sill,head,-deep+.07,'trim');flat(a,b,rail-m,rail+m,-deep+.075,'trim');
      box(a-.12,b+.12,sill-.14,sill,.16,'trim');box(a-.14,b+.14,head,head+.18,.12,'trim');
    }else{
      flat(u0,u1,0,H,0,'wall');
      if(kind==='art')box(u0+w*.2,u1-w*.2,1.45,Math.min(H-1.0,1.45+w*.6),.09,'art',.10);
      else if(kind==='lockers'){box(u0+w*.09,u1-w*.09,1.12,H-1.12,.14,'accent');flat(u0+w*.12,u1-w*.12,1.24,H-1.24,.15,p.sceneArt?'lockers':'art',.06);}
      else if(kind==='shelf')box(u0+w*.1,u1-w*.1,.1,Math.min(H-.7,3.6),.42,'art');
      else if(kind==='lamp'){const c=(u0+u1)/2;if(p.gilt||p.halo)for(const [x,y] of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])sconces.push(at(c+x*2.1,H*.52+y*3.1,.16));box(c-.12,c+.12,H*.42,H*.62,.20,'glow',1);box(c-.20,c+.20,H*.40,H*.42,.26,'accent');box(c-.20,c+.20,H*.62,H*.64,.26,'accent');}
      else if(kind==='banner')box(u0+w*.3,u1-w*.3,H*.34,H-.7,.07,'banner');
    }
    if(p.gilt){box(u0,u1,0,.90,.07,'wall');box(u0,u1,.90,.98,.10,'accent');box(u0,u1,0,.14,.10,'accent');}else box(u0,u1,0,p.wainscot??.95,.07,p.sceneArt?'wainscot':'trim');
  }
  for(let i=0;i<=n;i++){const u=Math.min(length-.24,Math.max(.24,i*w)),over=doors.some(d=>Math.abs(u-d)<1.5);if(over)continue;box(u-.24,u+.24,0,H-.3,.24,p.sceneArt?'pillar':'trim');box(u-.32,u+.32,0,.38,.32,'accent');box(u-.32,u+.32,H-.72,H-.46,.32,'accent');}
  for(const u of doors){
    const top=2.75,half=1.05,wood=p.sceneArt?'door':'trim';box(u-half-.18,u+half+.18,0,top+.20,.12,'accent',.12);
    for(const k of[-1,0]){const a=u+k*half+.02,b=a+half-.04;box(a,b,.04,top,.17,wood);for(const [y0,y1] of[[.28,1.02],[1.36,2.50]])box(a+.16,b-.16,y0,y1,.22,wood,.10);box(k?b-.13:a+.05,k?b-.05:a+.13,1.06,1.32,.27,'glow',.25);}
  }
  for(const [a,b,d] of cores){box(a,b,0,H,d,'wall');box(a-.07,b+.07,0,p.wainscot??.95,d+.07,p.sceneArt?'wainscot':'trim');box(a-.10,b+.10,H-.52,H,d+.10,p.sceneArt?'cornice':'trim');}
  box(0,length,H-.42,H,.38,p.sceneArt?'cornice':'trim');
  if(r()<2)box(0,length,H-.52,H-.42,.42,'accent');
  const glass=panes.length?new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(panes.flat(),3)).setAttribute('uv',new T.Float32BufferAttribute(paneUvs,2)):null;
  // Lamp light on the wall itself: one soft card per sconce, in triangle order.
  const halo=sconces.length?new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(sconces.flat(),3)).setAttribute('uv',new T.Float32BufferAttribute(sconces.flatMap((_,i)=>[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]][i%6]),2)):null;
  return {geometry:build(),glass,halo};
}
export function buildRoom([x0,z0,x1,z1],p,backs={}){
  const atlas=paintAtlas(p),w=x1-x0,d=z1-z0,H=p.height;
  const sides=[
    {name:'North',...wallSide([x0,z0],[1,0],[0,1],w,p.vaultX==null?p:{...p,focus:p.vaultX-x0},3,backs.North),seen:c=>c.z>z0},
    {name:'South',...wallSide([x1,z1],[-1,0],[0,-1],w,p,5,backs.South),seen:c=>c.z<z1},
    {name:'West',...wallSide([x0,z1],[0,-1],[1,0],d,p,7,backs.West),seen:c=>c.x>x0},
    {name:'East',...wallSide([x1,z0],[0,1],[-1,0],d,p,11,backs.East),seen:c=>c.x<x1},
  ];
  const {quad,build}=sheetBuilder(cellsOf(p)),down=[0,-1,0];
  const panel=(a,b,c,e,y,cell,glow)=>quad([a,y,b],[c,y,b],[c,y,e],[a,y,e],down,cell,glow);
  const nx=Math.max(1,Math.round(w/4.6)),nz=Math.max(1,Math.round(d/4.6)),sx=w/nx,sz=d/nz,lit=p.ceilingLight??.5;
  // It runs on past the walls: the camera often stands just outside the room.
  const over=Math.ceil(11/4.6),X0=x0-11,X1=x1+11,Z0=z0-11,Z1=z1+11;
  for(let i=-over;i<nx+over;i++)for(let j=-over;j<nz+over;j++){
    const a=x0+i*sx,b=z0+j*sz;panel(a,b,a+sx,b+sz,H,'ceiling',0);
    if((i+j+20)%2===0){
      panel(a+sx*.28,b+sz*.18,a+sx*.72,b+sz*.82,H-.05,p.sceneArt&&!p.gilt?'lightPanel':'glow',lit);
      if(p.gilt){const f=.11,y=H-.10,x0=a+sx*.28,x1=a+sx*.72,z0=b+sz*.18,z1=b+sz*.82;panel(x0-f,z0-f,x1+f,z0,y,'accent',.45);panel(x0-f,z1,x1+f,z1+f,y,'accent',.45);panel(x0-f,z0,x0,z1,y,'accent',.45);panel(x1,z0,x1+f,z1,y,'accent',.45);}
    }
  }
  for(let i=-1;i<=nx+1;i++){const x=x0+i*sx,z0=Z0,z1=Z1;panel(x-.16,z0,x+.16,z1,H-.34,p.sceneArt?'beam':'trim',0);if(p.gilt)for(const e of[-.16,.13])panel(x+e,z0,x+e+.03,z1,H-.345,'accent',.3);quad([x-.16,H-.34,z0],[x-.16,H-.34,z1],[x-.16,H,z1],[x-.16,H,z0],[-1,0,0],p.sceneArt?'beam':'trim',0,[0,0,.2,1]);quad([x+.16,H-.34,z1],[x+.16,H-.34,z0],[x+.16,H,z0],[x+.16,H,z1],[1,0,0],p.sceneArt?'beam':'trim',0,[0,0,.2,1]);}
  for(let j=-1;j<=nz+1;j++){const z=z0+j*sz,x0=X0,x1=X1;panel(x0,z-.12,x1,z+.12,H-.26,p.sceneArt?'beam':'trim',0);if(p.gilt)for(const e of[-.12,.09])panel(x0,z+e,x1,z+e+.03,H-.265,'accent',.3);quad([x1,H-.26,z-.12],[x0,H-.26,z-.12],[x0,H,z-.12],[x1,H,z-.12],[0,0,-1],p.sceneArt?'beam':'trim',0,[0,0,.2,1]);quad([x0,H-.26,z+.12],[x1,H-.26,z+.12],[x1,H,z+.12],[x0,H,z+.12],[0,0,1],p.sceneArt?'beam':'trim',0,[0,0,.2,1]);}
  return {atlas,sides,ceiling:build()};
}

// Repeating floor and kerb sheets.
export function surfaceTexture(kind,color,accent='#ffffff'){
  const c=document.createElement('canvas');c.width=c.height=C;const g=c.getContext('2d');
  brush(g,C,C,color,12,{n:120,drift:.10});
  if(kind==='plank')for(let i=0;i<4;i++){line(g,0,i*128+2,C,i*128+2,mix(color,'#14081e',.6),5,.75);line(g,0,i*128+7,C,i*128+7,mix(color,'#ffffff',.4),2,.5);const x=(i*197)%C;line(g,x,i*128,x,i*128+128,mix(color,'#14081e',.6),4,.7);}
  else if(kind==='stone')for(let y=0;y<2;y++){line(g,0,y*256+2,C,y*256+2,mix(color,'#1a1030',.5),6,.7);const o=y*128;for(const x of[o+2,o+258])line(g,x%C,y*256,x%C,y*256+256,mix(color,'#1a1030',.5),6,.7);}
  else if(kind==='carpet'){g.globalAlpha=.22;g.fillStyle=mix(color,accent,.5);for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2){g.beginPath();g.moveTo(x*64+32,y*64+8);g.lineTo(x*64+56,y*64+32);g.lineTo(x*64+32,y*64+56);g.lineTo(x*64+8,y*64+32);g.fill();}g.globalAlpha=1;}
  else if(kind==='kerb'){shade(g,C,C,[[0,mix(color,'#ffffff',.42)+'c0'],[.30,mix(color,'#ffffff',.30)+'a0'],[.36,mix(color,'#180c28',.35)+'e0'],[.42,'#00000000'],[1,mix(color,'#180c28',.55)+'d0']]);for(const x of[2,258])line(g,x,0,x,C,mix(color,'#1a1030',.55),6,.75);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
// Which stretches of wall have tall furniture in front of them. A lift needs its shaft and a counter its pipes,
// so those two get a block of wall reaching their back; nothing is lined up inside it.
// OPEN lists what may have a window behind it. Never add anything with doors, whatever the target picture shows.
const SHAFT=/elevator|kitchenette|pantry/,OPEN=/crystal|partition|frosted|rail|city-window|dorm-window|gate|planter/;
const DOOR=/elevator|gold-counter|vault-door|gate-frame/;
export function backing(items,[x0,z0,x1,z1],taken=[]){
  const out={};for(const k of['North','South','West','East'])out[k]={plain:[],cores:[],inner:false,doors:[]};
  for(const o of items){
    // The wall nearest to a door leads further into the building: solid from corner to corner.
    if(DOOR.test(o.glb)){
      const [side,gap]=[['North',o.z-o.hd-z0],['South',z1-o.z-o.hd],['West',o.x-o.hw-x0],['East',x1-o.x-o.hw]].sort((a,b)=>a[1]-b[1])[0];
      if(gap<6){out[side].inner=true;if(/gate-frame/.test(o.glb)){const u=side==='North'?o.x-x0:side==='South'?x1-o.x:side==='West'?z1-o.z:o.z-z0;out[side].doors.push(u);out[side].plain.push([u-1.3,u+1.3]);}}
    }
    if(o.h<1.8||OPEN.test(o.glb))continue;
    const [[side,gap],...rest]=[['North',o.z-o.hd-z0],['South',z1-o.z-o.hd],['West',o.x-o.hw-x0],['East',x1-o.x-o.hw]].sort((a,b)=>a[1]-b[1]);
    if(gap>3)continue;
    // In a corner a tall piece stands close to two walls.
    for(const [name,g] of rest)if(g<1.6){const flat=name==='North'||name==='South',mid=name==='North'?o.x-x0:name==='South'?x1-o.x:name==='West'?z1-o.z:o.z-z0,half=flat?o.hw:o.hd;out[name].plain.push([mid-half,mid+half]);}
    const flat=side==='North'||side==='South',mid=side==='North'?o.x-x0:side==='South'?x1-o.x:side==='West'?z1-o.z:o.z-z0,half=flat?o.hw:o.hd,shaft=SHAFT.test(o.glb),grow=shaft?.45:0;
    out[side].plain.push([mid-half-grow,mid+half+grow]);
    if(!shaft)continue;
    const d=gap+(/elevator/.test(o.glb)?Math.min(.3,(flat?o.hd:o.hw)):.02);out[side].cores.push([mid-half-grow,mid+half+grow,d]);
    taken.push(flat?{x:o.x,z:side==='North'?z0+d/2:z1-d/2,hw:half+grow,hd:d/2}:{x:side==='West'?x0+d/2:x1-d/2,z:o.z,hw:d/2,hd:half+grow});
  }
  // Neighbouring blocks become one, so two lifts share a shaft.
  for(const s of Object.values(out))s.cores=s.cores.sort((a,b)=>a[0]-b[0]).reduce((l,c)=>{const p=l.at(-1);if(p&&c[0]<=p[1]+.01){p[1]=Math.max(p[1],c[1]);p[2]=Math.max(p[2],c[2]);}else l.push([...c]);return l;},[]);
  return out;
}
