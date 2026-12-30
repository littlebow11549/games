import * as T from '../../vendor/three/three.module.js';
import {clamp,noise,smooth,randomSeed} from '../math.js?v=r54-world';

// One kilometre of riverbank. The same irregular colonies determine the
// root density, the middle-distance strips and the colour of distant turf.
// One world-space sample stays in the same place as camera LOD rings move.
const n=160,metres=1024,left=-128,north=13360;
let bytes;
export function flowerBank(x,z){
  const edge=Math.min(x-left,z-north,left+metres-x,north+metres-z);
  return smooth(0,95,edge);
}
function* paint(){
  const mask=new Uint8Array(n*n*4);
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
    const x=left+(i+.5)*metres/n-485.73,z=north+(j+.5)*metres/n-14150;
    const side=.95534*x-.29552*z,along=-.29552*x-.95534*z;
    const coarse=noise(43+.007*side,2+.013*along);
    const rill=noise(21+.027*side,47+.021*along);
    const wet=noise(.055*side+.84*rill,.068*along+1.57*coarse);
    const fringe=noise(.034*side-11,.047*along+2.*wet);
    const swale=.14*coarse+.33*rill+.36*wet+.17*fringe;
    // Scarlet, gold and pale straw alternate in the folds of the slope.
    // Low ground retains a cooler fill between the sunlit crests.
    mask[k++]=Math.round(255*smooth(.243,.707,swale));
    mask[k++]=Math.round(255*noise(.019*side+19,.017*along+1.36*rill));
    mask[k++]=Math.round(255*(.56*fringe+.44*coarse));
    // The low sunlight runs almost parallel to the river. Large swells
    // and narrow openings carry the same light across leaves and soil.
    const sky=noise(17.92+.041*side+.018*along,13.-.011*along+.034*side);
    const shafts=noise(22.84+.095*side+.022*along,27.8-.046*along+.022*side);
    const leaf=noise(12.1-.057*along+.022*side,8.48+.026*along+.12*side);
    mask[k++]=Math.round(255*(.375*sky+.331*shafts+.294*leaf));
    if(i===n-1&&j%2)yield;
  }
  return mask;
}
export function meadowMap(){
  const texture=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
// Ground-hugging blades, clump shadow, flower heads and pin lights.
// Sample the first channel at blade scale and the others at tuft scale.
// Wrap the tips over the edge so the close turf has no rectangular seams.
let undergrowth,baking;
function* rasterise(){
  bytes=yield* paint();
  const n=256;
  {
    const r=randomSeed(103),reeds=randomSeed(1283);
    const ink=new Uint8Array(n*n*4);
    const pixel=(x,z)=>(((x&255)+((z&255)<<8))<<2);
    for(let i=0;i<n*n;i++){ink[i*4]=22;ink[i*4+1]=155;}
    // Curved fine grasses lie under the upright silhouettes. A damped
    // wind lies across the ground, changing direction between clusters.
    for(let i=0;i<492;i++){
      const x=reeds()*n,z=reeds()*n,lean=(reeds()-.5)*1.84;
      const light=.55+.45*reeds(),arc=(reeds()-.5)*11;
      for(let j=0;j<14;j++){
        const a=lean+(reeds()-.5)*.84,len=6+13*reeds();
        const dx=Math.cos(a)*len,dz=Math.sin(a)*len;
        const origin=x+reeds()*15,start=z+reeds()*9;
        const shine=(.42+.58*reeds())*light;
        for(let k=0;k<19;k++){
          const t=k/19;
          const u=origin+t*dx,v=start+t*dz+arc*t*(1.-t);
          const value=shine*(31+t*223),f=v-Math.floor(v);
          const p=pixel(u,v),q=pixel(u,v+1);
          ink[p]=Math.max(ink[p]*.819,value*(1.-.7*f));
          ink[q]=Math.max(ink[q]*.834,value*(.29+.71*f)*(1.-.47*t));
        }
      }
      if(i%10===9)yield;
    }
    for(let i=0;i<630;i++){
      const x=r()*n,z=r()*n;
      const brightness=73+175*r();
      for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++){
        const fall=smooth(25,3,u*u+v*v);
        const k=pixel(x+u,z+v)+1;
        ink[k]+=fall*(brightness-ink[k]);
      }
      for(let j=0;j<4;j++){
        const u=x+8*r()-4,v=z+r()*6-3;
        const size=.84+1.56*r(),shine=r();
        for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
          const d=Math.hypot(a+.5-r()*.91,b+.5-r()*.94);
          const k=pixel(u+a,v+b);
          const red=255*smooth(size+.5,size-.71,d)*(.69+.47*shine);
          ink[k+2]=Math.min(255,Math.max(ink[k+2],red));
          if(a===0&&b===0)ink[k+3]=shine*255;
          const l=pixel(u+a+2,v+b+4);
          ink[l+1]*=1.-Math.min(.71,red*.0023);
        }
      }
      if(i%10===9)yield;
    }
    undergrowth=ink;
  }
}
// Keep the flower textures out of unrelated levels. On a cross-country
// approach bake them over several seconds, not on a single terrain tick.
export function prepareMeadow(immediate){
  if(undergrowth)return true;
  baking??=rasterise();
  const end=performance.now()+.38;
  do{
    if(baking.next().done){baking=null;return true;}
  }while(immediate||performance.now()<end);
  return false;
}
export function turfMap(){
  const n=256;
  const texture=new T.DataTexture(undergrowth,n,n,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
  return texture;
}
export function colonies(x,z){
  const i=clamp(Math.floor((x-left)*n/metres),0,n-1);
  const j=clamp(Math.floor((z-north)*n/metres),0,n-1);
  if(!bytes)prepareMeadow(true);
  return bytes[4*(i+j*n)]/255;
}

export const fieldHeader=/* glsl */`
  uniform sampler2D blooms;
  uniform vec4 passage;
  uniform vec4 slipstream;
  vec2 petalUv(vec2 p){return (p-vec2(-128.,13360.))/1024.;}
  float flowerBank(vec2 p){
    vec2 q=abs(petalUv(p)-.5);
    return 1.-smoothstep(.407227,.5,max(q.x,q.y));
  }
  float reedLight(vec4 patchDye){
    return smoothstep(.195,.744,patchDye.a+.235*(patchDye.b-.51));
  }
`;

// A broad travelling gust, a shorter ripple and the pressure cone all
// act in world metres. Every vegetation pass applies height² at the root.
export const flowerWind=/* glsl */`
  vec4 flowerWind(vec2 p){
    vec2 q=p-vec2(400.,13900.);
    float t=slipstream.x;
    float wave=dot(q,vec2(-.371,-.19))+t*2.47;
    float ruffle=sin(dot(q,vec2(-.72,.29))+t*3.58);
    float air=(sin(wave+.61*ruffle)+.29*ruffle)*slipstream.w;
    vec2 sway=vec2(.211+.156*air,.071+.091*ruffle*slipstream.w);
    vec2 dir=passage.zw,crossDir=vec2(-dir.y,dir.x);
    vec2 offset=p-passage.xy;
    float behind=-dot(offset,dir),side=dot(offset,crossDir);
    float wake=smoothstep(-8.6,1.2,behind)*(1.-smoothstep(2.,slipstream.z,behind));
    float width=3.4+.22*max(behind,0.);
    float force=slipstream.y*wake*(1.-smoothstep(.12,width,abs(side)));
    vec2 push=.84*crossDir*clamp(.71*side,-1.,1.)-.33*dir;
    return vec4(sway+force*push,force,air);
  }
  #ifdef USE_INSTANCING
  vec2 localBend(vec2 worldDelta){
    vec2 axis=instanceMatrix[0].xz;
    return vec2(dot(axis,worldDelta),dot(vec2(-axis.y,axis.x),worldDelta))/max(.02,dot(axis,axis));
  }
  #endif
`;

// Derive the wind load from consecutive world updates. A frozen frame,
// quality switch, respawn or long teleport cannot produce a false gust.
export function disturbance(uniforms){
  const passage=uniforms.passage.value,wind=uniforms.slipstream.value;
  let px,pz,clock=-1,lastReduced=false;
  return (x,y,z,t,reduced,height)=>{
    const dt=t-clock,dx=x-px,dz=z-pz;
    if(dt===0&&dx===0&&dz===0&&lastReduced===reduced)return;
    const d=Math.hypot(dx,dz);
    const speed=clock>=0&&dt>0&&dt<.34?d/dt:0;
    let load=0;
    if(!reduced&&speed>7&&speed<760&&flowerBank(x,z)>0){
      load=smooth(7,118,speed)*(1.-smooth(2.8,14.,y-height));
    }
    passage.set(x,z,load?dx/d:0,load?dz/d:-1);
    wind.set(reduced?t*.126:t,load,14.+Math.min(18,speed*.096),reduced?.18:1.);
    px=x;pz=z;clock=t;lastReduced=reduced;
  };
}
