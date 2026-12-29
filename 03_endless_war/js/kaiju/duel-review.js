// EW-AUDIT.4. The live cast and the review surface use a single deterministic
// painter. All coordinates are measured in a 540-high arena, +x toward target.
import { ATTACK_ATLASES } from './attack-fx-assets.js';
import { ATTACK_LAYOUT, BREATH_ORIGIN, bifangBeak } from './attack-fx.js';

const lengths = {
  'bifang-big': ATTACK_ATLASES['bifang-big'].ms,
  'bifang-small': ATTACK_ATLASES['bifang-small'].ms,
  'xiangliu-big': 1240, 'paoxiao-small': 780
};
const sat = x => Math.min(1, Math.max(0,x));
const smooth = x => sat(x)**2 * (3-2*sat(x));
const random = i => {const n=Math.sin(87.197*i+4.8)*12571.34; return n-Math.floor(n);};
const sheets = new Map();
async function atlas(key) {
  if(!sheets.has(key)) {
    const image=new Image();
    const url=new URL('../../assets/runtime/pic/fx/attack-pairs/'+key+'.webp',import.meta.url);
    url.search=new URL(import.meta.url).search;
    image.src=url.href;
    sheets.set(key,image.decode().then(()=>image).catch(error=>{sheets.delete(key);throw error}));
  }
  return sheets.get(key);
}

function glow(c,x,y,w,h,ink){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function swatch(c,x,y,u,v,...colors) {
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function spot(c,x,y,w,h,a,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill();
}
function shape(c,fill,d){c.fillStyle=fill;c.fill(new Path2D(d))}

// Use the exact approved 14/20 frames. Both were authored facing left.
// Sync the breath's changing visible trailing edge to the projected beak.
function fire(c,key,im,t,d,w) {
  const cfg=ATTACK_ATLASES[key], [,sw,sh,opacity]=ATTACK_LAYOUT[key];
  const n=Math.min(cfg.n-1,Math.floor(t*cfg.n/cfg.ms));
  const big=key==='bifang-big';
  const width=big ? Math.min(w*.62, Math.max(w*sw,d*1.04)) : Math.min(w*sw,540*sh*cfg.w/cfg.h);
  const height=Math.min(540*sh,width*cfg.h/cfg.w);
  const [u,v]=big?BREATH_ORIGIN[n]:[.5,.5];
  const pos=big?0:d*(.04+.99*t/cfg.ms);
  c.globalAlpha=opacity;
  if(big&&n<17){
    const l=width*(n===0?.16:n===1?.29:.40);
    const r=height*(n===0?.071:.102);
    glow(c,l*.2,0,l*.56,r*1.7,'#ff551a99');
    const flame=swatch(c,0,0,l,0,'#ff872cff','#ffe469ed','#ff9f2400');
    c.fillStyle=flame;c.beginPath();c.moveTo(-2,0);
    c.bezierCurveTo(l*.43,-r*.4,l*.5,-r*(.5+.4*Math.cos(n)),l,-r);
    c.lineTo(l,r);c.bezierCurveTo(l*.6,r*.65,l*.42,3,-2,0);c.fill();
  }
  c.translate(pos+width*(1-u),-v*height);c.scale(-1,1);
  c.drawImage(im,n%cfg.cols*cfg.w,Math.floor(n/cfg.cols)*cfg.h,cfg.w,cfg.h,0,0,width,height);
}

// A travelling bore. The lip curls over a moving hollow; nine streams
// climb the face, throw off foam and dissipate on their own trajectories.
function tide(c,t,d,dy){
  const p=sat(t/420), surge=p*(1.26-.26*p), breakAt=sat((t-375)/350);
  const front=d*surge+66*breakAt, body=d*(1-smooth((t-405)/420));
  const base=front*.05+dy*surge+68, rise=smooth(t/225)*(1-.72*breakAt);
  const tail=front-body;
  c.globalAlpha=smooth(t/66)*(1-smooth((t-575)/320));
  glow(c,front-105,base-83,260,180,'#00dbff73');
  c.save();c.translate(front,base);c.scale(Math.max(.06,surge),Math.max(.05,rise));
  const sea=swatch(c,0,-267,0,38,'#c9ffff','#11dae8','#007ecc','#1549a0','#101f6d22');
  const lip=Math.sin(t*.018)*11;
  const outline=new Path2D();
  outline.moveTo(-d,-34);
  outline.bezierCurveTo(-d*.68,-27,-d*.73,-175,-194,-223);
  outline.bezierCurveTo(-106,-270,47,-278,55,-160+lip);
  outline.bezierCurveTo(32,-198,-30,-205,-49,-144);
  outline.bezierCurveTo(-77,-54,44,-36,116,-63);
  outline.bezierCurveTo(63,8,-128,66,-d,-34);
  outline.closePath();
  c.fillStyle=sea;c.fill(outline);
  c.save();c.clip(outline);
  for(let j=0;j<22;j++){
    const m=(j/22+t*.0013)%1;
    const x=-d*m, a=31*Math.sin(m*9-t*.009);
    c.beginPath();c.moveTo(x-215,-21+a);
    c.bezierCurveTo(x-145,-6+a,x+7,-85,x+53,-252);
    c.bezierCurveTo(x+58,-72,x-194,-7,x-215,-21+a);
    c.fillStyle=j%3===0?'#023c956e':'#42edfd55';c.fill();
  }
  c.restore();
  shape(c,'#81fff5','M-331 -119 Q-214 -268 -72 -260 Q-140 -255 -192 -194 L-178 -208 Q-204 -184 -275 -134 L-248 -161Z');
  shape(c,'#ceffff','M-184 -219 Q-70 -295 18 -237 Q58 -212 55 -154 Q43 -188 34 -168 Q37 -186 20 -190 Q8 -180 12 -163 Q-3 -202 -51 -185 Q-32 -211 -82 -209 L-60 -221 Q-109 -247 -184 -219');
  shape(c,'#20c8ef','M-155 -148 C-119 -214 -19 -230 2 -185 Q-34 -205 -44 -168 Q-37 -179 -20 -167 Q-70 -144 -37 -103 Q-85 -151 -50 -184 Q-98 -184 -155 -148');
  shape(c,'#1da2e6','M-34 -175 C-89 -105 31 -30 145 -101 Q119 -66 90 -52 L120 -54 Q62 -13 -61 -31 Q-46 -34 -20 -40 Q-89 -71 -71 -141 Q-51 -179 -34 -175');
  shape(c,'#8fffff','M-33 -176 Q-66 -141 -11 -105 Q-16 -117 -15 -122 Q42 -45 159 -113 Q123 -74 99 -68 L112 -63 Q59 -39 -10 -85 Q23 -53 49 -49 Q-76 -76 -33 -176');
  shape(c,'#f4ffff','M-52 -147 Q-8 -25 138 -95 Q124 -81 100 -76 Q111 -74 115 -71 Q-13 -31 -52 -147');
  shape(c,'#064d9e','M-199 -134 Q-128 -251 -46 -210 Q-144 -212 -155 -111 L-155 -156 Q-186 -113 -216 -102Z');
  shape(c,'#64edff','M-245 -147 Q-173 -242 -95 -245 Q-169 -218 -194 -136 L-201 -164 Q-215 -121 -281 -110Z');
  shape(c,'#fcffff','M-252 -172 Q-190 -245 -116 -256 Q-171 -231 -190 -210 L-177 -218 Q-203 -195 -252 -172');
  shape(c,'#77ffff','M-120 -239 Q10 -301 55 -188 Q32 -226 -16 -230 L-2 -220 Q-28 -235 -120 -239');
  // As the lip rolls over, each sheet separates into pointed spindrift.
  for(let j=0;j<17;j++) {
    const s=random(111+j), k=1.02*Math.PI+s*3.63;
    c.save();
    c.translate(-67+119*Math.cos(k),-163+88*Math.sin(k));
    c.rotate(k+Math.PI*.65+.2*Math.sin(j+t*.008));
    const l=19+random(117+j)*42,r=2.5+random(637+j)*5.5;
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(l*.26,-2*r,l*.79,-2*r,l,r*.7);
    c.quadraticCurveTo(l*.65,-r,l*.74,r);
    c.quadraticCurveTo(l*.46,-r,l*.51,r*1.3);
    c.quadraticCurveTo(l*.23,.3*r,0,0);
    c.fillStyle=j%3?'#d0ffff':'#75ffe5';c.fill();
    c.restore();
  }
  shape(c,'#31d8ff','M-160 -72 Q-71 -7 122 -59 Q-20 7 -160 -72');
  for(let i=0;i<56;i++) {
    const k=random(i), a=-2.69+k*2.43;
    const x=-81+134*Math.cos(a),y=-155+102*Math.sin(a);
    const r=1+random(i+46)*4;
    spot(c,x,y+Math.sin(t*.023+i)*5,r*1.36,r,a+.8,i%4?'#f5ffff':'#8deeff');
  }
  c.restore();
  // Spray clustered above the crest, with velocity carrying along the flow.
  for(let j=0;j<94;j++){
    const a=(random(j+901)+t*.0024)%1;
    const u=random(j+925),speed=random(j+475)*32;
    const x=front-276+u*226+a*(speed+38);
    const y=base-rise*(149+u*98+42*Math.sin(u*2.65)+Math.sin(a*3.14)*(speed+3));
    c.save();c.globalAlpha*=Math.sin(Math.PI*a);
    spot(c,x,y,1.6+random(j+454)*4,1+random(j+403)*1.9,a-1,j%2?'#ffffff':'#8fffff');c.restore();
  }
  for(let k=0;k<9;k++){
    const slope=k/8, wave=Math.sin(.019*t+k)*17;
    const hh=rise*(68+163*slope+wave);
    const x0=Math.max(-50,tail-60), end=front-slope*96+26*Math.sin(k*5);
    const y0=6+k*9, a=(x0+end)*.5;
    c.beginPath();c.moveTo(x0,y0);
    c.bezierCurveTo(a,base-y0*.35,a-52,base-hh-76,end,base-hh);
    c.bezierCurveTo(a+8,base-hh-68,a+15,base+13-y0*.35,x0,y0);
    c.fillStyle=swatch(c,x0,0,end,0,'#0dcfff00','#0bcfee8c',k%2?'#fafdf9':'#72ffe6');c.fill();
  }
  const splash=smooth((t-325)/123)*(1-smooth((t-510)/390));
  c.globalAlpha=splash;
  glow(c,d,dy,160,175,'#9effffdf');
  for(let i=0;i<12;i++){
    const wind=2*random(i)-1,s=sat((t-328-random(i+90)*80)/385);
    if(!s)continue;
    const x=d+wind*211*s,y=dy-145*Math.sin(Math.PI*s)*(1.65-Math.abs(wind))*.95;
    c.beginPath();c.moveTo(d-33,dy+67);c.quadraticCurveTo(d,dy-72*s,x,y);
    c.quadraticCurveTo(d+11,dy-58*s,d+39,dy+66);c.closePath();
    c.fillStyle=swatch(c,d,dy+67,x,y,'#106cf200','#00d3edb6','#e8ffff');c.fill();
  }
  // Released droplets follow ballistic arcs, tangents aligned with velocity.
  for(let i=0;i<192;i++){
    const hit=i>45,born=hit?335+random(13+i)*191:random(91+i)*379;
    const s=(t-born)/1000;if(s<0||s>.7)continue;
    const q=hit?1:born/420, vx=hit?(random(i+513)-.49)*730:80+random(i+313)*200;
    const vy=-(hit?300:80)-random(i+611)*(hit?613:267);
    const x=q*d+vx*s+random(i+511)*90-45,y=q*dy+(hit?51:-160*q)+vy*s+1180*s*s;
    if(y>dy+130)continue;
    c.globalAlpha=(1-smooth((s-.30)/.4))*(1-smooth((t-886)/350));
    const size=.6+random(i+383)*2.9;
    spot(c,x,y,size*(2+random(i+45)*2),size,Math.atan2(vy+2360*s,vx),i%3?'#f4ffff':'#46edff');
  }
}

// The four long digit paths start in the forearm, hook in sequence and
// rake downward across the target. Each leaves a narrow dark-red wound.
function tiger(c,t,d,dy){
  const leap=smooth(t/193), grip=sat((t-186)/307);
  c.save();c.translate(d*(.83+.17*leap)-107,dy-96*(1-leap));
  c.rotate(-.16);
  c.globalAlpha=smooth(t/78)*(1-smooth((t-231)/240));
  glow(c,-103,-28,243,170,'#ed006a9a');
  // Shoulder streaks and one flaring axillary eye, with a vertical slit.
  c.save();c.translate(-83+(leap-1)*138,-42);
  c.scale(.42+.58*leap,.63+.37*leap);
  shape(c,'#720744','M-189 2 L-82 11 L-143 -29 L-44 1 L-99 -52 L3 -27 L58 -53 L78 -18 L48 36 L-53 38 L-112 22 L-67 35Z');
  shape(c,'#ff3259','M-170 -22 L-63 -14 Q-15 -65 60 -29 Q-47 -12 -64 21Z');
  shape(c,'#ac0c42','M-190 42 L-48 27 L-106 58 L-27 42 L-20 28 L-40 47 L28 15 L-5 68 L40 45 L73 -6 L44 13 L26 -12 L-88 -4Z');
  shape(c,'#ff713b','M-132 35 L-53 15 L-12 19 L-63 28 L-23 27 L-77 42 L-63 30 Z');
  shape(c,'#fe523a','M-121 -15 L-77 -40 L-38 -46 L-67 -32 L-3 -40 L-73 -22 Z');
  const eye=swatch(c,0,-27,0,32,'#f66a1f','#fffdb7','#ff3a40');
  shape(c,eye,'M-73 9 Q-24 -50 53 -25 Q33 34 -73 9');
  shape(c,'#300324','M-9 -21 Q-19 -12 -7 15 Q5 1 -9 -21');
  spot(c,-14,-11,5,4,0,'#ffffff');
  shape(c,'#fff9ee','M-189 -48 L-71 -27 L-20 -35 L-69 -16 Z');
  c.restore();
  for(let i=0;i<4;i++){
    const s=sat((t-54-i*19)/222),claw=1-(1-s)**2;
    if(!s)continue;
    c.save();
    const q=i-1.5;
    c.translate(q*(48-9*grip)-12+grip*30,7*Math.abs(q)+q*11);
    c.rotate(q*.063);
    c.scale(1-.29*Math.abs(q)/1.5,1-.20*q*q/2.25);
    const x0=-76,y0=-183,gripX=x0+141*claw+142*Math.sin(claw*2.56);
    const y1=y0+379*claw;
    const side=gripX+121*claw;
    c.globalAlpha=smooth(s*3)*(1-smooth((t-355-i*22)/325));
    function score(w,fill){
      const m=gripX+w;
      c.beginPath();c.moveTo(x0,y0);
      c.bezierCurveTo(-14+w,y0+3,side+w,y1*.45-56,m,y1-35);
      c.lineTo(gripX-11,y1);
      c.quadraticCurveTo(gripX+2,y1-31,gripX-w*.59,y1-75);
      c.bezierCurveTo(gripX-w*.18,y1-41,side-w,y1*.38-103,x0,y0);
      c.fillStyle=fill;c.fill();
    }
    score(47,'#ad003f60');score(34,'#900d44');score(24,'#fa1648');
    score(13,swatch(c,-23,-120,gripX,y1,'#ff335d','#ff8e19','#fffa96','#fff7da'));
    score(5,'#fffcf2');
    glow(c,gripX-8,y1-4,42,49,'#ff8738cc');
    for(let j=0;j<10;j++) {
      const k=i*10+j;
      const px=gripX-12+36*random(k+5), py=y1-32*random(k+51);
      c.save();c.translate(px,py);c.rotate(.2+random(k+173)*1.6);
      const l=8+random(k+94)*33;
      c.fillStyle=j%3?'#ff7e36':'#ffe395';
      c.beginPath();c.moveTo(-l*.5,1);c.lineTo(l*.52,-2);c.lineTo(0,3);c.fill();c.restore();
    }
    c.restore();
  }
  c.restore();
  const u=sat((t-145)/620);
  if(u>0&&u<1){
    c.save();c.translate(d-8,dy+31);c.globalAlpha=(1-u)**1.6;
    for(let i=0;i<58;i++){
      const a=random(i+608)*Math.PI*2;
      const radius=26+random(i+75)*271*Math.sqrt(u);
      const x=Math.cos(a)*radius,y=Math.sin(a)*radius*.83+u*u*145;
      c.save();c.translate(x,y);c.rotate(a+.28);
      const len=6+random(i+314)*67;
      c.fillStyle=i%3===0?'#fc3d5b':i%2?'#ffdc86':'#fff4b9';
      c.beginPath();c.moveTo(-len*.62,0);c.lineTo(0,-2);c.lineTo(len*.35,0);c.lineTo(-3,3);c.fill();
      c.restore();
    }
    c.restore();
  }
}

function draw(c,key,image,t,fx,fy,tx,ty,dir,preview){
  const w=c.canvas.width,h=c.canvas.height;
  c.save();c.clearRect(0,0,w,h);
  if(preview){c.fillStyle='#0a1223';c.fillRect(0,0,w,h);}
  if(t>=0&&t<lengths[key]){
    c.translate(fx*w,fy*h);c.scale(dir*h/540,h/540);
    const d=Math.abs(tx-fx)*w*540/h, dy=(ty-fy)*540;
    if(key==='xiangliu-big')tide(c,t,d,dy);
    else if(key==='paoxiao-small')tiger(c,t,d,dy);
    else fire(c,key,image,t,d,w*540/h);
  }
  c.restore();
}

export async function reviewLayer(key,surface) {
  if(!Object.hasOwn(lengths,key)) throw new Error('Unrevised duel move: '+key);
  const c=surface.getContext('2d',{alpha:false});
  const image=key.startsWith('bifang-')?await atlas(key):null;
  let age=0;
  const period=key.endsWith("-big")?1850:1380; // Match the comparison stage loop.
  return {
    frame(dt){
      if(age>=period)age=0;
      age+=dt*1000;
      draw(c,key,image,age,.22,.48,.72,.55,1,true);
    },
    reset(){age=0;}
  };
}

export function revisedDuelLayer(battle,still){
  if(typeof location==='undefined'||new URLSearchParams(location.search).get('auditReview')==='0')return null;
  const {v}=battle, images={};
  let alive=true, canvas, active;
  const prime=key=>atlas(key).then(image=>{if(alive)images[key]=image}).catch(()=>{});
  const breath=prime('bifang-big');
  prime('bifang-small');
  function clear(){
    battle.tickers.delete(tick);
    if(canvas)canvas.hidden=true;
    active=null;
  }
  function tick(now){
    if(!active||still()||now-active.start>=lengths[active.key]){clear();return}
    // The painted Bifang may be hovering or lunging while breathing.
    if(active.key==='bifang-big'){
      const w=v.world.getBoundingClientRect();
      if(!(w.width>0&&w.height>0)){clear();return}
      const [ax,ay]=bifangBeak(active.from,w,active.anchor);
      active.fx=sat(ax/w.width);active.fy=sat(ay/w.height);
    }
    const {key,start,fx,fy,tx,ty,dir}=active;
    draw(active.c,key,images[key],now-start,fx,fy,tx,ty,dir,false);
  }
  function play(key,who,anchor){
    if(!alive||still()||!Object.hasOwn(lengths,key)||(key.startsWith('bifang-')&&!images[key]))return false;
    const w=v.world.getBoundingClientRect(),left=who==='p',dir=left?1:-1;
    if(!(w.width>0&&w.height>0))return false;
    const from=left?v.fp:v.fc, box=from.getBoundingClientRect();
    const target=(left?v.fc:v.fp).getBoundingClientRect();
    const [ax,ay]=[
      (Number.isFinite(anchor?.x)?anchor.x:box.left+box.width*(left?.69:.31))-w.left,
      (Number.isFinite(anchor?.y)?anchor.y:box.top+box.height*.46)-w.top
    ];
    if(!canvas){
      canvas=document.createElement('canvas');
      canvas.className='kj-ink';
      canvas.style.mixBlendMode='normal';
      canvas.setAttribute('aria-hidden','true');
      v.world.append(canvas);
    }
    const c=canvas.getContext('2d');
    if(!c)return false;
    const ratio=Math.min(1.6,globalThis.devicePixelRatio||1,1440/w.width);
    canvas.width=Math.round(w.width*ratio);canvas.height=Math.round(w.height*ratio);
    const tx=Math.max(.21,Math.min(.79,(target.left-w.left+.5*target.width)/w.width));
    const ty=Math.max(.36,Math.min(.65,(target.top-w.top+.53*target.height)/w.height));
    active={key,start:battle.clock,c,from,anchor,dir,tx,ty,fx:sat(ax/w.width),fy:sat(ay/w.height)};
    canvas.dataset.duelRevision=key;canvas.hidden=false;
    tick(battle.clock);battle.tickers.add(tick);return true;
  }
  return {
    play,clear,pending(){return alive&&!images['bifang-big']&&!still()?breath:null},
    close(){alive=false;clear();canvas?.remove();canvas=null}
  };
}
