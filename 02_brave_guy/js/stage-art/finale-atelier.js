// Office chapter and final core. Art only: the story maze owns collision and spawn.
const cfg = (mode, floor1, floor2, wall, rail, sky, glow, fill, keyPower = 1.05) => ({
  mode,floor1,floor2,wall,rail,post:wall,sky,glow,fill,key:0xffe9cf,ground:rail,
  skyTop:'#'+({night:'37405c',lobby:'e2b6c9',pantry:'b0c8b5',meeting:'7086a4',calls:'dfaec2',roof:'514363',vault:'ccb498',cross:'ad7b83',core:'4b385f'}[mode]),fogRange:[88,184],fillPower:1.24,keyPower,omit:[], replaceProps:true,courtLines:false,
});
export const FINALE_ATELIER = Object.freeze({
  '3-0':cfg('night',0x595c6e,0x474c61,0x9692a1,0x9c8d75,0x242c47,0xffb86d,0xa4afd8,.94),
  '3-1':cfg('lobby',0xe7d8de,0xc7b9c6,0xd9c3c7,0xa88386,0xc096ab,0xffbe83,0xf6e5ef),
  '3-2':cfg('pantry',0xc7c7af,0xafb39b,0xc9c9aa,0x808870,0x799d9e,0xffcc82,0xdceac9),
  '3-3':cfg('meeting',0x6b7e9f,0x556786,0x9b98a2,0xb28c72,0x4b6080,0xffca89,0xbac9eb),
  '3-4':cfg('calls',0x91b7a6,0x73a899,0xb9d4be,0x98878a,0xb3849a,0xffac9c,0xf4d9e8),
  '3-5':cfg('roof',0x735877,0x5b4566,0x8b758b,0xba9462,0x383052,0xffc26c,0xb8a8dd,.92),
  '3-6':cfg('vault',0xe6d0ab,0xcdb191,0xdfccaa,0xad8859,0xa38c64,0xffca73,0xffecd7),
  '3-7':cfg('cross',0xb28b6c,0x916951,0xd6bca0,0xaa796a,0x7b586f,0xffb774,0xe7c9dd),
  '4-1':cfg('core',0x776587,0x5e4d70,0x8b7198,0xb48488,0x322847,0xffd4ad,0xb9a3d6,.98),
});
const all = [-1,1];
const hex = n => '#'+n.toString(16).padStart(6,'0');
const OAK=0xb98765, GOLD=0xdfb77d, CREAM=0xf3debc, INK=0x493953;
const pink=[0xf5c1ba,0xf3d7a9,0xd8b7c5,0xcde4c8];
function kit(k,g) {
  return {
    b:(w,h,d,c,x,y,z,o={})=>k.box(w,h,d,c,x,y,z,{r:.12,line:0,parent:g,...o}),
    l:(w,h,d,c,x,y,z,ei=.44)=>k.box(w,h,d,c,x,y,z,{r:.05,line:0,parent:g,emissive:c,ei}),
    c:(r,h,c,x,y,z,o={})=>k.cyl(r,r,h,c,x,y,z,{seg:16,parent:g,line:0,...o}),
    s:(r,c,x,y,z,o={})=>k.ball(r,c,x,y,z,{parent:g,line:0,...o}),
  };
}
function badge(k,g,x,y,z,r,color,fill=CREAM,spin=false){
  const a=kit(k,g); a.c(r*1.15,.19,color,x,y,z,{rx:Math.PI/2,seg:24});
  a.c(r,.10,fill,x,y,z+.115,{rx:Math.PI/2,seg:24});
  const pivot=new k.T.Group();pivot.position.set(x,y,z+.18);g.add(pivot);
  const p=kit(k,pivot);p.b(r*.12,r*.76,.07,INK,0,r*.30,0,{r:.019});
  p.b(r*.55,r*.11,.07,INK,r*.23,0,.03,{r:.018});
  a.c(r*.105,.07,color,x,y,z+.24,{rx:Math.PI/2});
  for(let i=0;i<12;i++){const t=i*Math.PI/6;a.b(.06,r*.14,.035,color,x+Math.sin(t)*r*.84,y+Math.cos(t)*r*.84,z+.177,{rz:-t,r:.015});}
  return t=>{if(spin)pivot.rotation.z=-t*.28;};
}
function portal(k,g,p,{width=5.2,height=5.75,arched=false,door=false}={}){
  const a=kit(k,g), y=height-2.0, r=width/2, side=p.rail;
  for(const s of all){
    a.b(.64,y+.35,1.14,p.wall,s*r,y*.5,0);
    a.b(.86,.22,1.31,side,s*r,.16,.01);
    a.b(.78,.23,1.22,GOLD,s*r,y-.10,.02);
    a.l(.105,y-.8,.16,p.glow,s*(r-.21),y*.49,.62,.62);
  }
  if(arched){
    for(let j=0;j<11;j++){const t=j*Math.PI/10;
      a.b(.77,.68,1.13,p.wall,Math.cos(t)*r,y+Math.sin(t)*2.0,0,{rz:t});
      a.b(.35,.54,.16,GOLD,Math.cos(t)*(r-.27),y+Math.sin(t)*1.75,.64,{rz:t,r:.06});
    }
    a.b(.91,.94,1.35,CREAM,0,height-.10,.17,{r:.17});
  }else{
    a.b(width+.83,1.02,1.19,p.wall,0,y+.41,0);
    a.b(width+.96,.19,1.31,side,0,y+.84,.03);
  }
  if(door) for(const s of all){
    a.b(width*.46,y,.32,p.rail,s*width*.265,y*.49,-.52);
    a.b(width*.345,y*.76,.08,p.wall,s*width*.265,y*.49,-.33);
    a.l(.066,y*.73,.09,p.glow,s*.095,y*.50,-.31,.53);
  }
}
function wash(k,x,z,w,h,color,opacity=.5,ry=0){
  const T=k.T,c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#ffffff');r.addColorStop(.46,'#ffffff76');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);
  const m=k.keep(new T.MeshBasicMaterial({map:k.keep(new T.CanvasTexture(c)),color,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  return k.flat(new T.PlaneGeometry(w,h),m,x,.049,z,ry);
}
function windowBay(k,g,x,w,h,p,city=false){
  const a=kit(k,g); const y=h/2+.37;
  a.b(w+.35,h+.46,.68,p.rail,x,y,0);
  a.b(w-.23,h-.23,.21,p.sky,x,y,.40);
  if(city){
    for(let i=0;i<5;i++){const px=x+(i-2)*w*.17, ht=h*(.18+((i*7+2)%5)*.11);
      a.b(w*.18,ht,.075,0x4d4965,px,y-h*.45+ht/2,.54,{r:.025});
      for(let j=0;j<2;j++)a.l(.115,.14,.04,0xf1c492,px+(j-.5)*.22,y-h*.31+ht*.6,.61,.3);
    }
    a.s(.37,0xffe7b6,x+w*.31,y+h*.30,.57,{sz:.12});
  }else{
    a.s(w*.15,0x97b38f,x-w*.24,y-h*.16,.57,{sx:1.7,sz:.12});
    a.s(w*.15,0x7d9c80,x+w*.25,y-h*.18,.57,{sx:1.9,sz:.12});
    a.s(.47,0xffe6ba,x+w*.24,y+h*.25,.57,{sz:.12});
  }
  for(const s of all)a.b(.105,h-.18,.17,p.wall,x+s*w*.18,y,.65,{r:.02});
  a.b(w,.12,.16,p.wall,x,y-.28,.65,{r:.02});a.b(w+.4,.18,.95,p.rail,x,.44,.14);
}
function plant(k,g,x,z,mode='green',height=0){
 const a=kit(k,g),leaf=mode==='pink'?[0xd09a9b,0xe5b5b2]:[0x93b58e,0x688f77];
 a.c(.43,.62,mode==='pink'?0xcaa28f:0xbda68b,x,height+.32,z,{seg:10});
 for(let j=0;j<4;j++){const t=j*2.4;a.s(.32,leaf[j%2],x+Math.cos(t)*.24,height+.78+j*.11,z+Math.sin(t)*.26,{sy:1.08,sz:.78});}
}
function desk(k,g,p,mode='work'){
 const a=kit(k,g),retro=mode==='night';
 a.b(3.65,.21,2.06,retro?OAK:CREAM,0,1.44,0,{r:.17});
 for(const s of all){a.b(.67,1.32,1.55,retro?OAK:p.wall,s*1.34,.72,.05);a.b(.49,.11,.12,GOLD,s*1.34,1.05,.86);}
 a.b(.97,.15,.71,p.rail,-.58,1.59,-.34);
 a.b(1.48,.91,.22,retro?0x677180:0x758f85,-.58,2.16,-.43,{r:.15});
 a.l(1.19,.63,.07,retro?0x9ba9c4:0xafcdb4,-.58,2.16,-.29,.32);
 for(let j=0;j<2;j++)a.b(.68-j*.08,.046,.027,0xf2ebd5,-.65,2.22-j*.18,-.229,{r:.01});
 a.b(.96,.09,.34,0xddd0b2,-.49,1.57,.36); a.c(.17,.29,0xe2a98d,1.29,1.69,.22);
 a.b(.86,.48,.86,p.rail,.29,.29,.89,{r:.17});
 a.b(.85,.98,.22,p.rail,.29,.82,1.13,{r:.17});
}
function cabinet(k,g,p,bank=false){
 const a=kit(k,g);
 a.b(3.18,1.86,2.37,p.rail,0,.98,0,{r:.18});a.b(3.29,.16,2.46,p.wall,0,1.97,0);
 for(const s of all)for(let j=0;j<3;j++){
   const y=.4+j*.55;a.b(1.36,.49,.17,p.wall,s*.77,y,1.14);
   a.b(.40,.082,.12,bank?GOLD:CREAM,s*.77,y+.09,1.27,{r:.03});
   if(bank)a.b(.13,.12,.07,INK,s*.77,y-.07,1.27,{r:.02});
 }
}
function sofa(k,g,p,fancy=false){
 const a=kit(k,g),v=fancy?0xa96068:p.rail;
 a.b(3.52,.57,1.74,v,0,.46,0,{r:.23});a.b(3.35,1.15,.52,v,0,1.05,-.60,{r:.19});
 for(const s of all){a.b(.46,.87,1.63,v,s*1.61,.78,.04,{r:.18});a.b(1.29,.21,1.06,fancy?0xc87f7f:p.wall,s*.66,.79,.14,{r:.10});}
 a.b(3.31,.14,1.54,fancy?GOLD:OAK,0,.18,0);
}
function notes(k,g,w,h,base,rows=3,cols=6){
 const a=kit(k,g);a.b(w+.31,h+.31,.60,0xaa806c,0,h/2+.7,.08);a.b(w,h,.16,base,0,h/2+.7,.46);
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const x=(c-(cols-1)/2)*w/(cols+.4), y=.91+h-(r+.61)*h/rows;
   const m=a.b(w/(cols+1.1),h/(rows+1.4),.08,pink[(r*3+c)%pink.length],x,y,.573+((r+c)%2)*.039,{r:.025,rz:((r*7+c*3)%9-4)*.042});
   m.userData.phase=r+c;
 }
}
function pendant(k,g,x,y,z,color){
 const a=kit(k,g);a.c(.065,.85,GOLD,x,y+.53,z);
 a.s(.65,color,x,y,z,{sy:.53});
 a.l(.75,.11,.49,CREAM,x,y-.22,z,.52);
}
function skyline(k,g,p){
 const a=kit(k,g);
 for(let i=0;i<11;i++){
   const x=(i-5)*3.45,h=2.65+((i*7)%7.9)*.73,y=h/2-.66;
   a.b(2.51,h,1.4,i%2?0x4c4a66:0x605471,x,y,-3.6,{r:.16});
   for(let b=0;b<2;b++)for(let j=0;j<3;j++)if((i+j+b)%4!==1)a.l(.17,.23,.04,i%3?0xb798ac:0xd8b381,x+(b-.5)*.68,y+(j-1)*.65,-2.88,.27);
 }
}
function disk(k,g,x,y,z,r,col){
 const a=kit(k,g);a.c(r,.25,col,x,y,z,{seg:32,rx:Math.PI/2});
}
function glyph(k,g,p){
 const crownHeight=7.04;
 const a=kit(k,g);
 a.b(4.5,.46,2.2,p.rail,0,.23,0,{r:.18});a.b(3.7,.34,1.91,GOLD,0,.55,0,{r:.16});
 const piv=new k.T.Group();piv.position.set(0,crownHeight,.14);g.add(piv);
 k.put(new k.T.IcosahedronGeometry(1.17,0),0xf1bdaf,0,0,0,{parent:piv,sy:1.36,emissive:0xc688a8,ei:.64});
 for(const [r,color,tilt] of [[1.52,GOLD,.40],[1.86,0xd8b6ce,-.61]])k.put(new k.T.TorusGeometry(r,.057,8,42),color,0,0,.07,{parent:piv,rx:tilt,ry:.27,emissive:color,ei:.33});
 for(const side of all){const c=kit(k,g);c.b(.72,2.46,.73,p.wall,side*2.47,1.63,-.44);c.c(.49,.23,GOLD,side*2.47,2.93,-.44);}
 return t=>{piv.rotation.y=t*.60;piv.position.y=crownHeight+Math.sin(t*.9)*.23;};
}
function stair(k,g,p,w=5.7){
 const a=kit(k,g);for(let j=0;j<3;j++)a.b(w-j*.53,.24+j*.16,1.2,p.wall,0,(.24+j*.16)/2,.52-j*.32,{r:.08});
 a.b(w*.53,.035,1.87,p.mode==='vault'?0xbe9264:0xaf626e,0,.603,.24,{r:.016,rx:.15});
}
function steam(k,g,x,y,z,color=0,scale=1){
 const T=k.T,c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
 const r=ctx.createRadialGradient(32,32,0,32,32,31);r.addColorStop(0,'#ffffffb0');r.addColorStop(1,'#fff0');ctx.fillStyle=r;ctx.fillRect(0,0,64,64);
 const tex=k.keep(new T.CanvasTexture(c)); const cloud=[];
 for(let i=0;i<4;i++){const m=k.keep(new T.SpriteMaterial({map:tex,color:color||0xf8dec8,transparent:true,opacity:.25,depthWrite:false}));const s=new T.Sprite(m);g.add(s);cloud.push(s);}
 return t=>cloud.forEach((s,i)=>{const q=(t*.23+i*.25)%1;s.material.opacity=Math.sin(q*Math.PI)*.34;s.position.set(x+Math.sin(i+t+q)*q*.48*scale,y+q*2.8*scale,z+q*.10);s.scale.setScalar((.48+q*1.35)*scale);});
}
function makePan(k,g,p,x,z,angle=0){
 const a=kit(k,g); a.b(2.81,.94,2.00,p.wall,x,.50,z);a.b(2.84,.17,2.07,CREAM,x,1.02,z);a.b(2.35,.14,1.57,0x605567,x,1.18,z);
 k.cyl(.73,.59,.30,0x524555,x,1.40,z,{parent:g,seg:20});
 a.c(.58,.067,0xc69460,x,1.566,z,{seg:22}); a.b(.91,.14,.17,GOLD,x+Math.cos(angle)*.92,1.45,z+Math.sin(angle)*.92,{ry:-angle,r:.06});
 for(const s of all)a.s(.14,s<0?0xb76264:0xd6b56f,x+s*.24,1.63,z+s*.17,{sy:.38});
 return steam(k,g,x,1.60,z,0xf2d9bd);
}
function rim(k,p){
 for(const side of all) for(const z of [-9,7]){
   const g=k.group(side*22.16,z,-side*Math.PI/2);
   const a=kit(k,g);a.b(7.1,.61,3.15,p.rail,0,-.40,.11,{r:.2});a.b(7.0,.14,3.02,p.wall,0,-.075,.08,{r:.10});
   if(p.mode==='core'){a.b(5.62,1.45,.7,p.wall,0,.66,-.73,{r:.23});for(const sx of all)plant(k,g,sx*2.25,-.12);continue;}
   a.b(6.98,2.85,.35,p.wall,0,1.48,-1.29,{r:.19});a.b(7.12,.17,.58,p.rail,0,2.92,-1.29);
   for(const x of [-3.20,3.20])a.b(.29,2.68,.52,p.rail,x,1.49,-1.21);
   if(p.mode==='lobby'||p.mode==='roof')sofa(k,g,p,p.mode==='roof');
   else if(p.mode==='vault'||p.mode==='meeting')cabinet(k,g,p,p.mode==='vault');
   else if(p.mode==='cross') {const pan=makePan(k,g,p,.23,-.18);pan(.7+z*.04);}
   else desk(k,g,p,p.mode==='night'?'night':'work');
   plant(k,g,-2.77,.12,p.mode==='lobby'||p.mode==='calls'?'pink':'green');
 }
}
export function paintFinaleFloor(id,g,n){
 const p=FINALE_ATELIER[id],mode=p.mode;
 g.fillStyle=hex(p.floor1);g.fillRect(0,0,n,n);
 const salt=(x,y)=>((x*29+y*53)%101)/101;
 if(['lobby','pantry','calls','vault'].includes(mode)){
   const d=n/4;
   for(let y=0;y<4;y++)for(let x=0;x<4;x++){
     g.fillStyle=hex(p.floor2);g.globalAlpha=.12+salt(x,y)*.22;g.fillRect(x*d,y*d,d,d);
     g.globalAlpha=.35;g.strokeStyle=hex(p.rail);g.lineWidth=1.1;g.strokeRect(x*d+.55,y*d+.55,d-1.1,d-1.1);
     if(mode==='lobby'||mode==='vault'){g.globalAlpha=.19;g.strokeStyle=hex(p.rail);g.beginPath();g.moveTo(x*d,y*d+19+x*3);g.bezierCurveTo(x*d+20,y*d+13,x*d+27,y*d+53,(x+1)*d,y*d+42);g.stroke();}
   }
 }else if (mode==='cross'){
   const d=n/8;for(let y=0;y<8;y++){
     g.strokeStyle=hex(p.floor2);g.globalAlpha=.39;g.strokeRect(-1,y*d+.5,n+2,d);
     g.beginPath();g.moveTo(salt(y,6)*n,y*d);g.lineTo(salt(y,6)*n,(y+1)*d);g.stroke();
     for(let j=0;j<3;j++){g.globalAlpha=.09;g.beginPath();g.moveTo(0,y*d+6+j*7);g.bezierCurveTo(n*.37,y*d+1+j*7,n*.61,y*d+13+j*7,n,y*d+6+j*7);g.stroke();}
   }
 }else if(mode==='core'){
   for(let i=0;i<6;i++){
     const x=25+(i*67)%(n-50),y=22+(i*101)%(n-46);
     g.strokeStyle=i%3===0?'#d6a689':hex(p.floor2);g.globalAlpha=i%3===0?.32:.41;g.lineWidth=i%3===0?1.45:1.0;
     g.beginPath();g.moveTo(x,y);g.lineTo(x+9,y+7);g.lineTo(x+14,y+4);g.lineTo(x+22,y+11);g.lineTo(x+27,y+13);g.stroke();
     g.globalAlpha*=.66;g.beginPath();g.moveTo(x+14,y+4);g.lineTo(x+18,y-1);g.lineTo(x+22,y-2);g.stroke();
   }
 }else{
   g.strokeStyle=hex(p.floor2);g.globalAlpha=mode==='meeting'?.36:.16;g.lineWidth=mode==='meeting'?16:1.7;
   for(let y=-1;y<5;y++){g.beginPath();g.moveTo(0,y*n/3+n/6);g.lineTo(n/2,y*n/3);g.lineTo(n,y*n/3+n/6);g.stroke();}
 }
 g.globalAlpha=.09;g.fillStyle=hex(p.rail);for(let i=0;i<220;i++)g.fillRect((i*71)%n,(i*49)%n,2+(i%3),1);
 g.globalAlpha=1;
}
export function dressFinaleIsland(k,g,id,seed){
 const p=FINALE_ATELIER[id],a=kit(k,g);
 if(['night','pantry','calls'].includes(p.mode)){
   g.rotation.y=seed%2?Math.PI:0;
   a.b(3.66,1.36,.21,p.wall,0,1.53,-1.44,{r:.15});desk(k,g,p,p.mode==='night'?'night':'work');
 }else if(p.mode==='lobby'){sofa(k,g,p); plant(k,g,1.3,.80,'pink',.95);}
 else if(p.mode==='meeting'||p.mode==='vault'){cabinet(k,g,p,p.mode==='vault');}
 else if(p.mode==='core'){
   a.b(3.18,.48,3.04,p.rail,0,.92,0,{r:.25});
   for(let i=0;i<3;i++){const x=i*.69-.63;
     k.put(new k.T.IcosahedronGeometry(.32+i*.13,0),[0xbeb1d3,0xcd99a6,0xf1c5a8][i],x,1.27+i*.28,Math.sin(seed+i)*.59,{parent:g,sy:1.48,rz:(i-1)*.36});
   }
 }else if(p.mode==='roof'){sofa(k,g,p,true);}
 else {makePan(k,g,p,0,0)(.65+seed*.04);}
}
export function dressFinaleAtelier({id,k,exit,settings:p}){
 const steps=[],mode=p.mode;
 const h=k.group(exit.x,exit.z-2.74),a=kit(k,h);
 const l=k.group(-8.7,exit.z-1.66),r=k.group(8.7,exit.z-1.66);
 const L=kit(k,l),R=kit(k,r);
 rim(k,p);
 if(mode==='night'){
   skyline(k,k.group(0,-31.6),p);portal(k,h,p,{width:4.75,height:5.75,door:true});
   for(const q of [l,r])windowBay(k,q,0,8.4,5.4,p,true);
   const g=k.group(0,26.90,Math.PI);
   desk(k,g,p,'night');pendant(k,g,-1.24,3.16,-.15,p.glow);
   steps.push(steam(k,g,1.29,1.84,.22,0xffe2c4,.55));
   badge(k,r,2.14,4.53,.89,.78,OAK);
   wash(k,0,24.84,9,7,p.glow,.48);
 }else if(mode==='lobby'){
   for(const q of [l,r]){windowBay(k,q,0,8.3,5.45,p);plant(k,q,-3.2,1.05,'pink');plant(k,q,3.25,1.07,'pink');}
   portal(k,h,p,{width:5.35,height:6.2,arched:true});
   steps.push(badge(k,h,0,6.82,.72,1.02,0xbd7775,0xf8daba,true));
   R.b(5.1,1.25,1.7,p.wall,0,.65,2.02);R.b(5.27,.19,1.92,p.rail,0,1.35,2.02);
   R.b(1.1,.59,.21,0x8e9789,.95,1.70,1.99);pendant(k,l,.2,5.6,1.30,p.glow);
   wash(k,0,-16.4,14,10,0xffdeb6,.29);
 }else if(mode==='pantry'){
   portal(k,h,p,{width:4.84,height:5.1,arched:true});
   for(const q of [l,r])windowBay(k,q,0,8.9,4.6,p);
   const c=k.group(0,26.5,Math.PI);const d=kit(k,c);
   d.b(7.6,1.17,2.45,0x849b7c,0,.61,0,{r:.17});d.b(7.78,.19,2.52,CREAM,0,1.29,0);
   for(const s of all)d.b(2.97,.77,.19,0xb7ba8f,s*1.85,.57,1.28);
   d.b(1.25,.93,.85,0x6c8178,-1.28,1.81,-.35);d.l(.47,.28,.07,0xf4ce8c,-1.28,1.97,.105);
   for(let j=0;j<3;j++)d.c(.24,.40,pink[j],j*.57,1.58,.35);
   const dispenser=k.group(-11.4,exit.z+.55),dsp=kit(k,dispenser);
   dsp.b(.91,1.48,.89,0x8fada1,0,.76,0,{r:.15});
   dsp.b(.76,.41,.13,CREAM,0,.99,.48);
   dsp.c(.43,.87,0x9ec9c8,0,1.94,0);dsp.c(.46,.13,0xcfe7dd,0,2.39,0);
   const bubs=Array.from({length:4},(_,i)=>dsp.s(.055,0xe2efe1,(i-1.5)*.135,1.85,.36));
   steps.push(t=>bubs.forEach((b,i)=>{const q=(t*.35+i*.28)%1;b.position.y=1.56+q*.70;b.scale.setScalar(.43+.57*Math.sin(q*Math.PI));}));
   steps.push(steam(k,c,.55,1.75,.35,0xfde5d1,.81));
   pendant(k,c,-1.45,3.78,-.27,p.glow);pendant(k,c,1.52,3.78,-.27,p.glow);
   wash(k,0,23.5,9,7,p.glow,.37);
 }else if(mode==='meeting'){
   portal(k,h,p,{width:4.64,height:5.57});stair(k,h,p);
   a.b(5.60,2.84,.19,0xe4dacb,0,4.76,.43,{r:.17});a.l(5.12,2.37,.15,0xf4e2c3,0,4.77,.56,.39);
   for(let j=0;j<3;j++)a.b(2.76-j*.47,.067,.05,0xc5a18e,-.3,5.17-j*.38,.657,{r:.022});
   const beam=wash(k,0,-14,13.6,19,p.glow,.34);
   steps.push(t=>{beam.material.opacity=.29+.055*Math.sin(t*.82);});
   for(const [q,b] of [[l,L],[r,R]]){
     b.b(8.45,.26,2.39,OAK,0,1.48,1.1,{r:.20});
     b.b(7.8,.67,.79,p.rail,0,.65,1.18);
     for(const x of [-3.1,-1.55,0,1.55,3.1]){
       b.b(.85,1.16,.24,p.rail,x,.69,.17,{r:.14});b.b(.88,.05,.66,CREAM,x,1.65,1.40,{r:.03,ry:x*.07});
     }
     pendant(k,q,0,5.0,.8,p.glow);
   }
 }else if(mode==='calls'){
   portal(k,h,p,{width:4.5,height:5.1,arched:true});
   const board=k.group(0,exit.z-4);board.position.y=4.24;notes(k,board,10.8,2.4,0xd48e8e,3,8);
   for(const [q,b] of [[l,L],[r,R]]){
     windowBay(k,q,0,7.0,4.48,p);
     b.b(5.8,1.2,1.65,0xb1cebc,0,.63,1.42);b.b(6.0,.18,1.84,CREAM,0,1.28,1.42);
     for(const x of [-1.59,1.59]){b.b(1.15,.83,.21,0x5e887e,x,1.82,1.42);b.l(.95,.60,.06,0x98cbbc,x,1.82,1.555,.52);}
     plant(k,q,-2.66,1.10,'pink');plant(k,q,2.65,1.14,'pink');
   }
   const lit=wash(k,0,-17,10,11,p.glow,.36);
   steps.push(t=>{lit.material.opacity=.31+.045*Math.sin(t*.82);});
 }else if(mode==='roof'){
   skyline(k,k.group(0,-31.8),p);portal(k,h,p,{width:5.74,height:6.49,arched:true});stair(k,h,p,6.15);
   for(const [q,b] of [[l,L],[r,R]]){
     windowBay(k,q,0,8.4,6.3,p,true);
     const flag=new k.T.Group();flag.position.set(2.72,5.92,1.03);q.add(flag);
     const f=kit(k,flag);f.b(1.50,3.55,.22,0x9d606f,0,-1.80,0,{r:.15});
     f.b(1.63,.13,.30,GOLD,0,-.02,.05);f.b(1.57,.102,.27,GOLD,0,-3.44,.03);
     f.b(.34,.94,.09,GOLD,0,-1.68,.17,{r:.045,rz:Math.PI/4});
     steps.push(t=>{flag.rotation.z=Math.sin(t*.68+(q===l?0:.59))*.041;flag.rotation.x=Math.sin(t*.92)*.06;});
     pendant(k,q,-2.77,5.44,.89,p.glow);
   }
   a.b(2.91,.46,.49,0x995b68,0,5.39,.72);
   for(const s of all)a.b(1.07,.59,.46,GOLD,s*.91,5.47,.75,{rz:s*.46});
   wash(k,0,-17,16,12,p.glow,.43);
 }else if(mode==='vault'){
   portal(k,h,p,{width:5.57,height:6.26,arched:true});stair(k,h,p,6.19);
   const door=k.group(3.8,exit.z-2.40,-.36);disk(k,door,0,2.60,0,2.33,0x795b52);disk(k,door,0,2.60,.21,2.09,GOLD);
   disk(k,door,0,2.60,.39,1.84,0xbc9461);
   const d=kit(k,door);
   k.put(new k.T.TorusGeometry(.78,.092,8,32),0xeacb92,0,2.60,.57,{parent:door});
   d.b(1.51,.13,.09,CREAM,0,2.60,.60);d.b(.13,1.51,.09,CREAM,0,2.60,.60);
   for(let j=0;j<10;j++){const v=j*Math.PI/5;d.s(.125,CREAM,Math.cos(v)*1.72,2.6+Math.sin(v)*1.72,.58,{sz:.68});}
   for(const q of [l,r]){windowBay(k,q,0,7.45,5.83,p);cabinet(k,q,p,true);pendant(k,q,-2.58,4.86,1.07,p.glow);}
   const gl=wash(k,0,-17.55,15,12,p.glow,.55);steps.push(t=>{gl.material.opacity=.49+.06*Math.sin(t*.76);});
 }else if(mode==='cross'){
   portal(k,h,p,{width:5.74,height:6.79,arched:true});stair(k,h,p,6.35);
   for(const [q,b] of [[l,L],[r,R]]){
     windowBay(k,q,0,7.7,5.64,p);
     b.b(4.15,.18,1.05,CREAM,0,3.21,.64);
     for(let j=0;j<3;j++)b.c(.29,.49,pink[j],(j-1)*1.12,3.49,.74);
     steps.push(makePan(k,q,p,-.90,1.92,0));steps.push(makePan(k,q,p,1.63,1.73,Math.PI));
     pendant(k,q,-2.92,4.88,.72,p.glow);
   }
   wash(k,0,-17,12,11,p.glow,.38);
 }else{
   portal(k,h,p,{width:5.35,height:6.1,arched:true});stair(k,h,p);
   const crystal=k.group(0,exit.z-4.59);steps.push(glyph(k,crystal,p));
   for(const [q,b] of [[l,L],[r,R]]){
     for(const x of [-2.61,2.61])b.b(.67,5.40,1.02,p.wall,x,2.7,-.53,{r:.23,rz:x*.043});
     b.b(5.98,.58,1.23,p.rail,0,5.28,-.56,{r:.18});b.b(5.0,2.42,.40,0x655575,0,3.31,-.91,{r:.22});
     for(let j=0;j<3;j++){
       const x=(j-1)*1.29;
       k.put(new k.T.IcosahedronGeometry(.53+(j===1?.16:0),0),j%2?0xdfa998:0xbca9c9,x,3.16,-.54,{parent:q,sy:1.47,rz:x*.14,emissive:0x996e92,ei:.28});
     }
     for(const x of [-2,2])plant(k,q,x,1.20);
   }
   for(let i=0;i<13;i++){const x=(i-6)*4.41,z=-30+(i%3)*1.74,gy=-2.9-(i%4)*.48;
     const frag=k.put(new k.T.DodecahedronGeometry(.78+(i%3)*.22,0),i%2?0x776384:0x9d7b90,x,gy,z,{sx:1.49,sy:.59,ry:i*.71,rz:i*.31});
     steps.push(t=>{frag.position.y=gy+Math.sin(t*.41+i)*.30;});
   }
   wash(k,0,-17.4,15,13,p.glow,.45);
 }
 const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(calm)for(const fn of steps)fn(.62);
 return t=>{if(!calm)for(const fn of steps)fn(t);};
}
