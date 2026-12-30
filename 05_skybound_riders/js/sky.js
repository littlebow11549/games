import * as T from '../vendor/three/three.module.js';
import {SKY} from './config.js?v=r54-infinity';
import {mix,hash,clamp} from './math.js?v=r54-world';

// Seamless noise channels shared by clouds, ground, oceans and spray.
let weatherPixels;
function generateWeather(n){
  const buffer=new Uint8Array(n*n*4);
  function pnoise(x,y,n){
    const i=Math.floor(x),j=Math.floor(y),a=(i+1)%n,b=(j+1)%n;
    x-=i;y-=j;
    const s=x*x*(3-2*x),t=y*y*(3-2*y);
    return mix(mix(hash(i,j),hash(a,j),s),mix(hash(i,b),hash(a,b),s),t);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    let k=4*(x+y*n),v=0;
    for(let oct=0;oct<5;oct++){
      const size=8<<oct;
      v+=pnoise(x*size/n,y*size/n,size)*.525*Math.pow(.51,oct);
    }
    buffer[k]=hash(x,y)*255;
    buffer[k+1]=clamp((v-.5)*1.46+.5)*255;
    buffer[k+2]=pnoise(x*.25,y*.25,64)*255;
    buffer[k+3]=255;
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
const skyFragment=`
uniform sampler2D weather;
uniform sampler2D cirrus;
uniform float morning;
uniform float dusk;
uniform vec3 sun;
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunset;
uniform float time;
uniform float night;
uniform float desert;
uniform float wild;
uniform float marine;
varying vec3 direction;
void main(){
  vec3 d=normalize(direction);
  float v=max(0.,d.y);
  float toward=max(0.,dot(d,sun));
  float s=length(d-sun);
  vec3 daylight=mix(mix(horizon,vec3(.57,.337,.232),desert),zenith,1.-exp(-v*5.8));
  vec3 col=daylight*(1.+.18*v);
  // Two broad directional cloud banks with the horizon and sun locked to the world.
  vec2 sunAz=normalize(sun.xz);
  vec2 dirAz=normalize(d.xz+vec2(.000001));
  float along=dot(sunAz,dirAz);
  float around=dirAz.x*sunAz.y-dirAz.y*sunAz.x;
  float az=atan(around,along);
  float drift=.0025*sin(time*.035);
  float cloudHeight=mix(v*.97+.043,v*1.13+.098,wild);
  vec2 cloudUv=vec2(.5+az*.302+drift,clamp(cloudHeight,.015,.997));
  vec3 photo=texture2D(cirrus,cloudUv).rgb;
  vec3 reflectedBank=texture2D(cirrus,vec2(.5+around*.558+drift,cloudUv.y)).rgb;
  photo=mix(reflectedBank,photo,smoothstep(-.18,.19,along));
  vec3 source=photo;
  float l=dot(photo,vec3(.24,.66,.10));
  vec3 violet=vec3(.005,.007,.045)+vec3(.055,.022,.108)*l+.024*photo.b;
  vec3 azure=vec3(.019,.18,.44)*(.94-.68*v)+vec3(1.,.86,.93)*smoothstep(.19,.84,l)*.92;
  azure+=vec3(.37,.09,.07)*exp(-v*8.);
  photo=mix(mix(photo,azure,morning),violet,night);
  photo*=mix(vec3(1.),mix(vec3(.95,.46,.31),vec3(.24,.33,.71),smoothstep(.055,.43,v)),dusk);
  // Low sun over the river valley, cooler sky across the alpine lake.
  // The field is continuous. Flying through a biome never swaps the scene.
  vec3 clearSky=vec3(.016,.146,.384)*(.99-.72*v)+vec3(.885,.933,1.)*smoothstep(.123,.832,l);
  clearSky+=vec3(.24,.18,.076)*exp(-v*12.);
  vec3 skyBank=mix(source*vec3(.86,.74,.94),clearSky,marine*.69);
  skyBank=mix(skyBank,vec3(.026,.031,.083)+vec3(.47,.308,.231)*pow(l,1.53)
    +vec3(.074,.018,.007)*exp(-6.*v),desert);
  photo=mix(photo,skyBank,wild);
  float twilight=(1.-.46*dusk-.78*night)*(1.-wild*.66);
  float intensity=smoothstep(-.055,.095,d.y)*(1.-smoothstep(.70,1.,v));
  col=mix(col,photo*1.14,intensity*.93);
  vec3 solar=mix(vec3(1.,.74,.38),vec3(.52,.71,1.),night);
  if(wild>.5){
    vec3 deep=mix(vec3(.01,.037,.17),vec3(.006,.008,.043),desert);
    vec3 bank=mix(photo,mix(photo*.58,deep,.86),smoothstep(.39,.99,v));
    float ramp=exp(-v*17.);
    vec3 horiz=mix(horizon,vec3(.54,.268,.174),desert);
    col=mix(bank,horiz,ramp);
    // Light shafts extend behind the cloud base instead of washing out the sky.
    vec3 ray=d-sun;
    float phase=atan(dot(ray,vec3(-sunAz.y,0.,sunAz.x)),ray.y);
    float rays=.68+.32*texture2D(weather,vec2(sin(phase),cos(phase))*.44+time*.00097).g;
    float shafts=pow(toward,16.)*smoothstep(-.09,.083,v)*(1.-smoothstep(.19,.46,v));
    col+=vec3(1.,.414,.147)*pow(toward,10.)*(.073+.129*ramp);
    col+=solar*shafts*rays*(.132+.19*l);
    col*=1.-.31*desert*smoothstep(.11,.53,v);
    col=mix(horiz,col,smoothstep(-.03,.09,d.y));
  }
  col+=twilight*(1.-morning*.52)*(sunset*exp(-s*3.)*.24+solar*(.115*pow(toward,10.)+.17*pow(toward,60.)));
  if (v>0.001) {
    vec2 p=d.xz/(v+.054);
    vec2 w=p*vec2(.064,.094)+vec2(time*.0015,.03);
    vec3 n=texture2D(weather,w).rgb;
    float textureCloud=n.g*.68+texture2D(weather,w*2.27+vec2(n.b*.025,time*.00082)).g*.22
     +texture2D(weather,w*4.1).g*.10;
    float shadow=texture2D(weather,w-sun.xz*.006).g;
    vec3 body=mix(zenith*1.24+horizon*.14,horizon*(1.+toward*.35),smoothstep(.24,.69,shadow));
    vec3 rim=mix(sunset,horizon,.25)*(.68+1.87*pow(toward,4.));
    float shine=1.-smoothstep(.47,.63,textureCloud);
    float depth=smoothstep(.40+desert*.09,.64+desert*.09,textureCloud)*smoothstep(.012,.13,v);
    vec3 field=mix(body,rim,shine);
    float vapor=texture2D(weather,p*vec2(.011,.103)+time*.001).g;
    col=mix(col,vec3(1.,.84,.74),(.13*pow(vapor,2.))*smoothstep(0.,.27,v)*(1.-night));
    col=mix(col,field,depth*.24*twilight);
    if(night>0.||desert>0.){
    vec2 galaxy=vec2(atan(d.x,d.z),asin(d.y));
    float star=texture2D(weather,galaxy*1.9).r;
    float ribbon=exp(-abs(v-.23-d.x*.38)*11.);
    col+=vec3(.18,.06,.33)*ribbon*night*smoothstep(.0,.26,v)*(n.g*.6+pow(star,12.)*2.9);
    col+=vec3(.76,.87,1.)*smoothstep(.962,1.,star)*smoothstep(.025,.38,v)*(night+desert*.21);
    }
    if(desert>.01) {
      // A silvery satellite and a fine debris band above the plateau.
      vec3 moon=normalize(vec3(.213,.348,-1.));
      vec3 u=normalize(cross(moon,vec3(.2,1.,0.)));
      vec2 disk=vec2(dot(d,u),dot(d,cross(u,moon)));
      disk=mat2(.974,.226,-.226,.974)*disk;
      float radius=length(disk);
      float ring=length(disk*vec2(1.,5.9));
      float band=smoothstep(.234,.246,ring)*(1.-smoothstep(.39,.4,ring));
      if(dot(moon,d)>0.){
        vec3 surfaceNormal=vec3(disk/.173,sqrt(max(0.,1.-dot(disk,disk)/.02993)));
        float lit=max(0.,dot(surfaceNormal,normalize(vec3(-.95,-.28,.46))));
        vec3 ice=mix(vec3(.018,.021,.068),vec3(.86,.579,.41),lit)+.164*pow(1.-surfaceNormal.z,3.);
        float planet=1.-smoothstep(.172,.174,radius);
        float detail=texture2D(weather,disk*vec2(.4,2.)).g;
        detail+=.176*sin(disk.y*315.+detail*8.)+.24*sin(disk.y*133.+detail*3.);
        vec3 ringCol=vec3(.96,.75,.61)*(.67+.19*sin(ring*540.)+.1*sin(77.*ring));
        float mask=desert*.89*(1.-depth*.32)*smoothstep(.006,.28,v);
        col=mix(col,ice*(.83+.29*detail),mask*planet);
        col=mix(col,ringCol,mask*band*mix(1.-planet,1.,step(disk.y,0.)));
      }
    }
  }
  col=mix(col,vec3(.524,.29,.153)+solar*pow(toward,9.)*.29,desert*(.033+.65*exp(-v*10.)));
  // High cirrus desaturates the near-horizon moonlight on the night route.
  col+=vec3(.029,.044,.144)*pow(toward,6.)*night;
  float glow=(.013/(s+.006)+1.39*exp(-s*21.))*(1.-night*.92)*(1.-dusk*.56)*(1.-wild*.42);
  // Sunset aureole and warm grazed cloud wisps. Keep the sun tied to
  // the directional light so this also lines up in the water reflection.
  float halo=dusk*exp(-s*5.8);
  col+=vec3(1.,.46,.155)*halo*(.28+.46*l);
  col+=solar*glow+solar*(1.-smoothstep(.013,.018,s))*6.;
  col+=solar*wild*(.076*exp(-abs(d.y-sun.y)*141.))*exp(-4.*s);
  col+=solar*(.21*halo*exp(-abs(d.y-sun.y)*110.));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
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
    time:{value:0}, night:{value:cfg.night?1:0}, desert:{value:0}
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
  return {sun,weather,sky,
    update(p,t,camera){
      const desert=map==='wild'?clamp((-p.z-2900)*.0004):0;
      uniforms.time.value=t;
      uniforms.desert.value=desert;
      if(map==='wild'){
        const marine=clamp((6600-p.z)*.0004)*(1-clamp((-p.z-2400)*.00036));
        uniforms.marine.value=marine;
        scene.fog.color.copy(atmospheric).lerp(coast,marine).lerp(sand,desert);
        uniforms.horizon.value.copy(scene.fog.color);
      }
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
      sky.geometry.dispose();sky.material.dispose();weather.dispose();cirrus.dispose();key.shadow.dispose();
      scene.remove(sky,key,key.target,fill,rim);
    }
  };
}
