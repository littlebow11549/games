import * as T from '../../vendor/three/three.module.js';
import {hash} from '../math.js?v=r54-world';

// Drifting sheets of spindrift and sand. A strip follows the sampled surface
// under it instead of facing the camera. Keep its world anchors between tiles.
const vertex=`
attribute vec3 drift;
uniform float time;
uniform bool dry;
varying vec3 plume;
varying float alpha;
void main(){
  plume=drift;
  vec3 p=position;
  float flutter=sin(2.4*time-drift.x*7.6+drift.z*9.);
  p.y+=flutter*drift.y*.82;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float distance=length(mv.xyz);
  alpha=smoothstep(12.,46.,distance)*(1.-smoothstep(128.,228.,distance));
  if(dry){
    // A thin sheet has little projected volume when viewed edge on.
    vec2 sight=cameraPosition.xz-p.xz;
    float across=abs(dot(sight,vec2(-.56,.83)))/max(.01,length(sight));
    alpha*=smoothstep(.08,.44,across);
  }
  gl_Position=projectionMatrix*mv;
}`;
const fragment=`
uniform sampler2D pattern;
uniform float time;
uniform vec3 glint;
uniform bool dry;
varying vec3 plume;
varying float alpha;
void main(){
  vec2 st=plume.xy;
  vec2 uv=st*vec2(.81,.305)+vec2(plume.z-.124*time,plume.z);
  vec3 air=texture2D(pattern,uv).rgb;
  float abundance=smoothstep(.16,.74,air.g+.26*air.b-.18*st.y);
  float envelope=smoothstep(0.,.19,st.x)*(1.-smoothstep(.61,1.,st.x));
  envelope*=smoothstep(.0,.25,st.y)*(1.-smoothstep(.17,.97,st.y));
  vec3 tone=glint;
  if(dry){
    // Fine blown sand settles quickly, leaving wispy tongues above a
    // denser, lower layer. Keep the snow shader and its timing intact.
    float curl=texture2D(pattern,uv*vec2(.42,1.48)+vec2(-.041*time,air.b*.034)).g;
    float veil=smoothstep(.21,.84,curl*.53+air.g*.69-.11*st.y);
    abundance*=.58+1.12*veil;
    envelope*=1.25-.73*st.y;
    tone=mix(glint,vec3(1.49,.69,.275),veil*.48);
  }
  gl_FragColor=vec4(tone,alpha*envelope*abundance*(.14+.18*air.g));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function makeDrifts(parent,weather,floor){
  const span=6,segments=6,step=46;
  const capacity=(span*2+1)**2*(segments+1)*2;
  const geom=new T.BufferGeometry(),indices=[];
  const dynamic=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const pos=dynamic(),drift=dynamic();
  geom.setAttribute('position',pos);
  geom.setAttribute('drift',drift);
  for(let i=0;i<capacity;i+=2)if(i%((segments+1)*2))indices.push(i-2,i,i+1,i-2,i+1,i-1);
  geom.setIndex(indices);
  const time={value:0},glint={value:new T.Color()};
  const mat=new T.ShaderMaterial({
    uniforms:{time,glint,dry:{value:false},pattern:{value:weather}},vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  });
  const wisps=new T.Mesh(geom,mat);
  wisps.name='drifting-sand-and-snow';
  wisps.frustumCulled=false;
  parent.add(wisps);
  let previousX,previousZ;
  function fill(cx,cz){
    let i=0;
    for(let z=cz-span;z<=cz+span;z++)for(let x=cx-span;x<=cx+span;x++){
      const seed=hash(x,z);
      if(seed>.58)continue;
      const a=(x+hash(x+13,z))*step,b=(z+hash(x,z+43))*step;
      const elevation=floor(a,b);
      if(elevation<9||b>-3840&&elevation<1150)continue;
      const length=31+hash(x-21,z)*41,height=2.9+seed*11.;
      const start=i;
      for(let k=0;k<=segments;k++){
        const u=k/segments;
        const sx=a+length*.83*(u-.5),sz=b+length*.56*(u-.5);
        const h=floor(sx,sz);
        if(Math.abs(h-elevation)>12){i=start;break;}
        pos.setXYZ(i,sx,h-.34,sz);drift.setXYZ(i++,u,0,seed);
        pos.setXYZ(i,sx,h+height,sz);drift.setXYZ(i++,u,1,seed);
      }
    }
    geom.setDrawRange(0,i*3*segments/(segments+1));
    pos.needsUpdate=drift.needsUpdate=true;
    previousX=cx;previousZ=cz;
  }
  return {update({x,y,z,time:t,reduced}){
    const dry=z< -3370;
    wisps.visible=!reduced&&(dry||y>940)&&y-floor(x,z)<224;
    if(!wisps.visible)return;
    time.value=t||0;
    mat.uniforms.dry.value=dry;
    if(dry)glint.value.setRGB(1.14,.564,.222);
    else glint.value.setRGB(.72,.89,1.19);
    const a=Math.floor(x/step),b=Math.floor(z/step);
    if(a!==previousX||b!==previousZ)fill(a,b);
    wisps.visible=geom.drawRange.count>0;
  },dispose(){geom.dispose();mat.dispose();wisps.removeFromParent();}};
}
