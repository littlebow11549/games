// One painterly program for the whole 1-1 set. Light, static sun shadows, haze and the
// see-through zone between camera and hero live here, so every prop answers to the same sun.
import * as T from '../../vendor/three/three.module.min.js';

import {MATERIAL_DETAIL} from './surface-detail.js?v=20261229waves1';
import {WATER_DETAIL} from './water-detail.js';

export const SUN=new T.Vector3(-.62,.56,.60).normalize();
const c=h=>({value:new T.Color(h)});
const blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);blank.needsUpdate=true;

// Shared by reference: updating one value reaches every material.
export const shared={
  time:{value:0},wind:{value:1},heroAt:{value:new T.Vector3()},seeThrough:{value:0},
  sunMap:{value:blank},sunMatrix:{value:new T.Matrix4()},sunReady:{value:0},
  sunDir:{value:SUN},key:c('#ffe2ae'),sky:c('#b9b4e6'),bounce:c('#d8a18c'),
  hazeLow:c('#ffd3ae'),hazeHigh:c('#cfd8f2'),hazeReach:{value:175},
  // Night stages only: lamps that warm nearby plants and props, and the colour of lit windows.
  lamps:{value:[]},lampTone:c('#000000'),view:{value:844},paneTone:c('#ffffff'),
};
let lampCount=0;
// Golden hour (one stage): far surfaces face away from a low sun, so they fall into warm shade, catch a rim of
// light on the sun's side and swim in its glare. Compiled in only where a stage asks for it.
let dusk=null;const duskUniforms={duskSun:{value:new T.Vector3(0,.1,-1)},duskTone:c('#ffb45e'),duskShade:c('#ffffff'),duskMist:c('#e2a07c'),duskSet:{value:new T.Vector4()},duskFar:{value:new T.Vector4()},duskLeaf:c('#ffffff'),duskTurf:{value:new T.Vector4(1,1,1,.58)},duskRays:{value:0}};
const RAYS=`
// Shafts fanning out from the moon: the same pattern on the sky and on everything far away, so they read as one.
float moonRays(vec3 n,vec3 s,float t){
 vec3 r=normalize(cross(s,vec3(0.,1.,0.))),u=cross(r,s);vec2 q=vec2(dot(n,r),dot(n,u));float l=length(q),a=atan(q.x,-q.y);
 float k=pow(.5+.5*sin(a*13.+1.1),3.)*.7+pow(.5+.5*sin(a*29.+t*.07+2.),4.)*.45+pow(.5+.5*sin(a*7.-.6),2.)*.30;
 return k*step(0.,dot(n,s))*exp(-l*2.3)*smoothstep(.05,.13,l)*smoothstep(1.15,.35,abs(a-.42));
}
`;
export function setDusk(o){
  dusk=o||null;if(!o)return;
  duskUniforms.duskSun.value.set(...o.sun).normalize();duskUniforms.duskTone.value.set(o.tone);duskUniforms.duskShade.value.set(o.shade);duskUniforms.duskMist.value.set(o.mist);
  duskUniforms.duskSet.value.set(o.glare,o.rim,o.contrast,o.leaf);duskUniforms.duskFar.value.set(...o.far);
  const turf=toneOf(o.turf);duskUniforms.duskLeaf.value.copy(toneOf(o.leaves));duskUniforms.duskTurf.value.set(turf.r,turf.g,turf.b,o.turfFar??.58);duskUniforms.duskRays.value=o.rays??0;
}
// Rooms with a look of their own: walls, ceiling and kerb each sink to their tone, corners darken, light bleeds round
// every ceiling panel. Compiled in only where a stage asks for it.
let room=null;const roomUniforms={roomWall:c('#ffffff'),roomCeil:c('#ffffff'),roomKerb:c('#ffffff'),roomLeaf:c('#ffffff'),roomLamp:c('#000000'),roomSet:{value:new T.Vector4()},roomFlat:{value:new T.Vector2()},roomGrid:{value:new T.Vector4(0,0,1,1)}};
/** A tone is a colour, or [colour, gain] where a dark painted sheet has to come up. */
export const toneOf=v=>Array.isArray(v)?new T.Color(v[0]).multiplyScalar(v[1]):new T.Color(v||'#ffffff');
export function setRoom(o,{height=6,grid}={}){
  room=o||null;if(!o)return;
  for(const [k,v] of [['roomWall',o.wall],['roomCeil',o.ceiling],['roomKerb',o.kerb],['roomLeaf',o.leaf]])roomUniforms[k].value.copy(toneOf(v));
  roomUniforms.roomLamp.value.set(o.lamp||'#ffe2b0').multiplyScalar(o.bleed??.5);roomUniforms.roomSet.value.set(o.contrast??.5,height,o.low??.55,o.high??.70);roomUniforms.roomFlat.value.set(...(o.flat||[0,0]));if(grid)roomUniforms.roomGrid.value.copy(grid);
}
/** Set before any material is built; `list` holds Vector4(x, y, z, reach). An empty list restores plain daylight. */
export function setLamps(list=[],{tone='#000000',power=1,pane='#ffffff',paneGain=1}={}){
  lampCount=list.length;shared.lamps.value=list;shared.lampTone.value.set(tone).multiplyScalar(power);shared.paneTone.value.set(pane).multiplyScalar(paneGain);
}
const daylight={sunDir:SUN.clone(),key:'#ffe2ae',sky:'#b9b4e6',bounce:'#d8a18c',hazeLow:'#ffd3ae',hazeHigh:'#cfd8f2',haze:175};
// Each stage brings its own hour of the day; leaving a stage restores the 1-1 afternoon.
export function setMood(mood={}){
  const m={...daylight,...mood};
  shared.sunDir.value=m.sunDir;shared.hazeReach.value=m.haze;
  for(const k of['key','sky','bounce','hazeLow','hazeHigh'])shared[k].value.set(m[k]);
}
export const resetShared=()=>{setMood();setLamps();setDusk();setRoom();shared.sunMap.value=blank;shared.sunReady.value=0;shared.seeThrough.value=0;};
export const blankTexture=blank;

const vertex=`
varying vec2 vUv;varying vec3 vW,vN;varying float vGlow,vOcc;varying vec3 vTint;
uniform float time,wind;
attribute vec4 color;
#ifdef LAMPS
uniform vec4 lamps[LAMPS];varying float vLamp;
#endif
#ifdef CARD
attribute vec2 corner;attribute vec3 card; // card: half size, sway, inner shade
#endif
void main(){
 vUv=uv;vGlow=0.;vOcc=1.;vTint=vec3(1.);
 mat4 place=modelMatrix;
 #ifdef USE_INSTANCING
 place=modelMatrix*instanceMatrix;
 #endif
 #ifdef USE_INSTANCING_COLOR
 vTint=instanceColor;
 #endif
 vec4 w=place*vec4(position,1.);
 vN=normalize(mat3(place)*normal);
 #ifdef CARD
 float grow=length(place[1].xyz);
 vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 #ifdef UPRIGHT
 up=vec3(0.,1.,0.);right=normalize(vec3(right.x,0.,right.z));
 #endif
 float gust=sin(time*1.25+w.x*.33+w.z*.21)+.5*sin(time*2.9+w.x*.9-w.z*.6);
 float lift=corner.y*.5+.5;
 #ifdef UPRIGHT
 w.xyz+=(right*corner.x+up*(corner.y+1.))*card.x*grow;
 w.xyz+=right*gust*card.y*wind*lift*grow;
 #else
 float roll=gust*card.y*.35*wind;
 vec2 q=vec2(corner.x*cos(roll)-corner.y*sin(roll),corner.x*sin(roll)+corner.y*cos(roll));
 w.xyz+=(right*q.x+up*q.y)*card.x*grow;
 w.xyz+=vec3(1.,.15,.4)*gust*card.y*.10*wind;
 #endif
 vOcc=card.z;
 #else
 vGlow=color.r;
 #endif
 vW=w.xyz;
 #ifdef LAMPS
 vLamp=0.;for(int i=0;i<LAMPS;i++){vec3 d=lamps[i].xyz-vW;float l=length(d),k=max(0.,1.-l/lamps[i].w);vLamp+=k*k*(.35+.65*max(0.,dot(d/max(l,.01),vN)));}
 #endif
 gl_Position=projectionMatrix*viewMatrix*w;
}`;

const light=RAYS+`
varying vec2 vUv;varying vec3 vW,vN;varying float vGlow,vOcc;varying vec3 vTint;
uniform sampler2D map,sunMap;uniform mat4 sunMatrix;uniform float time,sunReady,seeThrough;
uniform float hazeReach;
uniform vec3 sunDir,key,sky,bounce,hazeLow,hazeHigh,heroAt;
float bayer(vec2 p){
 vec2 a=floor(mod(p,4.));vec2 h=mod(a,2.),l=floor(a*.5);
 float x=h.x*2.+h.y*3.-4.*h.x*h.y,y=l.x*2.+l.y*3.-4.*l.x*l.y;
 return (4.*x+y+.5)/16.;
}
float sunlight(vec3 w,float spread){
 if(sunReady<.5)return 1.;
 vec4 s=sunMatrix*vec4(w,1.);vec3 q=s.xyz*.5+.5;
 if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;
 float a=bayer(gl_FragCoord.xy)*1.5708;vec2 u=vec2(cos(a),sin(a))*spread/2048.,v=vec2(-u.y,u.x);
 float z=q.z-.0012,s0=0.;
 s0+=step(z,texture2D(sunMap,q.xy+u).r)+step(z,texture2D(sunMap,q.xy-u).r);
 s0+=step(z,texture2D(sunMap,q.xy+v*.6).r)+step(z,texture2D(sunMap,q.xy-v*.6).r);
 return s0*.25;
}
#ifdef DUSK
uniform vec3 duskSun,duskTone,duskShade,duskMist,duskLeaf;uniform vec4 duskSet,duskFar,duskTurf;uniform float duskRays;
// glare, rim, contrast, leaf | far start, far end, far strength, shade depth
vec3 duskLight(vec3 col,vec3 albedo,vec3 N,float sun,float leafy){
 vec3 V=normalize(vW-cameraPosition);vec2 S=normalize(duskSun.xz);
 float side=dot(N.xz,S),up=max(N.y,0.),edge=pow(1.-abs(dot(N,V)),3.);
 float base=smoothstep(-.3,duskFar.w,vW.y);
 col*=mix(duskShade,vec3(1.),clamp(sun*.75+up*.15,0.,1.))*mix(.62,1.,base)*mix(1.,mix(.80,1.,leafy),smoothstep(30.,60.,distance(vW,cameraPosition)));
 float graze=max(0.,dot(N,normalize(duskSun+vec3(0.,.32,0.))));
 col+=albedo*duskTone*duskSet.y*(graze*.9+edge*max(0.,side+.35)*1.3)*mix(vec3(1.),vec3(.42,.50,.66),leafy);
 return col;
}
#endif
#ifdef ROOM
uniform vec3 roomWall,roomCeil,roomKerb,roomLeaf,roomLamp;uniform vec2 roomFlat;uniform vec4 roomSet,roomGrid; // contrast, height, dark at the foot, dark at the top
vec3 roomLight(vec3 col,vec3 albedo,vec3 N){
 float y=vW.y,H=roomSet.y,over=step(N.y,-.5)*step(H-1.,y),top=max(over,smoothstep(H-.75,H-.50,y));
 col*=mix(mix(roomKerb,roomWall,smoothstep(.26,.40,y)),roomCeil,top);
 col*=mix(roomSet.z,1.,smoothstep(0.,2.0,y))*mix(1.,roomSet.w,smoothstep(H-2.8,H-.6,y)*(1.-over));
 // Light bleeds across the coffers next to each lit panel, less and less with distance from it.
 vec2 q=floor((vW.xz-roomGrid.xy)/roomGrid.zw);float near=0.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 i=q+vec2(float(a),float(b));if(mod(i.x+i.y+40.,2.)>.5)continue;vec2 d=roomGrid.xy+(i+.5)*roomGrid.zw-vW.xz;near+=exp(-dot(d,d)*.32);}
 return col+albedo*roomLamp*near*mix(.10*smoothstep(H-4.,H-1.,y),1.,over);
}
#endif
vec3 haze(vec3 col){
 vec3 d=vW-cameraPosition;float l=length(d);
 #ifdef DUSK
 float a=acos(clamp(dot(d/l,duskSun),-1.,1.)),deep=smoothstep(duskFar.x,duskFar.y,l);
 vec3 mist=mix(duskMist,duskTone,exp(-a*3.2));
 col=mix(col,mist,deep*duskFar.z*(.55+.45*exp(-a*2.4)));
 col+=duskTone*duskRays*moonRays(d/l,duskSun,time)*smoothstep(9.,46.,l);
 return col+duskTone*duskSet.x*(exp(-a*5.)*.75+exp(-a*13.)*.9)*smoothstep(18.,75.,l);
 #endif
 float f=1.-exp(-pow(l/hazeReach,1.5));
 return mix(col,mix(hazeLow,hazeHigh,smoothstep(-.02,.30,d.y/l)),f*.82);
}
void clearSight(){
 // Anything inside the tube between the camera and the hero dissolves.
 vec3 d=heroAt-cameraPosition;float k=dot(vW-cameraPosition,d)/dot(d,d);
 if(k<.88){float r=length(vW-cameraPosition-d*max(k,0.));if(mix(1.,smoothstep(.55,1.55,r),seeThrough)<bayer(gl_FragCoord.xy))discard;}
}
`;
const prop=light+`
uniform vec3 paneTone;
#ifdef GAIN
uniform vec3 gain;
#endif
#ifdef LAMPS
uniform vec3 lampTone;varying float vLamp;
#endif
#ifdef LEAF_TONE
uniform vec2 leafTone;uniform vec3 bloomTone;
#endif
#ifdef WALL_GLOW
uniform sampler2D wallGlow;uniform vec4 glowRegion;
#endif
#ifdef WALL_DETAIL
uniform sampler2D wallDetail,trimDetail;uniform vec4 wallRegion,trimRegion,ceilingRegion;
float region(vec2 p,vec4 r){return step(r.x,p.x)*step(r.y,p.y)*step(p.x,r.z)*step(p.y,r.w);}
#endif
void main(){
 vec4 t=texture2D(map,vUv);
 #ifdef GAIN
 t.rgb*=gain;
 #endif
 #ifdef WALL_DETAIL
 float wall=region(vUv,wallRegion),trim=region(vUv,trimRegion),ceiling=region(vUv,ceilingRegion);
 vec3 Nw=abs(normalize(vN));vec2 detailUv=Nw.y>.7?vW.xz*.48:(Nw.x>Nw.z?vW.zy*.48:vW.xy*.48);
 float d=dot(texture2D(wallDetail,detailUv).rgb,vec3(.2126,.7152,.0722));
 float wood=dot(texture2D(trimDetail,detailUv).rgb,vec3(.2126,.7152,.0722));
 t.rgb*=mix(1.,.72+.58*d,max(wall,ceiling)*.80*(1.-step(.5,vGlow)));
 t.rgb*=mix(1.,.70+.65*wood,trim*.65*(1.-step(.5,vGlow)));
 #endif
 #ifdef CARD
 if(t.a<.42)discard;
 #endif
 #ifdef DUSK
 if(vGlow<.05){float y=dot(t.rgb,vec3(.2126,.7152,.0722));t.rgb*=mix(1.,clamp(pow(y/.34,.9),.35,1.55),duskSet.z);}
 #endif
 #ifdef ROOM
 #ifndef CARD
 if(vGlow<.05){float y=dot(t.rgb,vec3(.2126,.7152,.0722));t.rgb*=mix(1.,clamp(pow(y/.30,.8),.40,1.5),roomSet.x);y=dot(t.rgb,vec3(.2126,.7152,.0722));t.rgb=mix(t.rgb,vec3(y),vW.y>roomSet.y-.8?roomFlat.y:roomFlat.x);}
 #endif
 #endif
 clearSight();
 #ifdef CARD
 // Leaves right at the lens fade out whole instead of filling the screen with dots.
 if(mix(1.,smoothstep(vW.y>2.2?3.6:1.6,vW.y>2.2?6.2:3.6,distance(vW,cameraPosition)),seeThrough)<bayer(gl_FragCoord.xy))discard;
 #endif
 vec3 N=normalize(vN);
 #ifdef CARD
 float facing=dot(N,sunDir);
 float sun=smoothstep(-.35,.75,facing)*mix(.35,1.,sunlight(vW+N*.5+sunDir*.9,3.5));
 vec3 shade=mix(bounce*.62,sky*.80,N.y*.5+.5)*mix(.62,1.,vOcc);
 #ifdef LEAF_TONE
 // Greens sink into the night; blossom keeps its colour.
 float green=smoothstep(-.02,.10,t.g-max(t.r,t.b));
 t.rgb=mix(max(vec3(0.),mix(vec3(dot(t.rgb,vec3(.2126,.7152,.0722))),t.rgb,leafTone.x))*leafTone.y,t.rgb*bloomTone,green);
 #endif
 vec3 lit=t.rgb*vTint*(shade+key*sun*.72*mix(.75,1.,vOcc));
 float back=pow(max(0.,dot(normalize(vW-cameraPosition),sunDir)),3.);
 lit+=t.rgb*vTint*key*back*.35*(1.-sun);
 #ifdef DUSK
 lit=duskLight(lit*mix(.50,1.12,vOcc)*duskSet.w,t.rgb,N,sun,1.)*duskLeaf;
 #endif
 #ifdef ROOM
 lit*=roomLeaf*mix(.55,1.1,vOcc);
 #endif
 #else
 if(!gl_FrontFacing)N=-N;
 #ifdef SURFACE_DETAIL
 vec3 dx=dFdx(vW),dy=dFdy(vW),rx=cross(dy,N),ry=cross(N,dx);
 float determinant=dot(dx,rx),height=dot(t.rgb,vec3(.2126,.7152,.0722));
 vec3 gradient=sign(determinant)*(dFdx(height)*rx+dFdy(height)*ry);
 N=normalize(abs(determinant)*N-.055*gradient);
 #endif
 float facing=dot(N,sunDir);
 float sun=smoothstep(.0,.30,facing)*sunlight(vW+N*.10,2.2);
 vec3 shade=mix(bounce*.66,sky*.76,N.y*.5+.5);
 shade+=bounce*.10*max(0.,-facing);
 vec3 lit=t.rgb*vTint*(shade+key*sun*(.42+.40*max(facing,0.)));
 #ifdef DUSK
 lit=duskLight(lit,t.rgb*vTint,N,sun,0.);
 #endif
 #ifdef ROOM
 lit=roomLight(lit,t.rgb*vTint,N);
 #endif
 #ifdef ROOM
 lit=mix(lit,t.rgb*1.06*mix(vec3(1.),paneTone,step(N.y,-.5)),clamp(vGlow,0.,1.));
 #else
 lit=mix(lit,t.rgb*1.06*paneTone,clamp(vGlow,0.,1.));
 #endif
 #ifdef WALL_GLOW
 vec2 uvGlow=(vUv-glowRegion.xy)/(glowRegion.zw-glowRegion.xy);
 float inWall=step(0.,uvGlow.x)*step(0.,uvGlow.y)*step(uvGlow.x,1.)*step(uvGlow.y,1.);
 lit+=texture2D(wallGlow,clamp(uvGlow,vec2(.002),vec2(.998))).rgb*inWall*1.45;
 #endif
 #endif
 #ifdef LAMPS
 lit+=t.rgb*vTint*lampTone*vLamp;
 #endif
 gl_FragColor=vec4(haze(lit),1.);
 #include <colorspace_fragment>
}`;
const ground=light+`
uniform sampler2D checker,soil;uniform vec4 plaza[2];uniform vec4 area;
#ifdef TURF_TONE
uniform vec3 turfTone;
#endif
vec4 grad(sampler2D m,vec2 uv,vec2 k){return textureGrad(m,uv,dFdx(vW.xz)*k,dFdy(vW.xz)*k);}
#ifndef GRASS
float laid=1.; // 0 on the chequered lane, which keeps its own colours
vec3 paving(){
 vec2 w=vW.xz;vec3 col;
 for(int i=0;i<2;i++){
  vec2 q=(w-plaza[i].xy)*vec2(1.,plaza[i].w);float r=length(q),R=plaza[i].z;
  if(r<R){
   float a=atan(q.x,-q.y)/6.2831853+.5,band=floor(r/1.05);
   float n=max(1.,floor((band+.5)*1.05*6.2831853/6.0));
   col=grad(map,vec2(a*n+band*.37,(r/1.05)/6.),vec2(.16)).rgb;
   // The square is a clock: twelve inlaid hours and a lilac rim.
   float h=abs(fract(a*12.+.5)-.5)/12.*6.2831853*r,quarter=step(abs(fract(a*4.+.5)-.5),.05);
   float tick=(1.-smoothstep(.16+.10*quarter,.21+.10*quarter,h))*step(R*(.64-.10*quarter),r)*step(r,R*.80);
   float rim=smoothstep(R-.92,R-.88,r)*(1.-smoothstep(R-.34,R-.30,r));
   float hub=1.-smoothstep(1.0,1.05,r);
   float ink=max(max(tick,rim),hub);
   vec3 lilac=vec3(.36,.24,.62)*(.55+.9*dot(col,vec3(.33)));
   col=mix(col,lilac,ink*.86);
   col*=1.-.38*max(1.-smoothstep(0.,.05,abs(r-R+.90)),1.-smoothstep(0.,.05,abs(r-R+.32)));
   col*=1.-.5*(1.-smoothstep(.0,.07,abs(r-R)));
   return col;
  }
 }
 float lane=step(31.9,w.y)+step(-39.0,w.y)*step(w.y,-18.7);
 float x=w.x+.17;
 if(lane>.5&&abs(x)<2.2){
  float e=abs(x);
  if(e>1.62){col=grad(map,vec2(w.y*.21,(e-1.62)/3.5),vec2(.21)).rgb*.96;return col*(1.-.45*(1.-smoothstep(0.,.05,e-1.62)));}
  laid=0.;
  #ifdef AUTHORED_CHECKER
  return grad(checker,vec2(x+1.62,w.y)/2.4,vec2(.416667)).rgb;
  #else
  return grad(checker,vec2(x+1.62,w.y)/2.16,vec2(.463)).rgb;
  #endif
 }
 return grad(map,w*.158,vec2(.158)).rgb;
}
#endif
void main(){
 vec2 g=(vW.xz-area.xy)*area.zw;vec3 s=texture2D(soil,g).rgb;
 vec3 N=normalize(vN);
 #ifdef GRASS
 #ifdef AUTHORED_GRASS
 vec3 col=texture2D(map,vW.xz*.25).rgb;
 #else
 vec3 col=texture2D(map,vW.xz*.19).rgb;
 #endif
 float broad=texture2D(map,vW.xz*.021+.3).g;
 col=mix(col,col*vec3(1.32,1.16,.62),smoothstep(.30,.52,broad)*.55);
 col=mix(col*vec3(.70,.84,.74),col,smoothstep(.16,.36,broad));
 #ifdef TURF_TONE
 col*=turfTone;
 #endif
 #else
 vec3 col=paving();
 #ifdef TURF_TONE
 col*=mix(vec3(1.),turfTone,laid);
 #endif
 float broad=texture2D(soil,vW.xz*.031).b;
 col*=mix(.90,1.05,broad);
 #endif
 col*=mix(vec3(.36,.26,.34),vec3(1.),s.r);
 float sun=smoothstep(.0,.35,dot(N,sunDir))*sunlight(vW+vec3(0.,.06,0.),3.2);
 #ifdef SURFACE_DETAIL
 vec3 dx=dFdx(vW),dy=dFdy(vW),rx=cross(dy,N),ry=cross(N,dx);
 float determinant=dot(dx,rx),height=dot(col,vec3(.2126,.7152,.0722));
 N=normalize(abs(determinant)*N-.025*sign(determinant)*(dFdx(height)*rx+dFdy(height)*ry));
 sun*=.94+.06*max(dot(N,sunDir),0.);
 #endif
 vec3 lit=col*(sky*.74+key*sun*.74);
 #ifdef DUSK
 lit*=mix(duskShade,vec3(1.),sun*.6)*duskTurf.rgb*.86*mix(1.,duskTurf.w,smoothstep(20.,60.,distance(vW,cameraPosition)));
 #endif
 gl_FragColor=vec4(haze(lit),1.);
 #include <colorspace_fragment>
}`;

const base=()=>({...shared,...(dusk?duskUniforms:{}),...(room?roomUniforms:{})});
export function propMaterial(map,{card=false,upright=false,side,detail,trim,tone,wallGlow,gain}={}){
  const defines=MATERIAL_DETAIL&&!card?{SURFACE_DETAIL:''}:{};if(detail)defines.WALL_DETAIL='';if(wallGlow)defines.WALL_GLOW='';if(gain)defines.GAIN='';if(card)defines.CARD='';if(upright)defines.UPRIGHT='';if(lampCount)defines.LAMPS=lampCount;if(card&&tone)defines.LEAF_TONE='';if(dusk)defines.DUSK='';if(room)defines.ROOM='';
  return new T.ShaderMaterial({name:card?'Campus foliage':'Campus prop',defines,vertexShader:vertex,fragmentShader:prop,
    uniforms:{...base(),...(tone?{leafTone:{value:new T.Vector2(tone[0],tone[1])},bloomTone:{value:new T.Vector3(...(tone[2]||[.50,.74,.66]))}}:{}),map:{value:map},...(gain?{gain:{value:toneOf(gain)}}:{}),wallGlow:{value:wallGlow||blank},glowRegion:{value:map?.userData.wallRegion||new T.Vector4(0,0,1,1)},wallDetail:{value:detail||blank},trimDetail:{value:trim||detail||blank},wallRegion:{value:map?.userData.wallRegion||new T.Vector4(0,0,1,1)},trimRegion:{value:map?.userData.trimRegion||new T.Vector4(0,0,0,0)},ceilingRegion:{value:map?.userData.ceilingRegion||new T.Vector4(0,0,0,0)}},side:side??(card?T.DoubleSide:T.FrontSide),toneMapped:false});
}
export function groundMaterial(map,{grass=false,checker=blank,soil=blank,area,plazas,tone,authoredGrass=false,authoredChecker=false}){
  return new T.ShaderMaterial({name:grass?'Campus grass':'Campus paving',defines:{...(grass?{GRASS:''}:{}),...(authoredGrass?{AUTHORED_GRASS:''}:{}),...(authoredChecker?{AUTHORED_CHECKER:''}:{}),...(MATERIAL_DETAIL?{SURFACE_DETAIL:''}:{}),...(tone?{TURF_TONE:''}:{}),...(dusk?{DUSK:''}:{})},vertexShader:vertex,fragmentShader:ground,
    uniforms:{...base(),...(tone?{turfTone:{value:toneOf(tone)}}:{}),map:{value:map},checker:{value:checker},soil:{value:soil},area:{value:area},plaza:{value:plazas}},toneMapped:false});
}
// `pool` is standing water: ripples in world space, no banks, the deep tone given by the stage.
export function waterMaterial(pool,shore,waterArt){
  if(MATERIAL_DETAIL||waterArt)return new T.ShaderMaterial({name:pool?'Detailed pond':'Detailed stream',defines:{...(pool?{POOL:''}:{}),...(dusk?{DUSK:''}:{})},vertexShader:vertex,toneMapped:false,uniforms:{...base(),map:{value:blank},deep:{value:new T.Color(pool||'#0b4b54')},waterArt:{value:waterArt||blank},waterReady:{value:waterArt?1:0},shoreMap:{value:shore?.map||blank},shoreArea:{value:shore?.area||new T.Vector4(0,0,1,1)}},fragmentShader:light+WATER_DETAIL});
  return new T.ShaderMaterial({name:pool?'Still water':'Campus stream',defines:pool?{POOL:''}:{},vertexShader:vertex,toneMapped:false,uniforms:{...base(),map:{value:blank},deep:{value:new T.Color(pool||'#000')}},fragmentShader:light+`
  uniform vec3 deep;
  float cell(vec2 p){vec2 i=floor(p),f=fract(p);float m=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+o,vec2(127.1,311.7)),dot(i+o,vec2(269.5,183.3))))*43758.5);m=min(m,length(o+.5+.42*sin(time*.9+6.28*h)-f));}return m;}
  void main(){
   vec2 p=vec2(vUv.x*3.2,vUv.y-time*.55);
   float a=cell(p),b=cell(p*2.1+vec2(3.,time*.3)),side=abs(vUv.x*2.-1.);
   #ifdef POOL
   p=vW.xz*.62+vec2(0.,time*.12);a=cell(p);b=cell(p*2.1+vec2(3.,time*.2));side=.1;
   #endif
   vec3 V=normalize(cameraPosition-vW);float f=pow(1.-max(V.y,0.),3.);
   vec3 col=mix(vec3(.035,.23,.27),vec3(.10,.42,.42),smoothstep(.2,1.,side)+.25*a);
   #ifdef POOL
   col=deep*(.75+.7*a);
   #endif
   #ifdef POOL
   col=mix(col,deep*2.2,f*.5)+deep*2.*smoothstep(.70,.92,a)*mix(.5,1.,sunlight(vW,3.));
   #else
   col=mix(col,vec3(.62,.70,.86),f*.62);
   col+=vec3(1.,.93,.78)*(smoothstep(.62,.80,a)*.34+smoothstep(.70,.9,b)*.20)*mix(.35,1.,sunlight(vW,3.));
   #endif
   col=mix(col,vec3(.93,.97,.94),smoothstep(.86,.97,side+.10*sin(vUv.y*5.+time*1.6)*a)*.75);
   gl_FragColor=vec4(haze(col),1.);
   #include <colorspace_fragment>
  }`});
}
// `night` recolours the same painted sky: {low, high, amount, stars, glow, moon}.
export function skyMaterial(map,night,authored=false){
  const n=authored?night?.authored||{}:night||{};
  // Equirectangular strip, -5 to 51.25 degrees; the zenith continues its top colour.
  return new T.ShaderMaterial({name:'Campus horizon',defines:authored?{AUTHORED_SKY:'',...(n.size?{MOON:''}:{})}:n.clouds?{CLOUDS:''}:{},depthWrite:false,depthTest:true,side:T.BackSide,toneMapped:false,uniforms:{map:{value:map},time:shared.time,low:c(n.low??'#000000'),high:c(n.high??'#ffffff'),glow:c(n.glow??'#000000'),amount:{value:n.amount??0},stars:{value:n.stars??0},top:c(n.top??'#000000'),topMix:{value:n.top?n.topMix??1:0},topAt:{value:n.topAt??34},disc:c(n.disc??'#fff2d6'),halo:{value:n.halo??.30},turn:{value:n.turn??0},size:{value:n.size??0},rays:{value:n.rays??0},rayTone:c(n.rayTone??'#ffffff'),moon:{value:n.moon?new T.Vector3(...n.moon).normalize():new T.Vector3(0,-1,0)}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:RAYS+`varying vec3 d;uniform sampler2D map;uniform float size,rays;uniform vec3 rayTone;uniform float time,amount,stars,topMix,topAt,halo,turn;uniform vec3 low,high,glow,moon,top,disc;
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    #if defined(CLOUDS)||defined(MOON)
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
    float fbm(vec2 p){return .5*vn(p)+.25*vn(p*2.1+7.)+.125*vn(p*4.3+3.)+.075*vn(p*8.9);}
    #endif
    void main(){vec3 n=normalize(d);float lat=degrees(asin(n.y)),v=clamp((lat+5.)/56.25,.004,.996);
     float u=atan(n.x,-n.z)/6.2831853+.5;vec2 dx=vec2(dFdx(u),dFdx(v)),dy=vec2(dFdy(u),dFdy(v));
     dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
     vec3 c=textureGrad(map,vec2(u+turn,v),dx,dy).rgb;
     #ifdef AUTHORED_SKY
     #ifdef MOON
     { // A full moon with seas over the painted night; size is its half width in radians.
      float a=acos(clamp(dot(n,moon),-1.,1.));vec3 r=normalize(cross(moon,vec3(0.,1.,0.))),u2=cross(r,moon);vec2 f=vec2(dot(n,r),dot(n,u2))/size;
      c+=mix(rayTone,disc,.25)*(exp(-a*6.)*halo+exp(-a*17.)*halo*2.2)+rayTone*rays*moonRays(n,moon,time);
      float seas=smoothstep(.40,.66,fbm(f*1.5+4.)),pits=smoothstep(.55,.75,fbm(f*4.2+9.));
      vec3 face=disc*(1.-.26*seas-.10*pits)*(1.-.18*dot(f,f));c=mix(c,face,smoothstep(size*1.02,size*.98,a));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      return;
     }
     #endif
     // Optional low sun over the painted sky: a white-hot disc in a wide soft halo.
     if(moon.y>.01&&amount>0.){float a=acos(clamp(dot(n,moon),-1.,1.));
      c+=disc*(exp(-a*13.)*halo*.7+exp(-a*42.)*halo*3.4);c=mix(c,vec3(1.,.96,.80),smoothstep(.021,.012,a));}
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
     return;
     #endif
     c=mix(c,vec3(.075,.29,.68),smoothstep(38.,72.,lat));
     vec3 s=normalize(vec3(-.62,.56,.60));c+=vec3(1.,.78,.45)*pow(max(dot(n,s),0.),24.)*.55*(1.-amount);
     float l=dot(c,vec3(.25,.6,.15));
     vec3 g=mix(low,high,smoothstep(.10,.95,l))+glow*exp(-max(lat,0.)*.075);
     g=mix(g,top*(.72+.75*l),smoothstep(2.,topAt,lat)*topMix);
     vec2 cell=vec2(u*260.,lat*1.9),at=fract(cell)-.5;float on=step(.965,h2(floor(cell)))*smoothstep(8.,24.,lat);
     g+=stars*on*smoothstep(.30,.02,length(at))*(.6+.4*sin(time*1.7+h2(floor(cell)+3.)*40.));
     float m=dot(n,moon);g+=disc*(smoothstep(.9958,.9964,m)*.9+pow(max(m,0.),60.)*halo)*step(.01,moon.y);
     #ifdef CLOUDS
     // Plain deep sky, drifting banks lit from the moon side, a full moon with seas, and dark woods on the horizon.
     if(lat>-6.){
      vec2 flat2=normalize(n.xz);
      g=mix(high,top,smoothstep(-2.,topAt,lat));
      for(int i=0;i<2;i++){float k=i==0?150.:90.;vec2 q=vec2(atan(n.x,-n.z)*k/1.5708,lat*k/90.),f=fract(q)-.5;float id=h2(floor(q)+float(i)*17.);vec2 off=vec2(h2(floor(q)+5.),h2(floor(q)+9.))*.5-.25;
       g+=stars*step(i==0?.955:.975,id)*smoothstep(i==0?.13:.16,.02,length(f-off))*(.55+.45*sin(time*1.3+id*400.))*smoothstep(4.,12.,lat);}
      vec2 q=n.xz/(max(n.y,0.)+.30)*1.55+vec2(time*.004,0.);q+=.35*vec2(vn(q*1.7),vn(q*1.7+9.));
      vec2 toMoon=normalize(moon.xz/(moon.y+.30)-n.xz/(max(n.y,0.)+.30)+1e-4);
      float f0=fbm(q*2.2),f1=fbm(q*2.2+toMoon*.14),body=smoothstep(.49,.565,f0)*smoothstep(5.,11.,lat);
      vec3 cloud=mix(low*1.5,glow,clamp(.30+(f0-f1)*4.5+.35*max(dot(n,moon),0.),0.,1.));
      float ang=acos(clamp(dot(n,moon),-1.,1.)),disk=smoothstep(.072,.069,ang);
      vec2 face=(n.xz-moon.xz)*30.+vec2(n.y-moon.y)*22.;
      g+=disc*(exp(-ang*15.)*halo+exp(-ang*40.)*halo*1.3);
      g=mix(g,disc*(.86+.20*smoothstep(.35,.7,fbm(face*.55+4.))),disk);
      g=mix(g,cloud+disc*exp(-ang*14.)*.25,body*mix(.88,.35,disk));
      float back=3.6+2.4*vn(flat2*6.)+1.7*vn(flat2*21.)+.9*vn(flat2*58.)+.5*vn(flat2*140.),front=1.2+2.0*vn(flat2*8.+4.)+1.6*vn(flat2*27.)+.9*vn(flat2*75.)+.5*vn(flat2*170.);
      vec2 leafy=vec2(atan(n.x,-n.z)*70.,lat*2.6);float tuft=.6*vn(leafy)+.4*vn(leafy*2.6);
      g=mix(g,vec3(.008,.020,.062)+vec3(.010,.024,.040)*tuft,smoothstep(back+.12,back-.12,lat));
      g=mix(g,vec3(.004,.016,.030)+vec3(.014,.040,.034)*tuft*tuft*1.6,smoothstep(front+.1,front-.1,lat));
     }
     #endif
     c=mix(c,g,amount);
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`});
}
