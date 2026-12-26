// One painterly program for the whole 1-1 set. Light, static sun shadows, haze and the
// see-through zone between camera and hero live here, so every prop answers to the same sun.
import * as T from '../../vendor/three/three.module.min.js';

import {MATERIAL_DETAIL} from './surface-detail.js?v=20261226items';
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
};
const daylight={sunDir:SUN.clone(),key:'#ffe2ae',sky:'#b9b4e6',bounce:'#d8a18c',hazeLow:'#ffd3ae',hazeHigh:'#cfd8f2',haze:175};
// Each stage brings its own hour of the day; leaving a stage restores the 1-1 afternoon.
export function setMood(mood={}){
  const m={...daylight,...mood};
  shared.sunDir.value=m.sunDir;shared.hazeReach.value=m.haze;
  for(const k of['key','sky','bounce','hazeLow','hazeHigh'])shared[k].value.set(m[k]);
}
export const resetShared=()=>{setMood();shared.sunMap.value=blank;shared.sunReady.value=0;shared.seeThrough.value=0;};
export const blankTexture=blank;

const vertex=`
varying vec2 vUv;varying vec3 vW,vN;varying float vGlow,vOcc;varying vec3 vTint;
uniform float time,wind;
attribute vec4 color;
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
 gl_Position=projectionMatrix*viewMatrix*w;
}`;

const light=`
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
vec3 haze(vec3 col){
 vec3 d=vW-cameraPosition;float l=length(d);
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
#ifdef WALL_DETAIL
uniform sampler2D wallDetail,trimDetail;uniform vec4 wallRegion,trimRegion,ceilingRegion;
float region(vec2 p,vec4 r){return step(r.x,p.x)*step(r.y,p.y)*step(p.x,r.z)*step(p.y,r.w);}
#endif
void main(){
 vec4 t=texture2D(map,vUv);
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
 vec3 lit=t.rgb*vTint*(shade+key*sun*.72*mix(.75,1.,vOcc));
 float back=pow(max(0.,dot(normalize(vW-cameraPosition),sunDir)),3.);
 lit+=t.rgb*vTint*key*back*.35*(1.-sun);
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
 lit=mix(lit,t.rgb*1.06,clamp(vGlow,0.,1.));
 #endif
 gl_FragColor=vec4(haze(lit),1.);
 #include <colorspace_fragment>
}`;
const ground=light+`
uniform sampler2D checker,soil;uniform vec4 plaza[2];uniform vec4 area;
vec4 grad(sampler2D m,vec2 uv,vec2 k){return textureGrad(m,uv,dFdx(vW.xz)*k,dFdy(vW.xz)*k);}
#ifndef GRASS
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
  return grad(checker,vec2(x+1.62,w.y)/2.16,vec2(.463)).rgb;
 }
 return grad(map,w*.158,vec2(.158)).rgb;
}
#endif
void main(){
 vec2 g=(vW.xz-area.xy)*area.zw;vec3 s=texture2D(soil,g).rgb;
 vec3 N=normalize(vN);
 #ifdef GRASS
 vec3 col=texture2D(map,vW.xz*.19).rgb;
 float broad=texture2D(map,vW.xz*.021+.3).g;
 col=mix(col,col*vec3(1.32,1.16,.62),smoothstep(.30,.52,broad)*.55);
 col=mix(col*vec3(.70,.84,.74),col,smoothstep(.16,.36,broad));
 #else
 vec3 col=paving();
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
 gl_FragColor=vec4(haze(lit),1.);
 #include <colorspace_fragment>
}`;

const base=()=>Object.fromEntries(Object.entries(shared));
export function propMaterial(map,{card=false,upright=false,side,detail,trim}={}){
  const defines=MATERIAL_DETAIL&&!card?{SURFACE_DETAIL:''}:{};if(detail)defines.WALL_DETAIL='';if(card)defines.CARD='';if(upright)defines.UPRIGHT='';
  return new T.ShaderMaterial({name:card?'Campus foliage':'Campus prop',defines,vertexShader:vertex,fragmentShader:prop,
    uniforms:{...base(),map:{value:map},wallDetail:{value:detail||blank},trimDetail:{value:trim||detail||blank},wallRegion:{value:map?.userData.wallRegion||new T.Vector4(0,0,1,1)},trimRegion:{value:map?.userData.trimRegion||new T.Vector4(0,0,0,0)},ceilingRegion:{value:map?.userData.ceilingRegion||new T.Vector4(0,0,0,0)}},side:side??(card?T.DoubleSide:T.FrontSide),toneMapped:false});
}
export function groundMaterial(map,{grass=false,checker=blank,soil=blank,area,plazas}){
  return new T.ShaderMaterial({name:grass?'Campus grass':'Campus paving',defines:{...(grass?{GRASS:''}:{}),...(MATERIAL_DETAIL?{SURFACE_DETAIL:''}:{})},vertexShader:vertex,fragmentShader:ground,
    uniforms:{...base(),map:{value:map},checker:{value:checker},soil:{value:soil},area:{value:area},plaza:{value:plazas}},toneMapped:false});
}
// `pool` is standing water: ripples in world space, no banks, the deep tone given by the stage.
export function waterMaterial(pool,shore,waterArt){
  if(MATERIAL_DETAIL)return new T.ShaderMaterial({name:pool?'Detailed pond':'Detailed stream',defines:pool?{POOL:''}:{},vertexShader:vertex,toneMapped:false,uniforms:{...base(),map:{value:blank},deep:{value:new T.Color(pool||'#0b4b54')},waterArt:{value:waterArt||blank},waterReady:{value:waterArt?1:0},shoreMap:{value:shore?.map||blank},shoreArea:{value:shore?.area||new T.Vector4(0,0,1,1)}},fragmentShader:light+WATER_DETAIL});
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
export function skyMaterial(map,night){
  const n=night||{};
  // Equirectangular strip, -5 to 51.25 degrees; the zenith continues its top colour.
  return new T.ShaderMaterial({name:'Campus horizon',depthWrite:false,depthTest:true,side:T.BackSide,toneMapped:false,uniforms:{map:{value:map},time:shared.time,low:c(n.low??'#000000'),high:c(n.high??'#ffffff'),glow:c(n.glow??'#000000'),amount:{value:n.amount??0},stars:{value:n.stars??0},top:c(n.top??'#000000'),topMix:{value:n.top?n.topMix??1:0},topAt:{value:n.topAt??34},disc:c(n.disc??'#fff2d6'),halo:{value:n.halo??.30},moon:{value:n.moon?new T.Vector3(...n.moon).normalize():new T.Vector3(0,-1,0)}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d;uniform sampler2D map;uniform float time,amount,stars,topMix,topAt,halo;uniform vec3 low,high,glow,moon,top,disc;
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){vec3 n=normalize(d);float lat=degrees(asin(n.y)),v=clamp((lat+5.)/56.25,.004,.996);
     float u=atan(n.x,-n.z)/6.2831853+.5;vec2 dx=vec2(dFdx(u),dFdx(v)),dy=vec2(dFdy(u),dFdy(v));
     dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
     vec3 c=textureGrad(map,vec2(u,v),dx,dy).rgb;
     c=mix(c,vec3(.075,.29,.68),smoothstep(38.,72.,lat));
     vec3 s=normalize(vec3(-.62,.56,.60));c+=vec3(1.,.78,.45)*pow(max(dot(n,s),0.),24.)*.55*(1.-amount);
     float l=dot(c,vec3(.25,.6,.15));
     vec3 g=mix(low,high,smoothstep(.10,.95,l))+glow*exp(-max(lat,0.)*.075);
     g=mix(g,top*(.72+.75*l),smoothstep(2.,topAt,lat)*topMix);
     vec2 cell=vec2(u*260.,lat*1.9),at=fract(cell)-.5;float on=step(.965,h2(floor(cell)))*smoothstep(8.,24.,lat);
     g+=stars*on*smoothstep(.30,.02,length(at))*(.6+.4*sin(time*1.7+h2(floor(cell)+3.)*40.));
     float m=dot(n,moon);g+=disc*(smoothstep(.9958,.9964,m)*.9+pow(max(m,0.),60.)*halo)*step(.01,moon.y);
     c=mix(c,g,amount);
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`});
}
