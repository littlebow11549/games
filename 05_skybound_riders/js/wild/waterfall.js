import * as T from '../../vendor/three/three.module.js';
import {falls,heightAt} from './land.js?v=r52-ar122';
import {noise,randomSeed,disposeTree} from '../math.js?v=r52-ar122';

const sprayVertex=`
attribute vec3 drift;
varying vec3 tint;
varying vec2 seed;
varying float alpha;
uniform float elapsed;
uniform float scale;
void main(){
  float f=fract(elapsed*drift.y+drift.x);
  float plume=step(.28,drift.z);
  vec3 p=position;
  p.y+=f*(64.-f*49.)*(.65+drift.z);
  p.x+=(12.+sin(drift.x*6.28)*27.)*f;
  p.z-=f*(19.+drift.z*24.);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  seed=vec2(drift.x+f*.09,drift.z-f*.2);
  alpha=sin(f*3.14159)*mix(.8,.268,plume)*smoothstep(1.,31.,-mv.z);
  tint=mix(vec3(.79,.95,1.16),vec3(1.45,1.12,.78),drift.x);
  gl_PointSize=clamp(mix(.34,(.43+f)*30.,plume)*scale/max(1.,-mv.z),1.,96.);
  gl_Position=projectionMatrix*mv;
}`;
const sprayFragment=`
varying float alpha;
varying vec3 tint;
varying vec2 seed;
uniform sampler2D noiseMap;
void main(){
 vec2 r=gl_PointCoord*2.-1.;
 float a=1.-smoothstep(.0,1.,dot(r,r));
 float swirl=texture2D(noiseMap,gl_PointCoord*.43+seed).g;
 gl_FragColor=vec4(tint,alpha*a*(.32+swirl*1.38));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const waterVertex=`
uniform float elapsed;
varying vec2 flow;
varying float fog;
void main(){
 flow=uv;
 vec3 p=position;
 #ifndef PLUNGE_POOL
 p.z+=.82*sin(position.x*.43-uv.y*19.+elapsed*4.)*uv.y;
 #endif
 vec4 q=modelViewMatrix*vec4(p,1.);
 fog=1.-exp(-length(q.xyz)*.00032);
 gl_Position=projectionMatrix*q;
}`;
const waterFragment=`
varying vec2 flow;
varying float fog;
uniform float elapsed;
uniform sampler2D noiseMap;
void main(){
 // Stable volumes at the rock lip, accelerating foam beneath the lip.
 float fall=smoothstep(.355,.515,flow.y);
 float fringe=abs(flow.x-.5)*2.;
 float stream=texture2D(noiseMap,vec2(flow.x*1.43,.34)).g;
 float lane=texture2D(noiseMap,vec2(flow.x*3.16,.67)).b;
 vec2 q=vec2(flow.x*2.75,flow.y*1.08-elapsed*.205);
 vec3 wave=texture2D(noiseMap,q).rgb;
 vec2 shear=vec2(wave.g*.021+wave.b*.013,.057*stream);
 vec3 detail=texture2D(noiseMap,vec2(q.x*2.28,q.y*1.13-elapsed*.082)+shear).rgb;
 float flux=.63*stream+.39*lane+.26*wave.g+.16*detail.g-.23*fringe;
 float white=clamp(.026+fall*smoothstep(.16,.81,flux)+smoothstep(.71,.984,flow.y)*.41,0.,1.);
 vec3 base=vec3(.004,.108,.185)+wave.g*vec3(.061,.195,.215);
 vec3 crest=mix(vec3(.37,.691,.84),vec3(1.2,1.21,1.1),smoothstep(.31,.91,flux));
 vec3 foam=mix(base,crest,white)*(.34+.77*detail.g+.33*wave.g+.28*lane);
 foam*=mix(vec3(.25,.51,.69),vec3(1.02),smoothstep(.18,.61,stream*.63+lane*.37+detail.g*.17));
 foam+=vec3(.72,.52,.24)*pow(wave.b,4.)*fall;
 float edge=1.-smoothstep(mix(.98,.74,fall),1.,fringe+.12*(wave.g-.5)*fall);
 float gap=mix(1.,smoothstep(.139,.415,flux),fall);
 float alpha=edge*gap*(1.-.22*fall*(1.-white));
 if(alpha<.026)discard;
 gl_FragColor=vec4(mix(foam,vec3(.47,.389,.373),fog),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// The plunge pool uses the same clock and reaches the lower river at y=0.
// Keep the disturbed-water footprint on the water, below the airborne veil.
const poolFragment=`
uniform sampler2D noiseMap;
uniform float elapsed;
varying vec2 flow;
varying float fog;
void main(){
 vec2 p=vec2(flow.x*2.-1.,(flow.y-.305)*3.28);
 float front=sqrt(p.y*p.y+max(0.,abs(p.x)-.39)*max(0.,abs(p.x)-.39)*1.9);
 vec2 a=vec2(p.x*.93,p.y*1.17-elapsed*.078);
 vec3 waves=texture2D(noiseMap,a).rgb;
 vec3 fizz=texture2D(noiseMap,a*2.7+waves.gb*.047+vec2(.0,elapsed*.051)).rgb;
 float swell=sin(front*49.-elapsed*4.8+waves.g*8.1+fizz.g*4.7);
 float edge=1.-smoothstep(.19,.99,front);
 float wave=front+(waves.g-.5)*.28+(fizz.b-.5)*.075;
 float wake=(1.-smoothstep(.07,.49,wave))+.58*smoothstep(.49,.86,waves.g+.19*swell);
 float bank=abs(p.x)+.065*(fizz.g-.5)+.13*(waves.b-.5);
 float surge=smoothstep(.48,.748,bank)*smoothstep(.12,.48,p.y)*(1.-smoothstep(1.55,2.2,p.y));
 surge*=smoothstep(.32,.81,waves.g*.39+fizz.g*.55+.23*swell);
 wake+=surge*1.21;
 vec3 eddy=mix(vec3(.009,.184,.211),vec3(.049,.435,.497),waves.g);
 vec3 water=mix(eddy,vec3(.83,.973,1.05),min(1.,wake)*(.66+.67*fizz.g));
 float opacity=edge*(.36+.37*waves.g+.25*wake)+surge*.87;
 gl_FragColor=vec4(mix(water,vec3(.47,.389,.373),fog),min(.91,opacity));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// Gravel fans at the foot of the walls. Each crown stays within 1.2 m
// of the real bank or waterline, below the minimum flying clearance.
function wetShingle(){
  const p=[],c=[],idx=[],rnd=randomSeed(9432);
  const rings=[[-2.15,.88],[.13,1],[.73,.71],[1,.31]],n=7;
  for(const side of [-1,1])for(let i=0;i<31;i++){
    const z=-39-i*8.5+(rnd()-.5)*7;
    const x=side*(93.1+2.9*Math.sin(z*.072)+rnd()*6);
    const w=1.9+rnd()**2*8.8,d=2.4+rnd()*7.3,h=.31+rnd()*.86;
    const shade=.53+rnd()*.7,first=p.length/3;
    for(let j=0;j<rings.length;j++)for(let k=0;k<n;k++){
      const a=2*Math.PI*k/n+.2*Math.sin(z);
      const r=rings[j][1]*(.79+rnd()*.34);
      const sx=x+Math.cos(a)*r*w,sz=z+Math.sin(a)*r*d;
      const floor=heightAt(falls.x+sx,falls.z+sz);
      const level=Math.max(0,floor)+h*rings[j][0]-.12*rnd();
      p.push(sx,level,sz);
      const v=shade*(.28+j*.27)*(.91+.21*rnd());
      c.push(.203*v,.221*v,.185*v);
      if(j){
        const q=first+(j-1)*n+k,b=first+(j-1)*n+(k+1)%n;
        idx.push(q,q+n,b,b,q+n,b+n);
      }
    }
    const top=first+3*n;
    for(let k=2;k<n;k++)idx.push(top,top+k,top+k-1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));
  mesh.name='plunge-gravel';
  return mesh;
}

export function makeFalls(surface,quality,map){
  const root=new T.Group();
  root.position.set(falls.x,0,falls.z);
  surface.add(root);
  const elapsed={value:0},scale={value:1},uniforms={elapsed,scale,noiseMap:{value:map}};
  const geometry=new T.BufferGeometry(),p=[],uv=[],index=[];
  const m=quality==='low'?56:88,n=36;
  for(let j=0;j<=n;j++){
    const f=j/n,below=Math.max(0,(j-16)/20);
    const z=j<16?18+((16-j)/16)**1.75*695:18-below*68;
    for(let k=0;k<=m;k++){
      const u=k/m,a=u-.5;
      const turbulence=noise(u*34,f*2.46),rock=noise(u*10,.9);
      const width=falls.width*(1.29+.53*below)+Math.min(240,Math.max(z-115,0)*.49);
      const x=a*width+(rock-.5)*12*below;
      const y=falls.height+.55-(falls.height+5)*below*below+turbulence*1.7;
      const lip=(rock-.52)*(13+below*24)+(turbulence-.5)*(4.7+below*6.2);
      p.push(x,y,z+lip);
      uv.push(u,f);
      if(k&&j){const b=j*(m+1)+k;index.push(b-m-2,b-m-1,b,b-m-2,b,b-1);}
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(index);
  const curtain=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,vertexShader:waterVertex,fragmentShader:waterFragment,
    side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true
  }));
  curtain.renderOrder=1;curtain.name='waterfall';
  const pool=new T.Mesh(new T.PlaneGeometry(254,420),new T.ShaderMaterial({
    uniforms,defines:{PLUNGE_POOL:1},vertexShader:waterVertex,fragmentShader:poolFragment,transparent:true,depthWrite:false
  }));
  pool.rotation.x=-Math.PI*.5;
  pool.position.set(0,.16,-133);
  pool.name='plunge-pool';
  const rnd=randomSeed(83),points=[],drift=[];
  const count=quality==='low'?212:464;
  for(let i=0;i<count;i++){
    const u=rnd(),channel=noise(u*10,.9);
    points.push((u-.5)*181,rnd()*4,-50+(channel-.5)*24+(rnd()-.5)*16);
    drift.push(rnd(),.21+rnd()*.46,rnd());
  }
  const mist=new T.BufferGeometry();
  mist.setAttribute('position',new T.Float32BufferAttribute(points,3));
  mist.setAttribute('drift',new T.Float32BufferAttribute(drift,3));
  mist.computeBoundingSphere();mist.boundingSphere.radius+=58;
  const cloud=new T.Points(mist,new T.ShaderMaterial({uniforms,vertexShader:sprayVertex,
    fragmentShader:sprayFragment,transparent:true,depthWrite:false}));
  cloud.renderOrder=2;cloud.name='mist';
  root.add(pool,curtain,cloud);
  let shingle;
  return {update({x,z,time=0,reduced,camera}){
    const d2=(x-falls.x)**2+(z-falls.z)**2;
    root.visible=d2<6200**2;
    if(!root.visible)return;
    if(!shingle&&d2<3100**2)root.add(shingle=wetShingle());
    elapsed.value=time*(reduced?.43:1);
    scale.value=(typeof innerHeight==='number'?innerHeight:540)*(camera?.projectionMatrix.elements[5]??1)*.5;
  },dispose(){disposeTree(root);}};
}
