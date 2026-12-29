import * as T from '../../vendor/three/three.module.js';
import {falls} from './land.js';
import {noise,randomSeed,disposeTree,TAU} from '../math.js';

const sprayVertex=`
attribute vec2 drift;
varying float alpha;
uniform float elapsed;
uniform float scale;
void main(){
  float f=fract(elapsed*drift.y+drift.x);
  vec3 p=position;
  p.y+=f*(29.-f*18.);
  p.x+=sin(drift.x*6.28)*f*23.;
  p.z-=f*23.;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  alpha=sin(f*3.14159)*.31;
  gl_PointSize=clamp((.51+f)*scale*2500./max(1.,-mv.z),0.,96.);
  gl_Position=projectionMatrix*mv;
}`;
const sprayFragment=`
varying float alpha;
void main(){
 vec2 r=gl_PointCoord*2.-1.;
 float a=1.-smoothstep(0.,1.,dot(r,r));
 gl_FragColor=vec4(.89,.967,1.,alpha*a);
}`;
const waterVertex=`
uniform float elapsed;
varying vec2 flow;
varying float fog;
void main(){
 flow=uv;
 vec3 p=position;
 p.z+=.82*sin(position.x*.43-uv.y*19.+elapsed*4.)*uv.y;
 vec4 q=modelViewMatrix*vec4(p,1.);
 fog=1.-exp(-length(q.xyz)*.00028);
 gl_Position=projectionMatrix*q;
}`;
const waterFragment=`
varying vec2 flow;
varying float fog;
uniform float elapsed;
uniform sampler2D noiseMap;
void main(){
 vec2 a=flow;
 float fall=smoothstep(.37,.56,a.y);
 float fringe=abs(a.x-.5)*2.;
 float speed=.32+.24*fall;
 vec2 q=vec2(a.x*3.,a.y*.8-elapsed*.18);
 vec3 wave=texture2D(noiseMap,q).rgb;
 float stream=texture2D(noiseMap,q*vec2(3.,1.)+vec2(wave.b*.017,-elapsed*.033)).g;
 float channel=texture2D(noiseMap,vec2(a.x*.57,.6)).g;
 float dust=texture2D(noiseMap,vec2(a.x*8.+wave.b*.025,a.y*.6-elapsed*.28)).r;
 float white=clamp(.06+fall*(.31+.34*wave.g+.48*stream-.1*fringe)+smoothstep(.72,1.,a.y)*.4,0.,1.);
 vec3 base=vec3(.011,.213,.283)+wave.g*vec3(.13,.22,.17);
 vec3 foam=mix(base,vec3(.76,.926,1.),white)*(.69+.43*stream+.14*dust+.13*channel);
 foam+=vec3(.32,.26,.16)*pow(wave.b,3.)*fall;
 float w=1.-smoothstep(.93,1.,fringe);
 float gap=1.-smoothstep(.57,.74,channel)*smoothstep(.85,.96,stream)*fall;
 gl_FragColor=vec4(mix(foam,vec3(.89,.73,.57),fog),w*gap*(1.-fall*.11));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function makeFalls(surface,quality,map){
  const root=new T.Group();
  root.position.set(falls.x,0,falls.z);
  surface.add(root);
  const elapsed={value:0},scale={value:1};
  const geometry=new T.BufferGeometry(),p=[],uv=[],index=[];
  const m=quality==='low'?49:89,n=36;
  for(let j=0;j<=n;j++){
    const f=j/n,below=Math.max(0,(j-16)/20);
    const z=j<16?19+((16-j)/16)**1.75*695:19-below*68;
    for(let k=0;k<=m;k++){
      const u=k/m,a=u-.5;
      const turbulence=noise(k*.61,f*.9);
      const rock=noise(k*.18,.9);
      const width=falls.width*(1.39-.25*below)+Math.min(240,Math.max(z-115,0)*.49);
      const x=a*width+(rock-.5)*8*below;
      const y=falls.height+.9-(falls.height+5)*below*below + turbulence*1.18;
      p.push(x,y,z+(rock-.52)*12*below+(turbulence-.5)*4.7);
      uv.push(u,f);
      if(k&&j){const b=j*(m+1)+k;index.push(b-m-2,b-m-1,b,b-m-2,b,b-1);}
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index);
  const curtain=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{elapsed,noiseMap:{value:map}},vertexShader:waterVertex,fragmentShader:waterFragment,
    side:T.DoubleSide,transparent:true,depthWrite:true
  }));
  curtain.renderOrder=1;curtain.name='waterfall';
  const rnd=randomSeed(83),points=[],drift=[];
  const count=quality==='low'?212:464;
  for(let i=0;i<count;i++){
    points.push((rnd()-.5)*188,rnd()*8,-47+(rnd()-.45)*29);
    drift.push(rnd(),.14+rnd()*.59);
  }
  const mist=new T.BufferGeometry();
  mist.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mist.setAttribute('drift',new T.Float32BufferAttribute(drift,2));
  const cloud=new T.Points(mist,new T.ShaderMaterial({uniforms:{elapsed,scale},vertexShader:sprayVertex,
    fragmentShader:sprayFragment,transparent:true,depthWrite:false}));
  cloud.renderOrder=2;cloud.name='mist';
  root.add(curtain,cloud);
  return {update({x,z,time=0,reduced}){
    root.visible=(x-falls.x)**2+(z-falls.z)**2<6200**2;
    if(!root.visible)return;
    elapsed.value=time*(reduced?.43:1);
    scale.value=Math.max(1,(typeof innerHeight==='number'?innerHeight:540)/260);
  },dispose(){disposeTree(root);}};
}
