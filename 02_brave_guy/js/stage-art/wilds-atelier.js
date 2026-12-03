// 2-1 and 2-2: scenery only. Draw over the existing concept-stage collision mask.
export const ATELIER_STAGES = Object.freeze({
 '2-1': {name:'moonwood',floor1:0x607857,floor2:0x42543d,wall:0x827764,rail:0x71614f,post:0x918369,accent:0xc5a568,sky:0x384e4b,skyTop:'#152e39',fill:0xc2dacf,ground:0x648370,key:0xd0dfbd,glow:0xfad390,fillPower:1.47,keyPower:1.12,fogRange:[61,140],omit:['mushroom','signpost','rock','log','tree']},
 '2-2': {name:'lantern-village',floor1:0x9992a2,floor2:0x766e86,wall:0x9b8c96,rail:0x746478,post:0xb3a0a1,accent:0xbe8a7f,sky:0x53445f,skyTop:'#292a4e',fill:0xcbbfe7,ground:0x8b788f,key:0xf4d3c5,glow:0xffbc75,fillPower:1.52,keyPower:1.06,fogRange:[65,151],omit:['lantern','brazier','house','well']},
});
const stone=0x77796d, moss=0x6d8255, bark=0x795e43, wood=0xb79269, roof=0x67566e, gold=0xeebe83;
function span(k,a,b,r1,r2,color,parent){
 const T=k.T,u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u),mid=u.clone().lerp(v,.5);
 const x=k.cyl(r2,r1,d.length(),color,mid.x,mid.y,mid.z,{parent,seg:9,line:0});
 x.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return x;
}
function stoneBase(k,g,w,d,c=stone){
 k.box(w,.53,d,c,0,-.33,0,{parent:g,r:.20,line:0});
 k.box(w+.1,.14,d+.1,0xa09483,0,-.07,0,{parent:g,r:.062,line:0});
}
function tree(k,g,side,scale=1){
 g.scale.setScalar(scale);
 const stem=[[.45,0,0],[.10,1.8,-.05],[side*.55,3.57,-.34],[side*1.45,5.73,-.48],[side*1.72,7.18,-.62]];
 for(let i=0;i<stem.length-1;i++){
  span(k,stem[i],stem[i+1],[.98,.81,.72,.47][i],[.87,.74,.50,.22][i],i%2?0x6f5843:bark,g);
  if(i<3)k.ball(.68-i*.085,0x81654b,...stem[i+1],{parent:g,sx:i===0?1.17:.95,sy:.73,line:0});
 }
 for(const [x,z,w] of [[-1.8,.87,.39],[1.62,1.05,.49],[-.24,-1.47,.4],[.41,1.58,.45]]){
  span(k,[.3,.44,0],[x*.58,.32,z*.5],w,.31,0x87694d,g);
  span(k,[x*.58,.32,z*.5],[x,.11,z],.30,.075,bark,g);
 }
 const branchX=side*2.71;
 span(k,stem[2],[branchX,5.10,.40],.39,.17,0x7b624b,g);
 for(const [x,y,z,s] of [[-1.65,6.22,-.3,1.72],[.03,6.47,.17,2.06],[1.59,6.78,-.61,1.75],[-.71,7.80,-.45,1.91],[.74,7.69,-1.40,1.77]]){
  k.ball(s,x<0?0x4e674f:0x365b4d,x+side*.55,y,z,{parent:g,sx:1.04,sy:.48,sz:.85,line:0});
  k.ball(s*.58,0x6f865b,x+side*.44-.32,y+.36,z+.48,{parent:g,sy:.35,line:0});
 }
}
function fungi(k,g){
 for(const [x,z,h,s] of [[-.69,.15,.47,.33],[.02,.22,.78,.52],[.61,-.29,.39,.29]]){
  k.cyl(.097,.16,h,0xe0c39a,x,h/2,z,{parent:g,seg:11,line:0});
  k.ball(s,0xdfad66,x,h+.026,z,{parent:g,sy:.49,emissive:0xc3823b,ei:.49,line:0});
  for(let i=0;i<3;i++){const a=i*2.37;k.ball(.045+s*.06,0xf1d89c,x+Math.cos(a)*s*.38,h+.21*s+.10,z+Math.sin(a)*s*.42,{parent:g,sy:.39,line:0});}
 }
}
function ferns(k,g,n=4){
 for(let i=0;i<n;i++){const a=i*Math.PI*2/n;
  const kx=Math.cos(a),z=Math.sin(a);span(k,[0,.1,0],[kx*.66,.38,z*.66],.056,.017,0x729873,g);
  for(let j=1;j<=3;j++){const l=j*.17;k.ball(.17, j%2?0x80a270:0x62906b,kx*l,.12+l*.38,z*l,{parent:g,sy:.26,sz:1.4,line:0});}
 }
}
function softTexture(k,size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
 const map=k.keep(new k.T.CanvasTexture(c));map.colorSpace=k.T.SRGBColorSpace;return map;
}
function gradient(k,rgb){
 return softTexture(k,96,(g,n)=>{const q=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);q.addColorStop(0,'rgba('+rgb+',.82)');q.addColorStop(.42,'rgba('+rgb+',.25)');q.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=q;g.fillRect(0,0,n,n);});
}
function pool(k,g,x,z,w,d,tone,opacity){
 const T=k.T,m=k.keep(new T.MeshBasicMaterial({map:tone,transparent:true,opacity,depthWrite:false,toneMapped:false}));
 const o=k.flat(new T.PlaneGeometry(w,d),m,x,.055,z,0,g);o.renderOrder=2;return o;
}
function forest(k,root,exit){
 const z=exit.z-.3;const tones=gradient(k,'255,207,122');
 for(const side of [-1,1]){
  const a=k.group(side*5.42,z+.28,side*.19);stoneBase(k,a,5.4,4.7,0x5f6656);tree(k,a,side,.95);
  const b=k.group(side*12.55,z+3.8,side*.17);stoneBase(k,b,7.0,6.2,0x6f6c57);tree(k,b,side,.70);
  const sh=k.group(side*10.4,z+5.3);fungi(k,sh);pool(k,root,sh.position.x,sh.position.z,4.8,3.7,tones,.72);
  const stick=k.group(side*13.9,z+4.95,-side*.31);
  span(k,[0,0,0],[.09,2.71,0],.17,.115,wood,stick);
  for(let i=0;i<3;i++){
   const dir=(i+side)%2?1:-1;
   k.box(1.50,.33,.14,i%2?wood:0xac9369,dir*.24,2.48-i*.52,.075,{parent:stick,r:.055,rz:dir*.15,line:0});
   k.cone(.22,.47,0xa58a62,dir*.99,2.48-i*.52+dir*dir*.10,.075,{parent:stick,rz:-dir*Math.PI/2,seg:4,line:0});
  }
  for(let i=0;i<3;i++){const x=side*(22.8+i%2*.55),zz=-10+10.5*i;const g=k.group(x,zz,side*.31);stoneBase(k,g,5.1,5.0,0x625f52);tree(k,g,side,.77+(i%2)*.16);ferns(k,k.group(x-side*.92,zz+1.6));}
 }
 pool(k,root,0,z+4.4,6.2,11,tones,.55);
}
function lantern(k,g,x,y,z,scale,tint){
 const p=k.group(0,0);g.add(p);p.position.set(x,y,z);p.scale.setScalar(scale);
 k.cyl(.26,.24,.12,0x865c4e,0,.35,0,{parent:p,seg:10,line:0});
 k.ball(.32,0xedb574,0,0,0,{parent:p,sy:1.11,line:0,emissive:0xf3a655,ei:.9});
 k.cyl(.24,.24,.12,0x98695a,0,-.36,0,{parent:p,seg:10,line:0});
 span(k,[0,-.43,0],[0,-.61,0],.027,.020,tint,p);
 return p;
}
function house(k,g,color=0x937d77){
 stoneBase(k,g,6.1,4.28,0x7d7380);
 k.box(5.74,2.80,3.61,color,0,1.4,0,{parent:g,r:.20,line:0});
 k.box(5.9,.27,3.84,0xa68572,0,.3,0,{parent:g,r:.095,line:0});
 for(const side of [-1,1]){
  k.box(3.42,.23,4.24,roof,side*1.52,3.28,-.08,{parent:g,rz:-side*.38,r:.12,line:0});
  for(let j=0;j<7;j++)k.box(3.27,.09,.23,j%2?0x846d87:0x766780,side*1.53,3.42,1.72-j*.52,{parent:g,rz:-side*.38,r:.048,line:0});
  k.box(.20,2.47,.23,wood,side*2.60,1.5,1.91,{parent:g,r:.065,line:0});
 }
 k.box(5.92,.18,.26,wood,0,2.72,1.94,{parent:g,r:.063,line:0});
 k.box(.23,.23,4.31,0x9b7785,0,4,-.08,{parent:g,r:.086,line:0});
 for(const x of [-1.61,1.61]){
  k.box(1.38,1.13,.14,0xeabb84,x,1.75,1.94,{parent:g,r:.071,line:0,emissive:0xf59344,ei:.82});
  for(const dx of [-.60,0,.60])k.box(.071,1.11,.08,0x896c63,x+dx,1.75,2.04,{parent:g,r:.026,line:0});
  k.box(1.45,.076,.085,0x896c63,x,1.75,2.05,{parent:g,r:.026,line:0});
 }
 k.box(1.40,2.22,.15,0x6b575c,0,1.14,1.97,{parent:g,r:.14,line:0});
 k.box(1.16,1.95,.13,0xa38976,0,1.12,2.08,{parent:g,r:.09,line:0});
 lantern(k,g,.94,2.75,2.29,.75,0xc0897e);
 k.box(.43,.82,.54,0x9d817d,1.38,3.56,-.9,{parent:g,r:.065,line:0});
 return [.0,0];
}
function brazier(k,g){
 k.cyl(.60,.60,.29,0x796e7b,0,.19,0,{parent:g,seg:12,line:0});
 k.cyl(.77,.47,.34,0x514757,0,.43,0,{parent:g,seg:14,line:0});
 k.cyl(.65,.65,.085,0x655364,0,.61,0,{parent:g,seg:14,line:0});
 const outs=[];
 for(let j=0;j<3;j++){
  const T=k.T, s=new T.Shape();s.moveTo(-.25,0);s.bezierCurveTo(-.69,.33,.08,.73,j%2?-.21:.33,.99+j*.11);s.bezierCurveTo(.08,.67,.53,.47,.46,.20);s.quadraticCurveTo(.33,-.07,-.25,0);
  const mesh=k.put(new T.ExtrudeGeometry(s,{depth:.075,bevelEnabled:true,bevelThickness:.044,bevelSize:.04,bevelSegments:2,curveSegments:13}),[0xa46f94,0xbd889f,0xcd9b8d][j],(1-j)*.22,.60,.07*j,{parent:g,ry:j*1.8,line:0,emissive:0x92627c,ei:.66});
  outs.push(mesh);
 }
 return outs;
}
function village(k,root,exit){
 const z=exit.z-.52, g=k.group(0,z), warm=gradient(k,'255,183,106');
 for(const x of [-2.53,2.53]){
  k.box(.77,4.75,.91,0xa77a7f,x,2.38,0,{parent:g,r:.14,line:0});
  k.box(1.09,.53,1.22,0x6b596d,x,.27,0,{parent:g,r:.12,line:0});
  lantern(k,g,x,3.28,.91,1.13,0xd39386);
 }
 for(const x of [-1,1]){k.box(4.32,.38,2.05,roof,x*1.83,4.91,0,{parent:g,rz:-x*.14,r:.14,line:0});
  for(let i=0;i<8;i++)k.box(.34,.15,1.98,0x856c85,x*.28+x*i*.49,5.38-i*.067,.02,{parent:g,rz:-x*.14,r:.07,line:0});
 }
 k.box(5.88,.24,.28,0xc09083,0,4.19,.81,{parent:g,r:.083,line:0});
 k.cyl(.51,.51,.15,0xc89488,0,4.83,1.03,{parent:g,rx:Math.PI/2,seg:5,line:0});
 for(let i=0;i<5;i++){const x=(i-2)*.61;k.box(.21,.43,.08,0xe6c3a3,x,3.83-Math.sin(i*Math.PI/4)*.28,.95,{parent:g,rz:(i-2)*.12,r:.03,line:0});}
 k.box(4.05,.29,.77,0x9a8a96,0,.14,.38,{parent:g,r:.07,line:0});
 const fires=[], chimney=[];
 for(const side of [-1,1]){
  const bra=k.group(side*4.85,z+2.05);stoneBase(k,bra,2.8,3.2,0x7c6b81);fires.push(...brazier(k,bra));pool(k,root,bra.position.x,bra.position.z,5.2,6.1,warm,.43);
  const bench=k.group(side*10.5,z+3.82);stoneBase(k,bench,8.4,5.4,0x747182);
  const n=k.group(side*11.5,z+3.82,side*-.20);house(k,n,side<0?0x9c837e:0x867484);chimney.push([n.position.x+1.02,4.05,n.position.z-.85]);
  pool(k,root,n.position.x,n.position.z+2.17,7.9,6,warm,.59);
  const pier=k.group(side*21.7,3.45+side*1.72);stoneBase(k,pier,6.3,5.9,0x787082);
  const h=k.group(side*23.3,3.45+side*1.72,-side*.70);house(k,h,side<0?0x967c74:0x8d8187);chimney.push([h.position.x+.91,3.9,h.position.z-.84]);
  const s=k.group(side*20.3,11.1,0);k.cyl(.12,.19,2.59,0xa07d70,0,1.54,0,{parent:s,seg:10,line:0});
  lantern(k,s,.04,2.71,.19,.85,0xb6817a);pool(k,root,s.position.x,s.position.z,5.7,5.0,warm,.51);
 }
 const w=k.group(12.6,20.7,.08);stoneBase(k,w,4.25,4.3,0x807281);
 k.cyl(1.27,1.41,.74,0x9c8d99,0,.38,0,{parent:w,seg:24,line:0});
 k.cyl(1.05,1.03,.043,0x5f8995,0,.79,0,{parent:w,seg:27,emissive:0x406274,ei:.36,line:0});
 for(let i=0;i<12;i++){const a=i*Math.PI/6; k.box(.49,.26,.44,i%2?0xc1a7a5:0xb099a7,Math.cos(a)*1.23,.81,Math.sin(a)*1.23,{parent:w,ry:-a,r:.083,line:0});}
 for(const s of [-1,1]){k.box(.16,2.7,.20,wood,s*1.27,1.66,0,{parent:w,r:.057,line:0});k.box(1.83,.22,2.45,roof,s*.65,3.26,0,{parent:w,rz:-s*.44,r:.105,line:0});}
 k.box(.24,.22,2.62,0x9b7785,0,3.76,0,{parent:w,r:.058,line:0});
 pool(k,root,0,z+5,9.5,11.7,warm,.48);
 return {fires,chimney};
}
function atmosphere(k,root,kind,chimney){
 const T=k.T,mist=gradient(k,kind==='2-1'?'149,196,185':'174,149,180');
 const fog=[],n=kind==='2-1'?9:8;
 for(let i=0;i<n;i++){
  const m=k.keep(new T.SpriteMaterial({map:mist,transparent:true,opacity:kind==='2-1'?.27:.22,depthWrite:false,toneMapped:false}));
  const s=new T.Sprite(m);root.add(s);
  const from=kind==='2-2'?chimney[i%chimney.length]:[i%2?-18.8:18.8,.53,((i*7)%27)-12];
  s.position.set(from[0],from[1]+(i%2)*.35,from[2]);s.scale.set(kind==='2-1'?7:3,kind==='2-1'?1.15:2,1);
  fog.push({s,from,p:(i*.345)%1});
 }
 const points=new Float32Array(42);
 const g=k.keep(new T.BufferGeometry());const a=new T.BufferAttribute(points,3);a.setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);
 const pMat=k.keep(new T.PointsMaterial({map:gradient(k,kind==='2-1'?'255,215,134':'208,151,169'),size:kind==='2-1'?.33:.24,transparent:true,opacity:.9,depthWrite:false,toneMapped:false}));
 const motes=new T.Points(g,pMat);motes.frustumCulled=false;root.add(motes);
 return(t)=>{
  for(const {s,from,p} of fog){
   const f=(t*.11+p)%1;
   if(kind==='2-1'){s.position.x=from[0]+Math.sin(t*.21+p*7)*2.0;s.position.z=from[2]+Math.cos(t*.14+p*5)*1.5;s.material.opacity=.21+.08*Math.sin(t*.33+p*8);}
   else{s.position.set(from[0]+f*1.7,from[1]+f*3,from[2]+f*.6);s.scale.set(1.4+f*2.0,.95+f*1.9,1);s.material.opacity=.32*Math.sin(f*Math.PI);}
  }
  for(let i=0;i<14;i++){
   const a=i*2.39996,r=4+(i%5)*2.2;
   points[i*3]=kind==='2-1'?Math.cos(a)*r+Math.sin(t*.50+i):Math.sin(a)*5.6+Math.sin(t*.38+i);
   points[i*3+1]=.72+(kind==='2-1'?(i%4)*.4+Math.sin(t*.45+i)*.31:((t*.2+i*.23)%1)*2.3);
   points[i*3+2]=kind==='2-1'?Math.sin(a)*r+Math.cos(t*.36+i):-22.8+Math.cos(a)*1.9;
  }
  a.needsUpdate=true;
 };
}
export function dressWildsAtelier({id,k,root,exit}){
 const v=id==='2-2'?village(k,root,exit):null;
 if(id==='2-1')forest(k,root,exit);
 const move=atmosphere(k,root,id,v?.chimney??[]);move(0);
 return t=>{move(t);v?.fires.forEach((o,i)=>{o.scale.y=1+.11*Math.sin(t*3.3+i);o.rotation.z=Math.cos(t*1.8+i)*.11;});};
}
export function dressWildsIsland(k,g,id,i){
 if(id==='2-1'){
  k.ball(1.94,0x596a4e,0,.15,0,{parent:g,sx:1.02,sy:.18,sz:.94,line:0});
  for(const [x,z,w] of [[-.9,.38,1.1],[.75,-.32,1.19],[.42,.97,.77],[-.71,-.87,.84]]){k.ball(w,i%2?0x898779:0x908f7b,x,.55,z,{parent:g,sy:.68,line:0});k.ball(w*.68,moss,x-.15,.90+w*.29,z-.12,{parent:g,sy:.30,line:0});}
  if(i%3===0){const t=k.group(0,0);g.add(t);t.position.set(.2,.75,-.67);t.scale.setScalar(.57);fungi(k,t);}
 }else{
  for(const [x,z] of [[-.76,.26],[.58,-.19]]){
   k.box(1.28,.84,1.04,0xa48478,x,.9,z,{parent:g,r:.12,line:0});
   for(const s of [-1,1])k.box(.14,.95,1.12,0xc6a58a,x+s*.48,.91,z,{parent:g,r:.054,line:0});
   k.box(.19,.49,.08,0x846578,x,.88,z+.54,{parent:g,rz:.64,r:.035,line:0});
  }
 }
}

// Hand-painted low-contrast surfaces; seeded position noise avoids the original dotted grid.
export function paintWildsFloor(id,g,n){
 let seed=2051;const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 if(id==='2-1'){
  g.fillStyle='#718164';g.fillRect(0,0,n,n);
  for(let i=0;i<70;i++) {
   const x=r()*n,y=r()*n,u=6+r()*49;
   const q=g.createRadialGradient(x,y,0,x,y,u);
   q.addColorStop(0,i%3?'#87956a3a':'#495d5a28');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(x-u,y-u,u*2,u*2);
  }
  for(let i=0;i<4000;i++){
   g.fillStyle=i%3?'#c3c38820':'#47584825';g.fillRect(r()*n,r()*n,.38+r()*2.6,.34+r()*1.2);
  }
 }else{
  const wood=['#a2949a','#aba0a7','#a195a4','#9b90a2','#a99a9f'],h=n/13;
  for(let j=0;j<13;j++){
   const y=j*h,offset=r()*88-88;
   for(let x=offset;x<n;x+=92){
    g.fillStyle=wood[(r()*wood.length)|0];g.fillRect(x,y,92,h);
    const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#ece0d85b');q.addColorStop(.24,'#fff0');q.addColorStop(.83,'#fff0');q.addColorStop(1,'#52455a68');
    g.fillStyle=q;g.fillRect(x,y,92,h);g.fillStyle='#62506458';g.fillRect(x,y,1,h);
    for(let i=0;i<23;i++){const a=x+4+r()*82,b=y+r()*h;g.strokeStyle=i%3?'#654f7020':'#e9d4ce25';g.lineWidth=.45+r()*.51;g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(a+14,b+(r()-.5)*3,Math.min(x+92,a+32),b);g.stroke();}
   }
  }
 }
}
