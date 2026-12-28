// What lies outside the windows: one panorama for the whole room, looked up by viewing direction.
// Every window therefore shows its own part of the same city, and it shifts as the hero walks and turns.
import * as T from '../../vendor/three/three.module.min.js';
import {rng} from './stage-kit.js?v=20261226duo';

// The sheet covers a fifth of the horizon and repeats without a seam; HI and LO are degrees above and below eye level.
const W=2048,H=1024,HI=26,LO=-10,Y=el=>(HI-el)/(HI-LO)*H;
const mix=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();
const around=(x,half,draw)=>{for(const o of[-W,0,W])if(x+o+half>0&&x+o-half<W)draw(x+o);};

function sky(g,stops){const q=g.createLinearGradient(0,Y(17),0,Y(-2));for(const [p,c] of stops)q.addColorStop(p,c);g.fillStyle=q;g.fillRect(0,0,W,H);}
// Flat-bottomed heaps in two tones, each filled once so no circle shows through another.
function clouds(g,light,shade,seed,n,lo,hi){
  const r=rng(seed);
  for(let i=0;i<n;i++){
    const x=(i+.2+r()*.6)*W/n,y=Y(lo+r()*(hi-lo)),s=26+r()*30,k=4+(r()*3|0),bumps=Array.from({length:k},(_,j)=>[(j-(k-1)/2)*s*.95,s*(.55+.75*Math.sin((j+.6)/(k+.2)*Math.PI)*(.8+r()*.4))]),half=k*s;
    around(x,half,x=>{
      const heap=(dy,c)=>{g.save();g.beginPath();g.rect(x-half,0,half*2,y+dy*.5);g.clip();g.fillStyle=c;g.beginPath();for(const [dx,q] of bumps){g.moveTo(x+dx+q,y+dy);g.arc(x+dx,y+dy,q,0,7);}g.fill();g.restore();};
      heap(0,shade);g.save();g.beginPath();g.rect(x-half,0,half*2,y-s*.22);g.clip();heap(-s*.16,light);g.restore();
    });
  }
}
// One row of blocks; `lo` and `hi` are roof heights in degrees, `foot` where they meet the ground.
function row(g,{color,lit,seed,lo,hi,wide=[60,120],density=.4,foot=LO,pane=[9,12,18,24],gap=.25,vary=.10}){
  const r=rng(seed);let x=0;const list=[];
  while(x<W){const w=Math.min(W-x,wide[0]+r()*(wide[1]-wide[0]));list.push([x,W-x-w<wide[0]*.6?W-x:w]);x+=list.at(-1)[1];}
  for(const [x0,w0] of list){
    const x=x0+w0*gap*r()*.5,w=w0-w0*gap*r(),top=Y(lo+r()*(hi-lo)),base=Y(foot),c=mix(color,'#ffffff',r()*vary),side=w*.24;
    g.fillStyle=c;g.fillRect(x,top,w,base-top);g.fillStyle=mix(c,'#120a30',.20);g.fillRect(x+w-side,top,side,base-top);
    g.fillStyle=mix(c,'#ffffff',vary*2.2);g.fillRect(x,top,w-side,4);
    if(r()<.45){g.fillStyle=c;g.fillRect(x+w*.2,top-12,w*.34,12);}if(r()<.22){g.fillStyle=c;g.fillRect(x+w*.36,top-44,4,44);}
    if(!lit)continue;
    const [pw,ph,sx,sy]=pane,n=Math.max(1,Math.floor((w-side-10)/sx)),m=(w-side-n*sx+sx-pw)/2;
    for(let b=top+14;b<base-ph;b+=sy)for(let i=0;i<n;i++)if(r()<density){g.globalAlpha=.55+r()*.45;g.fillStyle=lit;g.fillRect(x+m+i*sx,b,pw,ph);}
    g.globalAlpha=1;
  }
}
function trees(g,colors,seed,el,size,foot){
  const r=rng(seed);for(const [k,c] of colors.entries())for(let x=0;x<W;x+=size*(.8+r()*.5)){const s=size*(.7+r()*.5),y=Y(el)+k*size*.35;around(x,s,x=>{g.fillStyle=mix(c,'#ffffff',(x*7%10)/90);g.beginPath();g.arc(x,y,s*.62,0,7);g.arc(x-s*.42,y+s*.28,s*.46,0,7);g.arc(x+s*.42,y+s*.28,s*.46,0,7);g.fill();g.fillRect(x-s*.86,y+s*.28,s*1.72,Math.max(0,Y(foot)-y-s*.28));});}
}
// Long soft banks for the painted hours: lit from below, dissolving at the ends.
function banks(g,light,shade,seed,n,lo,hi,a=.5){
  const r=rng(seed);for(let i=0;i<n;i++){const x=(i+r())*W/n,y=Y(lo+r()*(hi-lo)),w=120+r()*260,h=10+r()*20;
    for(let k=0;k<9;k++){const px=x+(r()-.5)*w*1.5,py=y+(r()-.5)*h*1.6,pw=w*(.25+r()*.35),ph=h*(.7+r()*.8);around(px,pw,cx=>{for(const [c,dy,al] of[[shade,-ph*.35,a*.55],[light,ph*.30,a]]){g.save();g.translate(cx,py+dy);g.scale(1,ph/pw);const q=g.createRadialGradient(0,0,0,0,0,pw);q.addColorStop(0,c+Math.round(al*255).toString(16).padStart(2,'0'));q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(-pw,-pw,pw*2,pw*2);g.restore();}});}}
}
const hills=(g,color,seed,el,amp)=>{const r=rng(seed),p=[r()*6,r()*6,r()*6];g.fillStyle=color;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=8){const u=x/W*6.2832;g.lineTo(x,Y(el+amp*(Math.sin(u*2+p[0])*.5+Math.sin(u*5+p[1])*.3+Math.sin(u*11+p[2])*.2)));}g.lineTo(W,H);g.fill();};
const city=(g,[a,b,c],lit,seed,[d0,d1,d2]=[.16,.30,.40])=>{
  row(g,{color:a,lit,seed,lo:.8,hi:5.6,wide:[46,92],density:d0,pane:[4,6,11,14],gap:.45,vary:.012});row(g,{color:b,lit,seed:seed+3,lo:-3,hi:1.6,wide:[64,120],density:d1,pane:[6,8,14,17],gap:.25,vary:.010});row(g,{color:c,lit,seed:seed+7,lo:-8,hi:-4,wide:[110,190],density:d2,pane:[9,12,20,26],vary:.008});};
const VIEWS={
  // The approved AR-075 hours: a dark skyline full of small lit windows under a deep sky.
  lateNight(g){sky(g,[[0,'#0c1440'],[.55,'#1a2b6e'],[1,'#3a4f9c']]);const r=rng(4);for(let i=0;i<150;i++){g.globalAlpha=.3+r()*.7;g.fillStyle='#ffffff';const s=1+r()*2.4;g.fillRect(r()*W,Y(5+r()*20),s,s);}g.globalAlpha=1;banks(g,'#4a5cae','#22306e',8,6,8,15,.4);city(g,['#16235a','#101a48','#0b1236'],'#ffd98c',21);},
  lateDusk(g){sky(g,[[0,'#4b3f8c'],[.34,'#a35a96'],[.62,'#f08a72'],[1,'#ffc27a']]);banks(g,'#ff9c88','#6a4690',6,9,6,16,.62);city(g,['#5c3a6c','#41295a','#2c1c44'],'#ffcf7c',27);},
  lateSunset(g){sky(g,[[0,'#5b2c62'],[.32,'#b84c5a'],[.62,'#ff9a42'],[1,'#ffd972']]);banks(g,'#ffb25e','#8a3a5c',9,9,6,17,.6);city(g,['#7a3a3c','#54262f','#381824'],'#ffc864',33,[.10,.22,.34]);},
  clearDay(g){sky(g,[[0,'#3f86d6'],[.5,'#86bdf0'],[1,'#dcecf6']]);banks(g,'#ffffff','#c4d8f0',5,11,4,15,.85);city(g,['#8fa9c8','#6f8cb2','#55729c'],'#dcecff',37,[.3,.34,.42]);},
  dormDusk(g){sky(g,[[0,'#7f74b8'],[.40,'#c08cb8'],[.70,'#f2a99a'],[1,'#ffd3a4']]);banks(g,'#ffe0d2','#a884b8',11,10,3,12,.85);hills(g,'#8a7cae',3,1.2,1.5);hills(g,'#6c6c98',5,-1.2,1.1);trees(g,['#4c5a76','#3c4c62'],7,-3.6,46,LO);},
  // Upper floors: the far roofs reach eye level, the nearer ones stay below it.
  day(g){sky(g,[[0,'#5fa9ea'],[.55,'#a9d5f4'],[1,'#fbeedb']]);clouds(g,'#ffffff','#dbe8f6',3,7,5.6,11);row(g,{color:'#b9cce2',seed:5,lo:.6,hi:4.2});row(g,{color:'#9db7d6',lit:'#e9f4ff',seed:8,lo:-3,hi:1.4,density:.4});row(g,{color:'#7f9cc4',lit:'#f7fcff',seed:12,lo:-8.5,hi:-3.4,wide:[110,190],density:.55,pane:[14,18,26,34]});},
  dusk(g){sky(g,[[0,'#6a62b8'],[.45,'#ee8fa2'],[.76,'#ffc084'],[1,'#ffe3ac']]);clouds(g,'#ffd3c2','#d891ae',4,7,5.6,11);row(g,{color:'#bb7f9f',seed:6,lo:.6,hi:4.2});row(g,{color:'#8d5f97',lit:'#ffdc92',seed:9,lo:-3,hi:1.4,density:.3});row(g,{color:'#5d467e',lit:'#ffd27a',seed:13,lo:-8.5,hi:-3.4,wide:[110,190],density:.45,pane:[14,18,26,34]});},
  sunset(g){sky(g,[[0,'#7a3f86'],[.35,'#e9675f'],[.70,'#ffae4e'],[1,'#ffe59a']]);clouds(g,'#ffbd94','#cf5f6c',7,6,5.6,11);row(g,{color:'#b5605c',seed:6,lo:-.6,hi:2.4});row(g,{color:'#8a4660',lit:'#ffd98a',seed:9,lo:-3.6,hi:.2,density:.28});row(g,{color:'#5e2f55',lit:'#ffd074',seed:12,lo:-9,hi:-4.4,wide:[110,190],density:.42,pane:[14,18,26,34]});},
  night(g){sky(g,[[0,'#10163f'],[.55,'#2c387e'],[1,'#7d63ac']]);const r=rng(2);g.fillStyle='#ffffff';for(let i=0;i<120;i++){g.globalAlpha=.35+r()*.6;const s=2+r()*2.5;g.fillRect(r()*W,Y(6+r()*20),s,s);}g.globalAlpha=1;row(g,{color:'#4b539b',lit:'#e7c79a',seed:6,lo:.8,hi:5,density:.16});row(g,{color:'#343c80',lit:'#ffd98a',seed:9,lo:-3,hi:1.4,density:.34});row(g,{color:'#1e2358',lit:'#ffc861',seed:12,lo:-8.5,hi:-3.4,wide:[110,190],density:.5,pane:[14,18,26,34]});},
  // Ground floor: fronts across the street rise above the window head, trees and pavement at their feet.
  street(g){sky(g,[[0,'#5fa9ea'],[.55,'#a9d5f4'],[1,'#fbeedb']]);clouds(g,'#ffffff','#dbe8f6',3,7,5.6,11);
    row(g,{color:'#b4c9e0',lit:'#d5e6f5',seed:5,lo:6.5,hi:10.5,wide:[120,210],density:.8,foot:-1.4,pane:[14,14,24,26]});row(g,{color:'#c9b9a8',lit:'#8fb2cf',seed:9,lo:3.4,hi:6.6,wide:[190,320],density:1,foot:-1.8,pane:[24,30,42,50],gap:.12});
    trees(g,['#86b36c','#5f9460'],4,-.6,58,-2.4);const p=g.createLinearGradient(0,Y(-2.2),0,H);p.addColorStop(0,'#d9d0c4');p.addColorStop(1,'#a99c92');g.fillStyle=p;g.fillRect(0,Y(-2.2),W,H);g.fillStyle='#8c8896';g.fillRect(0,Y(-3.4),W,Y(-5.6)-Y(-3.4));g.fillStyle='#efe7da';for(let i=0;i<16;i++)g.fillRect(i*128,Y(-4.5),64,6);},
  campus(g){sky(g,[[0,'#5b5aa8'],[.45,'#e08fae'],[.8,'#ffcb9c'],[1,'#ffe8c4']]);clouds(g,'#ffdcd2','#c98fb6',5,6,5.6,11);
    trees(g,['#8d79b4'],3,1.2,150,-4);g.fillStyle='#8a5c86';const x=W*.42;g.fillRect(x-34,Y(7),68,Y(-5)-Y(7));g.beginPath();g.moveTo(x-46,Y(7));g.lineTo(x,Y(10.6));g.lineTo(x+46,Y(7));g.fill();g.fillStyle='#ffe7a6';g.beginPath();g.arc(x,Y(5),19,0,7);g.fill();
    row(g,{color:'#a8718f',lit:'#ffe0a0',seed:8,lo:-1.8,hi:.6,wide:[190,330],density:.6,foot:-5.4,pane:[16,22,34,40],gap:.5});trees(g,['#5f6f9a','#48785f'],7,-2.6,62,LO);trees(g,['#4f8066'],11,-5.4,40,-6.6);g.fillStyle='#4a7a5e';g.fillRect(0,Y(-6.6),W,H);g.fillStyle='#d8a98c';g.fillRect(0,Y(-7.6),W,16);},
  rift(g){const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#04110f');q.addColorStop(.5,'#0d3a30');q.addColorStop(1,'#2f8a62');g.fillStyle=q;g.fillRect(0,0,W,H);const r=rng(8);for(let i=0;i<38;i++){const at=r()*W,seed=r()*999|0,c=i%3?'#6dffb4':'#d8ffe9',a=.25+r()*.5,w=2+r()*8;around(at,500,x=>{const q=rng(seed);let y=0;g.strokeStyle=c;g.globalAlpha=a;g.lineWidth=w;g.beginPath();g.moveTo(x,0);while(y<H){x+=q()*80-40;y+=24+q()*44;g.lineTo(x,y);}g.stroke();});}g.globalAlpha=1;},
};
// One sun or moon for the whole horizon. `at` is compass degrees (0 north, 90 east) and height.
const ORB={lateSunset:{at:[-3,4.6],size:2.0,color:'#fff4c0',halo:'#ffdc78',reach:15},lateNight:{at:[-9,9.5],size:1.15,color:'#fff3cf',halo:'#6f80d0',reach:5},sunset:{at:[-3,3.4],size:1.9,color:'#fff6cc',halo:'#ffe08a',reach:13},night:{at:[38,8.5],size:1.25,color:'#fff3cf',halo:'#8f9be0',reach:5}};

export function outlook(name,authored,tone='#ffffff'){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;(VIEWS[name]||VIEWS.day)(cv.getContext('2d'));
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  // Preserve the continuous world-direction panorama, including the ground-floor street view.
  // Authored city artwork is centered on the north view; side windows blend into the existing seamless horizon.
  const useAuthored=!!authored&&name!=='street';
  const orb=useAuthored?null:ORB[name],[az,el]=(orb?.at||[0,-80]).map(v=>v*Math.PI/180);
  const material=new T.ShaderMaterial({name:'Outside the windows',toneMapped:false,
    uniforms:{tone:{value:new T.Color(tone)},map:{value:map},authored:{value:authored||map},artOn:{value:useAuthored?1:0},orb:{value:new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))},size:{value:new T.Vector2(orb?.size||0,orb?.reach||1)},disc:{value:new T.Color(orb?.color||'#000')},halo:{value:new T.Color(orb?.halo||'#000')}},
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform sampler2D map,authored;uniform float artOn;uniform vec3 tone;uniform vec3 orb,disc,halo;uniform vec2 size;varying vec3 vW;
void main(){
 vec3 d=normalize(vW-cameraPosition);
 // Eye level sits a little low, because the camera looks down on the hero.
 float up=degrees(asin(clamp(d.y,-1.,1.)))+3.5;
 float azimuth=degrees(atan(d.x,-d.z));
 float v=clamp((up-(${LO.toFixed(1)}))/${(HI-LO).toFixed(1)},.002,.998);
 vec3 col=texture2D(map,vec2(azimuth/72.,v)).rgb;
 // A single authored panorama, not an identical full picture in each individual window.
 float u=clamp(.5+azimuth/118.,.002,.998);
 vec3 painted=texture2D(authored,vec2(u,v)).rgb;
 col=mix(col,painted,artOn*(1.-smoothstep(40.,58.,abs(azimuth))));
 if(size.x>0.){float a=degrees(acos(clamp(dot(d,orb),-1.,1.)));col=mix(col,halo,.75*pow(1.-smoothstep(size.x,size.y,a),2.));col=mix(col,disc,1.-smoothstep(size.x-.12,size.x+.12,a));}
 gl_FragColor=vec4(col*1.04*tone,1.);
 #include <colorspace_fragment>
}`});
  return {map,material};
}
