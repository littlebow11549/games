// What lies outside the windows: one panorama for the whole room, looked up by viewing direction.
// Every window therefore shows its own part of the same place, and it shifts as the hero walks and turns.
import * as T from '../../vendor/three/three.module.min.js';

const FAR=new URL('../../assets/runtime/stage-art/outlook/',import.meta.url),VERSION=new URL(import.meta.url).search;
// Painted views (tools/make-window-panoramas.py): the picture spans 90 degrees and is mirrored from wall to wall, so it
// closes round the room. `horizon` is its place in the picture, from the top. With `sun`, a second half of the sheet
// holds the same picture without its sun or moon, for every wall but the north one.
// Sheets (street, campusDay) span 120 degrees, from 26 above to 10 below eye level, and repeat.
// `drop`: degrees the horizon hangs below the middle of the camera, which looks slightly down on the hero.
export const OUTLOOKS={
  dormDusk:{file:'campus',horizon:.27,sun:true,drop:4},
  lateNight:{file:'night',horizon:.45,sun:true,drop:4},
  lateDusk:{file:'dusk',horizon:.47,drop:4},
  lateSunset:{file:'sunset',horizon:.49,sun:true,drop:4},
  clearDay:{file:'cityDay',horizon:.47,drop:4},
  rift:{file:'rift',horizon:.45,drop:4},
  street:{file:'street',sheet:true,drop:5.5},
  campusDay:{file:'campusDay',sheet:true,open:true},
};
const HI=26,LO=-10,TALL=60;
const flat=t=>{t.wrapS=T.RepeatWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t;};
export async function loadOutlook(name){
  const o=OUTLOOKS[name];if(!o)return null;
  const load=file=>new T.TextureLoader().loadAsync(new URL(file+VERSION,FAR).href).then(flat,()=>null);
  const [map,sky]=await Promise.all([load(o.file+'.webp'),o.open?load(o.file+'-sky.png'):null]);
  if(!map){sky?.dispose();return null;}
  map.colorSpace=T.SRGBColorSpace;return {map,sky};
}
// A plain sky for the case that the picture does not arrive.
const PLAIN={dormDusk:['#7f74b8','#ffd3a4'],lateNight:['#0b1444','#3f59a8'],lateDusk:['#453a86','#e79a90'],lateSunset:['#a2445c','#ffc46a'],rift:['#04120f','#1d6b52']};
function plain(name){
  const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,80),[a,b]=PLAIN[name]||['#4f97e0','#dcecfa'];q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,4,128);
  const t=flat(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;return t;
}

export function outlook(name,tone='#ffffff',loaded=null){
  const o=loaded&&OUTLOOKS[name]||{sheet:true},map=loaded?.map||plain(name),hi=o.sheet?HI:o.horizon*TALL,lo=o.sheet?LO:hi-TALL;
  const material=new T.ShaderMaterial({name:'Outside the windows',toneMapped:false,defines:o.sheet?{}:{PAINTED:'',HALVES:o.sun?2:1},
    uniforms:{map:{value:map},tone:{value:new T.Color(tone)},range:{value:new T.Vector3(lo,hi-lo,o.drop??3.5)}},
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform sampler2D map;uniform vec3 tone,range;varying vec3 vW;
void main(){
 vec3 d=normalize(vW-cameraPosition);
 float azimuth=degrees(atan(d.x,-d.z)),v=clamp((degrees(asin(clamp(d.y,-1.,1.)))+range.z-range.x)/range.y,.002,.998);
 #ifdef PAINTED
 float wall=floor((azimuth+45.)/90.),u=(azimuth+45.)/90.-wall;
 if(mod(wall,2.)>.5)u=1.-u;
 u=clamp(u,.001,.999);
 #if HALVES==2
 u=u*.5+(abs(wall)<.5?0.:.5);
 #endif
 #else
 float u=azimuth/120.;
 #endif
 gl_FragColor=vec4(texture2D(map,vec2(u,v)).rgb*tone,1.);
 #include <colorspace_fragment>
}`});
  return {map,material};
}

// Painted mountains behind an open yard, over the painted sky. In the mask red is land, green a bank of haze behind it,
// which also covers the soft tree line on the horizon of the older sky pictures.
// The haze stays clear of a low sun in the direction `sunAt`. `lift` raises the land in degrees, because the yard's own lawn hides the first ones above eye level.
export function countryside(loaded,{lift=0,tone='#ffffff',turn=0,haze='#fbf8f8',veil=1,sunAt=999}={}){
  return new T.ShaderMaterial({name:'Countryside',toneMapped:false,transparent:true,depthWrite:false,side:T.BackSide,
    uniforms:{map:{value:loaded.map},sky:{value:loaded.sky},lift:{value:lift},turn:{value:turn},veil:{value:veil},sunAt:{value:sunAt},tone:{value:new T.Color(tone)},haze:{value:new T.Color(haze)}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d;uniform sampler2D map,sky;uniform float lift,turn,veil,sunAt;uniform vec3 tone,haze;
void main(){
 vec3 n=normalize(d);float up=degrees(asin(clamp(n.y,-1.,1.)))-lift,v=clamp((up-(${LO.toFixed(1)}))/${(HI-LO).toFixed(1)},.002,.998);
 float azimuth=degrees(atan(n.x,-n.z));vec2 at=vec2((azimuth+turn)/120.,v),m=texture2D(sky,at).rg;float h=(1.-m.r)*m.g*veil*smoothstep(16.,46.,abs(azimuth-sunAt)),a=m.r+h;if(a<.01)discard;
 gl_FragColor=vec4((texture2D(map,at).rgb*tone*m.r+haze*h)/a,a);
 #include <colorspace_fragment>
}`});
}
