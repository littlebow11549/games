// Combat effects for an eye-level camera. Everything that used to lie flat on the ground now has
// height, and warnings keep their exact ground outline while a low curtain marks the edge.
import * as T from '../../vendor/three/three.module.min.js';
import {dressGlow} from '../glow/glow-dress.js?v=20261226items';

const noise=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
`;
const INK='vec3(.10,.035,.17)';
function shader(name,color,fragment,{vertex,extra={},add=false}={}){
  return new T.ShaderMaterial({name,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    blending:add?T.AdditiveBlending:T.NormalBlending,
    uniforms:{tone:{value:new T.Color(color)},phase:{value:0},seed:{value:Math.random()*50},...extra},
    vertexShader:vertex||'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform vec3 tone;uniform float phase,seed;${Object.keys(extra).map(k=>`uniform float ${k};`).join('')}${noise}
    void main(){vec3 col=tone;float a=0.;${fragment}
     if(a<.012)discard;gl_FragColor=vec4(col,min(a,1.));
     #include <colorspace_fragment>
    }`});
}
const billboard=`varying vec2 u;uniform float size,roll;
void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 p=position.xy*size;float s=sin(roll),k=cos(roll);
 c.xy+=vec2(p.x*k-p.y*s,p.x*s+p.y*k);gl_Position=projectionMatrix*c;}`;
// Same place on screen, slightly nearer in depth: kerbs and lawns must not swallow a warning.
const lifted=`varying vec2 u;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
 vec4 n=projectionMatrix*vec4(v.xyz*(1.-.5/max(length(v.xyz),1.)),1.);gl_Position.z=n.z/n.w*gl_Position.w;}`;
const quad=new T.PlaneGeometry(1,1);quad.userData.shared=true;
const tube=(r,h,seg=48)=>new T.CylinderGeometry(r,r,h,seg,1,true).translate(0,h/2,0);

// A brush stroke swung round the hero: a crescent wall, tilted so its face is seen from behind.
function sweep(radius,arc,color,dir,heavy){
  const seg=40,pos=[],uv=[],idx=[],full=arc>5;
  for(let i=0;i<=seg;i++){
    const t=i/seg,a=(t-.5)*arc,belly=Math.pow(Math.sin(Math.PI*t),.6),r=radius*(.80+.06*belly);
    const h=(heavy?.66:.52)*belly*Math.min(1.5,radius*.42),mid=1.02;
    for(const s of[-1,1]){const q=r+s*h*.55;pos.push(Math.sin(a)*q,mid+s*h,Math.cos(a)*q);uv.push(dir>0?t:1-t,s*.5+.5);}
    if(i<seg){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  const m=shader('Stroke',color,`
   float head=phase*1.75,tail=smoothstep(.0,.62,head-u.x)*1.;
   float on=step(u.x,head)*(1.-tail);
   float y=abs(u.y*2.-1.),bristle=vnoise(vec2(u.x*5.+seed,u.y*15.));
   float body=1.-smoothstep(.84,.94,y+bristle*.42*(.25+tail));
   float core=1.-smoothstep(.10,.30,y+tail*.3+bristle*.16);
   float edge=smoothstep(.52,.60,y+bristle*.24);
   col=mix(mix(tone*tone*1.05,vec3(1.,.95,.74),core),${INK},edge);
   a=on*body*(1.-smoothstep(.72,1.,phase));`);
  const mesh=new T.Mesh(g,m);mesh.name='Stroke';
  mesh.rotation.z=full?0:dir*.30;return mesh;
}

// Impact card: flash core, ink spikes along the blow, and twelve clock ticks thrown outwards.
const KIND={light:[1.45,.20,'#ffcf6b',0],heavy:[2.7,.32,'#ff9a45',1],counter:[2.9,.36,'#7fe9ff',1],guard:[1.6,.24,'#b9c7ff',2]};
function impact(kind,color,angle,crowded){
  const [size,life,base,mode]=KIND[kind]||KIND.light;
  const m=shader('Impact',color||base,`
   vec2 p=u*2.-1.;float r=length(p),ang=atan(p.y,p.x),out1=1.-pow(1.-min(1.,phase*1.6),3.);
   float n=${mode===1?'13.':'9.'},id=mod(floor(ang/6.28318*n+.5),n),jag=hash(vec2(id,floor(seed)));
   float off=abs(fract(ang/6.28318*n+.5)-.5)*2.,along=pow(abs(cos(ang)),5.);
   float tip=(.36+.30*jag+along*.26)*out1;
   ${mode===2?'float edge=.60*out1/max(abs(cos(mod(ang,1.0472)-.5236)),.5);':'float edge=mix(tip,tip*.44,smoothstep(0.,.9,off));'}
   float d=r-edge,w=.055*(1.-phase*.6);
   float hollow=smoothstep(.42,1.,phase)*edge*1.15;
   float star=(1.-smoothstep(-.008,.008,d))*smoothstep(hollow-.01,hollow+.01,r);
   float line=(1.-smoothstep(w-.012,w,d))*smoothstep(hollow-w,hollow-w+.012,r);
   float ring=1.-smoothstep(.0,.05*(1.-phase)+.004,abs(r-out1*.90));
   float tick=step(.74,abs(fract(ang/6.28318*12.+.5)-.5)*2.)*step(abs(r-.62-.30*phase),.06*(1.-phase));
   vec3 deep=tone*tone;
   vec3 fill=mix(vec3(1.,.99,.90),mix(vec3(1.,.80,.22),deep,smoothstep(.55,.95,r/max(edge,.01))),smoothstep(.22,.55,r/max(edge,.01)));
   ${mode===2?'fill=mix(deep,vec3(1.),step(.80,r/max(edge,.01))*.8);star*=.35+.65*step(.80,r/max(edge,.01));':''}
   col=mix(${INK},fill,star);
   float extra=max(ring*${mode===1?'.85':'0.'},tick*${mode===1?'1.':'0.'});
   a=max(star,line);col=mix(mix(vec3(1.,.96,.80),deep,.35),col,step(.02,a));
   a=max(a,extra)*(1.-smoothstep(.80,1.,phase));`,
   {vertex:billboard,extra:{size:{value:size*(crowded?.8:1)},roll:{value:angle}}});
  const mesh=new T.Mesh(quad,m);mesh.frustumCulled=false;mesh.renderOrder=6;mesh.name='Impact';
  return {mesh,life};
}

function warningDisc(r,color,kind){
  const drop=kind==='impact',g=new T.Group();
  const floor=new T.Mesh(quad,shader('Warning floor',color,`
   vec2 p=(u*2.-1.)*1.0;float r=length(p),ang=atan(p.y,p.x),w=fwidth(r);
   float in1=1.-smoothstep(1.-w,1.,r);
   float rim=smoothstep(.915-w,.925,r)*in1;
   float fill=1.-smoothstep(phase-w*2.,phase,r);
   float beat=.5+.5*sin(phase*phase*38.);
   float hour=step(.86,abs(fract(ang/6.28318*12.+.5)-.5)*2.)*smoothstep(.76,.78,r)*step(r,.90);
   float stripe=smoothstep(.42,.5,abs(fract((p.x+p.y)*4.-phase*1.5)-.5))*smoothstep(.45,.9,r);
   ${drop?`vec2 q=vec2(max(abs(p.x),abs(p.y)),min(abs(p.x),abs(p.y)));float lead=mix(.70,.24,phase);
   hour=max(hour,(1.-smoothstep(.045,.075,abs(q.x-lead-q.y*.8)))*step(q.y,.17));`:''}
   vec3 hot=mix(tone,vec3(1.,.93,.70),.65);
   float inkrim=smoothstep(.862-w,.872,r)*in1;
   col=mix(mix(tone*tone,tone,fill*.6),hot,max(rim*.9,hour));col=mix(col,${INK},inkrim*(1.-smoothstep(.915-w,.925,r))+smoothstep(.972,.982,r));
   a=in1*max(max(inkrim,hour*.95),.34+fill*.30+stripe*.14+smoothstep(.82,1.,phase)*.25*beat);`,{vertex:lifted}));
  floor.rotation.x=-Math.PI/2;floor.scale.setScalar(2*r);floor.position.y=.05;floor.renderOrder=2;
  const curtain=new T.Mesh(tube(r,drop?1.5:1.05),shader('Warning curtain',color,`
   float lick=vnoise(vec2(u.x*46.+seed,u.y*2.-phase*5.));
   float up=u.y+lick*.32;
   col=mix(tone,vec3(1.,.92,.66),(1.-smoothstep(.0,.22,u.y))*.75);
   a=(1.-smoothstep(.0,.35+.55*phase,up))*(.55+.40*phase);col=mix(col,tone*tone,smoothstep(.1,.5,u.y));`));
  curtain.renderOrder=3;g.add(floor,curtain);
  if(drop){
    const beam=new T.Mesh(tube(1,1,20),shader('Warning beam',color,`
     float v=fract(u.y*3.+phase*5.);a=(1.-u.y)*(.10+.32*phase)*(.55+.45*step(.55,v));col=mix(tone,vec3(1.),.35);`));
    beam.scale.set(r*.16,6,r*.16);beam.renderOrder=3;g.add(beam);
  }
  return g;
}
function warningLane(len,width,color){
  const g=new T.Group(),floor=new T.Mesh(quad,shader('Warning lane',color,`
   vec2 m=vec2((u.x-.5)*wid,u.y*len);float side=wid*.5-abs(m.x),rim=(1.-smoothstep(.10,.14,side))+(1.-smoothstep(.10,.14,min(m.y,len-m.y)));
   float fill=step(u.y,phase),arrow=step(.62,fract((m.y-abs(m.x)*.9)*.55-phase*3.));
   vec3 hot=mix(tone,vec3(1.,.93,.70),.6);col=mix(mix(tone*tone,tone,.6*fill),hot,arrow*.6);col=mix(col,${INK},min(rim,1.));
   a=max(min(rim,1.)*.95,.30+fill*.24+arrow*.22);`,{vertex:lifted,extra:{wid:{value:width},len:{value:len}}}));
  floor.rotation.x=-Math.PI/2;floor.rotation.z=Math.PI;floor.scale.set(width,len,1);floor.position.y=.05;floor.renderOrder=2;g.add(floor);
  for(const s of[-1,1]){
    const wall=new T.Mesh(quad,shader('Warning lane edge',color,`float l=vnoise(vec2(u.x*len*3.+seed,u.y*2.-phase*5.));
     col=mix(tone,vec3(1.,.92,.66),(1.-smoothstep(0.,.25,u.y))*.7);a=(1.-smoothstep(0.,.35+.5*phase,u.y+l*.3))*(.4+.35*phase);`,{extra:{len:{value:len}}}));
    wall.rotation.y=Math.PI/2;wall.scale.set(len,.8,1);wall.position.set(s*width/2,.4,0);wall.renderOrder=3;g.add(wall);
  }
  return g;
}
// A gust carrying petals: a thin wall that runs outwards, plus its line on the paving.
function gust(radius,color,tall){
  const g=new T.Group();
  const wall=new T.Mesh(tube(1,1),shader('Gust wall',color,`
   float n=vnoise(vec2(u.x*34.+seed,u.y*3.-phase*4.)),streak=vnoise(vec2(u.x*90.+seed,u.y*1.5));
   float body=1.-smoothstep(.10,.92,u.y+n*.45);
   col=mix(tone,vec3(1.,.97,.88),(1.-smoothstep(0.,.3,u.y))*.8);
   col=mix(col,tone*tone,smoothstep(.15,.6,u.y));a=body*(.45+.55*streak)*(1.-phase*phase);`));
  const line=new T.Mesh(quad,shader('Gust line',color,`
   float r=length(u*2.-1.),ang=atan(u.y-.5,u.x-.5),n=vnoise(vec2(ang*9.+seed,phase*3.));
   float w=.10*(1.-phase)+.015;float band=1.-smoothstep(w*.4,w,abs(r-.88+n*.05));
   float dark=1.-smoothstep(w,w*1.7,abs(r-.88+n*.05));
   col=mix(${INK},mix(tone*tone,vec3(1.,.95,.80),band*.5),band);a=max(band,dark*.8)*(1.-phase*phase);`,{vertex:lifted}));
  line.rotation.x=-Math.PI/2;line.position.y=.06;g.add(line,wall);g.renderOrder=4;
  g.userData.grow=k=>{const e=1-(1-k)**2.4,r=radius*(.12+.88*e);wall.scale.set(r,tall*(1-.35*k),r);line.scale.setScalar(2*r/.88);};
  g.userData.grow(0);return g;
}
function streak(len,width,color){
  const g=new T.Group();
  for(const roll of[0,Math.PI/2]){
    const m=new T.Mesh(quad,shader('Dash streak',color,`
     float y=abs(u.y*2.-1.),n=vnoise(vec2(u.x*5.+seed,u.y*21.));
     float lines=smoothstep(.36,.62,n)*(1.-smoothstep(.55,1.,y));float gone=smoothstep(u.x-.25,u.x+.05,phase*1.2);
     col=mix(tone,vec3(1.,.97,.86),1.-smoothstep(0.,.3,y));a=max(lines*.8,(1.-smoothstep(0.,.16,y)))*(1.-gone)*smoothstep(0.,.2,u.x);`));
    m.rotation.set(roll,0,0);m.scale.set(len,width*(roll?.9:.75),1);g.add(m);
  }
  return g;
}
// A burst of courage: only the limb of the shell is drawn, so the hero stays readable inside it.
const limb=`varying vec2 u;varying float edge;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);
 edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}`;
const half=new T.SphereGeometry(1,40,16,0,Math.PI*2,0,Math.PI/2);half.userData.shared=true;
function shell(color){
  const m=shader('Burst shell',color,`
   float n=vnoise(vec2(u.x*26.+seed,u.y*6.-phase*3.)),e=edge+(n-.5)*.34;
   float body=smoothstep(.42,.80,e),hot=smoothstep(.78,.90,e),ink=smoothstep(.955,.985,e);
   col=mix(mix(tone*tone,tone,body),vec3(1.,.98,.84),hot*.8);col=mix(col,${INK},ink);
   a=(body*.62+hot*.3+ink)*(1.-smoothstep(.45,1.,phase));`,{vertex:limb});
  m.fragmentShader='varying float edge;'+m.fragmentShader;
  const mesh=new T.Mesh(half,m);mesh.name='Burst shell';mesh.renderOrder=4;return mesh;
}
function column(color){
  const mesh=new T.Mesh(tube(1,1,28),shader('Light column',color,`
   float n=vnoise(vec2(u.x*24.+seed,u.y*2.5-phase*7.)),s=smoothstep(.42,.62,n);
   col=mix(tone,vec3(1.,.98,.84),s*.8);a=(1.-smoothstep(.35,1.,u.y+n*.25))*(.22+.6*s)*(1.-phase*phase);`));
  mesh.name='Light column';mesh.renderOrder=4;return mesh;
}
const setPhase=(o,k)=>o.traverse(m=>{if(m.material?.uniforms?.phase)m.material.uniforms.phase.value=k;});

// Swaps the drawing half of an Fx instance. Radii, timing and hit logic stay with the caller.
export function dressFx(fx,{calm=false}={}){
  const own=['slash','hitSpark','telegraph','laneTelegraph','releaseWave','ring','trail','dome','pillar'],old=Object.fromEntries(own.map(k=>[k,Object.prototype.hasOwnProperty.call(fx,k)?fx[k]:undefined]));
  const play=(o,life,step)=>fx.add(o,life,k=>{setPhase(o,k);return step?.(k);});
  const count=k=>fx.items.reduce((n,i)=>n+(i.obj.userData.viewFx===k?1:0),0),tag=(o,k)=>{o.userData.viewFx=k;return o;};
  fx.slash=(pos,yaw,radius,arc,color=0xffd289,dir=1)=>{
    const g=new T.Group(),full=arc>5;g.position.set(pos.x,0,pos.z);g.rotation.y=yaw;
    g.add(sweep(radius,Math.min(arc,6.1),color,dir,arc>2.4));
    return play(g,full?.36:.24,k=>{if(!calm)g.rotation.y=yaw-dir*(full?.9:.22)*k;});
  };
  fx.hitSpark=(pos,y=1,kind='light',aimX=0,aimY=0,boss=false,crowded=false)=>{
    if(typeof kind==='boolean')kind=kind?'heavy':'light';
    const small=kind==='light'&&!boss;if(count('hit')>=(small?10:16))return null;
    const {mesh,life}=impact(kind,null,aimX||aimY?Math.atan2(-aimY,aimX):Math.random()*6.28,crowded);
    mesh.position.set(pos.x,y,pos.z);return play(tag(mesh,'hit'),life);
  };
  fx.telegraph=(pos,radius,life,color=0xff3b30,kind='circle')=>{const g=warningDisc(radius,color,kind);g.position.set(pos.x,0,pos.z);g.userData.warning={radius,kind};return play(g,life);};
  fx.laneTelegraph=(from,to,width,color,life)=>{
    const dx=to.x-from.x,dz=to.z-from.z,len=Math.hypot(dx,dz);if(len<.025)return null;
    const g=warningLane(len,width,color);g.position.set((from.x+to.x)/2,0,(from.z+to.z)/2);g.rotation.y=Math.atan2(dx,dz);return play(g,life);
  };
  fx.releaseWave=(pos,radius,color=0xffa949,life=.5)=>{
    if(count('gust')>=6)return null;
    const g=tag(gust(radius,color,Math.min(2.2,.6+radius*.16)),'gust');g.position.set(pos.x,0,pos.z);return play(g,life,k=>g.userData.grow(k));
  };
  fx.ring=(pos,r0,r1,color=0xffffff,life=.45,y=.15)=>{
    if(count('ring')>=8)return null;
    const m=tag(new T.Mesh(quad,shader('Ring',color,`float r=length(u*2.-1.),w=.05+.09*(1.-phase);float b=1.-smoothstep(w*.5,w,abs(r-.86));col=mix(tone,vec3(1.),b*.45);a=b*(1.-phase)*.9;`)),'ring');
    m.rotation.x=-Math.PI/2;m.position.set(pos.x,Math.max(.06,y),pos.z);
    return play(m,life,k=>m.scale.setScalar(2*(r0+(r1-r0)*(1-(1-k)**2))/.86));
  };
  fx.trail=(from,to,width,color=0xffe08a,life=.3)=>{
    const dx=to.x-from.x,dz=to.z-from.z,len=Math.hypot(dx,dz);if(len<.025)return null;
    const g=streak(len,width,color);g.position.set((from.x+to.x)/2,1.05,(from.z+to.z)/2);g.rotation.y=Math.atan2(-dz,dx);return play(g,life);
  };
  fx.dome=(pos,radius,color=0x9be564,life=.5)=>{
    if(count('dome')>=4)return null;
    const m=tag(shell(color),'dome');m.position.set(pos.x,0,pos.z);
    return play(m,life,k=>m.scale.setScalar(.5+radius*(1-(1-k)**2)));
  };
  fx.pillar=(pos,radius,height,color=0xfff0b0,life=.5)=>{
    const m=column(color);m.position.set(pos.x,0,pos.z);
    return play(m,life,k=>m.scale.set(radius*(1.1-k*.6),height,radius*(1.1-k*.6)));
  };
  // 發光版在場景畫法之後套上；離開場景時一併還原。
  if(fx.glow){const lit=dressGlow(fx,fx.glow);for(const k of Object.keys(lit))if(!own.includes(k)){own.push(k);old[k]=Object.prototype.hasOwnProperty.call(fx,k)?fx[k]:undefined;}Object.assign(fx,lit);}
  return()=>{for(const k of own)if(old[k])fx[k]=old[k];else delete fx[k];};
}
// One of each, drawn off screen while loading, so the first punch does not stall on compilation.
export function fxSamples(){
  const g=new T.Group();
  g.add(sweep(2,2,'#fff',1,true),impact('light').mesh,impact('heavy').mesh,impact('counter').mesh,impact('guard').mesh,warningDisc(1,'#f00','circle'),warningDisc(1,'#f00','impact'),warningLane(2,1,'#f00'),gust(1,'#fff',1),streak(1,1,'#fff'),shell('#fff'),column('#fff'));
  return g;
}
