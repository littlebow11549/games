import {makeVapor} from './vapor.js?v=r55-flight';
import {skyFragment} from './sky-light.js?v=r55-flight';
import * as T from '../vendor/three/three.module.js';
import {SKY} from './config.js?v=r55-flight';
import {mix,hash,clamp} from './math.js?v=r54-world';

// Seamless noise channels shared by clouds, ground, oceans and spray.
let weatherPixels;
function generateWeather(n){
  const buffer=new Uint8Array(n*n*4);
  // Interpolate each wrapped lattice row once. The original 32-bit noise
  // and order of operations are retained, including the shared blue octave.
  const layers=Array.from({length:5},(_,i)=>{
    const size=8<<i,weight=Math.pow(.51,i);
    const row=new Float64Array(size*n);
    const grid=new Float64Array(size);
    for(let y=0;y<size;y++){
      for(let x=0;x<size;x++)grid[x]=hash(x,y);
      for(let x=0;x<n;x++){
        const p=x*size/n,j=Math.floor(p),s=p-j;
        row[y*n+x]=mix(grid[j],grid[(j+1)%size],s*s*(3-2*s));
      }
    }
    return {size,weight,row};
  });
  const sum=new Float64Array(n);
  for(let y=0;y<n;y++){
    sum.fill(0);
    for(const {size,weight,row} of layers){
      const p=y*size/n,j=Math.floor(p),s=p-j,t=s*s*(3-2*s);
      const a=j*n,b=((j+1)%size)*n;
      for(let x=0;x<n;x++){
        const noise=mix(row[a+x],row[b+x],t);
        sum[x]+=noise*.525*weight;
        if(size===64)buffer[4*(y*n+x)+2]=noise*255;
      }
    }
    for(let x=0;x<n;x++){
      const k=4*(x+y*n);
      buffer[k]=hash(x,y)*255;
      buffer[k+1]=clamp((sum[x]-.5)*1.46+.5)*255;
      buffer[k+3]=255;
    }
  }
  return buffer;
}
export function makeWeather(){
  const n=256;
  weatherPixels??=generateWeather(n);
  const texture=new T.DataTexture(weatherPixels,n,n,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipMapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}
const skyVertex=`
varying vec3 direction;
void main(){
  direction=position;
  vec4 projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position=projected.xyww;
}`;
export async function makeSky(scene,map,quality){
  const cfg=SKY[map],weather=makeWeather();
  const landscape=map==='wild'||map==='tokyo';
  const plate=landscape?'05_horizon':'01_afterglow';
  const cirrus=await new T.TextureLoader().loadAsync(new URL('../assets/runtime/pic/world/skybound_riders_environment'+plate+'.webp', import.meta.url).href);
  cirrus.colorSpace=T.SRGBColorSpace;cirrus.wrapS=T.MirroredRepeatWrapping;
  const sun=new T.Vector3(...cfg.sun).normalize();
  const uniforms={
    weather:{value:weather}, cirrus:{value:cirrus},dusk:{value:map==='taipei'?1:0},morning:{value:map==='tokyo'?.92:0},sun:{value:sun}, zenith:{value:new T.Color(cfg.zenith)},
    horizon:{value:new T.Color(cfg.fog)}, sunset:{value:new T.Color(cfg.haze)},
    wild:{value:map==='wild'?1:0},marine:{value:0},
    time:{value:0},elevation:{value:0},night:{value:cfg.night?1:0}, desert:{value:0}
  };
  // A city can never turn into a desert in mid-flight. Leave only the
  // values that actually animate as uniforms for this program.
  const program=skyFragment.replace(/uniform float (morning|dusk|night|desert|wild|marine);/g,
    (field,key)=>map==='wild'&&(key==='desert'||key==='marine') ? field :
      'const float '+key+' = '+uniforms[key].value.toFixed(4)+';');
  const sky=new T.Mesh(new T.SphereGeometry(17500,32,18),new T.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:program,uniforms,
    side:T.BackSide,depthWrite:false,depthTest:true,fog:false
  }));
  sky.name='sky';
  sky.frustumCulled=false;
  sky.renderOrder=900;
  const key=new T.DirectionalLight(cfg.warm,cfg.night?1.6:2.7);
  const fill=new T.HemisphereLight(cfg.night?0xb0beff:0xddeeff,0xbb9784,cfg.night?1.25:1.75);
  const rim=new T.DirectionalLight(0x96caff,.86);
  rim.position.set(.44,.22,.81);
  scene.background=new T.Color(cfg.fog);
  scene.fog=new T.FogExp2(cfg.fog,cfg.density);
  scene.add(sky,key,key.target,fill,rim);
  if(quality!=='low'){
    key.castShadow=true;
    const size=quality==='high'?2048:1024;
    key.shadow.mapSize.set(size,size);
    Object.assign(key.shadow.camera,{left:-113,right:113,top:113,bottom:-113,near:2,far:760});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.00019;
    key.shadow.normalBias=.165;
  }
  const coast=new T.Color(0x92b8ce), atmospheric=new T.Color(0xd49c79),sand=new T.Color(0xd39062);
  const vapor=makeVapor(scene,uniforms);
  return {sun,weather,sky,
    update(p,t,camera){
      const desert=map==='wild'?clamp((-p.z-2900)*.0004):0;
      uniforms.time.value=t;
      uniforms.elevation.value=p.y;
      uniforms.desert.value=desert;
      if(map==='wild'){
        const marine=clamp((6600-p.z)*.0004)*(1-clamp((-p.z-2400)*.00036));
        uniforms.marine.value=marine;
        scene.fog.color.copy(atmospheric).lerp(coast,marine).lerp(sand,desert);
        uniforms.horizon.value.copy(scene.fog.color);
      }
      vapor.update(p);
      sky.position.copy(camera.position);
      fill.intensity=cfg.night?1.25:1.37-desert*.54;
      rim.intensity=.57-.35*desert;
      key.intensity=cfg.night?1.6:3.25+1.56*desert;
      key.target.position.set(p.x+Math.sin(p.yaw)*44,p.y,p.z-Math.cos(p.yaw)*44);
      key.position.copy(key.target.position).addScaledVector(sun,360);
      scene.fog.density=cfg.density*(1-.38*clamp(p.y*.00036))*(1+.84*desert);
      if(map==='wild'){
        fill.color.set(0xb6caff);
        fill.groundColor.set(0xb3795b);
        fill.intensity=1.04-.26*desert+.33*uniforms.marine.value;
        rim.intensity=.68-.22*desert;
        key.intensity=3.76+.79*desert;
        scene.fog.density=(.000184+desert*.000071-.000055*uniforms.marine.value)*(1-.37*clamp(p.y*.00041));
      }
    },
    dispose(){
      vapor.dispose();
      sky.geometry.dispose();sky.material.dispose();weather.dispose();cirrus.dispose();key.shadow.dispose();
      scene.remove(sky,key,key.target,fill,rim);
    }
  };
}
